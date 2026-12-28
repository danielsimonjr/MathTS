/**
 * File boundary shared by the Node API, CLI, desktop and long-lived sessions.
 * Only this layer chooses a codec. Never retry a rejected MDZ as plain YAML.
 */
import { createHash } from 'node:crypto';
import { closeSync, lstatSync, openSync, unlinkSync } from 'node:fs';
import { basename, relative, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import {
  encodeDistribution,
  packWorkbook,
  readSource,
  verifyDistribution,
} from '../document/mdz.js';
import { MAX_ARCHIVE_BYTES, MAX_SOURCE_BYTES } from '../document/mdz-zip.js';
import { parseWorkbook, serializeWorkbook } from '../document/parser.js';
import { updateSource } from '../document/update-source.js';
import type { Workbook } from '../types.js';
import { createExclusive, readBounded } from './file-bytes.js';
import { hasZipHeader, isMdzPath, writeBytesAtomic } from './fs-atomic.js';

/** Snapshot for an optimistic save. sha256 identifies the complete file, including the MDZ envelope. */
export interface DocumentFile {
  readonly path: string;
  readonly format: 'mdz' | 'mtsw';
  readonly bytes: Buffer;
  readonly source: Buffer;
  readonly content: string;
  readonly sha256: string;
  readonly sourceSha256: string;
  readonly documentId?: string;
  readonly preview?: string;
}

function hash(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function fileFormat(path: string): DocumentFile['format'] {
  if (!isMdzPath(path)) return 'mtsw';
  if (!/\.mdz$/i.test(path))
    throw new Error('Ambiguous MDZ filename. Remove trailing dots and spaces.');
  return 'mdz';
}

function snapshot(path: string, bytes: Buffer): DocumentFile {
  const format = fileFormat(path);
  if (format === 'mtsw' && hasZipHeader(bytes)) {
    throw new Error('This is a ZIP archive. Use a .mdz filename for a MathTS workbook.');
  }
  const mdz = format === 'mdz' ? verifyDistribution(bytes) : undefined;
  const source = mdz?.source ?? bytes;
  const content = new TextDecoder('utf-8', { fatal: true }).decode(source);
  if (!mdz) {
    if (content.includes('\0')) throw new Error('Unexpected binary data in a text workbook');
    const version = parseWorkbook(content).workbook?.version;
    if (version && version !== '1.0' && version !== '1' && version !== '2.0' && version !== '2') {
      throw new Error('Unsupported workbook version. Expected version 1.0 or 2.0.');
    }
  }
  const sha256 = hash(bytes);
  return {
    path: resolve(path),
    format,
    bytes,
    source,
    content,
    sha256,
    sourceSha256: mdz ? hash(source) : sha256,
    ...(mdz ? { documentId: mdz.info.id, preview: mdz.preview.toString('utf8') } : {}),
  };
}

/**
 * Read a local document without running any cells or following external references.
 * MDZ reads verify the complete v1 profile, source and static preview. Use parseWorkbook
 * on the returned content for YAML diagnostics and a mutable workbook model.
 * @param path - Local .mdz archive or legacy text workbook.
 * @returns The source and disk snapshot for saveDocument.
 */
export function readDocument(path: string): DocumentFile {
  return snapshot(path, readBounded(path, MAX_ARCHIVE_BYTES));
}

// The exclusive lock serializes cooperating authors. Recheck just before each
// rename to catch edits by other applications, including during Windows retries.
function replace(previous: DocumentFile, bytes: Buffer): void {
  const file = previous.path;
  const lock = file + '.mtsw.lock';
  let fd: number;
  try {
    fd = openSync(lock, 'wx', 0o600);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error(
        `Workbook is locked. Save to a new file or retry when the writer finishes. ` +
          `If a save was interrupted, remove the sibling file "${basename(lock)}" only after confirming no writer is active.`,
        { cause: error }
      );
    }
    throw error;
  }
  try {
    const beforeReplace = () => {
      const stat = lstatSync(file, { throwIfNoEntry: false });
      if (!stat?.isFile() || hash(readBounded(file, MAX_ARCHIVE_BYTES)) !== previous.sha256) {
        throw new Error('Workbook changed on disk. Reopen it or save to a new file.');
      }
    };
    if (previous.bytes.equals(bytes)) beforeReplace();
    else writeBytesAtomic(file, bytes, { beforeReplace });
  } finally {
    closeSync(fd);
    try {
      unlinkSync(lock);
    } catch {
      /* Keep the primary write result. */
    }
  }
}

function publish(path: string, bytes: Buffer, previous?: DocumentFile): DocumentFile {
  if (bytes.length > MAX_ARCHIVE_BYTES) throw new Error('Document exceeds 32 MiB');
  const written = snapshot(path, bytes);
  if (previous) replace(previous, bytes);
  else createExclusive(path, bytes);
  return written;
}

/**
 * Create a local workbook from YAML source. A .mdz suffix explicitly selects MDZ.
 * @param path - Document destination.
 * @param source - Workbook YAML to store, without evaluating it.
 * @param overwrite - Allow explicit replacement of an existing document of the same format.
 * @returns The persisted file snapshot.
 */
export function createDocument(path: string, source: string, overwrite = false): DocumentFile {
  const parsed = parseWorkbook(source);
  if (!parsed.workbook || parsed.warnings?.length)
    throw new Error(parsed.errors?.[0] ?? 'Expected workbook cells');
  const bytes = Buffer.from(source);
  const previous =
    overwrite && lstatSync(path, { throwIfNoEntry: false }) ? readDocument(path) : undefined;
  return publish(path, fileFormat(path) === 'mdz' ? packWorkbook(bytes) : bytes, previous);
}

/**
 * Persist approved edits without evaluating cells. Pass the original readDocument snapshot
 * for in-place writes. Save As and format conversions require a new destination.
 * Unchanged source and unmodified archives retain their exact bytes.
 * @param path - Output filename. A .mdz suffix selects the verified binary format.
 * @param workbook - Edited model, including any explicitly retained results.
 * @param original - Snapshot read before the edit.
 * @param options - Set createOnly to prohibit any replacement.
 * @returns A fresh snapshot for the next write.
 */
export function saveDocument(
  path: string,
  workbook: Workbook,
  original?: DocumentFile,
  options: { createOnly?: boolean } = {}
): DocumentFile {
  const format = fileFormat(path);
  // Node's native relative() resolves both paths and folds case on Windows.
  const same = original && relative(original.path, path) === '';
  if (
    original &&
    (hash(original.bytes) !== original.sha256 || hash(original.source) !== original.sourceSha256)
  ) {
    throw new Error('Document snapshot was modified. Reopen the file.');
  }
  const prior = original?.format === 'mdz' ? verifyDistribution(original.bytes) : undefined;
  let source: Buffer;
  if (original && (prior || format === 'mdz')) {
    if (original.source.length > MAX_SOURCE_BYTES) throw new Error('Workbook exceeds 8 MiB');
    if (!prior) readSource(original.source);
    source = updateSource(prior?.source ?? original.source, workbook);
    if (format === 'mtsw') readSource(source);
  } else {
    const previous = original && parseWorkbook(original.content).workbook;
    if (original && isDeepStrictEqual(previous, workbook)) {
      source = original.source;
    } else {
      // Workbench validates a serialized model. An empty depends_on list, for
      // example, disappears in that round trip without changing the workbook.
      const serialized = serializeWorkbook(workbook);
      source =
        original && previous && serializeWorkbook(previous) === serialized
          ? original.source
          : Buffer.from(serialized);
    }
    const parsed = parseWorkbook(source.toString('utf8'));
    if (!parsed.workbook || parsed.warnings?.length)
      throw new Error(parsed.errors?.[0] ?? 'Expected workbook cells');
  }
  const bytes =
    format === 'mtsw'
      ? source
      : original && prior && source.equals(prior.source)
        ? original.bytes
        : encodeDistribution(source, prior?.info);
  return publish(path, bytes, same && !options.createOnly ? original : undefined);
}
