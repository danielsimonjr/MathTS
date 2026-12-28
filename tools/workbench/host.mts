import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstatSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
// Use this checkout's engine, not the older copy resolved transitively by FourJS.
import { Unit } from '../../core/dist/index.js';
import {
  buildDependencyGraph,
  detectCycles,
  parseWorkbook,
  readDocument,
  saveDocument,
  serializeWorkbook,
  type DocumentFile,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';
import { validPair } from './catalog.mjs';
import type { OpenFile, Run, SaveFile, Workbench } from './contract.mjs';
import type { WorkerReply } from './worker.mjs';
import { preview } from './preview.mjs';

interface Dialogs {
  open(): Promise<string | undefined>;
  save(name: string, extension: DocumentFile['format'] | 'html'): Promise<string | undefined>;
  confirmNormalize?(name: string): Promise<boolean>;
  confirmRun?(name: string): boolean;
}

const sizeLimit = 4 * 1024 * 1024;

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

// Both disk input and renderer snapshots go through the same hardened parser.
function validated(source: string): Workbook {
  if (Buffer.byteLength(source) > sizeLimit) throw new Error('Workbook exceeds 4 MiB.');
  const { workbook, errors, warnings } = parseWorkbook(source);
  if (!workbook) throw new Error(errors?.join('\n') || 'Invalid workbook.');
  // The parser also accepts arbitrary mappings without a cells key. Allow an explicit empty list.
  if (warnings?.length) throw new Error(warnings.join('\n'));
  // YAML decodes an unquoted 1.0 as the number 1.
  if (workbook.version !== '1.0' && workbook.version !== '1') {
    throw new Error('Unsupported workbook version. Workbench reads version 1.0.');
  }
  const [cycle] = detectCycles(buildDependencyGraph(workbook.cells));
  if (cycle) throw new Error('Dependency cycle: ' + cycle.join(' → '));
  return workbook;
}

/** Owns file capabilities and worker lifetimes for one sandboxed window. */
export class DesktopHost implements Workbench {
  preview = preview;
  private readonly documents = new Map<string, DocumentFile>();
  private readonly runs = new Map<string, () => void>();
  private idle?: Worker;
  private exporting?: AbortController;
  private dirtyCount = 0;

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

  async open(): Promise<OpenFile | null> {
    const path = await this.dialogs.open();
    if (!path) return null;
    checkPath(path, '.mtsw', '.mdz');
    const file = readDocument(path);
    const workbook = validated(file.content);
    const token = randomUUID();
    this.documents.set(token, file);
    return { name: basename(path), token, workbook };
  }

  async save({ token, name, workbook, saveAs, format }: SaveFile) {
    const current = token ? this.documents.get(token) : undefined;
    if (token !== undefined && !current) throw new Error('This document is no longer open.');
    const snapshot = validated(serializeWorkbook(workbook));
    const extension = saveAs && format ? format : (current?.format ?? 'mtsw');
    if (extension !== 'mdz' && extension !== 'mtsw')
      throw new Error('Unsupported workbook format.');
    const suggested = basename(name)
      .replace(/\.(mdz|mtsw)$/i, '')
      .replace(/[^a-zA-Z0-9_. -]/g, '_')
      .slice(0, 128);
    const selection =
      current && !saveAs ? current.path : await this.dialogs.save(suggested, extension);
    if (!selection) return null;
    const path = resolve(selection);
    if (saveAs && current?.path === path) throw new Error('Choose a new destination for Save As.');
    // Legacy YAML edits may normalize comments and unknown fields. Unchanged saves
    // and MDZ edits use the original source tree.
    if (current?.path === path && current.format === 'mtsw') {
      const before = serializeWorkbook(validated(current.content));
      if (before !== serializeWorkbook(snapshot) && !current.bytes.equals(Buffer.from(before))) {
        if (!(await this.dialogs.confirmNormalize?.(basename(path)))) return null;
      }
    }
    // Recheck both ownership and disk contents after the last dialog.
    if (token && this.documents.get(token) !== current)
      throw new Error('The document changed while saving.');
    const info = checkPath(path, '.' + extension);
    const createOnly = current?.path !== path;
    if (createOnly) {
      if ([...this.documents.values()].some((file) => file.path === path)) {
        throw new Error('The target is already open in another tab.');
      }
      if (info) throw new Error('Choose a new destination for Save As.');
    }
    const saved = saveDocument(path, snapshot, current, { createOnly });
    const next = !token || saveAs ? randomUUID() : token;
    if (token) this.documents.delete(token);
    this.documents.set(next, saved);
    return { token: next, name: basename(path) };
  }

  async release(token: string): Promise<void> {
    this.documents.delete(token);
  }

  async exportHtml(workbook: Workbook, token?: string): Promise<boolean> {
    if (this.exporting) throw new Error('An export is already running.');
    const file = token !== undefined ? this.documents.get(token) : undefined;
    if (token !== undefined && !file) throw new Error('This document is no longer open.');
    const snapshot = validated(serializeWorkbook(workbook));
    const controller = new AbortController();
    this.exporting = controller;
    let dir: string | undefined;
    try {
      const path = await this.dialogs.save('Workbook.html', 'html');
      if (!path) return false;
      checkPath(path, '.html');
      dir = mkdtempSync(join(tmpdir(), 'mathts-export-'));
      // Retain the input format so static archive exports keep their trust warning
      // and never treat a stored boolean as evidence that a test passed.
      const source = join(dir, 'snapshot.' + (file?.format ?? 'mtsw'));
      saveDocument(source, snapshot, undefined, { createOnly: true });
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

  async run({ id, token, workbook, only }: Run): ReturnType<Workbench['run']> {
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
    return new Promise((resolve, reject) => {
      const finish = (reply: WorkerReply) => {
        if (!this.runs.delete(id)) return;
        clearTimeout(timer);
        worker.off('message', finish);
        worker.off('exit', stopped);
        worker.off('error', stopped);
        if (reply.ok && !this.idle) this.idle = worker;
        else void worker.terminate();
        if (reply.ok) resolve(reply.report);
        else reject(new Error(reply.error));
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
    for (const stop of this.runs.values()) stop();
    if (this.idle) void this.idle.terminate();
    this.exporting?.abort();
    this.documents.clear();
  }
}
