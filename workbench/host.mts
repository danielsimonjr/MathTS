import { randomUUID } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { Unit } from '@danielsimonjr/mathts-core';
import {
  capabilitiesInfo,
  configureBackend,
  getBackendDiagnostics,
  isV2Version,
  type BackendDiagnostics,
  type WorkbookBackendPreference,
  type Cell,
  type DocumentFile,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';
import { DocumentWorker, type Snapshot, sizeLimit, validatedWorkbook } from './documents.mjs';
import { validPair } from './catalog.mjs';
import type {
  DiagramRenderReply,
  GraphRenderReply,
  OpenFile,
  Run,
  RunReply,
  SaveFile,
  SceneExportFormat,
  Workbench,
} from './contract.mjs';
import {
  disposeSciEngPool,
  renderDependencyGraph,
  renderSciEngDiagram,
  type CellGraphStatus,
  type SciEngDiagramSpec,
} from './diagram.mjs';
import {
  EXPORT_FORMATS,
  exportValidatedWorkbookToFormat,
  importStructuredWorkbook,
  isExportFormat,
  writeVisualizationExport,
  type ExportFormat,
} from './export-io.mjs';
import { disposePreviewWorker, preview } from './preview.mjs';
import type { Scene3DSpec } from './scene3d.mjs';
import {
  exportSceneGlb,
  exportSceneGltf,
  exportSceneSvg,
  exportSceneUsda,
} from './scene-export.mjs';
import type { WorkerReply } from './worker.mjs';

export type SaveDialogExtension =
  | DocumentFile['format']
  | 'html'
  | 'tex'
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

/** Native file dialog callbacks supplied by the Electron window or test harness. */
export interface Dialogs {
  open(): Promise<string | undefined>;
  openStructured?(): Promise<string | undefined>;
  save(name: string, extension: SaveDialogExtension): Promise<string | undefined>;
  confirmNormalize?(name: string): Promise<boolean>;
  confirmRun?(name: string): boolean;
}

const windowsReserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

function canonicalPath(path: string): string {
  const full = resolve(path);
  return process.platform === 'win32' ? full.toLowerCase() : full;
}

function samePath(a: string, b: string): boolean {
  return canonicalPath(a) === canonicalPath(b);
}

/** Sanitize a suggested filename across POSIX and Windows rules. */
export function suggestedName(name: string | undefined, fallback = 'Workbook'): string {
  const cleaned = basename((name ?? '').trim())
    .replace(/[^a-zA-Z0-9_. -]/g, '_')
    .replace(/[. ]+$/g, '')
    .slice(0, 128);
  if (!cleaned || /^[. _]+$/.test(cleaned) || windowsReserved.test(cleaned)) return fallback;
  return cleaned;
}

function checkPath(path: string, ...allowed: string[]) {
  const extension = extname(path).toLowerCase();
  if (!allowed.includes(extension))
    throw new Error('Expected a ' + allowed.join(' or ') + ' file.');
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (info && !info.isFile())
    throw new Error('Choose a regular file, not a directory or symbolic link.');
  // The document reader bounds the archive separately from its decoded source.
  if (extension !== '.mdz' && info && info.size > sizeLimit)
    throw new Error('File exceeds the workbench limit of 4 MiB.');
  return info;
}

/** Owns file capabilities and worker lifetimes for one sandboxed window. */
export class DesktopHost implements Workbench {
  private readonly documents = new Map<string, Snapshot>();
  private readonly files = new DocumentWorker();
  private readonly runs = new Map<string, () => void>();
  private idle?: Worker;
  private exporting?: AbortController;
  private previewing?: AbortController;
  private preferredBackend?: WorkbookBackendPreference;
  private dirtyCount = 0;
  private disposed = false;

  constructor(
    private readonly dialogs: Dialogs,
    private readonly timeoutMs = 30_000
  ) {}

  get hasChanges(): boolean {
    return this.dirtyCount > 0;
  }

  dirty(count: number): void {
    if (Number.isSafeInteger(count) && count >= 0) this.dirtyCount = count;
  }

  async preview(source: string): Promise<string> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    if (this.previewing) throw new Error('Wait for the current equation preview to finish.');
    const controller = new AbortController();
    this.previewing = controller;
    try {
      return await preview(source, controller.signal);
    } finally {
      if (this.previewing === controller) this.previewing = undefined;
    }
  }

  async renderGraph(
    cells: Cell[],
    statuses?: Record<string, CellGraphStatus>,
    format: 'svg' | 'png' = 'svg'
  ): Promise<GraphRenderReply> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    if (!Array.isArray(cells)) throw new Error('Invalid workbook cells.');
    const result = await renderDependencyGraph(cells, { statusById: statuses, format });
    return {
      dot: result.dot,
      data: result.data,
      mime: result.mime,
      nodeCount: result.nodeCount,
      edgeCount: result.edgeCount,
      cached: result.cached,
    };
  }

  async renderDiagram(
    spec: SciEngDiagramSpec,
    format: 'svg' | 'png' = 'svg'
  ): Promise<DiagramRenderReply> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    if (!spec || typeof spec !== 'object') throw new Error('Invalid diagram specification.');
    const result = await renderSciEngDiagram({ ...spec, format });
    return {
      data: result.data,
      mime: result.mime,
      cached: result.cached,
    };
  }

  async configureBackend(preference: WorkbookBackendPreference): Promise<BackendDiagnostics> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    this.preferredBackend = preference;
    return configureBackend(preference);
  }

  async backendDiagnostics(): Promise<BackendDiagnostics> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    return getBackendDiagnostics();
  }

  async open(): Promise<OpenFile | null> {
    if (this.disposed) return null;
    const rawPath = await this.dialogs.open();
    if (!rawPath || this.disposed) return null;
    const path = resolve(rawPath);
    checkPath(path, '.mtsw', '.mdz');
    const opened = await this.files.request({ kind: 'open', path });
    if (!opened || this.disposed) return null;
    const { file, workbook } = opened;
    const token = randomUUID();
    this.documents.set(token, file);
    return { name: basename(path), token, workbook };
  }

  async importStructured(): Promise<OpenFile | null> {
    if (this.disposed) return null;
    const rawPath = await (this.dialogs.openStructured
      ? this.dialogs.openStructured()
      : this.dialogs.open());
    if (!rawPath || this.disposed) return null;
    const path = resolve(rawPath);
    checkPath(path, '.json', '.yaml', '.yml', '.mtsw');
    const source = readFileSync(path, 'utf8');
    const workbook = importStructuredWorkbook(source);
    // A structured import is an unsaved tab. Keep an explicit workbook suffix,
    // but do not invent one for JSON/YAML or treat a .mdz.json file as an archive.
    const name =
      extname(path).toLowerCase() === '.mtsw'
        ? basename(path)
        : basename(path, extname(path)).replace(/\.(mdz|mtsw)$/i, '');
    return { name, token: '', workbook };
  }

  async save(file: SaveFile) {
    if (this.disposed) return null;
    if (!file || typeof file !== 'object' || typeof file.name !== 'string') {
      throw new Error('Invalid save request.');
    }
    const { token, name, workbook, saveAs, format } = file;
    const current = token ? this.documents.get(token) : undefined;
    if (token !== undefined && !current) throw new Error('This document is no longer open.');
    const prepared = await this.files.request({
      kind: 'prepare',
      workbook,
      original: !saveAs && current?.format === 'mtsw' ? current : undefined,
    });
    if (!prepared || this.disposed) return null;
    const { snapshot, normalize } = prepared;
    // A linked tab owns its format. Only a fresh, unqualified v1 save needs
    // the live creation default, including the operator's YAML rollback.
    const named = extname(name.trim()).toLowerCase().slice(1);
    const explicit =
      current && !saveAs
        ? current.format
        : (format ?? current?.format ?? (named === 'mdz' || named === 'mtsw' ? named : undefined));
    const v2 = isV2Version(snapshot.version);
    const extension = explicit ?? (v2 ? 'mtsw' : capabilitiesInfo().formats.default);
    if (extension !== 'mdz' && extension !== 'mtsw')
      throw new Error('Unsupported workbook format.');
    if ((extension === 'mdz' || current?.format === 'mdz') && v2) {
      throw new Error('MDZ supports version 1.0. Save a YAML (.mtsw) copy before upgrading.');
    }
    const suggested = suggestedName(name.trim().replace(/\.(mdz|mtsw)$/i, ''));
    const selection =
      current && !saveAs ? current.path : await this.dialogs.save(suggested, extension);
    if (!selection || this.disposed) return null;
    const path = resolve(selection);
    const sameTarget = current !== undefined && samePath(current.path, path);
    if (saveAs && sameTarget) throw new Error('Choose a new destination for Save As.');
    // Legacy YAML edits may normalize comments and unknown fields. Unchanged saves
    // and MDZ edits use the original source tree.
    if (sameTarget && normalize) {
      if (!(await this.dialogs.confirmNormalize?.(basename(path))) || this.disposed) return null;
    }
    // Recheck both ownership and disk contents after the last dialog.
    if (token && this.documents.get(token) !== current)
      throw new Error('The document changed while saving.');
    // A user may type either supported suffix into an unqualified first-save
    // dialog. Explicit format choices and existing document links stay strict.
    const info =
      explicit || v2 ? checkPath(path, '.' + extension) : checkPath(path, '.mdz', '.mtsw');
    const createOnly = !sameTarget;
    if (createOnly) {
      if ([...this.documents.values()].some((entry) => samePath(entry.path, path))) {
        throw new Error('The target is already open in another tab.');
      }
      if (info) throw new Error('Choose a new destination for Save As.');
    }
    const saved = await this.files.request({
      kind: 'write',
      path,
      snapshot,
      original: current,
      cellChanges: file.cellChanges,
      createOnly,
    });
    // Closing a tab or window during a committed write must never restore a released token.
    if (!saved || this.disposed || (token && this.documents.get(token) !== current)) return null;
    const next = !token || saveAs ? randomUUID() : token;
    if (token) this.documents.delete(token);
    this.documents.set(next, saved);
    return { token: next, name: basename(path) };
  }

  async release(token: string): Promise<void> {
    this.documents.delete(token);
  }

  async exportHtml(workbook: Workbook, token?: string): Promise<boolean> {
    return this.exportFormat(workbook, 'html', token);
  }

  async exportFormat(
    workbook: Workbook,
    format: ExportFormat | 'graph-svg',
    token?: string,
    statuses?: Record<string, CellGraphStatus>
  ): Promise<boolean> {
    if (this.disposed) return false;
    if (this.exporting) throw new Error('An export is already running.');
    if (format !== 'graph-svg' && (typeof format !== 'string' || !isExportFormat(format))) {
      throw new Error('Unsupported export format.');
    }
    const file = token !== undefined ? this.documents.get(token) : undefined;
    if (token !== undefined && !file) throw new Error('This document is no longer open.');
    const controller = new AbortController();
    this.exporting = controller;
    try {
      const snapshot = validatedWorkbook(workbook);
      if (this.disposed) return false;
      const title =
        typeof snapshot.metadata.title === 'string' ? snapshot.metadata.title : undefined;
      const ext =
        format === 'graph-svg' ? 'svg' : (EXPORT_FORMATS[format].extension as SaveDialogExtension);
      const rawPath = await this.dialogs.save(suggestedName(title) + '.' + ext, ext);
      if (!rawPath || this.disposed) return false;
      const path = resolve(rawPath);
      checkPath(path, '.' + ext);
      if (format === 'graph-svg') {
        // Use the same diagram renderer as the displayed graph. Do not accept SVG
        // bytes from the renderer process or route a graph to the 3D exporter.
        const graph = await this.renderGraph(snapshot.cells, statuses, 'svg');
        if (this.disposed || controller.signal.aborted) return false;
        writeVisualizationExport(path, 'svg', graph.data);
        return true;
      }
      await exportValidatedWorkbookToFormat(
        {
          workbook: snapshot,
          format,
          outputPath: path,
          sourceFormat: file?.format ?? 'mtsw',
          runBeforeExport: false,
          timeoutMs: this.timeoutMs,
          signal: controller.signal,
          writeSnapshot: async (snapPath, snapWb) => {
            await this.files.request({
              kind: 'write',
              path: snapPath,
              snapshot: snapWb,
              createOnly: true,
            });
          },
        },
        snapshot
      );
      return true;
    } finally {
      this.exporting = undefined;
    }
  }

  async exportScene(
    spec: Scene3DSpec,
    format: SceneExportFormat,
    title?: string
  ): Promise<boolean> {
    if (this.disposed) return false;
    if (this.exporting) throw new Error('An export is already running.');
    if (!['gltf', 'glb', 'usda', 'svg'].includes(format)) {
      throw new Error('Unsupported 3D scene export format.');
    }
    const controller = new AbortController();
    this.exporting = controller;
    try {
      const rawPath = await this.dialogs.save(suggestedName(title, 'Scene') + '.' + format, format);
      if (!rawPath || this.disposed) return false;
      const render = {
        glb: exportSceneGlb,
        gltf: exportSceneGltf,
        usda: exportSceneUsda,
        svg: exportSceneSvg,
      }[format];
      writeVisualizationExport(rawPath, format, render(spec));
      return true;
    } finally {
      this.exporting = undefined;
    }
  }

  private spawn(): Worker {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
      resourceLimits: { maxOldGenerationSizeMb: 512 },
    });
    // An idle worker can exit after sending its last reply.
    const forget = () => {
      if (this.idle === worker) this.idle = undefined;
    };
    worker.on('error', forget);
    worker.on('exit', forget);
    return worker;
  }

  async run(request: Run): Promise<RunReply> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    if (!request || typeof request !== 'object') throw new Error('Invalid run request.');
    const { id, token, workbook, only, backend, parallel, incremental, sessionKey, cachedOutputs } =
      request;
    if (typeof id !== 'string' || !id || id.length > 128 || this.runs.has(id)) {
      throw new Error('Invalid or duplicate run ID.');
    }
    if (this.runs.size >= 2) throw new Error('Wait for a running calculation to finish.');
    const snapshot = validatedWorkbook(workbook);
    if (only !== undefined && !snapshot.cells.some((c) => c.id === only)) {
      throw new Error('No such cell in this workbook.');
    }
    if (token !== undefined) {
      const file = this.documents.get(token);
      if (!file) throw new Error('This document is no longer open.');
      if (file.format === 'mdz' && !this.dialogs.confirmRun?.(basename(file.path))) {
        throw new Error('Run cancelled.');
      }
    }
    const worker = this.idle ?? this.spawn();
    this.idle = undefined;
    const effectiveBackend = backend ?? this.preferredBackend;
    return new Promise((resolveRun, rejectRun) => {
      const finish = (reply: WorkerReply) => {
        if (!this.runs.delete(id)) return;
        clearTimeout(timer);
        worker.off('message', finish);
        worker.off('exit', stopped);
        worker.off('error', stopped);
        if (reply.ok && !this.idle && !this.disposed) this.idle = worker;
        else void worker.terminate();
        if (reply.ok) resolveRun(reply.report);
        else rejectRun(new Error(reply.error));
      };
      const fail = (error: string) => finish({ ok: false, error });
      const stopped = () => fail('The calculation worker stopped.');
      const timer = setTimeout(() => fail('The calculation timed out.'), this.timeoutMs);
      this.runs.set(id, () => fail('Run cancelled.'));
      worker.once('message', finish);
      worker.once('error', stopped);
      worker.once('exit', stopped);
      worker.postMessage({
        id,
        workbook: snapshot,
        only,
        backend: effectiveBackend,
        parallel,
        incremental,
        sessionKey,
        cachedOutputs,
      });
    });
  }

  async cancel(id: string): Promise<void> {
    this.runs.get(id)?.();
  }

  async convert(value: number, from: string, to: string): Promise<number> {
    if (!Number.isFinite(value) || !validPair(from, to))
      throw new Error('Choose compatible units and a finite value.');
    const answer = new Unit(value, from).toNumeric(to);
    if (typeof answer !== 'number' || !Number.isFinite(answer))
      throw new Error('Conversion out of range.');
    return answer;
  }

  dispose(): void {
    this.disposed = true;
    for (const stop of this.runs.values()) stop();
    if (this.idle) {
      const idle = this.idle;
      this.idle = undefined;
      void idle.terminate();
    }
    this.exporting?.abort();
    this.previewing?.abort();
    void disposePreviewWorker();
    void disposeSciEngPool();
    this.files.close();
    this.documents.clear();
  }
}
