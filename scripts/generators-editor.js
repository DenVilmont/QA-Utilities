// "Generators" part of the test data page: the list of generators (name, mask, value) and the help about masks.
// Opened from the left list of the page or by the gear of the "Generators" card (address #generators).
// Every change is saved at once; a generator with an empty name or a wrong mask is saved too (the text is not lost
// while it is being typed), its fields turn red with the reason, and the side panel does not show it until it is fixed.
// The value cannot be edited: every change of the mask generates it again (a wrong mask: no value, the error is shown
// in its place); ↻ generates a new one. The panel shows the same stored value.

import {applyTranslations, t} from './languages.js';
import {showMessage} from './notify.js';
import {
  checkGenerator, generateValue, isGeneratorValid, loadGenerators, normalizeGenerators, saveGenerators
} from './generators.js';
import {REGENERATE_ICON, createValueDisplay} from './value-row.js';
import {
  beginDrag, createDeleteButton, createDragHandle, endDrag, handleHandlePointerDown, isAfter, moveInList, showDropMark
} from './settings-ui.js';
import {renderGeneratorsHelp} from './generators-help.js';

const elements = {};
let generators = [];
// Index of the generator being dragged, -1 = none.
let draggedIndex = -1;
// Called after every change, so the page updates the number next to "Generators" in the left list.
let onChange = () => {};

export function initGeneratorsEditor(options) {
  elements.list = options.list;
  elements.addButton = options.addButton;
  onChange = options.onChange;

  elements.addButton.addEventListener('click', addGenerator);
  elements.list.addEventListener('input', handleListInput);
  elements.list.addEventListener('click', handleListClick);
  elements.list.addEventListener('pointerdown', handleHandlePointerDown);
  elements.list.addEventListener('dragstart', handleDragStart);
  elements.list.addEventListener('dragover', handleDragOver);
  elements.list.addEventListener('drop', handleDrop);
  document.addEventListener('dragend', () => {
    draggedIndex = -1;
  });

  generators = loadGenerators();
  renderGeneratorsHelp(options.help);
}

export function getGenerators() {
  return generators;
}

// Generators the side panel shows (the number in the left list).
export function countValidGenerators() {
  return generators.filter(isGeneratorValid).length;
}

// Import: the generators from the file replace the current ones.
export function replaceGenerators(nextGenerators) {
  generators = normalizeGenerators(nextGenerators);
  save();
}

// Another settings tab changed them (normally there is only one).
export function reloadGenerators() {
  generators = loadGenerators();
}

function save() {
  if (!saveGenerators(generators)) {
    showMessage(t('NotSavedStorageFull'), {isError: true});
  }
}

// ---------- Rendering ----------

export function renderGeneratorsEditor() {
  elements.list.replaceChildren(...generators.map(createGeneratorRow));
  applyTranslations(elements.list);
}

function createGeneratorRow(generator, index) {
  const row = document.createElement('div');
  row.className = 'value-row generator-row';
  row.setAttribute('data-generator-index', String(index));

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 100;
  nameInput.className = 'generator-name-input';
  nameInput.value = generator.name;
  nameInput.setAttribute('data-i18n-placeholder', 'generatorName');

  const cell = document.createElement('div');
  cell.className = 'value-cell';

  const maskInput = document.createElement('input');
  maskInput.type = 'text';
  maskInput.maxLength = 2000;
  maskInput.className = 'generator-mask-input';
  maskInput.spellcheck = false;
  maskInput.value = generator.mask;
  maskInput.setAttribute('data-i18n-placeholder', 'generatorMask');

  const valueLine = document.createElement('div');
  valueLine.className = 'generator-value-line';

  const valueBox = document.createElement('div');
  valueBox.className = 'generator-value';

  const regenerateButton = document.createElement('button');
  regenerateButton.type = 'button';
  regenerateButton.className = 'icon-button';
  regenerateButton.setAttribute('data-action', 'regenerate');
  regenerateButton.setAttribute('data-i18n-title', 'generatorRegenerate');
  regenerateButton.setAttribute('data-i18n-aria-label', 'generatorRegenerate');
  regenerateButton.innerHTML = REGENERATE_ICON;
  valueLine.append(valueBox, regenerateButton);

  const nameError = document.createElement('div');
  nameError.className = 'generator-error';
  cell.append(maskInput, valueLine, nameError);

  row.append(createDragHandle(), nameInput, cell, createDeleteButton('delete-generator', 'delete'));
  renderRowStatus(row, generator);
  return row;
}

