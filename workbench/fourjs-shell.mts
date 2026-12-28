/**
 * Expanded FourJS-UI Retained Shell Widgets (§11.2 & §11.4).
 *
 * Projects retained @danielsimonjr/fourjs/ui widget trees into the sandboxed
 * Electron DOM via @danielsimonjr/fourjs-ui's mountUI(..., { styles: false, auto: false })
 * so workbench.css controls all visual styling and native <textarea> cell editors
 * remain completely untouched.
 */
import { Button, Label, OptionGroup, Panel, Toggle } from '@danielsimonjr/fourjs/ui';
import { mountUI, type BrowserElement, type BrowserView } from '@danielsimonjr/fourjs-ui';

// ---------------------------------------------------------------------------
// 1. Tabbed Output & Visualization Pane (Output | Graph | 3D View)
// ---------------------------------------------------------------------------

export type VisualizationTab = 'Output' | 'Graph' | '3D View';

export type VisualizationExportFormat = 'svg' | 'gltf' | 'glb' | 'usda' | 'dot';

export interface VisualizationPaneCallbacks {
  readonly onTabChange?: (tab: VisualizationTab) => void;
  readonly onExport?: (format: VisualizationExportFormat) => void;
  readonly initialTab?: VisualizationTab;
  readonly initialBackendBadge?: string;
  readonly enabledExports?: readonly VisualizationExportFormat[];
}

export interface VisualizationPaneHandle {
  readonly root: HTMLElement;
  readonly outputHost: HTMLElement;
  readonly graphHost: HTMLElement;
  readonly scene3dHost: HTMLElement;
  getActiveTab(): VisualizationTab;
  setActiveTab(tab: VisualizationTab): void;
  setBackendBadge(text: string): void;
  setExportEnabled(format: VisualizationExportFormat, enabled: boolean): void;
  setAvailableExports(formats: readonly VisualizationExportFormat[]): void;
  update(): void;
  dispose(): void;
}

const VISUALIZATION_TABS: readonly VisualizationTab[] = ['Output', 'Graph', '3D View'];

const VISUALIZATION_EXPORT_ITEMS: readonly {
  readonly format: VisualizationExportFormat;
  readonly label: string;
  readonly title: string;
}[] = [
  { format: 'svg', label: '.svg', title: 'Export vector SVG' },
  { format: 'gltf', label: '.gltf', title: 'Export diffable glTF 2.0 JSON' },
  { format: 'glb', label: '.glb', title: 'Export compact binary GLB' },
  { format: 'usda', label: '.usda', title: 'Export OpenUSD ASCII' },
  { format: 'dot', label: '.dot', title: 'Export Graphviz DOT' },
];

/**
 * Mount the tabbed Output & Visualization Pane using FourJS OptionGroup, Panel,
 * Button, and Label widgets projected with styles: false, auto: false.
 */
