import { parentPort } from 'node:worker_threads';
import {
  addCell,
  readDocument,
  renameCell,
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
  applyCellChanges(request);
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
