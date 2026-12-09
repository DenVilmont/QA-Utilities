export const DEFAULT_LANGUAGE = 'en';
export const DEFAULT_CHECKED_TAB_ID = 'tab1';
export const DEFAULT_SAVED_VALUES = Object.freeze([]);
export const DEFAULT_NOTEBOOK_CONTENT = '';

const STORAGE_KEYS = Object.freeze({
  language: 'language',
  checkedTabId: 'checkedTabId',
  savedValues: 'savedValues',
  notebookContent: 'notebookContent',
  screenshotEditorSettings: 'screenshotEditorSettings',
  reloadTimerSeconds: 'reloadTimerSeconds',
  gifScale: 'gifScale',
  testData: 'testData',
  generators: 'generators'
});

function getStoredString(key, fallbackValue) {
  return localStorage.getItem(key) || fallbackValue;
}

// Returns false if the value could not be saved (for example, the storage quota is exceeded).
function setStoredString(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to save "${key}" to localStorage.`, error);
    return false;
  }
}

function parseSavedValues(rawValue) {
  if (!rawValue) {
    return [...DEFAULT_SAVED_VALUES];
  }

  try {
    const parsedValue = JSON.parse(rawValue);
    return Array.isArray(parsedValue) ? parsedValue : [...DEFAULT_SAVED_VALUES];
  } catch {
    return [...DEFAULT_SAVED_VALUES];
  }
}

export function getLanguage() {
  return getStoredString(STORAGE_KEYS.language, DEFAULT_LANGUAGE);
}

export function setLanguage(language) {
  return setStoredString(STORAGE_KEYS.language, language);
}

export function getCheckedTabId() {
  return getStoredString(STORAGE_KEYS.checkedTabId, DEFAULT_CHECKED_TAB_ID);
}

export function setCheckedTabId(tabId) {
  return setStoredString(STORAGE_KEYS.checkedTabId, tabId);
}

// Saved values (Notes tab): trimmed, not empty, without repeats. Used by the Notes tab and the test data page.
export function normalizeSavedValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeSavedValues(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  const normalizedValues = [];
  const seenValues = new Set();

  values.forEach(value => {
    const normalizedValue = normalizeSavedValue(value);

    if (normalizedValue === '' || seenValues.has(normalizedValue)) {
      return;
    }

    seenValues.add(normalizedValue);
    normalizedValues.push(normalizedValue);
  });

  return normalizedValues;
}

export function getSavedValues() {
  return parseSavedValues(localStorage.getItem(STORAGE_KEYS.savedValues));
}

export function setSavedValues(values) {
  const nextValues = Array.isArray(values) ? values : [...DEFAULT_SAVED_VALUES];
  return setStoredString(STORAGE_KEYS.savedValues, JSON.stringify(nextValues));
}

export function getNotebookContent() {
  return getStoredString(STORAGE_KEYS.notebookContent, DEFAULT_NOTEBOOK_CONTENT);
}

export function setNotebookContent(content) {
  return setStoredString(STORAGE_KEYS.notebookContent, content ?? DEFAULT_NOTEBOOK_CONTENT);
}

// Keys that other open panels (other Chrome windows) or the test data page may change.
export const SYNCED_STORAGE_KEYS = Object.freeze({
  savedValues: STORAGE_KEYS.savedValues,
  notebookContent: STORAGE_KEYS.notebookContent,
  testData: STORAGE_KEYS.testData,
  generators: STORAGE_KEYS.generators
});

// Last used tool, colour and line thickness in the screenshot editor.
// Returns an empty object if nothing was saved yet; the editor validates the values.
export function getScreenshotEditorSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.screenshotEditorSettings));
    return settings && typeof settings === 'object' ? settings : {};
  } catch {
    return {};
  }
}

export function setScreenshotEditorSettings(settings) {
  return setStoredString(STORAGE_KEYS.screenshotEditorSettings, JSON.stringify(settings));
}

// Last custom interval (in seconds) of "Auto-reload page"; an empty string if none was entered yet.
export function getReloadTimerSeconds() {
  return getStoredString(STORAGE_KEYS.reloadTimerSeconds, '');
}

export function setReloadTimerSeconds(seconds) {
  return setStoredString(STORAGE_KEYS.reloadTimerSeconds, String(seconds));
}

// GIF size chosen last time in the recording tab (1, 0.75 or 0.5); null if never chosen.
export function getGifScale() {
  const value = Number.parseFloat(localStorage.getItem(STORAGE_KEYS.gifScale));
  return Number.isFinite(value) ? value : null;
}

export function setGifScale(scale) {
  return setStoredString(STORAGE_KEYS.gifScale, String(scale));
}

// Test data groups (Utilities tab, edited on the test data page).
// null: the user never changed them, the default set is used (scripts/test-data-defaults.js).
// scripts/test-data.js checks the structure.
export function getStoredTestData() {
  const rawValue = localStorage.getItem(STORAGE_KEYS.testData);

  if (rawValue === null) {
    return null;
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
}

export function setStoredTestData(testData) {
  return setStoredString(STORAGE_KEYS.testData, JSON.stringify(testData));
}

// Back to the default set.
export function removeStoredTestData() {
  localStorage.removeItem(STORAGE_KEYS.testData);
}

// Generators (Utilities tab, edited on the test data page).
// null: the user never changed them, the default set is used (scripts/generators.js).
// scripts/generators.js checks the structure.
export function getStoredGenerators() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.generators));
  } catch {
    return null;
  }
}

export function setStoredGenerators(generators) {
  return setStoredString(STORAGE_KEYS.generators, JSON.stringify(generators));
}
