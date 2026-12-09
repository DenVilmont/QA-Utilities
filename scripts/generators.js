// Generators: a name and a mask (scripts/mask.js). The Utilities tab gives a value of each generator by the mask
// when asked (scripts/generators-panel.js); the generators are edited on the test data page (pages/test-data.html).
//
//   generator {name, mask}
//
// Stored as they are typed, even with an empty name or a wrong mask: the settings page saves on every key press,
// and the text must not be lost while it is being written. Such a generator is not valid: the settings page shows
// the error, the panel does not show the generator.

import {getStoredGenerators, setStoredGenerators} from './storage.js';
import {parseMask} from './mask.js';

const STORAGE_VERSION = 1;

// Used until the user changes the list. The "Defaults" button of the settings page does not touch the generators.
const DEFAULT_GENERATORS = Object.freeze([
  Object.freeze({name: 'Email', mask: 'test-{YYYY}{MM}{DD}-{hh}{mm}-{a:4}@example.test'})
]);

function asString(value) {
  return typeof value === 'string' ? value : '';
}

// Always returns a fresh copy with the right structure; wrong parts become empty strings.
export function normalizeGenerators(generators) {
  return (Array.isArray(generators) ? generators : [])
    .filter(generator => generator && typeof generator === 'object')
    .map(generator => ({name: asString(generator.name), mask: asString(generator.mask)}));
}

export function loadGenerators() {
  const stored = getStoredGenerators();
  return stored === null || typeof stored !== 'object'
    ? normalizeGenerators(DEFAULT_GENERATORS)
    : normalizeGenerators(stored.generators);
}

// Returns false if the data could not be saved (the storage is full).
export function saveGenerators(generators) {
  return setStoredGenerators({version: STORAGE_VERSION, generators: normalizeGenerators(generators)});
}

// What is wrong with a generator: {nameError, mask} where mask is the result of parseMask()
// (it has "error" if the mask is wrong). nameError: the key of the message, or '' if the name is fine.
export function checkGenerator(generator) {
  return {
    nameError: generator.name.trim() === '' ? 'generatorNameRequired' : '',
    mask: parseMask(generator.mask)
  };
}

export function isGeneratorValid(generator) {
  const check = checkGenerator(generator);
  return check.nameError === '' && !check.mask.error;
}
