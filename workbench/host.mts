import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstatSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
import { Unit } from '@danielsimonjr/mathts-core';
import {
  serializeWorkbook,
  type DocumentFile,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';
import { DocumentWorker, type Snapshot, sizeLimit, validated } from './documents.mjs';
import { validPair } from './catalog.mjs';
import type { OpenFile, Run, SaveFile, Workbench } from './contract.mjs';
import type { WorkerReply } from './worker.mjs';
import { preview } from './preview.mjs';

/** Native file dialog callbacks supplied by the Electron window or test harness. */
export interface Dialogs {
  open(): Promise<string | undefined>;
  save(name: string, extension: DocumentFile['format'] | 'html'): Promise<string | undefined>;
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
    const extension = saveAs && format ? format : (current?.format ?? 'mtsw');
    if (extension !== 'mdz' && extension !== 'mtsw')
      throw new Error('Unsupported workbook format.');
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
    const info = checkPath(path, '.' + extension);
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
    if (this.disposed) return false;
    if (this.exporting) throw new Error('An export is already running.');
    const file = token !== undefined ? this.documents.get(token) : undefined;
    if (token !== undefined && !file) throw new Error('This document is no longer open.');
    const controller = new AbortController();
    this.exporting = controller;
    let dir: string | undefined;
    try {
      const prepared = await this.files.request({ kind: 'prepare', workbook });
      if (!prepared || this.disposed) return false;
      const { snapshot } = prepared;
      const title =
        typeof snapshot.metadata.title === 'string' ? snapshot.metadata.title : undefined;
      const rawPath = await this.dialogs.save(suggestedName(title) + '.html', 'html');
      if (!rawPath || this.disposed) return false;
      const path = resolve(rawPath);
      checkPath(path, '.html');
      dir = mkdtempSync(join(tmpdir(), 'mathts-export-'));
      // Retain the input format so static archive exports keep their trust warning
      // and never treat a stored boolean as evidence that a test passed.
      const source = join(dir, 'snapshot.' + (file?.format ?? 'mtsw'));
      await this.files.request({ kind: 'write', path: source, snapshot, createOnly: true });
      if (this.disposed) return false;
      const manifest = import.meta.resolve('@danielsimonjr/mathts-workbook/package.json');
      const cli = fileURLToPath(new URL('dist/cli.js', manifest));
      await promisify(execFile)(
        process.execPath,
        [cli, 'export', source, '--format', 'html', '--no-run', '-o', path],
        {
          env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
          signal: controller.signal,
          timeout: this.timeoutMs,
          killSignal: 'SIGKILL',
          windowsHide: true,
        }
      );
      return true;
    } finally {
      this.exporting = undefined;
      if (dir) rmSync(dir, { recursive: true, force: true });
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

  async run(request: Run): ReturnType<Workbench['run']> {
    if (this.disposed) throw new Error('Workbench window is closing.');
    if (!request || typeof request !== 'object') throw new Error('Invalid run request.');
    const { id, token, workbook, only } = request;
    if (typeof id !== 'string' || !id || id.length > 128 || this.runs.has(id)) {
      throw new Error('Invalid or duplicate run ID.');
    }
    if (this.runs.size >= 2) throw new Error('Wait for a running calculation to finish.');
    const snapshot = validated(serializeWorkbook(workbook));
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
      worker.postMessage({ id, workbook: snapshot, only });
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
    this.files.close();
    this.documents.clear();
  }
}
