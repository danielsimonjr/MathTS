import { Worker } from 'node:worker_threads';
import type { SaveFile } from './contract.mjs';
import {
  buildDependencyGraph,
  detectCycles,
  parseWorkbook,
  validateWorkbookObject,
  type DocumentFile,
  type ParseResult,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';

export const sizeLimit = 4 * 1024 * 1024;

// YAML decodes unquoted 1.0 / 2.0 as the numbers 1 / 2.
const SUPPORTED_VERSIONS = new Set(['1.0', '1', '2.0', '2']);

function assertVersionAndAcyclic(workbook: Workbook): Workbook {
  if (!SUPPORTED_VERSIONS.has(workbook.version)) {
    throw new Error('Unsupported workbook version. Workbench reads versions 1.0 and 2.0.');
  }
  const [cycle] = detectCycles(buildDependencyGraph(workbook.cells));
  if (cycle) throw new Error('Dependency cycle: ' + cycle.join(' → '));
  return workbook;
}

/** Validate an already-parsed {@link ParseResult} (avoids double YAML parsing on open). */
export function validatedParsedResult(
  parsed: ParseResult,
  byteLength: number,
  alreadyAcyclic = false
): Workbook {
  if (byteLength > sizeLimit) throw new Error('Workbook exceeds 4 MiB.');
  const { workbook, errors, warnings } = parsed;
  if (!workbook) throw new Error(errors?.join('\n') || 'Invalid workbook.');
  if (warnings?.length) throw new Error(warnings.join('\n'));
  if (alreadyAcyclic) {
    if (!SUPPORTED_VERSIONS.has(workbook.version)) {
      throw new Error('Unsupported workbook version. Workbench reads versions 1.0 and 2.0.');
    }
    return workbook;
  }
  return assertVersionAndAcyclic(workbook);
}

// Both disk input and renderer snapshots go through the same hardened parser.
export function validated(source: string): Workbook {
  const bytes = Buffer.byteLength(source);
  if (bytes > sizeLimit) throw new Error('Workbook exceeds 4 MiB.');
  return validatedParsedResult(parseWorkbook(source), bytes);
}

/**
 * Fast direct structural validation for an in-memory `Workbook` object without
 * serializing to YAML and re-parsing. Eliminates the YAML round-trip tax on
 * `DesktopHost.run()` while enforcing the exact same version, identifier,
 * cell-type, dependency-reference, prototype-pollution, and cycle checks.
 */
export function validatedWorkbook(input: Workbook): Workbook {
  const { workbook, errors, warnings } = validateWorkbookObject(input);
  if (!workbook) throw new Error(errors?.join('\n') || 'Invalid workbook.');
  if (warnings?.length) throw new Error(warnings.join('\n'));
  return assertVersionAndAcyclic(workbook);
}

// Node clones Buffers into Uint8Arrays when sending them between threads. Keep
// these bytes in the host. Only the token and the public workbook reach a tab.
export type Snapshot = Omit<DocumentFile, 'bytes' | 'source'> & {
  bytes: Uint8Array;
  source: Uint8Array;
};

export type DocumentRequest =
  | { kind: 'open'; path: string }
  | { kind: 'prepare'; workbook: Workbook; original?: Snapshot }
  | {
      kind: 'write';
      path: string;
      snapshot: Workbook;
      original?: Snapshot;
      createOnly: boolean;
      cellChanges?: SaveFile['cellChanges'];
    };

interface Results {
  open: { file: Snapshot; workbook: Workbook };
  prepare: { snapshot: Workbook; normalize: boolean };
  write: Snapshot;
}

export type DocumentReply =
  { ok: true; value: Results[keyof Results] } | { ok: false; error: string };

/** One file operation at a time per window, independent of the calculation and preview workers. */
export class DocumentWorker {
  private worker?: Worker;
  private active?: DocumentRequest['kind'];
  private closed = false;

  constructor(private readonly timeoutMs = 30_000) {}

  private spawn(): Worker {
    const worker = new Worker(new URL('./document-worker.mjs', import.meta.url), {
      resourceLimits: { maxOldGenerationSizeMb: 512 },
    });
    const forget = () => {
      if (this.worker === worker) this.worker = undefined;
    };
    worker.on('exit', forget);
    worker.on('error', forget);
    return worker;
  }

  async request<T extends DocumentRequest>(request: T): Promise<Results[T['kind']] | null> {
    if (this.closed) throw new Error('Workbench window is closing.');
    if (this.active) throw new Error('Wait for the current file operation to finish.');
    const worker = (this.worker ??= this.spawn());
    this.active = request.kind;
    try {
      const reply = await new Promise<DocumentReply>((resolve) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = (reply: DocumentReply) => {
          clearTimeout(timer);
          worker.off('message', finish);
          worker.off('exit', stopped);
          worker.off('error', stopped);
          worker.off('messageerror', stopped);
          resolve(reply);
        };
        const stopped = () => finish({ ok: false, error: 'The file worker stopped.' });
        worker.once('message', finish);
        worker.once('exit', stopped);
        worker.once('error', stopped);
        worker.once('messageerror', stopped);
        // An approved write may own a lock or an exclusive file. Let it finish
        // and clean up, even if the user closes the window during the commit.
        if (request.kind !== 'write') {
          timer = setTimeout(() => {
            this.terminate();
            finish({ ok: false, error: 'The file operation timed out.' });
          }, this.timeoutMs);
        }
        try {
          worker.postMessage(request);
        } catch {
          finish({ ok: false, error: 'Cannot send this workbook to the file worker.' });
        }
      });
      if (this.closed) return null;
      if (!reply.ok) throw new Error(reply.error);
      return reply.value as Results[T['kind']];
    } finally {
      this.active = undefined;
      if (this.closed) this.terminate();
    }
  }

  private terminate() {
    const worker = this.worker;
    this.worker = undefined;
    if (worker) void worker.terminate();
  }

  close() {
    this.closed = true;
    if (this.active !== 'write') this.terminate();
  }
}
