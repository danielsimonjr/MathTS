import { parentPort } from 'node:worker_threads';
import {
  readDocument,
  saveDocument,
  serializeWorkbook,
  type DocumentFile,
} from '@danielsimonjr/mathts-workbook';
import {
  validated,
  type DocumentReply,
  type DocumentRequest,
  type Snapshot,
} from './documents.mjs';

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
    return { file, workbook: validated(file.content) };
  }
  const original = request.original && restore(request.original);
  if (request.kind === 'prepare') {
    const snapshot = validated(serializeWorkbook(request.workbook));
    if (!original) return { snapshot, normalize: false };
    const before = serializeWorkbook(validated(original.content));
    const normalize =
      before !== serializeWorkbook(snapshot) && !original.bytes.equals(Buffer.from(before));
    return { snapshot, normalize };
  }
  return saveDocument(request.path, request.snapshot, original, { createOnly: request.createOnly });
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
