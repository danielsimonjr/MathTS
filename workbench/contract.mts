import type {
  BackendDiagnostics,
  WorkbookBackendPreference,
  Cell,
  CellResult,
  DocumentFile,
  Workbook,
} from '@danielsimonjr/mathts-workbook';
import type { CellGraphStatus, SciEngDiagramSpec } from './diagram.mjs';
import type { ExportFormat } from './export-io.mjs';
import type { Scene3DSpec } from './scene3d.mjs';

export interface OpenFile {
  token: string;
  name: string;
  workbook: Workbook;
}

export interface SaveFile {
  token?: string;
  name: string;
  workbook: Workbook;
  saveAs: boolean;
  format?: DocumentFile['format'];
  /** Explicit cell renames. A null source denotes a new cell reusing a deleted ID. */
  cellChanges?: { from: string | null; to: string }[];
}

export type Result = Omit<CellResult, 'output'> & {
  output?: string;
  value?: unknown;
  numericUnit?: true;
};

export interface Run {
  id: string;
  token?: string;
  workbook: Workbook;
  only?: string;
  backend?: WorkbookBackendPreference;
  parallel?: boolean;
  incremental?: boolean;
  sessionKey?: string;
  cachedOutputs?: Record<string, unknown>;
}

export interface RunReply {
  ok: boolean;
  cells: Result[];
  backend?: BackendDiagnostics;
  cachedCount?: number;
}

export interface GraphRenderReply {
  dot: string;
  data: string;
  mime: string;
  nodeCount: number;
  edgeCount: number;
  cached: boolean;
}

export interface DiagramRenderReply {
  data: string;
  mime: string;
  cached: boolean;
}

export type SceneExportFormat = 'gltf' | 'glb' | 'usda' | 'svg';

/** The only operations the sandboxed window can request. */
export interface Workbench {
  /** Browser-only capabilities. Desktop uses the preload bridge. */
  readonly browser?: boolean;
  preview(source: string): Promise<string>;
  open(): Promise<OpenFile | null>;
  save(file: SaveFile): Promise<{ token: string; name: string; downloaded?: boolean } | null>;
  exportHtml(workbook: Workbook, token?: string): Promise<boolean>;
  exportFormat(
    workbook: Workbook,
    format: ExportFormat | 'graph-svg',
    token?: string,
    statuses?: Record<string, CellGraphStatus>
  ): Promise<boolean>;
  exportScene(spec: Scene3DSpec, format: SceneExportFormat, title?: string): Promise<boolean>;
  importStructured(): Promise<OpenFile | null>;
  renderGraph(
    cells: Cell[],
    statuses?: Record<string, CellGraphStatus>,
    format?: 'svg' | 'png'
  ): Promise<GraphRenderReply>;
  renderDiagram(spec: SciEngDiagramSpec, format?: 'svg' | 'png'): Promise<DiagramRenderReply>;
  configureBackend(preference: WorkbookBackendPreference): Promise<BackendDiagnostics>;
  backendDiagnostics(): Promise<BackendDiagnostics>;
  run(request: Run): Promise<RunReply>;
  cancel(id: string): Promise<void>;
  release(token: string): Promise<void>;
  dirty(count: number): void;
  convert(value: number, from: string, to: string): Promise<number>;
}

declare global {
  interface Window {
    workbench: Workbench;
  }
}
