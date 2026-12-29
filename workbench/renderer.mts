import { EventEmitter } from '@danielsimonjr/fourjs-core';
import './fourjs-loader.browser.mjs';
import type { WorkbookBackendPreference } from '@danielsimonjr/mathts-workbook';
import {
  BookOpen,
  ChevronDown,
  CircleCheck,
  CircleAlert,
  ExternalLink,
  File,
  FileText,
  FolderOpen,
  GitFork,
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
import type { CellGraphStatus } from './diagram.mjs';
import type { ExportFormat } from './export-io.mjs';
import {
  CANONICAL_EXPORT_FORMATS,
  mountBackendControls,
  mountExportPicker,
  mountVisualizationPane,
  type ExecutionBackend,
  type VisualizationPaneHandle,
} from './fourjs-shell.mjs';
import { WorksheetView } from './worksheet.mjs';
import { blank, Sheet, starter } from './model.mjs';
import { mountTools } from './library.mjs';
import { mountSceneViewport, type Scene3DSpec, type SceneViewportHandle } from './scene3d.mjs';

const host = window.workbench;
const commands = new EventEmitter<{ command: string }>();
const icons = {
  BookOpen,
  ChevronDown,
  ExternalLink,
  File,
  FolderOpen,
  GitFork,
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

let activeBackend: WorkbookBackendPreference = (() => {
  const saved = localStorage.getItem('backend');
  return saved === 'wasm' || saved === 'webgpu' ? saved : 'js';
})();
let showTiming = localStorage.getItem('showTiming') === '1';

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

// Docked FourJS-UI Visualization & Dependency Graph Pane (mounted lazily on first toggle).
const vizDrawer = getControl('viz-drawer');
let vizPane: VisualizationPaneHandle | null = null;
let sceneViewport: SceneViewportHandle | null = null;
let activeSceneSpec: Scene3DSpec | null = null;

function defaultDemoScene(): Scene3DSpec {
  const n = 25;
  const x = Array.from({ length: n }, (_, i) => -3 + (6 * i) / (n - 1));
  const y = Array.from({ length: n }, (_, i) => -3 + (6 * i) / (n - 1));
  const z = y.map((yv) =>
    x.map((xv) => {
      const r = Math.hypot(xv, yv);
      return r < 1e-6 ? 1 : Math.sin(r * 2) / (r * 1.4);
    })
  );
  return {
    kind: 'surface',
    title: current.workbook.metadata.title || current.name,
    x,
    y,
    z,
    colormap: 'viridis',
    axes: true,
    grid: true,
  };
}

function buildGraphStatuses(sheet: Sheet): Record<string, CellGraphStatus> {
  const statuses: Record<string, CellGraphStatus> = {};
  for (const cell of sheet.workbook.cells) {
    if (sheet.stale.has(cell.id)) {
      statuses[cell.id] = 'stale';
      continue;
    }
    const r = sheet.results.get(cell.id);
    if (!r) {
      statuses[cell.id] = 'idle';
    } else if (r.status === 'error') {
      statuses[cell.id] = 'error';
    } else if (r.status === 'pass') {
      statuses[cell.id] = 'pass';
    } else if (r.status === 'fail') {
      statuses[cell.id] = 'fail';
    } else {
      statuses[cell.id] = 'ok';
    }
  }
  return statuses;
}

function toDataUrl(data: string, mime: string): string {
  if (data.startsWith('data:')) return data;
  if (mime === 'image/svg+xml') {
    const bytes = new TextEncoder().encode(data);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return 'data:image/svg+xml;base64,' + btoa(binary);
  }
  return data;
}

async function refreshVisualizationPane() {
  if (!vizPane || vizDrawer.hidden) return;
  const tab = vizPane.getActiveTab();
  if (tab === 'Graph') {
    vizPane.setAvailableExports(['dot', 'svg']);
    vizPane.graphHost.replaceChildren(
      el('p', 'Rendering dependency graph via SciEngJS…', 'viz-meta')
    );
    try {
      const reply = await host.renderGraph(
        current.workbook.cells,
        buildGraphStatuses(current),
        'svg'
      );
      if (vizDrawer.hidden || vizPane.getActiveTab() !== 'Graph') return;
      const meta = el(
        'p',
        `${reply.nodeCount} cells · ${reply.edgeCount} edges${reply.cached ? ' · cached' : ''}`,
        'viz-meta'
      );
      const img = el('img');
      img.alt = 'Workbook dependency graph';
      img.src = toDataUrl(reply.data, reply.mime);
      vizPane.graphHost.replaceChildren(meta, img);
      vizPane.setBackendBadge('SciEngJS DOT');
    } catch (error) {
      vizPane.graphHost.replaceChildren(el('p', explain(error), 'error'));
    }
    return;
  }

  if (tab === '3D View') {
    vizPane.setAvailableExports(['svg', 'gltf', 'glb', 'usda']);
    const spec = activeSceneSpec ?? defaultDemoScene();
    activeSceneSpec = spec;
    sceneViewport?.dispose();
    sceneViewport = null;
    try {
      const mounted = await mountSceneViewport(vizPane.scene3dHost, spec, {
        width: Math.max(360, vizPane.scene3dHost.clientWidth || 560),
        height: 256,
      });
      if (vizDrawer.hidden || vizPane.getActiveTab() !== '3D View') {
        mounted.dispose();
        return;
      }
      sceneViewport = mounted;
      vizPane.setBackendBadge('FourJS ' + mounted.backend.toUpperCase());
    } catch (error) {
      vizPane.scene3dHost.replaceChildren(el('p', explain(error), 'error'));
    }
    return;
  }

  // Output tab: inspect currently selected cell output or equation preview
  vizPane.setAvailableExports(['svg', 'dot']);
  const cell = current.workbook.cells.find((c) => c.id === current.selected);
  if (!cell) {
    vizPane.outputHost.replaceChildren(el('p', 'Select a cell to inspect its output.', 'viz-meta'));
    return;
  }
  const r = current.results.get(cell.id);
  const timing = r?.durationMs !== undefined ? ` · ${r.durationMs.toFixed(2)} ms` : '';
  const summary = el(
    'p',
    `${cell.id} (${cell.type})${r?.backend ? ' · ' + r.backend : ''}${timing}`,
    'viz-meta'
  );
  const content = el('pre', r?.error ?? r?.output ?? cell.content ?? '—');
  vizPane.outputHost.replaceChildren(summary, content);
}

function ensureVizPane() {
  if (vizPane) return vizPane;
  vizPane = mountVisualizationPane(vizDrawer, {
    initialTab: 'Graph',
    initialBackendBadge: 'SciEngJS',
    onTabChange() {
      void refreshVisualizationPane();
    },
    onExport(fmt) {
      if (fmt === 'dot') {
        void exportWithFormat('dot');
      } else {
        const spec = activeSceneSpec ?? defaultDemoScene();
        activeSceneSpec = spec;
        void host
          .exportScene(spec, fmt, current.workbook.metadata.title || current.name)
          .then((ok) => message(ok ? `Exported ${fmt.toUpperCase()} scene` : 'Export cancelled'))
          .catch(report);
      }
    },
  });
  return vizPane;
}

function toggleVizPane(tab?: 'Output' | 'Graph' | '3D View') {
  const show = tab ? true : vizDrawer.hidden;
  vizDrawer.hidden = !show;
  getControl('viz-toggle').setAttribute('aria-expanded', String(show));
  if (show) {
    const pane = ensureVizPane();
    if (tab) pane.setActiveTab(tab);
    void refreshVisualizationPane();
  } else {
    sceneViewport?.dispose();
    sceneViewport = null;
  }
}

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
  view = new WorksheetView(sheet, update, () => showTiming);
  view.draw(focus);
  if (!vizDrawer.hidden) void refreshVisualizationPane();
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

async function exportWithFormat(format: ExportFormat) {
  const snapshot = current.snapshot();
  message(`Exporting ${format.toUpperCase()}…`);
  const exported = await host.exportFormat(snapshot, format, current.token);
  message(exported ? `Exported ${format.toUpperCase()}` : 'Export cancelled');
}

function openExportOptions() {
  const pickerHost = el('div', '', 'export-picker');
  const picker = mountExportPicker(pickerHost, CANONICAL_EXPORT_FORMATS, (option) => {
    modal.close();
    picker.dispose();
    if (
      option.id === 'gltf' ||
      option.id === 'glb' ||
      option.id === 'usda' ||
      option.id === 'svg'
    ) {
      const spec = activeSceneSpec ?? defaultDemoScene();
      activeSceneSpec = spec;
      void host
        .exportScene(spec, option.id, current.workbook.metadata.title || current.name)
        .then((ok) => message(ok ? `Exported ${option.id.toUpperCase()}` : 'Export cancelled'))
        .catch(report);
      return;
    }
    const format: ExportFormat = option.id === 'mmd' ? 'mermaid' : option.id;
    void exportWithFormat(format).catch(report);
  });
  const importBtn = action(
    'Import structured JSON / YAML workbook…',
    () => {
      modal.close();
      picker.dispose();
      commands.emit('command', 'import-structured');
    },
    'outline'
  );
  dialog('Export & I/O formats', [pickerHost, importBtn]);
  modal.addEventListener('close', () => picker.dispose(), { once: true });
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
  const request = {
    ...sheet.start(id, only),
    backend: activeBackend,
    incremental: true,
    sessionKey: sheet.token ?? sheet.name,
  };
  update();
  message('Running ' + (only ?? 'all cells') + '…');
  try {
    const reply = await host.run(request);
    if (sheet.running !== id) return;
    const applied = sheet.finish(id, reply);
    if (current !== sheet) return;
    view.results();
    if (!vizDrawer.hidden) void refreshVisualizationPane();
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

  const backendHost = el('div', '', 'backend-controls');
  let pendingBackend: ExecutionBackend = activeBackend;
  let pendingTiming = showTiming;
  const backendHandle = mountBackendControls(
    backendHost,
    { backend: activeBackend, showTiming },
    (next) => {
      pendingBackend = next.backend;
      pendingTiming = next.showTiming;
    }
  );
  void host
    .backendDiagnostics()
    .then((diag) => {
      backendHandle.setDiagnostics(
        `Active: ${diag.active.toUpperCase()} (${diag.precision})${diag.fallbackReason ? ' · ' + diag.fallbackReason : ''}`
      );
    })
    .catch(() => {});

  const parts: HTMLElement[] = [
    field('Result precision', digits),
    field('Keypad angles', units),
    field('Execution backend & timing (§15.2)', backendHost),
    el(
      'p',
      'Precision changes the display only. The keypad inserts explicit angle units. Existing expressions keep their units.'
    ),
    el(
      'p',
      'Use Ctrl or ⌘ with Enter to run a cell. Add Shift to run all. Escape stops a calculation. Use Ctrl or ⌘ with Shift and S to save a copy.'
    ),
  ];

  if (current.isArchive) {
    parts.push(
      el('p', 'To upgrade to version 2.0, first save a YAML (.mtsw) copy of this MDZ workbook.')
    );
  } else if (!current.isV2) {
    parts.push(
      action(
        'Upgrade workbook to .mtsw v2.0 (enables tensor, import, export cells)',
        () => {
          current.upgradeToV2();
          modal.close();
          view.draw();
          message('Upgraded workbook to .mtsw v2.0');
        },
        'outline'
      )
    );
  }

  dialog('Settings', parts, () => {
    precision.value = digits.value;
    angle.value = units.value;
    activeBackend = pendingBackend;
    showTiming = pendingTiming;
    localStorage.setItem('backend', activeBackend);
    localStorage.setItem('showTiming', showTiming ? '1' : '0');
    void host.configureBackend(activeBackend).catch(report);
    for (const control of [precision, angle]) control.dispatchEvent(new Event('change'));
  });
  modal.addEventListener('close', () => backendHandle.dispose(), { once: true });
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
    case 'import-structured': {
      const file = await host.importStructured();
      if (!file) return;
      const next = new Sheet(file.workbook, file.name);
      sheets.push(next);
      show(next);
      return message('Imported ' + file.name);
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
        current.isV2
          ? el('p', 'MDZ supports version 1.0. Save this version 2.0 workbook as YAML.')
          : action(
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
    case 'export-options':
      return openExportOptions();
    case 'viz-toggle':
      return toggleVizPane();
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
