import { EventEmitter } from '@danielsimonjr/fourjs/core';
import {
  BookOpen,
  ChevronDown,
  CircleCheck,
  CircleAlert,
  ExternalLink,
  File,
  FileText,
  FolderOpen,
  Play,
  Plus,
  Redo2,
  Save,
  Settings,
  Square,
  Undo2,
  X,
} from 'lucide';
import { action, dialog, el, explain, field, getControl, icon, modal } from './controls.mjs';
import { WorksheetView } from './worksheet.mjs';
import { blank, Sheet, starter } from './model.mjs';
import { mountTools } from './library.mjs';

const host = window.workbench;
const commands = new EventEmitter<{ command: string }>();
const icons = {
  BookOpen,
  ChevronDown,
  ExternalLink,
  File,
  FolderOpen,
  Play,
  Plus,
  Redo2,
  Save,
  Settings,
  Square,
  Undo2,
  X,
};
for (const button of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  button.prepend(icon(icons[button.dataset.icon as keyof typeof icons]));
  if (!button.hasAttribute('aria-label') && button.querySelector('span'))
    button.setAttribute('aria-label', button.title);
}
const precision = getControl<HTMLSelectElement>('precision');
for (const digits of [5, 8, 12, 0])
  precision.add(
    new Option(digits ? digits + ' significant digits' : 'Full precision', String(digits))
  );
const angle = getControl<HTMLSelectElement>('angle');
for (const control of [precision, angle]) {
  const value = localStorage.getItem(control.id);
  if (value && [...control.options].some((option) => option.value === value)) control.value = value;
  control.onchange = () => {
    localStorage.setItem(control.id, control.value);
    view.results();
  };
}
const drawer = getControl('library');
const compact = matchMedia('(max-width:1020px)');
function reveal(show: boolean) {
  drawer.classList.toggle('reveal', show);
  getControl('library-toggle').setAttribute('aria-expanded', String(show || !compact.matches));
  if (show) drawer.querySelector('input')?.focus();
}
compact.onchange = () => reveal(false);
reveal(false);
document.addEventListener('pointerdown', (event) => {
  if (event.target instanceof Element && !event.target.closest('#library,#library-toggle'))
    reveal(false);
});

let current = new Sheet(starter(), 'Getting started');
current.selected = 'sum';
const sheets = [current];
const saving = new Set<Sheet>();
let view: WorksheetView;
let serial = 0;

function message(text: string, error = false) {
  const state = getControl('state');
  state.replaceChildren(icon(error ? CircleAlert : CircleCheck), text);
  state.classList.toggle('error', error);
  state.title = text;
}

function update() {
  const { cells, metadata } = current.workbook;
  const title = metadata.title || current.name;
  getControl('selection').textContent = current.selected
    ? 'Active cell  ·  ' + current.selected
    : 'No selection';
  getControl('title').textContent = title;
  document.title = title + (current.dirty ? ' • ' : ' — ') + 'MathTS Workbench';
  getControl('count').textContent = cells.length + (cells.length === 1 ? ' cell' : ' cells');
  getControl<HTMLButtonElement>('undo').disabled = !current.canUndo;
  getControl<HTMLButtonElement>('redo').disabled = !current.canRedo;
  getControl<HTMLButtonElement>('run-all').disabled = !!current.running || cells.length === 0;
  getControl('run-cell').hidden = !!current.running;
  getControl<HTMLButtonElement>('run-cell').disabled = !current.selected;
  getControl('stop').hidden = !current.running;
  const labels = getControl('tabs').querySelectorAll('.tab span');
  let changes = 0;
  sheets.forEach((sheet, i) => {
    const dirty = sheet.dirty;
    if (dirty) changes++;
    labels[i].textContent = sheet.name + (dirty ? ' •' : '') + (sheet.running ? ' …' : '');
  });
  host.dirty(changes);
}

