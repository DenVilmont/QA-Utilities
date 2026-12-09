// Masks of the generators: text with commands in curly brackets, see the help on the settings page.
//
//   test-{YYYY}{MM}{DD}-{a:4}@example.test  ->  test-20261209-kqfz@example.test
//
// Outside the brackets the text is output as it is. In the brackets:
//   commands   {9} digit, {A} capital letter, {a} small letter, {?} any letter, {*} letter or digit;
//              several in a row: {AA9} = two capital letters and a digit
//   date, time {DD} {MM} {YY} {YYYY} {hh} {mm} {ss} {timestamp} - one per brackets, cannot be mixed with commands
//   repeat     {A:5} - five capital letters, each one random again; from 1 to MAX_REPEAT
//   group      {{DD}{A}:3} -> 09S09E09R: brackets with other brackets inside (and text, if needed),
//              repeated together; a group cannot contain another group
//   escaping   \{ \} \\ output { } \ ; a \ before any other character is output as it is
//
// parseMask() checks the mask and returns its parts; generateFromMask() builds a value from them.
// Errors: {key, params} - the key of the message in _locales, params replace $1, $2 (positions count from 1).

export const MAX_REPEAT = 1000;
export const MAX_RESULT_LENGTH = 10000;

const DIGITS = '0123456789';
const CAPITAL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SMALL_LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// One command = one random character from the set.
const COMMANDS = Object.freeze({
  '9': DIGITS,
  'A': CAPITAL_LETTERS,
  'a': SMALL_LETTERS,
  '?': CAPITAL_LETTERS + SMALL_LETTERS,
  '*': CAPITAL_LETTERS + SMALL_LETTERS + DIGITS
});

const pad = value => String(value).padStart(2, '0');

// Date and time of the moment of generation, local time ({timestamp}: Unix seconds, the same everywhere).
// length: how many characters the token gives (to check the length of the result before generating).
const DATE_TOKENS = Object.freeze({
  DD: {length: 2, format: date => pad(date.getDate())},
  MM: {length: 2, format: date => pad(date.getMonth() + 1)},
  YY: {length: 2, format: date => pad(date.getFullYear() % 100)},
  YYYY: {length: 4, format: date => String(date.getFullYear()).padStart(4, '0')},
  hh: {length: 2, format: date => pad(date.getHours())},
  mm: {length: 2, format: date => pad(date.getMinutes())},
  ss: {length: 2, format: date => pad(date.getSeconds())},
  timestamp: {length: 10, format: date => String(Math.floor(date.getTime() / 1000))}
});

const ESCAPED_CHARACTERS = new Set(['{', '}', '\\']);

class MaskError extends Error {
  constructor(key, params = []) {
    super(key);
    this.key = key;
    this.params = params.map(String);
  }
}

// Parts of a mask:
//   {type: 'text', text}
//   {type: 'commands', sets: [string], count}   - {AA9:2}
//   {type: 'date', token, count}                - {DD}
//   {type: 'group', parts: [part], count}       - {{DD}{A}:3}
class MaskParser {
  constructor(mask) {
    this.mask = mask;
    this.index = 0;
  }

  // Position for messages: counts from 1, like a person counts characters.
  position(index = this.index) {
    return index + 1;
  }

  parse() {
    const parts = this.parseSequence(0);

    if (this.index < this.mask.length) {
      // parseSequence(0) stops only at a "}" without its "{".
      throw new MaskError('maskErrorUnexpectedClose', [this.position()]);
    }

    return parts;
  }

  // Text and brackets until the end of the mask (depth 0) or until the "}" / ":N}" that closes a group (depth 1).
  parseSequence(depth) {
    const parts = [];
    let text = '';

    const flushText = () => {
      if (text !== '') {
        parts.push({type: 'text', text});
        text = '';
      }
    };

    while (this.index < this.mask.length) {
      const character = this.mask[this.index];

      if (character === '\\') {
        text += this.readEscape();
        continue;
      }

      if (character === '}') {
        break;
      }

      if (depth > 0 && character === ':' && this.isRepeatAhead()) {
        break;
      }

      if (character === '{') {
        flushText();
        parts.push(this.parseBrackets(depth));
        continue;
      }

      text += character;
      this.index += 1;
    }

    flushText();
    return parts;
  }

  readEscape() {
    const next = this.mask[this.index + 1];

    if (ESCAPED_CHARACTERS.has(next)) {
      this.index += 2;
      return next;
    }

    // "C:\temp": a backslash before another character is just a backslash.
    this.index += 1;
    return '\\';
  }

