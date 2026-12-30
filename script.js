'use strict';

/* ==========================================================
   Daymark - script.js
   1. Settings and state      5. Rendering
   2. Small helpers           6. Notifications and celebration
   3. LocalStorage            7. Theme
   4. Task functions          8. Events and start-up
   ========================================================== */


/* ---------- 1. Settings and state ---------- */

const STORAGE_KEY = 'daymark.tasks.v2';
const OLD_STORAGE_KEY = 'daymark.tasks.v1';   // used by the first version of Daymark
const THEME_KEY = 'daymark.theme';

const USER_NAME = 'Charan';
const PRIORITIES = ['High', 'Medium', 'Low'];
const CATEGORIES = ['Personal', 'Work', 'Study', 'Health', 'Shopping', 'Other'];

const VIEW_TITLES = {
  all: 'All tasks',
  today: 'Due today',
  pending: 'Pending tasks',
  completed: 'Completed tasks'
};

let tasks = [];              // every task lives in this array
let currentView = 'all';     // all, today, pending or completed
let currentCategory = '';    // empty means every category
let searchText = '';
let sortBy = 'newest';
let editingId = null;        // id of the task open in the edit window
let changedId = null;        // id of the card that should play a short animation


/* ---------- 2. Small helpers ---------- */

function get(selector) {
  return document.querySelector(selector);
}

function createId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

// Creates an element. Text is always set with textContent, so it can never run as HTML.
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createIcon(name) {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNamespace, 'svg');
  const use = document.createElementNS(svgNamespace, 'use');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#icon-' + name);
  svg.append(use);
  return svg;
}

// Turns a Date into "YYYY-MM-DD" using local time, the same format a date input uses.
function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  return !Number.isNaN(date.getTime()) && toDateString(date) === value;
}

function isDueToday(task) {
  return task.dueDate === toDateString(new Date());
}

// "YYYY-MM-DD" strings sort in date order, so they can be compared directly.
function isOverdue(task) {
  return !task.completed && task.dueDate !== '' && task.dueDate < toDateString(new Date());
}

function formatDueDate(value) {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (value === toDateString(today)) return 'Today';
  if (value === toDateString(tomorrow)) return 'Tomorrow';

  const options = { day: 'numeric', month: 'short' };
  if (Number(value.slice(0, 4)) !== today.getFullYear()) options.year = 'numeric';
  return new Date(value + 'T12:00:00').toLocaleDateString('en-IN', options);
}

function countText(number, word) {
  return number + ' ' + word + (number === 1 ? '' : 's');
}

function fillSelect(select, values) {
  values.forEach(value => select.append(new Option(value, value)));
}


/* ---------- 3. LocalStorage ---------- */

// Checks one saved item and returns a complete task, or null if it is unusable.
// It also understands the old field names (done, level, due) from version 1.
function cleanTask(saved, index) {
  if (!saved || typeof saved.title !== 'string' || !saved.title.trim()) return null;

  const priority = saved.priority || saved.level;
  const dueDate = saved.dueDate || saved.due || '';
  return {
    id: typeof saved.id === 'string' && saved.id ? saved.id : createId(),
    title: saved.title.trim(),
    completed: saved.completed === true || saved.done === true,
    priority: PRIORITIES.includes(priority) ? priority : 'Medium',
    category: CATEGORIES.includes(saved.category) ? saved.category : 'Other',
    dueDate: isValidDate(dueDate) ? dueDate : '',
    // Old tasks had no timestamp, so the index keeps them in their original order.
    createdAt: Number.isFinite(saved.createdAt) ? saved.createdAt : Date.now() + index
  };
}

