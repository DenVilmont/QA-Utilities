// "Generators" part of the test data page: the list of generators (name + mask) and the help about masks.
// Opened from the left list of the page or by the gear of the "Generators" card (address #generators).
// Every change is saved at once; a generator with an empty name or a wrong mask is saved too (the text is not lost
// while it is being typed), its fields turn red with the reason, and the side panel does not show it until it is fixed.

import {applyTranslations, t} from './languages.js';
import {showMessage} from './notify.js';
import {checkGenerator, isGeneratorValid, loadGenerators, normalizeGenerators, saveGenerators} from './generators.js';
import {generateFromParsedMask} from './mask.js';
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

  const status = document.createElement('div');
  status.className = 'generator-status';
  cell.append(maskInput, status);

  row.append(createDragHandle(), nameInput, cell, createDeleteButton('delete-generator', 'delete'));
  renderRowStatus(row, generator);
  return row;
}

// Under the mask: an example of the value with the ↻ button, or the errors (red).
function renderRowStatus(row, generator) {
  const check = checkGenerator(generator);
  const status = row.querySelector('.generator-status');
  const errors = [];

  if (check.nameError) {
    errors.push(t(check.nameError));
  }

  if (check.mask.error) {
    errors.push(formatMessage(check.mask.error.key, check.mask.error.params));
  }

  row.querySelector('.generator-name-input').classList.toggle('invalid', check.nameError !== '');
  row.querySelector('.generator-mask-input').classList.toggle('invalid', Boolean(check.mask.error));
  status.classList.toggle('has-errors', errors.length > 0);

  if (errors.length > 0) {
    status.replaceChildren(...errors.map(text => {
      const line = document.createElement('div');
      line.className = 'generator-error';
      line.textContent = text;
      return line;
    }));
    return;
  }

  // The name is fine, but the example is shown only for a correct mask.
  const sample = document.createElement('span');
  sample.className = 'generator-sample';
  sample.append(createValueDisplay(generateFromParsedMask(check.mask)));

  const regenerateButton = document.createElement('button');
  regenerateButton.type = 'button';
  regenerateButton.className = 'icon-button';
  regenerateButton.setAttribute('data-action', 'regenerate');
  regenerateButton.title = t('generatorRegenerate');
  regenerateButton.setAttribute('aria-label', t('generatorRegenerate'));
  regenerateButton.innerHTML = REGENERATE_ICON;

  status.replaceChildren(sample, regenerateButton);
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
    generator.mask = target.value;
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