  // In a group, ":" is the repeat only right before the closing bracket: ":3}". Otherwise it is text ({{hh}:{mm}}).
  isRepeatAhead() {
    return /^:\d+\}/.test(this.mask.slice(this.index));
  }

  // this.index is at "{". depth: how many brackets are already open around it.
  parseBrackets(depth) {
    const start = this.index;
    this.index += 1;

    if (this.containsBracketBeforeClose()) {
      if (depth > 0) {
        throw new MaskError('maskErrorNesting', [this.position(start)]);
      }

      const parts = this.parseSequence(depth + 1);
      const count = this.readRepeatAndClose(start);

      if (parts.length === 0) {
        throw new MaskError('maskErrorEmpty', [this.position(start)]);
      }

      return {type: 'group', parts, count};
    }

    const content = this.readSimpleContent(start);
    const count = this.readRepeatAndClose(start);
    return {...parseSimpleContent(content, this.position(start)), count};
  }

  // A group: "{" inside these brackets before they are closed. Escaped "\{" does not count.
  containsBracketBeforeClose() {
    for (let index = this.index; index < this.mask.length; index += 1) {
      const character = this.mask[index];

      if (character === '\\') {
        index += 1;
      } else if (character === '{') {
        return true;
      } else if (character === '}') {
        return false;
      }
    }

    return false;
  }

  // Brackets without brackets inside: everything up to ":" or "}".
  readSimpleContent(start) {
    let content = '';

    while (this.index < this.mask.length) {
      const character = this.mask[this.index];

      if (character === ':' || character === '}') {
        return content;
      }

      // "\" cannot be a command, and "{\}}" must not close the brackets: show it as an unknown command.
      if (character === '\\' && ESCAPED_CHARACTERS.has(this.mask[this.index + 1])) {
        content += character + this.mask[this.index + 1];
        this.index += 2;
        continue;
      }

      content += character;
      this.index += 1;
    }

    throw new MaskError('maskErrorUnclosed', [this.position(start)]);
  }

  // Optional ":N", then "}".
  readRepeatAndClose(start) {
    let count = 1;

    if (this.mask[this.index] === ':') {
      const repeatStart = this.index;
      const closeIndex = this.mask.indexOf('}', this.index);

      if (closeIndex === -1) {
        throw new MaskError('maskErrorUnclosed', [this.position(start)]);
      }

      const repeatText = this.mask.slice(this.index + 1, closeIndex);
      count = /^\d+$/.test(repeatText) ? Number(repeatText) : NaN;

      if (!(count >= 1 && count <= MAX_REPEAT)) {
        throw new MaskError('maskErrorRepeat', [`:${repeatText}`, this.position(repeatStart), MAX_REPEAT]);
      }

      this.index = closeIndex;
    }

    if (this.mask[this.index] !== '}') {
      throw new MaskError('maskErrorUnclosed', [this.position(start)]);
    }

    this.index += 1;
    return count;
  }
}

// {DD} - a date; {AA9} - commands; anything else is an error.
function parseSimpleContent(content, position) {
  if (content === '') {
    throw new MaskError('maskErrorEmpty', [position]);
  }

  if (Object.hasOwn(DATE_TOKENS, content)) {
    return {type: 'date', token: content};
  }

  const characters = Array.from(content);

  if (!characters.every(character => Object.hasOwn(COMMANDS, character))) {
    throw new MaskError('maskErrorUnknown', [`{${content}}`, position]);
  }

  return {type: 'commands', sets: characters.map(character => COMMANDS[character])};
}

function getPartsLength(parts) {
  return parts.reduce((total, part) => total + getPartLength(part), 0);
}

function getPartLength(part) {
  switch (part.type) {
    case 'text':
      return part.text.length;
    case 'commands':
      return part.sets.length * part.count;
    case 'date':
      return DATE_TOKENS[part.token].length * part.count;
    default:
      return getPartsLength(part.parts) * part.count;
  }
}

// Returns {parts, length} for a correct mask or {error: {key, params}}.
// The length of the result is known in advance: every command and date gives a fixed number of characters.
export function parseMask(mask) {
  if (typeof mask !== 'string' || mask === '') {
    return {error: {key: 'maskErrorEmptyMask', params: []}};
  }

  try {
    const parts = new MaskParser(mask).parse();
    const length = getPartsLength(parts);

    if (length > MAX_RESULT_LENGTH) {
      return {error: {key: 'maskErrorTooLong', params: [String(length), String(MAX_RESULT_LENGTH)]}};
    }

    return {parts, length};
  } catch (error) {
    if (error instanceof MaskError) {
      return {error: {key: error.key, params: error.params}};
    }

    throw error;
  }
}

function getRandomCharacter(characters) {
  return characters.charAt(Math.floor(Math.random() * characters.length));
}

function generateParts(parts, date) {
  let result = '';

  parts.forEach(part => {
    for (let repeat = 0; repeat < (part.count ?? 1); repeat += 1) {
      result += generatePart(part, date);
    }
  });

  return result;
}

function generatePart(part, date) {
  switch (part.type) {
    case 'text':
      return part.text;
    case 'commands':
      return part.sets.map(getRandomCharacter).join('');
    case 'date':
      return DATE_TOKENS[part.token].format(date);
    default:
      return generateParts(part.parts, date);
  }
}

// parsed: the result of parseMask() without an error. All dates of one value are the same moment.
export function generateFromParsedMask(parsed, date = new Date()) {
  return generateParts(parsed.parts, date);
}

// Returns the value, or null if the mask has an error.
export function generateFromMask(mask, date = new Date()) {
  const parsed = parseMask(mask);
  return parsed.error ? null : generateFromParsedMask(parsed, date);
}