function loadTasks() {
  let savedText = null;
  try {
    savedText = localStorage.getItem(STORAGE_KEY);
    const isUpgrade = savedText === null;
    if (isUpgrade) savedText = localStorage.getItem(OLD_STORAGE_KEY);
    if (savedText === null) return;           // first visit, nothing saved yet

    const savedTasks = JSON.parse(savedText);
    if (!Array.isArray(savedTasks)) throw new Error('Saved tasks are not a list');
    tasks = savedTasks.map(cleanTask).filter(task => task !== null);
    if (isUpgrade) saveTasks();               // the old copy is left untouched
  } catch (error) {
    tasks = [];
    if (savedText === null) {
      showToast('This browser is blocking storage. Tasks will be lost when you close the page.', 'error');
      return;
    }
    // Keep a copy of the unreadable data so that nothing is destroyed.
    try { localStorage.setItem(STORAGE_KEY + '.backup', savedText); } catch { /* storage is full */ }
    showToast('Your saved tasks could not be read, so Daymark started a new list.', 'error');
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    showToast('Could not save. Browser storage is full or blocked.', 'error');
  }
}

function saveAndRender() {
  saveTasks();
  render();
}


/* ---------- 4. Task functions ---------- */

function addTask(details) {
  const task = { id: createId(), completed: false, createdAt: Date.now(), ...details };
  tasks.push(task);
  changedId = task.id;

  // If the current filters would hide the new task, go back to the full list.
  if (!getVisibleTasks().includes(task)) resetFilters();
  saveAndRender();
  showToast('Task added', 'success');
}

function editTask(id, details) {
  const task = tasks.find(item => item.id === id);
  if (!task) {
    showToast('That task no longer exists.', 'error');
    return;
  }
  Object.assign(task, details);
  saveAndRender();
  showToast('Changes saved', 'success');
}

function toggleTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  changedId = id;
  saveAndRender();

  if (!task.completed) showToast('Task reopened', 'success');
  else if (tasks.every(item => item.completed)) celebrate();
  else showToast('Task completed', 'success');
}

// Removes a list of tasks and offers Undo. Used for one task or many.
function removeTasks(removed, message) {
  tasks = tasks.filter(task => !removed.includes(task));
  saveAndRender();
  showToast(message, 'info', () => {
    tasks.push(...removed);
    saveAndRender();
    showToast(removed.length === 1 ? 'Task restored' : 'Tasks restored', 'success');
  });
}

function deleteTask(id) {
  removeTasks(tasks.filter(task => task.id === id), 'Task deleted');
}

function clearCompleted() {
  const completed = tasks.filter(task => task.completed);
  if (completed.length) removeTasks(completed, countText(completed.length, 'completed task') + ' cleared');
}

function filterTasks(list) {
  return list.filter(task => {
    if (currentCategory && task.category !== currentCategory) return false;
    if (currentView === 'today') return isDueToday(task);
    if (currentView === 'pending') return !task.completed;
    if (currentView === 'completed') return task.completed;
    return true;
  });
}

function searchTasks(list) {
  const text = searchText.trim().toLowerCase();
  return list.filter(task => task.title.toLowerCase().includes(text));
}

function sortTasks(list) {
  const newestFirst = (a, b) => b.createdAt - a.createdAt;
  const sorted = [...list];
  if (sortBy === 'oldest') return sorted.sort((a, b) => a.createdAt - b.createdAt);
  if (sortBy === 'priority') {
    return sorted.sort((a, b) =>
      PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) || newestFirst(a, b));
  }
  if (sortBy === 'dueDate') {
    // Tasks without a date go to the end.
    const dateOf = task => task.dueDate || '9999-99-99';
    return sorted.sort((a, b) => dateOf(a).localeCompare(dateOf(b)) || newestFirst(a, b));
  }
  return sorted.sort(newestFirst);
}

function getVisibleTasks() {
  return sortTasks(searchTasks(filterTasks(tasks)));
}

function resetFilters() {
  currentView = 'all';
  currentCategory = '';
  searchText = '';
  get('#search').value = '';
}


/* ---------- 5. Rendering ---------- */

function createActionButton(action, task) {
  const label = action === 'edit' ? 'Edit' : 'Delete';
  const button = createElement('button', 'icon-button ' + action);
  button.type = 'button';
  button.dataset.action = action;
  button.title = label;
  button.setAttribute('aria-label', label + ' ' + task.title);
  button.append(createIcon(action));
  return button;
}

