import { parentPort } from 'node:worker_threads';
import {
  addCell,
  readDocument,
  renameCell,
  saveDocument,
  serializeWorkbook,
  type DocumentFile,
  type ParseResult,
} from '@danielsimonjr/mathts-workbook';
import {
  sizeLimit,
  validated,
  validatedParsedResult,
  validatedWorkbook,
  type DocumentReply,
  type DocumentRequest,
  type Snapshot,
} from './documents.mjs';

const PARSED_RESULT_SYMBOL = Symbol.for('mathts.workbook.parsedResult');

interface OriginalMeta {
  canonicalYaml: string;
  isCanonical: boolean;
}

const MAX_META_CACHE = 16;
const originalMetaCache = new Map<string, OriginalMeta>();

function getOriginalMeta(sha256: string): OriginalMeta | undefined {
  const hit = originalMetaCache.get(sha256);
  if (hit !== undefined) {
    originalMetaCache.delete(sha256);
    originalMetaCache.set(sha256, hit);
  }
  return hit;
}

function setOriginalMeta(sha256: string, meta: OriginalMeta): void {
  if (originalMetaCache.has(sha256)) {
    originalMetaCache.delete(sha256);
  } else if (originalMetaCache.size >= MAX_META_CACHE) {
    const oldest = originalMetaCache.keys().next().value;
    if (oldest !== undefined) originalMetaCache.delete(oldest);
  }
  originalMetaCache.set(sha256, meta);
}

function restore(file: Snapshot): DocumentFile {
  return {
    ...file,
    bytes: Buffer.from(file.bytes.buffer, file.bytes.byteOffset, file.bytes.byteLength),
    source: Buffer.from(file.source.buffer, file.source.byteOffset, file.source.byteLength),
  };
}

// A workbook sent through IPC cannot carry the editor's private source-row history.
// Replay explicit edits here, against the host's original, immediately before saving.
// The source patcher independently checks content, type and hidden annotations.
function applyCellChanges(request: Extract<DocumentRequest, { kind: 'write' }>) {
  const { cellChanges, original, snapshot } = request;
  if (cellChanges === undefined) return;
  if (!Array.isArray(cellChanges) || cellChanges.length > snapshot.cells.length)
    throw new Error('Invalid cell changes.');
  if (!cellChanges.length || !original) return;
  const before = validated(original.content);
  const source = new Map(before.cells.map((cell) => [cell.id, cell]));
  const targets = new Map(snapshot.cells.map((cell, i) => [cell.id, i]));
  const used = new Set<string>();
  const assigned = new Set<string>();
  for (const { from, to } of cellChanges) {
    const index = targets.get(to);
    const prior = source.get(from ?? to);
    if (
      !prior ||
      index === undefined ||
      used.has(prior.id) ||
      assigned.has(to) ||
      (from !== null && (targets.has(from) || source.has(to)))
    )
      throw new Error('Invalid cell changes. Save each rename separately.');
    used.add(prior.id);
    assigned.add(to);
    const next = snapshot.cells[index];
    // Only the row identity is needed. Dependencies and values already passed
    // validation as a complete snapshot. Keep the edit API's actual cell object.
    const edited =
      from === null
        ? addCell({ ...before, cells: [] }, { id: to, type: next.type })
        : renameCell({ ...before, cells: [prior] }, from, to);
    const cell = edited.cells[0];
    delete cell.output;
    delete cell.error;
    delete cell.dependsOn;
    delete cell.metadata;
    snapshot.cells[index] = Object.assign(cell, next);
  }
}

function processDocument(request: DocumentRequest) {
  if (request.kind === 'open') {
    const file = readDocument(request.path);
    const preParsed: unknown = Reflect.get(file, PARSED_RESULT_SYMBOL);
    if (preParsed && typeof preParsed === 'object' && 'success' in preParsed) {
      Reflect.deleteProperty(file, PARSED_RESULT_SYMBOL);
      return {
        file,
        workbook: validatedParsedResult(
          preParsed as ParseResult,
          file.source.byteLength,
          file.format === 'mdz'
        ),
      };
    }
    return { file, workbook: validated(file.content) };
  }
  const original = request.original && restore(request.original);
  if (request.kind === 'prepare') {
    const snapshot = validatedWorkbook(request.workbook);
    // Apply the same UTF-8 limit as open before approving a replacement.
    const serialized = serializeWorkbook(snapshot);
    if (Buffer.byteLength(serialized) > sizeLimit) throw new Error('Workbook exceeds 4 MiB.');
    if (!original) return { snapshot, normalize: false };
    let meta = getOriginalMeta(original.sha256);
    if (!meta) {
      const before = serializeWorkbook(validated(original.content));
      meta = {
        canonicalYaml: before,
        isCanonical: original.bytes.equals(Buffer.from(before)),
      };
      setOriginalMeta(original.sha256, meta);
    }
    if (meta.isCanonical) return { snapshot, normalize: false };
    const normalize = meta.canonicalYaml !== serialized;
    return { snapshot, normalize };
  }
  applyCellChanges(request);
  const saved = saveDocument(request.path, request.snapshot, original, {
    createOnly: request.createOnly,
  });
  if (
    saved.format === 'mtsw' &&
    (!original || (original.format === 'mtsw' && saved.sha256 !== original.sha256))
  ) {
    setOriginalMeta(saved.sha256, { canonicalYaml: saved.content, isCanonical: true });
  }
  return saved;
}

const port = parentPort;
if (!port) throw new Error('Document processing requires a worker');
port.on('message', (request: DocumentRequest) => {
  let reply: DocumentReply;
  try {
    reply = { ok: true, value: processDocument(request) };
  } catch (error) {
    // Native errors can expose paths and YAML errors can quote private cell data.
    let message = 'The operation failed. Check the selected file and permissions.';
    if (error instanceof Error && error.name === 'YAMLParseError') {
      const positions = 'linePos' in error ? error.linePos : undefined;
      const line = Array.isArray(positions) ? positions[0]?.line : undefined;
      const location = Number.isInteger(line) ? ' at line ' + line : '';
      message = 'Invalid workbook YAML' + location + '. Check the document syntax.';
    } else if (error instanceof Error && !('code' in error)) message = error.message;
    reply = { ok: false, error: message };
  }
  port.postMessage(reply);
});
