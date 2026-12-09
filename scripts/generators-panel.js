// "Generators" card of the Utilities tab, under "Test data": one row per generator with its last value.
// The value is stored with the generator and stays the same until it is generated again: ↻ gives a new value and
// saves it (the settings page shows it too). Copying a row that has no value yet generates and saves it first.
// A click on the value or on the copy icon copies it. Generators with an empty name or a wrong mask are not shown;
// they are fixed on the settings page (the gear button).

import {applyTranslations, t} from './languages.js';
import {copyTextToClipboard} from './clipboard.js';
import {showMessage} from './notify.js';
import {generateValue, isGeneratorValid, loadGenerators, saveGenerators} from './generators.js';
import {createValueCard, createValueRow} from './value-row.js';
import {SETTINGS_SECTIONS, openSettingsPage} from './settings-link.js';

const elements = {};
// Valid generators: {index (in the stored list), name, value}.
let items = [];

function createItems() {
  return loadGenerators()
    .map((generator, index) => ({generator, index}))
    .filter(({generator}) => isGeneratorValid(generator))
    .map(({generator, index}) => ({index, name: generator.name.trim(), value: generator.value}));
}

// Generates a new value of the row and saves it. The list is read again from the storage,
// so a change made meanwhile on the settings page is not lost.
function regenerate(item) {
  const generators = loadGenerators();
  const generator = generators[item.index];

  if (!generator) {
    return;
  }

  generator.value = generateValue(generator);
  item.value = generator.value;

  if (!saveGenerators(generators)) {
    showMessage(t('NotSavedStorageFull'), {isError: true});
  }

  render();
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
    regenerate(item);
  } else if (action === 'copy-value') {
    if (item.value === '') {
      regenerate(item);
    }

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

// The generators or their values were changed on the settings page.
export function reloadGenerators() {
  items = createItems();
  render();
}

// The language was changed: the "no generators" text is not in a data-i18n attribute.
export function refreshGeneratorsView() {
  render();
}