function createTaskCard(task) {
  const card = createElement('li', 'task');
  card.dataset.id = task.id;
  card.classList.toggle('completed', task.completed);
  card.classList.toggle('changed', task.id === changedId);

  const checkbox = createElement('input', 'checkbox');
  checkbox.type = 'checkbox';
  checkbox.id = 'check-' + task.id;
  checkbox.checked = task.completed;
  checkbox.dataset.action = 'toggle';

  const title = createElement('label', 'task-title', task.title);
  title.htmlFor = checkbox.id;

  const details = createElement('div', 'task-details');
  details.append(createElement('span', 'priority ' + task.priority.toLowerCase(), task.priority + ' priority'));

  const category = createElement('span', 'detail');
  category.append(createIcon('folder'), task.category);
  details.append(category);

  if (task.dueDate) {
    const overdue = isOverdue(task);
    const dueDate = createElement('span', overdue ? 'detail overdue' : 'detail');
    dueDate.append(createIcon('calendar'), (overdue ? 'Overdue: ' : 'Due ') + formatDueDate(task.dueDate));
    details.append(dueDate);
  }

  const body = createElement('div', 'task-body');
  body.append(title, details);
  const actions = createElement('div', 'task-actions');
  actions.append(createActionButton('edit', task), createActionButton('delete', task));
  card.append(checkbox, body, actions);
  return card;
}

function renderTasks() {
  const visible = getVisibleTasks();
  const list = get('#task-list');

  // The list is rebuilt, so remember which control had keyboard focus.
  const focused = document.activeElement;
  const focusedCard = list.contains(focused) ? focused.closest('.task') : null;

  list.replaceChildren(...visible.map(createTaskCard));
  changedId = null;

  if (focusedCard) {
    const sameCard = [...list.children].find(card => card.dataset.id === focusedCard.dataset.id);
    const target = sameCard && sameCard.querySelector('[data-action="' + focused.dataset.action + '"]');
    (target || get('#task-heading')).focus({ preventScroll: true });
  }

  get('#task-heading').textContent =
    VIEW_TITLES[currentView] + (currentCategory ? ' in ' + currentCategory : '');
  get('#result-count').textContent = visible.length ? countText(visible.length, 'task') : '';
  renderEmptyState(visible.length === 0);
}

function renderEmptyState(isEmpty) {
  get('#empty-state').hidden = !isEmpty;
  if (!isEmpty) return;

  let title = 'Nothing here yet';
  let text = 'No tasks match these filters. Try another view or category.';
  if (tasks.length === 0) {
    title = 'Your day is a blank page.';
    text = 'Add your first task to get started.';
  } else if (searchText.trim()) {
    title = 'No matching tasks';
    text = 'Check the spelling or try a shorter search.';
  } else if (currentCategory) {
    title = 'No tasks in ' + currentCategory;
    text = 'Choose another category, or add a task to this one.';
  } else if (currentView === 'today') {
    title = 'Nothing due today';
    text = 'Tasks with today’s due date will appear here.';
  } else if (currentView === 'pending') {
    title = 'Nothing left to do';
    text = 'Every task on your list is completed.';
  } else if (currentView === 'completed') {
    title = 'No completed tasks yet';
    text = 'Tick off a task and it will appear here.';
  }
  get('#empty-title').textContent = title;
  get('#empty-text').textContent = text;
}

function updateStatistics() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  let percent = total ? Math.round((completed / total) * 100) : 0;
  if (pending > 0) percent = Math.min(percent, 99);   // 100% only when everything is done

  get('#total-count').textContent = total;
  get('#completed-count').textContent = completed;
  get('#pending-count').textContent = pending;
  get('#progress-percent').textContent = percent + '%';
  get('#progress-label').textContent = total ? completed + ' of ' + total + ' completed' : 'No tasks yet';
  get('#progress-bar').setAttribute('aria-valuenow', percent);
  // The CSS uses this number for the bar width and the position of the sun.
  get('#progress-card').style.setProperty('--progress', percent / 100);
  get('#clear-completed').hidden = completed === 0;

  const counts = { all: total, today: tasks.filter(isDueToday).length, pending, completed };
  document.querySelectorAll('[data-view]').forEach(button => {
    button.querySelector('.count').textContent = counts[button.dataset.view];
    button.setAttribute('aria-pressed', button.dataset.view === currentView);
  });
}

