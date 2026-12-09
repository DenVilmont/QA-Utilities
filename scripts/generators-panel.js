// "Generators" card of the Utilities tab, under "Test data": one row per generator with its value.
// The values are generated when the panel opens; ↻ generates a new value of a row. A click on the value or on
// the copy icon copies it; the value does not change after copying (it can be pasted into "Email" and "Confirm email").
// Generators with an empty name or a wrong mask are not shown; they are fixed on the settings page (the gear button).

import {applyTranslations, t} from './languages.js';
import {copyTextToClipboard} from './clipboard.js';
import {isGeneratorValid, loadGenerators} from './generators.js';
import {generateFromParsedMask, parseMask} from './mask.js';
import {createValueCard, createValueRow} from './value-row.js';
import {SETTINGS_SECTIONS, openSettingsPage} from './settings-link.js';

const elements = {};
// Valid generators: {name, parsedMask, value}.
let items = [];

function createItems() {
  return loadGenerators()
    .filter(isGeneratorValid)
    .map(generator => {
      const parsedMask = parseMask(generator.mask);
      return {name: generator.name.trim(), parsedMask, value: generateFromParsedMask(parsedMask)};
    });
}

function render() {
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'test-data-empty';
    empty.textContent = t('noValidGenerators');
    elements.values.replaceChildren(empty);
    return;
  }

  const card = createValueCard();
  card.append(...items.map((item, index) => createValueRow(item.value, {
    attributes: {'data-generator-index': String(index)},
    label: item.name,
    singleLine: true,
    withRegenerate: true
  })));

  elements.values.replaceChildren(card);
  applyTranslations(elements.values);
}

function handleValuesClick(event) {
  const actionElement = event.target instanceof Element ? event.target.closest('[data-action]') : null;
  const row = actionElement?.closest('[data-generator-index]');
  const item = row ? items[Number(row.getAttribute('data-generator-index'))] : null;

  if (!item) {
    return;
  }

  const action = actionElement.getAttribute('data-action');

  if (action === 'regenerate-value') {
    item.value = generateFromParsedMask(item.parsedMask);
    render();
  } else if (action === 'copy-value') {
    void copyTextToClipboard(item.value);
  }
}

export function initGenerators() {
  elements.values = document.getElementById('generatorValues');
  elements.settingsButton = document.getElementById('generatorsSettingsButton');

  elements.values.addEventListener('click', handleValuesClick);
  elements.settingsButton.addEventListener('click', () => void openSettingsPage(SETTINGS_SECTIONS.generators));

  items = createItems();
  render();
}

// The generators were changed on the settings page: new list, new values.
export function reloadGenerators() {
  items = createItems();
  render();
}

// The language was changed: the "no generators" text is not in a data-i18n attribute.
export function refreshGeneratorsView() {
  render();
}
