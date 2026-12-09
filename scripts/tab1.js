import {t} from './languages.js';
import {showMessage} from './notify.js';
import {copyTextToClipboard} from './clipboard.js';
import {generateRandomEmail} from './email.js';
import {getCharacterFromHexInput, getSteppedHexInputValue} from './hex.js';
import {MAX_TEXT_LENGTH, generateLoremIpsum, generateRandomText, getTextLength} from './text.js';

function parseTextLengthInput(value) {
  const trimmedValue = `${value ?? ''}`.trim();

  if (!/^\d+$/.test(trimmedValue)) {
    return null;
  }

  const length = Number.parseInt(trimmedValue, 10);
  return length > 0 && length <= MAX_TEXT_LENGTH ? length : null;
}

export function generateText() {
  const textLength = parseTextLengthInput(document.getElementById('textLength').value);
  const isLoremIpsum = document.getElementById('loremIpsumText').checked;

  if (textLength === null) {
    showMessage(t('EnterValidTextLength'), {isError: true});
    return;
  }

  document.getElementById('randomTextTextarea').value = isLoremIpsum
    ? generateLoremIpsum(textLength)
    : generateRandomText(textLength);
  updateGeneratedTextLengthIndicator();
}

// Mouse wheel over the length field. An empty or wrong value starts from 1.
export function stepTextLengthInput(delta) {
  const lengthInput = document.getElementById('textLength');
  const currentLength = parseTextLengthInput(lengthInput.value) ?? 0;
  lengthInput.value = String(Math.max(1, Math.min(MAX_TEXT_LENGTH, currentLength + delta)));
}

export function updateGeneratedTextLengthIndicator() {
  const textLength = getTextLength(document.getElementById('randomTextTextarea').value);
  document.getElementById('textLengthResult').textContent = textLength > 0 ? ` (${textLength})` : '';
}

export async function copyGeneratedText() {
  return copyTextToClipboard(document.getElementById('randomTextTextarea').value);
}

export function clearGeneratedText() {
  document.getElementById('randomTextTextarea').value = '';
  document.getElementById('textLength').value = '';
  document.getElementById('textLengthResult').textContent = '';
}

export async function copyHexCharacter() {
  const character = getCharacterFromHexInput(document.getElementById('hexCharText').value);

  if (character === null) {
    showMessage(t('EnterValidHex'), {isError: true});
    return false;
  }

  return copyTextToClipboard(character);
}

export function clearHexInput() {
  document.getElementById('hexCharText').value = '';
}

export function stepHexInput(delta) {
  const hexInput = document.getElementById('hexCharText');
  hexInput.value = getSteppedHexInputValue(hexInput.value, delta);
}

export function generateEmail() {
  document.getElementById('randomEmailText').value = generateRandomEmail();
}

// Copies the address in the field. The address is not replaced after copying,
// so it can be pasted twice (for example, "Email" and "Confirm email").
export async function copyEmail() {
  const emailInput = document.getElementById('randomEmailText');

  if (!emailInput.value.trim()) {
    generateEmail();
  }

  return copyTextToClipboard(emailInput.value.trim());
}