function renderCategories() {
  document.querySelectorAll('[data-category]').forEach(button => {
    const name = button.dataset.category;
    const count = tasks.filter(task => !name || task.category === name).length;
    button.querySelector('.count').textContent = count;
    button.setAttribute('aria-pressed', name === currentCategory);
  });
  get('#category-filter').value = currentCategory;
}

function renderGreeting() {
  const now = new Date();
  const hour = now.getHours();
  const partOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  get('#greeting').textContent = 'Good ' + partOfDay + ', ' + USER_NAME + '.';
  get('#current-date').textContent = now.toLocaleDateString('en-IN',
    { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  get('#current-date').dateTime = toDateString(now);

  const pending = tasks.filter(task => !task.completed).length;
  const overdue = tasks.filter(isOverdue).length;
  let message = 'Start small. One task is enough to get going.';
  if (tasks.length && pending === 0) message = 'All done. Enjoy the rest of your day.';
  else if (overdue) message = countText(overdue, 'task') + ' overdue. Start there.';
  else if (pending) message = countText(pending, 'task') + ' to go. Take them one at a time.';
  get('#message').textContent = message;
}

function render() {
  renderGreeting();
  updateStatistics();
  renderCategories();
  renderTasks();
}


/* ---------- 6. Notifications and celebration ---------- */

// type is success, error or info. Pass an undo function to show an Undo button.
function showToast(message, type, undo) {
  const toast = createElement('div', 'toast ' + type);
  toast.append(createElement('span', '', message));

  if (undo) {
    const button = createElement('button', '', 'Undo');
    button.type = 'button';
    button.addEventListener('click', () => {
      toast.remove();
      undo();
    });
    toast.append(button);
  } else {
    // Only one plain message is shown at a time. Undo messages are kept.
    document.querySelectorAll('.toast:not(.info)').forEach(old => old.remove());
  }

  get('#toasts').append(toast);
  const seconds = undo ? 8 : type === 'error' ? 7 : 3;
  setTimeout(() => toast.remove(), seconds * 1000);
}

function celebrate() {
  showToast('Every task is complete. Well done!', 'success');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const burst = createElement('div', 'burst');
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 14; i++) {
    const dot = createElement('i');
    dot.style.setProperty('--angle', (i * 360 / 14) + 'deg');
    burst.append(dot);
  }
  get('#progress-card').append(burst);
  setTimeout(() => burst.remove(), 1000);
}


/* ---------- 7. Theme ---------- */

function setTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  get('#theme-icon').setAttribute('href', isDark ? '#icon-sun' : '#icon-moon');
  get('#theme-button').title = 'Switch to ' + (isDark ? 'light' : 'dark') + ' mode';
  get('#theme-button').setAttribute('aria-label', get('#theme-button').title);
  get('meta[name="theme-color"]').content = isDark ? '#0F172A' : '#F8FAFC';
}

function loadTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* storage is blocked */ }
  const deviceTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  setTheme(saved === 'dark' || saved === 'light' ? saved : deviceTheme);
}

function toggleTheme() {
  const theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  setTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    showToast('Could not save your theme choice.', 'error');
  }
}


/* ---------- 8. Events and start-up ---------- */

// Shows a message under one form field. An empty message clears it.
function setFieldError(input, message) {
  input.parentElement.querySelector('.field-error').textContent = message;
  input.setAttribute('aria-invalid', message !== '');
}

// Reads the add form or the edit form. Returns null when something needs fixing.
function readTaskForm(form) {
  const titleInput = form.elements.title;
  const dateInput = form.elements.dueDate;
  const title = titleInput.value.trim();
  setFieldError(titleInput, '');
  setFieldError(dateInput, '');
  if (!title) {
    setFieldError(titleInput, 'Enter a task name first.');
    titleInput.focus();
    return null;
  }
  if (dateInput.validity.badInput || (dateInput.value && !isValidDate(dateInput.value))) {
    setFieldError(dateInput, 'Enter a complete date, or clear it.');
    dateInput.focus();
    return null;
  }
  return {
    title,
    priority: form.elements.priority.value,
    category: form.elements.category.value,
    dueDate: dateInput.value
  };
}