// The value under the mask (or the error of the mask in its place) and the error of the name.
function renderRowStatus(row, generator) {
  const check = checkGenerator(generator);
  const valueBox = row.querySelector('.generator-value');

  row.querySelector('.generator-name-input').classList.toggle('invalid', check.nameError !== '');
  row.querySelector('.generator-mask-input').classList.toggle('invalid', Boolean(check.mask.error));
  row.querySelector('[data-action="regenerate"]').disabled = Boolean(check.mask.error);

  const nameError = row.querySelector('.generator-error');
  nameError.textContent = check.nameError ? t(check.nameError) : '';
  nameError.hidden = !check.nameError;

  valueBox.classList.toggle('has-error', Boolean(check.mask.error));
  valueBox.classList.toggle('is-empty', !check.mask.error && generator.value === '');

  if (check.mask.error) {
    valueBox.textContent = formatMessage(check.mask.error.key, check.mask.error.params);
  } else if (generator.value === '') {
    valueBox.textContent = t('generatorValueEmpty');
  } else {
    valueBox.replaceChildren(createValueDisplay(generator.value));
  }

  valueBox.title = check.mask.error ? '' : generator.value;
}

// Messages with $1, $2...: the values are put as they are (a "$" in a mask is not a special pattern here).
function formatMessage(key, params) {
  return params.reduce((text, param, index) => text.replaceAll(`$${index + 1}`, () => param), t(key));
}

// ---------- Editing ----------

function getRowIndex(element) {
  const row = element.closest('.generator-row');
  return row ? Number(row.getAttribute('data-generator-index')) : -1;
}

function addGenerator() {
  generators.push({name: '', mask: ''});
  save();
  renderGeneratorsEditor();
  onChange();
  elements.list.querySelector('.generator-row:last-child .generator-name-input')?.focus();
}

// Only the status of this row is redrawn: the whole list is not rebuilt, so the cursor stays in the field.
function handleListInput(event) {
  const target = event.target;
  const generator = generators[getRowIndex(target)];

  if (!generator) {
    return;
  }

  if (target.classList.contains('generator-name-input')) {
    generator.name = target.value;
  } else if (target.classList.contains('generator-mask-input')) {
    // Every character typed gives a new value, so the value always matches the mask.
    generator.mask = target.value;
    generator.value = generateValue(generator);
  } else {
    return;
  }

  save();
  renderRowStatus(target.closest('.generator-row'), generator);
  onChange();
}

function handleListClick(event) {
  const button = event.target.closest('[data-action]');
  const index = button ? getRowIndex(button) : -1;

  if (!generators[index]) {
    return;
  }

  const action = button.getAttribute('data-action');

  if (action === 'regenerate') {
    generators[index].value = generateValue(generators[index]);
    save();
    renderRowStatus(button.closest('.generator-row'), generators[index]);
  } else if (action === 'delete-generator') {
    generators.splice(index, 1);
    save();
    renderGeneratorsEditor();
    onChange();
  }
}

// ---------- Dragging ----------

function handleDragStart(event) {
  const row = event.target;

  if (row.classList?.contains('generator-row')) {
    draggedIndex = getRowIndex(row);
    beginDrag(event, row);
  }
}

function getDropTarget(event) {
  const row = event.target.closest('.generator-row');

  if (draggedIndex < 0 || !row) {
    return null;
  }

  const after = isAfter(event, row);
  return {element: row, mark: after ? 'drop-after' : 'drop-before', index: getRowIndex(row) + (after ? 1 : 0)};
}

function handleDragOver(event) {
  showDropMark(event, getDropTarget(event));
}

function handleDrop(event) {
  const dropTarget = getDropTarget(event);

  if (!dropTarget) {
    return;
  }

  event.preventDefault();
  moveInList(generators, draggedIndex, dropTarget.index);
  draggedIndex = -1;
  endDrag();
  save();
  renderGeneratorsEditor();
}
