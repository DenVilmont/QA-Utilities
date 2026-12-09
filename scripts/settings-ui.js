// Small parts of the test data page shared by its editors (groups and saved values in scripts/test-data-page.js,
// generators in scripts/generators-editor.js): drag handles, delete buttons and the marks shown while dragging.

export function createDragHandle() {
  const handle = document.createElement('span');
  handle.className = 'drag-handle';
  handle.setAttribute('data-i18n-title', 'testDataDragHint');
  handle.setAttribute('aria-hidden', 'true');
  handle.textContent = '⠿';
  return handle;
}

// Red cross button; action: the data-action the click handler of the list looks for.
export function createDeleteButton(action, titleKey) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button danger';
  button.setAttribute('data-action', action);
  button.setAttribute('data-i18n-title', titleKey);
  button.setAttribute('data-i18n-aria-label', titleKey);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  return button;
}

// Rows with text fields can be dragged only by the handle: if the whole row were draggable,
// selecting text in a field with the mouse would start dragging the row.
// The row stops being draggable on "pointerup" and "dragend" (resetDraggableRows).
export function handleHandlePointerDown(event) {
  const handle = event.target.closest('.drag-handle');

  if (handle) {
    handle.closest('.value-row, .section-card').draggable = true;
  }
}

export function resetDraggableRows() {
  document.querySelectorAll('.value-row[draggable="true"], .section-card[draggable="true"]').forEach(element => {
    element.draggable = false;
  });
}

// dragstart: the element being dragged becomes pale.
export function beginDrag(event, element) {
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', '');
  element.classList.add('dragging');
}

// dragend or drop: remove all the marks of the dragging.
export function endDrag() {
  clearDropMarks();
  document.querySelectorAll('.dragging').forEach(element => element.classList.remove('dragging'));
  resetDraggableRows();
}

export function clearDropMarks() {
  document.querySelectorAll('.drop-before, .drop-after, .drop-into').forEach(element => {
    element.classList.remove('drop-before', 'drop-after', 'drop-into');
  });
}

// dropTarget: {element, mark} where the dragged element would go; null = it cannot be dropped here.
export function showDropMark(event, dropTarget) {
  clearDropMarks();

  if (!dropTarget) {
    return;
  }

  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  dropTarget.element.classList.add(dropTarget.mark);
}

// true if the pointer is in the lower half of the element: drop after it.
export function isAfter(event, element) {
  const rect = element.getBoundingClientRect();
  return event.clientY > rect.top + rect.height / 2;
}

// Moves list[from] so that it ends up where index "to" pointed before the move.
export function moveInList(list, from, to) {
  const [item] = list.splice(from, 1);
  list.splice(to > from ? to - 1 : to, 0, item);
}
