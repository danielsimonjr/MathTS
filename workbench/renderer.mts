import { EventEmitter } from '@danielsimonjr/fourjs-core';
import './fourjs-loader.browser.mjs';
import type { BackendDiagnostics, WorkbookBackendPreference } from '@danielsimonjr/mathts-workbook';
import {
  BookOpen,
  ChevronDown,
  CircleCheck,
  CircleAlert,
  ExternalLink,
  File,
  FileText,
  FolderOpen,
  ChartNoAxesCombined,
  PanelRight,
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
import type { SceneExportFormat } from './contract.mjs';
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
import { NavigatorPanel } from './navigator.mjs';
import { blank, displayResult, Sheet, starter } from './model.mjs';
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
  ChartNoAxesCombined,
  PanelRight,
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
let latestBackend: BackendDiagnostics | undefined;

function backendName(backend: WorkbookBackendPreference) {
  return backend === 'webgpu' ? 'WebGPU' : backend.toUpperCase();
}

function backendStatus(backend: WorkbookBackendPreference) {
  if (latestBackend?.requested !== backend)
    return backendName(backend) + ' selected · Availability checked on run';
  return (
    'Using ' +
    backendName(latestBackend.active) +
    ' (' +
    latestBackend.precision +
    ')' +
    (latestBackend.fallbackReason ? ' · ' + latestBackend.fallbackReason : '')
  );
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
// A browser download has no completion signal. Keep the exit warning until the user verifies it.
const pendingDownloads = new WeakSet<Sheet>();
const needsAttention = (sheet: Sheet) => sheet.dirty || pendingDownloads.has(sheet);
let view: WorksheetView;
let serial = 0;
const sourceSheets = new WeakSet<Sheet>();
const inspector = getControl('inspector');
const navigatorToggle = getControl('navigator-toggle');
const floating = matchMedia('(max-width: 1210px)');
const panel = new NavigatorPanel(
  inspector,
  (id) => {
    if (floating.matches) showNavigator(false);
    view.focusCell(id);
  },
  () => {
    showNavigator(false);
    navigatorToggle.focus();
  }
);

function showNavigator(show: boolean) {
  inspector.hidden = !show;
  navigatorToggle.setAttribute('aria-expanded', String(show));
  if (show) {
    reveal(false);
    panel.update(current);
  }
}
showNavigator(!floating.matches);
floating.onchange = () => showNavigator(!floating.matches);
document.addEventListener('focusin', (event) => {
  if (
    floating.matches &&
    !inspector.hidden &&
    event.target instanceof Element &&
    event.target.closest('.sheet')
  )
    showNavigator(false);
});
document.addEventListener('pointerdown', (event) => {
  if (
    floating.matches &&
    event.target instanceof Element &&
    !event.target.closest('#inspector,#navigator-toggle')
  )
    showNavigator(false);
});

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

async function exportScene(format: SceneExportFormat) {
  const sheet = current;
  const title = sheet.workbook.metadata.title || sheet.name;
  const sample = (activeSceneSpec ??= defaultDemoScene());
  const spec = { ...sample, title, camera: sceneViewport?.getCameraState() };
  message(`Exporting ${format.toUpperCase()} scene…`);
  const saved = await host.exportScene(spec, format, title);
  if (sheet === current)
    message(saved ? `Exported ${format.toUpperCase()} scene` : 'Export cancelled');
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

let visualizationRevision = 0;
let graphSignature: string | undefined;
async function refreshVisualizationPane() {
  if (!vizPane || vizDrawer.hidden) return;
  const tab = vizPane.getActiveTab();
  if (tab === 'Graph') {
    const { cells } = current.workbook;
    const statuses = buildGraphStatuses(current);
    // Only rerender when the drawn graph changes. Repeated edits to a stale
    // expression must not start a render for every keystroke.
    const signature = JSON.stringify(
      cells.map(({ id, type, dependsOn }) => [id, type, dependsOn, statuses[id]])
    );
    if (signature === graphSignature) return;
    graphSignature = signature;
    const revision = ++visualizationRevision;
    vizPane.setAvailableExports([]);
    if (!cells.length) {
      vizPane.setBackendBadge('Empty graph');
      vizPane.graphHost.replaceChildren(el('p', 'Add a cell to see its dependencies.', 'viz-meta'));
      return;
    }
    vizPane.setBackendBadge('Rendering…');
    vizPane.graphHost.replaceChildren(el('p', 'Rendering dependency graph…', 'viz-meta'));
    try {
      const reply = await host.renderGraph(cells, statuses, 'svg');
      if (revision !== visualizationRevision) return;
      const meta = el(
        'p',
        `${reply.nodeCount} cell${reply.nodeCount === 1 ? '' : 's'} · ${reply.edgeCount} edge${reply.edgeCount === 1 ? '' : 's'}${reply.cached ? ' · cached' : ''}`,
        'viz-meta'
      );
      const img = el('img');
      img.alt = 'Workbook dependency graph';
      img.src = toDataUrl(reply.data, reply.mime);
      await img.decode();
      if (revision !== visualizationRevision) return;
      vizPane.graphHost.replaceChildren(meta, img);
      vizPane.setBackendBadge(host.browser ? 'Graphviz DOT' : 'SciEngJS DOT');
      vizPane.setAvailableExports(['dot', 'svg']);
    } catch (error) {
      if (revision === visualizationRevision) {
        vizPane.setBackendBadge('Graph unavailable');
        vizPane.graphHost.replaceChildren(el('p', explain(error), 'error'));
      }
    }
    return;
  }

  graphSignature = undefined;
  const revision = ++visualizationRevision;
  if (tab === '3D View') {
    const width = Math.max(360, vizPane.scene3dHost.clientWidth || 560);
    vizPane.setAvailableExports([]);
    try {
      if (sceneViewport) {
        sceneViewport.resize(width, 256);
      } else {
        const spec = (activeSceneSpec ??= defaultDemoScene());
        // A slow backend probe must not replace a newer viewport after a tab switch.
        const staging = el('div');
        const mounted = await mountSceneViewport(staging, spec, { width, height: 256 });
        if (revision !== visualizationRevision) {
          mounted.dispose();
          return;
        }
        vizPane.scene3dHost.replaceChildren(...staging.childNodes);
        sceneViewport = mounted;
      }
      vizPane.setBackendBadge('FourJS ' + sceneViewport.backend.toUpperCase());
      vizPane.setAvailableExports(['svg', 'gltf', 'glb', 'usda']);
    } catch (error) {
      if (revision === visualizationRevision)
        vizPane.scene3dHost.replaceChildren(el('p', explain(error), 'error'));
    }
    return;
  }

  // Output tab: inspect currently selected cell output or equation preview
  vizPane.setAvailableExports([]);
  vizPane.setBackendBadge('Cell output');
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
  let value = r?.output ?? 'Not run';
  if (current.stale.has(cell.id)) value = 'Stale · Run again for current results';
  else if (r?.status === 'pass') value = 'Passed';
  else if (r?.status === 'fail') value = r.error ? 'Failed · ' + r.error : 'Failed';
  else if (r?.error) value = 'Error · ' + r.error;
  else if (['markdown', 'equation', 'visualization'].includes(cell.type)) value = cell.content;
  const content = el('pre', value);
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
        void exportWithFormat('dot').catch(report);
      } else if (fmt === 'svg' && vizPane?.getActiveTab() === 'Graph') {
        const sheet = current;
        message('Exporting SVG graph…');
        void host
          .exportFormat(current.snapshot(), 'graph-svg', current.token, buildGraphStatuses(current))
          .then((ok) => {
            if (current === sheet) message(ok ? 'Exported SVG graph' : 'Export cancelled');
          })
          .catch(report);
      } else if (vizPane?.getActiveTab() === '3D View') {
        void exportScene(fmt).catch(report);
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
    visualizationRevision++;
    graphSignature = undefined;
    sceneViewport?.dispose();
    sceneViewport = null;
  }
}

let runSnapshot: Sheet['workbook'] | undefined;
function message(text: string, error = false) {
  runSnapshot = undefined;
  const state = getControl('state');
  state.replaceChildren(icon(error ? CircleAlert : CircleCheck), text);
  state.classList.toggle('error', error);
  state.title = text;
}

const runAllButton = getControl<HTMLButtonElement>('run-all');
const runCellButton = getControl<HTMLButtonElement>('run-cell');
const stopButton = getControl<HTMLButtonElement>('stop');
let resumeRunButton = runCellButton;

function update() {
  const { cells, metadata } = current.workbook;
  if (runSnapshot && runSnapshot !== current.workbook) {
    message(current.stale.size ? 'Edited · Run again for current results' : 'Ready');
  }
  if (!inspector.hidden) panel.update(current);
  const title = metadata.title || current.name;
  getControl('selection').textContent = current.selected
    ? 'Active cell  ·  ' + current.selected
    : 'No selection';
  getControl('title').textContent = title;
  document.title = title + (needsAttention(current) ? ' • ' : ' — ') + 'MathTS Workbench';
  getControl('count').textContent = cells.length + (cells.length === 1 ? ' cell' : ' cells');
  getControl<HTMLButtonElement>('undo').disabled = !current.canUndo;
  getControl<HTMLButtonElement>('redo').disabled = !current.canRedo;
  // Hiding or disabling a focused Run button would drop keyboard focus onto the body.
  const focused = document.activeElement;
  runAllButton.disabled = !!current.running || cells.length === 0;
  runCellButton.hidden = !!current.running;
  runCellButton.disabled = !current.selected;
  stopButton.hidden = !current.running;
  if (current.running && (focused === runCellButton || focused === runAllButton)) {
    resumeRunButton = focused === runAllButton ? runAllButton : runCellButton;
    stopButton.focus();
  } else if (!current.running && focused === stopButton) {
    resumeRunButton.focus();
  }
  const labels = getControl('tabs').querySelectorAll('.tab span');
  let changes = 0;
  sheets.forEach((sheet, i) => {
    const dirty = needsAttention(sheet);
    if (dirty) changes++;
    labels[i].textContent = sheet.name + (dirty ? ' •' : '') + (sheet.running ? ' …' : '');
  });
  host.dirty(changes);
  if (!vizDrawer.hidden && vizPane?.getActiveTab() !== '3D View') void refreshVisualizationPane();
}

const tabOwners = new WeakMap<Element, Sheet>();

function renderTabs(keepFocus = true) {
  const tabs = getControl('tabs');
  // Follow the focused control at redraw time. A save can rename a sheet, and
  // the user may have moved to a different button or editor while it ran.
  const focused = keepFocus ? document.activeElement : null;
  const owner = focused && tabOwners.get(focused);
  let restore: HTMLButtonElement | undefined;
  tabs.replaceChildren();
  for (const s of sheets) {
    const tab = el('div', '', 'tab' + (s === current ? ' current' : ''));
    const activate = action(s.name, () => show(s, true), '', FileText);
    const close = action('Close ' + s.name, () => closeTab(s), 'close', X);
    tabOwners.set(activate, s);
    tabOwners.set(close, s);
    if (owner === s) restore = focused?.classList.contains('close') ? close : activate;
    activate.append(el('span'));
    if (s === current) activate.setAttribute('aria-current', 'page');
    tab.append(activate, close);
    tabs.append(tab);
  }
  const add = action('New tab', create, '', Plus);
  add.id = 'new-tab';
  tabs.append(add);
  tabs.querySelector('.current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  // If the focused tab was just closed, return to the current workbook.
  if (owner) (restore ?? tabs.querySelector<HTMLButtonElement>('[aria-current]'))?.focus();
  else if (focused?.id === 'new-tab') add.focus();
}

function show(sheet: Sheet, focus = false) {
  if (view) {
    if (view.inSource) sourceSheets.add(current);
    else sourceSheets.delete(current);
    view.dispose();
  }
  current = sheet;
  renderTabs(false);
  view = new WorksheetView(
    sheet,
    update,
    (id) => commands.emit('command', id),
    () => showTiming,
    sourceSheets.has(sheet)
  );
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
    if (!file) {
      if (sheet === current) message('Save cancelled');
      return false;
    }
    if (!sheets.includes(sheet)) {
      await host.release(file.token);
      return false;
    }
    sheet.saved(file.token, file.name, workbook);
    if (file.downloaded) pendingDownloads.add(sheet);
    else pendingDownloads.delete(sheet);
    if (sheet === current) view.results();
    renderTabs();
    update();
    const dirty = sheet.dirty;
    if (sheet === current)
      message(
        (file.downloaded ? 'Download requested · ' : 'Saved ') +
          file.name +
          (dirty ? ' · Newer edits unsaved' : '')
      );
    return !dirty && !file.downloaded;
  } finally {
    saving.delete(sheet);
  }
}

async function exportWithFormat(format: ExportFormat) {
  const sheet = current;
  const snapshot = sheet.snapshot();
  message(`Exporting ${format.toUpperCase()}…`);
  const exported = await host.exportFormat(snapshot, format, sheet.token);
  if (sheet === current)
    message(
      !exported
        ? 'Export cancelled'
        : host.browser && format === 'pdf'
          ? 'Print requested'
          : `Exported ${format.toUpperCase()}`
    );
}

function openExportOptions() {
  const pickerHost = el('div', '', 'export-picker');
  const formats = host.browser
    ? CANONICAL_EXPORT_FORMATS.map((option) =>
        option.id === 'pdf'
          ? {
              ...option,
              label: 'Print / Save as PDF',
              description: 'Choose Save as PDF in the print dialog if available.',
            }
          : option
      )
    : CANONICAL_EXPORT_FORMATS;
  const picker = mountExportPicker(pickerHost, formats, (option) => {
    modal.close();
    picker.dispose();
    if (
      option.id === 'gltf' ||
      option.id === 'glb' ||
      option.id === 'usda' ||
      option.id === 'svg'
    ) {
      void exportScene(option.id).catch(report);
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
    else if (current === sheet) show(sheets[Math.min(index, sheets.length - 1)], true);
    else {
      renderTabs();
      update();
    }
  }
  if (!sheet.dirty) {
    if (!pendingDownloads.has(sheet)) return discard();
    return dialog('Check your download', [
      el(
        'p',
        'Make sure ' +
          sheet.name +
          ' is in your downloads. If the copy is missing, keep editing and save again.'
      ),
      action('Keep editing', () => modal.close(), 'outline'),
      action(
        'I have the copy · Close workbook',
        () => {
          modal.close();
          if (!sheet.dirty) discard();
          else closeTab(sheet);
        },
        'primary'
      ),
    ]);
  }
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
          else if (pendingDownloads.has(sheet) && !sheet.dirty && !modal.open) closeTab(sheet);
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
    sessionKey: sheet.token ?? sheet.draftId,
  };
  update();
  message('Running ' + (only ?? 'all cells') + '…');
  try {
    const reply = await host.run(request);
    if (sheet.running !== id) return;
    const applied = sheet.finish(id, reply);
    if (current !== sheet) return;
    if (applied && reply.backend?.requested === activeBackend) latestBackend = reply.backend;
    view.results();
    if (!applied) message('Edited during run · Run again for current results');
    else if (!reply.ok) message('Check failed tests and cell errors', true);
    else {
      // Announce only the result the user requested, after an accepted run.
      // Opening an archive or redrawing a sheet must never read stored values aloud.
      let completed =
        'Completed · ' + reply.cells.length + (reply.cells.length === 1 ? ' cell' : ' cells');
      const selected = reply.cells.find((cell) => cell.id === (only ?? sheet.selected));
      const answer =
        selected?.status === 'pass'
          ? 'Passed'
          : selected && displayResult(selected, Number(precision.value));
      if (
        selected &&
        answer &&
        !['markdown', 'equation', 'visualization'].includes(selected.type)
      ) {
        const preview = answer.length > 120 ? answer.slice(0, 120) + '…' : answer;
        completed += ' · ' + selected.id + ' = ' + preview;
      }
      if (reply.backend?.fallbackReason) completed += ' · ' + reply.backend.fallbackReason;
      message(completed);
    }
    if (applied) runSnapshot = sheet.workbook;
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
    { backend: activeBackend, showTiming, diagnostics: backendStatus(activeBackend) },
    (next) => {
      pendingBackend = next.backend;
      pendingTiming = next.showTiming;
      if (pendingBackend === activeBackend)
        backendHandle.setDiagnostics(backendStatus(activeBackend));
    }
  );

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
    latestBackend = undefined;
    const checking = 'Checking ' + backendName(activeBackend) + ' availability…';
    message(checking);
    void host
      .configureBackend(activeBackend)
      .then((diag) => {
        // A calculation worker may finish while the host is still loading WASM.
        // Its result and any newer status take precedence over this probe.
        if (diag.requested !== activeBackend || latestBackend) return;
        latestBackend = diag;
        if (getControl('state').title === checking) message(backendStatus(activeBackend));
      })
      .catch(report);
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
      return show(next, true);
    }
    case 'import-structured': {
      const file = await host.importStructured();
      if (!file) return;
      const next = new Sheet(file.workbook, file.name);
      sheets.push(next);
      show(next, true);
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
      const sheet = current;
      const snapshot = sheet.snapshot();
      message('Exporting…');
      const saved = await host.exportHtml(snapshot, sheet.token);
      if (sheet === current) message(saved ? 'Exported HTML' : 'Export cancelled');
      return;
    }
    case 'export-options':
      return openExportOptions();
    case 'viz-toggle':
      return toggleVizPane();
    case 'navigator-toggle':
      showNavigator(Boolean(inspector.hidden));
      if (!inspector.hidden) panel.focusSearch();
      return;
    case 'notebook-mode':
    case 'source-mode':
      return view.switchMode(id === 'source-mode');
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
      return view.history(id);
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
// Reserve workbook commands before the editor handles indentation, search and completion.
window.addEventListener(
  'keydown',
  (event) => {
    if (modal.open || event.isComposing || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      if (event.target instanceof Element && event.target.closest('#inspector')) return;
      // Let FourJS dismiss its open popup before interpreting Escape as Stop.
      if (
        event.target instanceof Element &&
        event.target.closest('.code-surface') &&
        Array.from(
          document.querySelectorAll<HTMLElement>('.code-surface [data-four-editor-widget]')
        ).some((widget) => widget.checkVisibility?.() ?? widget.getClientRects().length > 0)
      )
        return;
      if (drawer.classList.contains('reveal')) {
        reveal(false);
        getControl('library-toggle').focus();
      } else if (current.running) stop(current);
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (!event.shiftKey && key === 'p') {
      event.preventDefault();
      event.stopPropagation();
      showNavigator(true);
      panel.focusSearch();
      return;
    }
    if (event.shiftKey && key === 'p') return;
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
      e: view.inSource ? 'notebook-mode' : 'source-mode',
      z: event.shiftKey ? 'redo' : 'undo',
      y: 'redo',
      enter: event.shiftKey ? 'run-all' : 'run-cell',
    };
    if (!Object.hasOwn(shortcuts, key)) return;
    event.preventDefault();
    event.stopPropagation();
    commands.emit('command', shortcuts[key]);
  },
  { capture: true }
);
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