function resetAddForm() {
  get('#add-form').reset();
  get('#new-priority').value = 'Medium';
  get('#new-category').value = 'Personal';
}

function openEditDialog(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  const form = get('#edit-form');
  editingId = id;
  ['title', 'priority', 'category', 'dueDate'].forEach(name => {
    form.elements[name].value = task[name];
  });
  setFieldError(form.elements.title, '');
  setFieldError(form.elements.dueDate, '');
  get('#edit-dialog').showModal();
  form.elements.title.focus();
}

function openClearDialog() {
  const completed = tasks.filter(task => task.completed).length;
  get('#clear-text').textContent =
    countText(completed, 'completed task') + ' will be removed from every category. Pending tasks stay.';
  get('#clear-dialog').showModal();
}

function createCategoryButtons() {
  ['', ...CATEGORIES].forEach(name => {
    const button = createElement('button');
    button.type = 'button';
    button.dataset.category = name;
    button.append(createElement('span', '', name || 'All categories'), createElement('span', 'count'));
    button.addEventListener('click', () => {
      currentCategory = name;
      render();
    });
    get('#category-list').append(button);
  });
}

function setUpEvents() {
  get('#add-form').addEventListener('submit', event => {
    event.preventDefault();             // also runs when Enter is pressed
    const details = readTaskForm(event.target);
    if (!details) return;
    addTask(details);
    resetAddForm();
    get('#new-title').focus();
  });

  get('#edit-form').addEventListener('submit', event => {
    event.preventDefault();
    const details = readTaskForm(event.target);
    if (!details) return;
    get('#edit-dialog').close();
    editTask(editingId, details);
  });

  // Remove the error message as soon as the user starts typing.
  document.querySelectorAll('input[name="title"], input[name="dueDate"]').forEach(input => {
    input.addEventListener('input', () => setFieldError(input, ''));
  });

  // One listener on the list handles the buttons of every card.
  get('#task-list').addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const id = control.closest('.task').dataset.id;
    if (control.dataset.action === 'toggle') toggleTask(id);
    if (control.dataset.action === 'edit') openEditDialog(id);
    if (control.dataset.action === 'delete') deleteTask(id);
  });

  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => {
      currentView = button.dataset.view;
      render();
    });
  });
  get('#category-filter').addEventListener('change', event => {
    currentCategory = event.target.value;
    render();
  });
  get('#search').addEventListener('input', event => {
    searchText = event.target.value;
    render();
  });
  get('#sort').addEventListener('change', event => {
    sortBy = event.target.value;
    render();
  });

  get('#theme-button').addEventListener('click', toggleTheme);
  get('#edit-cancel').addEventListener('click', () => get('#edit-dialog').close());
  get('#clear-completed').addEventListener('click', openClearDialog);
  get('#clear-cancel').addEventListener('click', () => get('#clear-dialog').close());
  get('#clear-confirm').addEventListener('click', () => {
    get('#clear-dialog').close();
    clearCompleted();
    get('#task-heading').focus({ preventScroll: true });
  });

  // Press / to jump to the new task box.
  document.addEventListener('keydown', event => {
    const isTyping = event.target.matches('input:not([type="checkbox"]), select');
    if (event.key !== '/' || event.ctrlKey || event.metaKey || isTyping || get('dialog[open]')) return;
    event.preventDefault();
    get('#new-title').focus();
  });

  // Keep the list correct if Daymark is open in another tab.
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY) return;
    tasks = [];
    loadTasks();
    render();
  });

  // Refresh "today" and "overdue" when the user comes back, for example the next day.
  window.addEventListener('focus', render);
}

function start() {
  loadTheme();
  document.querySelectorAll('select[name="priority"]').forEach(select => fillSelect(select, PRIORITIES));
  document.querySelectorAll('select[name="category"]').forEach(select => fillSelect(select, CATEGORIES));
  get('#category-filter').append(new Option('All categories', ''));
  fillSelect(get('#category-filter'), CATEGORIES);
  createCategoryButtons();
  resetAddForm();
  setUpEvents();
  loadTasks();
  render();
}

start();
