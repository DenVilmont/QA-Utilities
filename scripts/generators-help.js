// Help about masks under the list of generators (test data page).
// The examples are generated from the masks themselves when the page opens, so they always match how the masks work.
// The texts are data-i18n keys: they change with the language like the rest of the page.

import {generateFromMask} from './mask.js';
import {createValueDisplay} from './value-row.js';

const EMAIL_MASK = 'test-{YYYY}{MM}{DD}-{hh}{mm}-{a:4}@example.test';

// {titleKey, rows: [[mask, description key]]} or {titleKey, rules: [key]}
const HELP_SECTIONS = Object.freeze([
  {
    titleKey: 'maskHelpCommands',
    rows: [
      ['{9}', 'maskHelpDigit'],
      ['{A}', 'maskHelpCapital'],
      ['{a}', 'maskHelpSmall'],
      ['{?}', 'maskHelpLetter'],
      ['{*}', 'maskHelpAlnum'],
      ['{AA9}', 'maskHelpSeveral']
    ]
  },
  {
    titleKey: 'maskHelpDates',
    rows: [
      ['{DD}', 'maskHelpDay'],
      ['{MM}', 'maskHelpMonth'],
      ['{YY}', 'maskHelpYear2'],
      ['{YYYY}', 'maskHelpYear4'],
      ['{hh}', 'maskHelpHours'],
      ['{mm}', 'maskHelpMinutes'],
      ['{ss}', 'maskHelpSeconds'],
      ['{timestamp}', 'maskHelpTimestamp']
    ]
  },
  {
    titleKey: 'maskHelpRepeatTitle',
    rows: [
      ['{A:5}', 'maskHelpRepeat'],
      ['{AA9:2}', 'maskHelpRepeatSeveral'],
      ['{{DD}{A}:3}', 'maskHelpGroup'],
      ['{{9:3}-:3}', 'maskHelpGroupText'],
      ['{{hh}:{mm}}', 'maskHelpGroupColon']
    ]
  },
  {
    titleKey: 'maskHelpEscapeTitle',
    rows: [
      ['\\{"id": {9:4}\\}', 'maskHelpEscapeBrackets'],
      ['C:\\\\{9}', 'maskHelpEscapeBackslash']
    ]
  },
  {
    titleKey: 'maskHelpExamples',
    rows: [
      [EMAIL_MASK, 'maskExampleEmail'],
      ['+34 6{9:2} {9:3} {9:3}', 'maskExamplePhone'],
      ['{A:3}-{9:4}', 'maskExampleCode'],
      ['user_{a:5}{9:2}', 'maskExampleLogin'],
      ['{DD}/{MM}/{YYYY}', 'maskExampleDate']
    ]
  },
  {
    titleKey: 'maskHelpRules',
    rules: ['maskRuleMix', 'maskRuleCase', 'maskRuleNesting', 'maskRuleRepeat', 'maskRuleLength', 'maskRuleTime', 'maskRuleInvalid']
  }
]);

function createTranslated(tagName, key, className = '') {
  const element = document.createElement(tagName);
  element.setAttribute('data-i18n', key);

  if (className) {
    element.className = className;
  }

  return element;
}

function createTable(rows) {
  const table = document.createElement('table');
  table.className = 'mask-help-table';

  const head = document.createElement('tr');
  head.append(
    createTranslated('th', 'maskHelpColumnMask'),
    createTranslated('th', 'maskHelpColumnMeaning'),
    createTranslated('th', 'maskHelpColumnExample')
  );

  const body = rows.map(([mask, descriptionKey]) => {
    const row = document.createElement('tr');

    const maskCell = document.createElement('td');
    const code = document.createElement('code');
    code.textContent = mask;
    maskCell.append(code);

    const exampleCell = document.createElement('td');
    exampleCell.className = 'mask-help-example';
    exampleCell.append(createValueDisplay(generateFromMask(mask) ?? ''));

    row.append(maskCell, createTranslated('td', descriptionKey), exampleCell);
    return row;
  });

  table.append(head, ...body);
  return table;
}

function createRules(keys) {
  const list = document.createElement('ul');
  list.className = 'mask-help-rules';
  list.append(...keys.map(key => createTranslated('li', key)));
  return list;
}

export function renderGeneratorsHelp(container) {
  const content = [
    createTranslated('h3', 'maskHelpTitle'),
    createTranslated('p', 'maskHelpIntro')
  ];

  HELP_SECTIONS.forEach(section => {
    content.push(createTranslated('h4', section.titleKey));
    content.push(section.rows ? createTable(section.rows) : createRules(section.rules));
  });

  container.replaceChildren(...content);
}
