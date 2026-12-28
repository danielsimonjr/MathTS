import { parentPort } from 'node:worker_threads';
import {
  readDocument,
  saveDocument,
  serializeWorkbook,
  type DocumentFile,
  type ParseResult,
} from '@danielsimonjr/mathts-workbook';
import {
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
    const normalize = meta.canonicalYaml !== serializeWorkbook(snapshot);
    return { snapshot, normalize };
  }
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
    // Native errors can expose paths. Send only a safe diagnostic, without the cause.
    const message =
      error instanceof Error && !('code' in error)
        ? error.message
        : 'The operation failed. Check the selected file and permissions.';
    reply = { ok: false, error: message };
  }
  port.postMessage(reply);
});