export function mountVisualizationPane(
  host: HTMLElement,
  callbacks: VisualizationPaneCallbacks = {}
): VisualizationPaneHandle {
  const doc = host.ownerDocument;
  let activeTab: VisualizationTab = callbacks.initialTab ?? 'Output';

  const container = doc.createElement('section');
  container.className = 'viz-pane';
  container.setAttribute('aria-label', 'Output and visualization pane');

  const header = doc.createElement('div');
  header.className = 'viz-header';
  const tabsMount = doc.createElement('div');
  tabsMount.className = 'viz-tabs';
  const toolbarMount = doc.createElement('div');
  toolbarMount.className = 'viz-toolbar';
  header.append(tabsMount, toolbarMount);

  const body = doc.createElement('div');
  body.className = 'viz-body';

  const makePanelHost = (tab: VisualizationTab, id: string, cls: string): HTMLElement => {
    const el = doc.createElement('div');
    el.id = id;
    el.className = `viz-tabpanel ${cls}`;
    el.setAttribute('role', 'tabpanel');
    el.setAttribute('aria-labelledby', `viz-tab-${tab.toLowerCase().replace(/\s+/g, '-')}`);
    el.hidden = tab !== activeTab;
    return el;
  };

  const outputHost = makePanelHost('Output', 'viz-panel-output', 'viz-panel-output');
  const graphHost = makePanelHost('Graph', 'viz-panel-graph', 'viz-panel-graph');
  const scene3dHost = makePanelHost('3D View', 'viz-panel-3d', 'viz-panel-3d');
  body.append(outputHost, graphHost, scene3dHost);

  container.append(header, body);
  host.replaceChildren(container);

  const panelByTab: Record<VisualizationTab, HTMLElement> = {
    Output: outputHost,
    Graph: graphHost,
    '3D View': scene3dHost,
  };

  function syncTabPanels() {
    for (const tab of VISUALIZATION_TABS) {
      panelByTab[tab].hidden = tab !== activeTab;
    }
  }

  let tabsView: BrowserView | null = null;
  const tabGroup = new OptionGroup({
    role: 'tablist',
    label: 'Visualization views',
    options: VISUALIZATION_TABS,
    selected: activeTab,
    onChange(next) {
      const matched = VISUALIZATION_TABS.find((t) => t === next);
      if (!matched) return;
      activeTab = matched;
      syncTabPanels();
      tabsView?.update();
      callbacks.onTabChange?.(matched);
    },
  });

  tabsView = mountUI(tabGroup, tabsMount, {
    styles: false,
    auto: false,
    decorate(widget, element) {
      if (widget.role !== 'tab') return;
      const slug = (widget.label ?? '').toLowerCase().replace(/\s+/g, '-');
      element.setAttribute('id', `viz-tab-${slug}`);
      const targetId =
        widget.label === 'Output'
          ? outputHost.id
          : widget.label === 'Graph'
            ? graphHost.id
            : scene3dHost.id;
      element.setAttribute('aria-controls', targetId);
    },
  });

  // Retained export buttons + backend badge
  const toolbarRoot = new Panel({
    role: 'toolbar',
    label: 'Visualization export and backend status',
    layout: { type: 'flex', direction: 'row', gap: 6 },
  });

  const badgeLabel = new Label({
    text: callbacks.initialBackendBadge ?? 'SVG',
    role: 'status',
    label: 'Active render backend',
  });
  toolbarRoot.add(badgeLabel);

  const exportButtons = new Map<VisualizationExportFormat, Button>();
  const initialEnabled = callbacks.enabledExports ? new Set(callbacks.enabledExports) : null;

  for (const item of VISUALIZATION_EXPORT_ITEMS) {
    const button = new Button({
      label: item.label,
      disabled: initialEnabled ? !initialEnabled.has(item.format) : false,
      accessibility: {
        role: 'button',
        label: item.title,
        description: item.title,
      },
    });
    button.on('uiactivate', () => callbacks.onExport?.(item.format));
    exportButtons.set(item.format, button);
    toolbarRoot.add(button);
  }

  const toolbarView = mountUI(toolbarRoot, toolbarMount, {
    styles: false,
    auto: false,
    decorate(widget, element: BrowserElement) {
      if (widget === badgeLabel) {
        element.setAttribute('data-viz-badge', 'true');
        return;
      }
      if (widget instanceof Button) {
        const entry = VISUALIZATION_EXPORT_ITEMS.find((i) => i.title === widget.label);
        if (entry) {
          element.setAttribute('data-export-format', entry.format);
          element.setAttribute('title', entry.title);
          if ('textContent' in element) {
            (element as unknown as HTMLElement).textContent = entry.label;
          }
        }
      }
    },
  });

  const update = () => {
    tabsView?.update();
    toolbarView.update();
  };

  return {
    root: container,
    outputHost,
    graphHost,
    scene3dHost,
    getActiveTab() {
      return activeTab;
    },
    setActiveTab(tab: VisualizationTab) {
      if (tab === activeTab) return;
      tabGroup.selected = tab;
      activeTab = tab;
      syncTabPanels();
      update();
    },
    setBackendBadge(text: string) {
      badgeLabel.text = text;
      toolbarView.update();
    },
    setExportEnabled(format: VisualizationExportFormat, enabled: boolean) {
      const btn = exportButtons.get(format);
      if (!btn) return;
      btn.disabled = !enabled;
      toolbarView.update();
    },
    setAvailableExports(formats: readonly VisualizationExportFormat[]) {
      const allowed = new Set(formats);
      for (const [fmt, btn] of exportButtons) {
        btn.disabled = !allowed.has(fmt);
      }
      toolbarView.update();
    },
    update,
    dispose() {
      tabsView?.dispose();
      toolbarView.dispose();
      tabGroup.dispose();
      for (const btn of exportButtons.values()) btn.dispose();
      badgeLabel.dispose();
      toolbarRoot.dispose();
      container.remove();
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Canonical Multi-Format Export Picker (§10.4 & §14)
// ---------------------------------------------------------------------------

export type ExportFormatId =
  | 'html'
  | 'tex'
  | 'tex-fragment'
  | 'pdf'
  | 'ipynb'
  | 'json'
  | 'lean'
  | 'dot'
  | 'mmd'
  | 'gltf'
  | 'glb'
  | 'usda'
  | 'svg';

export interface ExportFormatOption {
  readonly id: ExportFormatId;
  readonly label: string;
  readonly extension: string;
  readonly mime: string;
  readonly description: string;
  readonly category: 'document' | 'diagram' | 'scene3d';
  readonly disabled?: boolean;
}

export const CANONICAL_EXPORT_FORMATS: readonly ExportFormatOption[] = [
  {
    id: 'html',
    label: 'Static HTML (.html)',
    extension: '.html',
    mime: 'text/html',
    description: 'Offline single-file HTML5 report with native MathML and inline SVG charts',
    category: 'document',
  },
  {
    id: 'tex',
    label: 'LaTeX Document (.tex)',
    extension: '.tex',
    mime: 'application/x-latex',
    description: 'Standalone publication-ready LaTeX document with vector TikZ figures',
    category: 'document',
  },
  {
    id: 'tex-fragment',
    label: 'LaTeX Fragment (.tex)',
    extension: '.tex',
    mime: 'application/x-latex',
    description: 'Embeddable \\input LaTeX fragment without preamble',
    category: 'document',
  },
  {
    id: 'pdf',
    label: 'PDF Document (.pdf)',
    extension: '.pdf',
    mime: 'application/pdf',
    description: 'Compiled PDF via LaTeX/TikZ without headless browser dependencies',
    category: 'document',
  },
  {
    id: 'ipynb',
    label: 'Jupyter Notebook (.ipynb)',
    extension: '.ipynb',
    mime: 'application/x-ipynb+json',
    description: 'nbformat v4 notebook with embedded SVG display outputs',
    category: 'document',
  },
  {
    id: 'json',
    label: 'Execution Report (.json)',
    extension: '.json',
    mime: 'application/json',
    description: 'Structured machine-readable workbook execution report',
    category: 'document',
  },
  {
    id: 'lean',
    label: 'Lean 4 Proof Preview (.lean)',
    extension: '.lean',
    mime: 'text/plain',
    description: 'Static Lean 4 theorem declarations for rational identities',
    category: 'document',
  },
  {
    id: 'dot',
    label: 'Graphviz DOT (.dot)',
    extension: '.dot',
    mime: 'text/vnd.graphviz',
    description: 'Dependency graph and diagram source for Graphviz',
    category: 'diagram',
  },
  {
    id: 'mmd',
    label: 'Mermaid Diagram (.mmd)',
    extension: '.mmd',
    mime: 'text/plain',
    description: 'Mermaid flowchart of workbook cell dependencies',
    category: 'diagram',
  },
  {
    id: 'svg',
    label: 'Vector Graphics (.svg)',
    extension: '.svg',
    mime: 'image/svg+xml',
    description: 'Standalone scalable SVG for 2D charts or projected 3D scenes',
    category: 'diagram',
  },
  {
    id: 'gltf',
    label: 'glTF 2.0 JSON (.gltf)',
    extension: '.gltf',
    mime: 'model/gltf+json',
    description: 'Human-readable, Git-diffable 3D scientific scene with embedded buffer',
    category: 'scene3d',
  },
  {
    id: 'glb',
    label: 'Binary glTF 2.0 (.glb)',
    extension: '.glb',
    mime: 'model/gltf-binary',
    description: 'Compact binary 3D scientific scene for web and report delivery',
    category: 'scene3d',
  },
  {
    id: 'usda',
    label: 'OpenUSD ASCII (.usda)',
    extension: '.usda',
    mime: 'application/vnd.usd',
    description: 'OpenUSD ASCII scene for production rendering and physics pipelines',
    category: 'scene3d',
  },
];

export interface ExportPickerHandle {
  setDisabled(id: ExportFormatId, disabled: boolean): void;
  update(): void;
  dispose(): void;
}

/**
 * Mount a retained FourJS-UI format picker panel for exporting workbooks,
 * diagrams, and 3D scenes.
 */
export function mountExportPicker(
  host: HTMLElement,
  formats: readonly ExportFormatOption[],
  onSelect: (format: ExportFormatOption) => void
): ExportPickerHandle {
  const list = formats.length > 0 ? formats : CANONICAL_EXPORT_FORMATS;
  const root = new Panel({
    role: 'group',
    label: 'Export formats',
    layout: { type: 'flex', direction: 'column', gap: 6 },
  });

  const byId = new Map<ExportFormatId, { option: ExportFormatOption; button: Button }>();
  const byButton = new Map<Button, ExportFormatOption>();

  for (const option of list) {
    const button = new Button({
      label: option.label,
      disabled: !!option.disabled,
      accessibility: {
        role: 'button',
        label: option.label,
        description: option.description,
      },
    });
    button.on('uiactivate', () => onSelect(option));
    root.add(button);
    byId.set(option.id, { option, button });
    byButton.set(button, option);
  }

  const view = mountUI(root, host, {
    styles: false,
    auto: false,
    decorate(widget, element) {
      if (!(widget instanceof Button)) return;
      const option = byButton.get(widget);
      if (!option) return;
      element.setAttribute('data-format', option.id);
      element.setAttribute('data-category', option.category);
      element.setAttribute('data-extension', option.extension);
      element.setAttribute('title', option.description);
    },
  });

  return {
    setDisabled(id: ExportFormatId, disabled: boolean) {
      const record = byId.get(id);
      if (!record) return;
      record.button.disabled = disabled;
      view.update();
    },
    update() {
      view.update();
    },
    dispose() {
      view.dispose();
      for (const { button } of byId.values()) button.dispose();
      root.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Execution Backend & Diagnostics Controls (§15.2)
// ---------------------------------------------------------------------------

export type ExecutionBackend = 'js' | 'wasm' | 'webgpu';

export interface BackendControlState {
  readonly backend: ExecutionBackend;
  readonly showTiming: boolean;
  readonly diagnostics?: string;
}

export interface BackendControlsHandle {
  getState(): BackendControlState;
  setState(next: Partial<BackendControlState>): void;
  setDiagnostics(text: string): void;
  update(): void;
  dispose(): void;
}

const BACKEND_LABELS: Record<ExecutionBackend, string> = {
  js: 'JS (f64)',
  wasm: 'WASM',
  webgpu: 'WebGPU (f32)',
};

const LABEL_TO_BACKEND: Record<string, ExecutionBackend> = {
  'JS (f64)': 'js',
  WASM: 'wasm',
  'WebGPU (f32)': 'webgpu',
};

function defaultDiagnosticsText(backend: ExecutionBackend, showTiming: boolean): string {
  const mode =
    backend === 'webgpu'
      ? 'WebGPU opt-in (f32 precision; CPU fallback below kernel thresholds)'
      : backend === 'wasm'
        ? 'AssemblyScript WASM (measured dispatch thresholds; f64 fallback)'
        : 'Deterministic JS (bit-identical f64)';
  return showTiming ? `${mode} · Cell timing on` : mode;
}

/**
 * Mount retained FourJS-UI controls for execution backend selection (JS / WASM / WebGPU),
 * per-cell timing overlay toggle, and live diagnostics readout.
 */
export function mountBackendControls(
  host: HTMLElement,
  initialState: BackendControlState,
  onChange: (state: BackendControlState) => void
): BackendControlsHandle {
  let state: BackendControlState = {
    backend: initialState.backend,
    showTiming: initialState.showTiming,
    diagnostics:
      initialState.diagnostics ??
      defaultDiagnosticsText(initialState.backend, initialState.showTiming),
  };

  const root = new Panel({
    role: 'group',
    label: 'Execution backend and diagnostics',
    layout: { type: 'flex', direction: 'row', gap: 10 },
  });

  let view: BrowserView | null = null;

  const backendGroup = new OptionGroup({
    role: 'radiogroup',
    label: 'Execution backend',
    options: [BACKEND_LABELS.js, BACKEND_LABELS.wasm, BACKEND_LABELS.webgpu],
    selected: BACKEND_LABELS[state.backend],
    onChange(label) {
      const nextBackend = LABEL_TO_BACKEND[label];
      if (!nextBackend || nextBackend === state.backend) return;
      state = {
        ...state,
        backend: nextBackend,
        diagnostics: defaultDiagnosticsText(nextBackend, state.showTiming),
      };
      diagnosticsLabel.text = state.diagnostics ?? '';
      view?.update();
      onChange(state);
    },
  });

  const timingToggle = new Toggle({
    checked: state.showTiming,
    label: 'Per-cell timing overlay',
    accessibility: {
      role: 'switch',
      label: 'Per-cell timing overlay',
      description: 'Show wall-clock execution duration for each evaluated cell',
    },
    onChange(checked) {
      if (checked === state.showTiming) return;
      state = {
        ...state,
        showTiming: checked,
        diagnostics: defaultDiagnosticsText(state.backend, checked),
      };
      diagnosticsLabel.text = state.diagnostics ?? '';
      view?.update();
      onChange(state);
    },
  });

  const diagnosticsLabel = new Label({
    text: state.diagnostics ?? '',
    role: 'status',
    label: 'Execution backend diagnostics',
  });

  root.add(backendGroup, timingToggle, diagnosticsLabel);

  view = mountUI(root, host, {
    styles: false,
    auto: false,
    decorate(widget, element) {
      if (widget === timingToggle) {
        element.setAttribute('data-control', 'timing-overlay');
        if ('textContent' in element) {
          (element as unknown as HTMLElement).textContent = 'Cell timing';
        }
      } else if (widget === diagnosticsLabel) {
        element.setAttribute('data-control', 'backend-diagnostics');
        element.setAttribute('aria-live', 'polite');
      } else if (widget.parent === backendGroup) {
        const id = LABEL_TO_BACKEND[widget.label ?? ''];
        if (id) element.setAttribute('data-backend-option', id);
      }
    },
  });

  return {
    getState() {
      return state;
    },
    setState(next: Partial<BackendControlState>) {
      const nextBackend = next.backend ?? state.backend;
      const nextTiming = next.showTiming ?? state.showTiming;
      const nextDiag = next.diagnostics ?? defaultDiagnosticsText(nextBackend, nextTiming);
      state = { backend: nextBackend, showTiming: nextTiming, diagnostics: nextDiag };
      if (backendGroup.selected !== BACKEND_LABELS[nextBackend]) {
        backendGroup.selected = BACKEND_LABELS[nextBackend];
      }
      if (timingToggle.checked !== nextTiming) {
        timingToggle.checked = nextTiming;
      }
      diagnosticsLabel.text = nextDiag;
      view?.update();
    },
    setDiagnostics(text: string) {
      state = { ...state, diagnostics: text };
      diagnosticsLabel.text = text;
      view?.update();
    },
    update() {
      view?.update();
    },
    dispose() {
      view?.dispose();
      backendGroup.dispose();
      timingToggle.dispose();
      diagnosticsLabel.dispose();
      root.dispose();
    },
  };
}