function renderTabs() {
  const tabs = getControl('tabs');
  tabs.replaceChildren();
  for (const s of sheets) {
    const tab = el('div', '', 'tab' + (s === current ? ' current' : ''));
    const activate = action(s.name, () => show(s, true), '', FileText);
    activate.append(el('span'));
    if (s === current) activate.setAttribute('aria-current', 'page');
    tab.append(
      activate,
      action('Close ' + s.name, () => closeTab(s), 'close', X)
    );
    tabs.append(tab);
  }
  const add = action('New tab', create, '', Plus);
  add.id = 'new-tab';
  tabs.append(add);
  tabs.querySelector('.current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function show(sheet: Sheet, focus = false) {
  current = sheet;
  renderTabs();
  view = new WorksheetView(sheet, update);
  view.draw(focus);
  message(
    sheet.running
      ? 'Running…'
      : sheet.isArchive
        ? 'MDZ · Stored values may be stale'
        : sheet.results.size
          ? 'Ready · Stored results'
          : 'Ready'
  );
}

function create() {
  const sheet = new Sheet(blank(), 'Untitled ' + ++serial);
  sheets.push(sheet);
  show(sheet, true);
}

async function save(sheet: Sheet, saveAs = false, format?: 'mdz' | 'mtsw') {
  if (saving.has(sheet)) return false;
  saving.add(sheet);
  try {
    const workbook = sheet.snapshot();
    const file = await host.save({
      workbook,
      cellChanges: sheet.cellChanges,
      name: sheet.name,
      token: sheet.token,
      saveAs,
      format,
    });
    if (!file) return false;
    if (!sheets.includes(sheet)) {
      await host.release(file.token);
      return false;
    }
    sheet.saved(file.token, file.name, workbook);
    if (sheet === current) view.results();
    renderTabs();
    update();
    message('Saved ' + file.name);
    return !sheet.dirty;
  } finally {
    saving.delete(sheet);
  }
}

function stop(sheet: Sheet) {
  const id = sheet.running;
  if (!id) return;
  sheet.stop();
  update();
  message('Stopped');
  void host.cancel(id).catch(report);
}

function closeTab(sheet: Sheet) {
  if (saving.has(sheet)) {
    message('Wait for the save to finish');
    return;
  }
  function discard() {
    const index = sheets.indexOf(sheet);
    if (index < 0) return;
    if (sheet.running) stop(sheet);
    if (sheet.token) void host.release(sheet.token).catch(report);
    sheets.splice(index, 1);
    if (!sheets.length) create();
    else show(current === sheet ? sheets[Math.min(index, sheets.length - 1)] : current);
  }
  if (!sheet.dirty) return discard();
  const buttons = el('div', '', 'pair-tools');
  buttons.append(
    action('Cancel', () => modal.close()),
    action(
      'Discard',
      () => {
        modal.close();
        discard();
      },
      'danger'
    ),
    action(
      'Save',
      async () => {
        modal.close();
        try {
          if (await save(sheet)) discard();
        } catch (error) {
          report(error);
        }
      },
      'primary'
    )
  );
  dialog('Save changes?', [
    el('p', 'Closing ' + sheet.name + ' will discard unsaved changes.'),
    buttons,
  ]);
}

async function run(sheet: Sheet, only?: string) {
  if (sheet.running || !sheet.workbook.cells.length) return;
  const id = crypto.randomUUID();
  const request = sheet.start(id, only);
  update();
  message('Running ' + (only ?? 'all cells') + '…');
  try {
    const reply = await host.run(request);
    if (sheet.running !== id) return;
    const applied = sheet.finish(id, reply);
    if (current !== sheet) return;
    view.results();
    if (!applied) message('Edited during run · Run again for current results');
    else if (!reply.ok) message('Check failed tests and cell errors', true);
    else
      message(
        'Completed · ' + reply.cells.length + (reply.cells.length === 1 ? ' cell' : ' cells')
      );
  } catch (error) {
    if (!sheet.stop(id)) return;
    if (current === sheet) {
      if (explain(error).includes('Run cancelled')) message('Run cancelled');
      else report(error);
    }
  } finally {
    update();
  }
}

function settings() {
  const digits = precision.cloneNode(true) as HTMLSelectElement;
  const units = angle.cloneNode(true) as HTMLSelectElement;
  digits.removeAttribute('id');
  units.removeAttribute('id');
  units.value = angle.value;
  digits.value = precision.value;
  dialog(
    'Settings',
    [
      field('Result precision', digits),
      field('Keypad angles', units),
      el(
        'p',
        'Precision changes the display only. The keypad inserts explicit angle units. Existing expressions keep their units.'
      ),
      el(
        'p',
        'Use Ctrl or ⌘ with Enter to run a cell. Add Shift to run all. Escape stops a calculation. Use Ctrl or ⌘ with Shift and S to save a copy.'
      ),
    ],
    () => {
      precision.value = digits.value;
      angle.value = units.value;
      for (const control of [precision, angle]) control.dispatchEvent(new Event('change'));
    }
  );
}

function report(error: unknown) {
  const reason = explain(error);
  message(reason, true);
  if (!modal.open)
    dialog('Could not finish', [
      el('p', reason, 'error'),
      action('Close', () => modal.close(), 'outline'),
    ]);
}

async function command(id: string) {
  switch (id) {
    case 'new':
      return create();
    case 'open': {
      const file = await host.open();
      if (!file) return;
      const next = new Sheet(file.workbook, file.name, file.token);
      sheets.push(next);
      return show(next);
    }
    case 'save':
    case 'save-as':
      return save(current, id === 'save-as');
    case 'save-mdz':
    case 'save-mtsw':
      return save(current, true, id === 'save-mdz' ? 'mdz' : 'mtsw');
    case 'save-options':
      return dialog('Save options', [
        action(
          'Save as YAML (.mtsw)…',
          () => {
            modal.close();
            commands.emit('command', 'save-mtsw');
          },
          'choice'
        ),
        action(
          'Save as MDZ (.mdz)…',
          () => {
            modal.close();
            commands.emit('command', 'save-mdz');
          },
          'choice'
        ),
      ]);
    case 'export': {
      const snapshot = current.snapshot();
      message('Exporting…');
      return message(
        (await host.exportHtml(snapshot, current.token)) ? 'Exported HTML' : 'Export cancelled'
      );
    }
    case 'close':
      return closeTab(current);
    case 'run-all':
      return run(current);
    case 'run-cell':
      if (current.selected) return run(current, current.selected);
      return;
    case 'stop':
      return stop(current);
    case 'undo':
    case 'redo':
      current[id]();
      return view.draw(true);
    case 'settings':
      return settings();
    case 'add':
      return view.add();
    case 'library-toggle':
      return reveal(!drawer.classList.contains('reveal'));
    case 'title': {
      const name = el('input');
      name.value = current.workbook.metadata.title ?? current.name;
      dialog('Rename workbook', [field('Title', name)], () => {
        current.rename(name.value.trim());
        update();
      });
      name.select();
    }
  }
}

commands.on('command', (id) => {
  void command(id).catch(report);
});
for (const button of document.querySelectorAll<HTMLButtonElement>(
  '#commands button,#toolbar button'
)) {
  button.onclick = () => commands.emit('command', button.id);
}
window.addEventListener('keydown', (event) => {
  if (modal.open || event.isComposing) return;
  if (event.key === 'Escape') {
    if (drawer.classList.contains('reveal')) {
      reveal(false);
      getControl('library-toggle').focus();
    } else stop(current);
    return;
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (
    (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) &&
    (key === 'z' || key === 'y')
  )
    return;
  const shortcuts: Record<string, string> = {
    n: 'new',
    o: 'open',
    s: event.shiftKey ? 'save-as' : 'save',
    w: 'close',
    z: event.shiftKey ? 'redo' : 'undo',
    y: 'redo',
    enter: event.shiftKey ? 'run-all' : 'run-cell',
  };
  if (!Object.hasOwn(shortcuts, key)) return;
  event.preventDefault();
  commands.emit('command', shortcuts[key]);
});
mountTools(
  { library: drawer, keypad: getControl('keypad'), convert: getControl('convert') },
  {
    insert: (...args) => {
      reveal(false);
      view.insert(...args);
    },
    run: () => commands.emit('command', 'run-cell'),
    degrees: () => angle.value === 'Degrees',
    message: (text) => message(text),
  }
);
show(current);
