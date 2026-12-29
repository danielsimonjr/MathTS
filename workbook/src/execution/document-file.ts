/**
 * File boundary shared by the Node API, CLI, desktop and long-lived sessions.
 * Only this layer chooses a codec. Never retry a rejected MDZ as plain YAML.
 */
import { createHash } from 'node:crypto';
import { closeSync, lstatSync, openSync, unlinkSync } from 'node:fs';
import { basename, extname, relative, resolve } from 'node:path';
import { defaultWorkbookFormat } from '../document/contract.js';
import {
  encodeDistributionDetailed,
  readSource,
  validateSourceModel,
  verifyDistribution,
  type DocumentInfo,
  type VerifiedDistribution,
} from '../document/mdz.js';
import { MAX_ARCHIVE_BYTES, MAX_SOURCE_BYTES } from '../document/mdz-zip.js';
import {
  isV2Version,
  parseWorkbook,
  parseWorkbookSource,
  serializeWorkbook,
  validateWorkbookObject,
} from '../document/parser.js';
import { updateSourceDetailed } from '../document/update-source.js';
import type { Document } from 'yaml';
import type { ParseResult, Workbook } from '../types.js';
import { createExclusive, readBounded } from './file-bytes.js';
import { hasZipHeader, isMdzPath, writeBytesAtomic } from './fs-atomic.js';

const SUPPORTED_VERSIONS = new Set(['1.0', '1', '2.0', '2']);
const MAX_CANONICAL_CACHE = 16;
const PARSED_RESULT_SYMBOL = Symbol.for('mathts.workbook.parsedResult');
const canonicalYamlCache = new Map<string, string>();

interface CachedVerifiedMdz {
  sourceSha256: string;
  info: DocumentInfo;
  preview: Buffer;
  workbook: Workbook;
  /** One-shot unmutated YAML AST consumed at most once by an in-place edit. */
  document?: Document;
}

const verifiedMdzCache = new Map<string, CachedVerifiedMdz>();

function getCachedVerifiedMdz(
  bytesSha256: string,
  sourceSha256: string
): CachedVerifiedMdz | undefined {
  const hit = verifiedMdzCache.get(bytesSha256);
  if (hit !== undefined && hit.sourceSha256 === sourceSha256) {
    verifiedMdzCache.delete(bytesSha256);
    verifiedMdzCache.set(bytesSha256, hit);
    return hit;
  }
  return undefined;
}

function setCachedVerifiedMdz(bytesSha256: string, entry: CachedVerifiedMdz): void {
  const existing = verifiedMdzCache.get(bytesSha256);
  if (existing !== undefined) {
    if (entry.document === undefined && existing.document !== undefined) {
      entry = { ...entry, document: existing.document };
    }
    verifiedMdzCache.delete(bytesSha256);
  } else if (verifiedMdzCache.size >= MAX_CANONICAL_CACHE) {
    const oldest = verifiedMdzCache.keys().next().value;
    if (oldest !== undefined) verifiedMdzCache.delete(oldest);
  }
  verifiedMdzCache.set(bytesSha256, entry);
}

function getCachedCanonical(sourceSha256: string): string | undefined {
  const hit = canonicalYamlCache.get(sourceSha256);
  if (hit !== undefined) {
    canonicalYamlCache.delete(sourceSha256);
    canonicalYamlCache.set(sourceSha256, hit);
  }
  return hit;
}

function setCachedCanonical(sourceSha256: string, canonicalYaml: string): void {
  if (canonicalYamlCache.has(sourceSha256)) {
    canonicalYamlCache.delete(sourceSha256);
  } else if (canonicalYamlCache.size >= MAX_CANONICAL_CACHE) {
    const oldest = canonicalYamlCache.keys().next().value;
    if (oldest !== undefined) canonicalYamlCache.delete(oldest);
  }
  canonicalYamlCache.set(sourceSha256, canonicalYaml);
}

function assertSupportedVersion(version: string | undefined): void {
  if (version && !SUPPORTED_VERSIONS.has(version)) {
    throw new Error('Unsupported workbook version. Expected version 1.0 or 2.0.');
  }
}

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

/**
 * Choose a filename only for a new destination. Text API clients have always
 * been able to use literal extensionless paths. Keep those on rollback, for
 * version 2 and for existing files (including dangling symlinks). A missing
 * suffix must never redirect a read or an in-place write to a sibling.
 */
function creationPath(path: string, version: string): string {
  const name = basename(path);
  if (!name.trim() || name === '.' || name === '..' || /[\\/]$/.test(path)) {
    throw new Error('Expected a workbook filename');
  }
  if (extname(path) || name.startsWith('.') || isV2Version(version)) return path;
  if (lstatSync(path, { throwIfNoEntry: false })) return path;
  return defaultWorkbookFormat() === 'mdz' ? path + '.mdz' : path;
}

/** Retain a caller's relative spelling when reporting a newly appended suffix. */
export function savedPath(requested: string, saved: DocumentFile): string {
  return resolve(requested) === saved.path ? requested : requested + '.mdz';
}

function snapshot(
  path: string,
  bytes: Buffer,
  prevalidated = false,
  preverifiedMdz?: VerifiedDistribution
): DocumentFile {
  const format = fileFormat(path);
  if (format === 'mtsw' && hasZipHeader(bytes)) {
    throw new Error('This is a ZIP archive. Use a .mdz filename for a MathTS workbook.');
  }
  const mdz = format === 'mdz' ? (preverifiedMdz ?? verifyDistribution(bytes)) : undefined;
  const source = mdz?.source ?? bytes;
  const content = new TextDecoder('utf-8', { fatal: true }).decode(source);
  let parsedResult: ParseResult | undefined;
  if (!mdz) {
    if (content.includes('\0')) throw new Error('Unexpected binary data in a text workbook');
    if (!prevalidated) {
      parsedResult = parseWorkbookSource(content);
      assertSupportedVersion(parsedResult.workbook?.version);
    }
  } else {
    // The worker may edit its parsed snapshot. Keep the verified comparison
    // model private so an in-place edit cannot look like a no-op on save.
    parsedResult = { success: true, workbook: structuredClone(mdz.workbook) };
  }
  const sha256 = hash(bytes);
  const sourceSha256 = mdz ? hash(source) : sha256;
  if (mdz) {
    setCachedVerifiedMdz(sha256, {
      sourceSha256,
      info: mdz.info,
      preview: mdz.preview,
      workbook: mdz.workbook,
      document: mdz.document,
    });
  }
  const doc: DocumentFile = {
    path: resolve(path),
    format,
    bytes,
    source,
    content,
    sha256,
    sourceSha256,
    ...(mdz ? { documentId: mdz.info.id, preview: mdz.preview.toString('utf8') } : {}),
  };
  if (parsedResult !== undefined) {
    Object.defineProperty(doc, PARSED_RESULT_SYMBOL, {
      value: parsedResult,
      enumerable: false,
      configurable: true,
    });
  }
  return doc;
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

function publish(
  path: string,
  bytes: Buffer,
  previous?: DocumentFile,
  prevalidated = false,
  preverifiedMdz?: VerifiedDistribution
): DocumentFile {
  if (bytes.length > MAX_ARCHIVE_BYTES) throw new Error('Document exceeds 32 MiB');
  const written = snapshot(path, bytes, prevalidated, preverifiedMdz);
  if (previous) replace(previous, bytes);
  else createExclusive(path, bytes);
  return written;
}

/**
 * Create a workbook without execution. A new bare v1 name defaults to .mdz.
 * Use .mtsw for YAML. Version 2 and existing paths retain their text filename.
 * @param path - Document destination. Use the returned path for subsequent writes.
 * @param source - Workbook YAML to store, without evaluating it.
 * @param overwrite - Allow explicit replacement of an existing document of the same format.
 * @returns The persisted file snapshot.
 */
export function createDocument(path: string, source: string, overwrite = false): DocumentFile {
  const parsed = parseWorkbook(source);
  if (!parsed.workbook || parsed.warnings?.length)
    throw new Error(parsed.errors?.[0] ?? 'Expected workbook cells');
  assertSupportedVersion(parsed.workbook.version);
  const target = creationPath(path, parsed.workbook.version);
  const bytes = Buffer.from(source);
  const previous =
    overwrite && target === path && lstatSync(path, { throwIfNoEntry: false })
      ? readDocument(path)
      : undefined;
  // A .yaml or .yml path may belong to another application. Verify the same
  // snapshot used for replacement before accepting an explicit overwrite.
  if (previous && /\.ya?ml$/i.test(path)) {
    const existing = parseWorkbook(previous.content);
    if (!existing.workbook || existing.warnings?.length) {
      throw new Error('Refusing to replace a YAML file without valid workbook cells.');
    }
  }
  if (fileFormat(target) === 'mdz') {
    const encoded = encodeDistributionDetailed(bytes);
    return publish(target, encoded.bytes, previous, true, encoded);
  }
  return publish(target, bytes, previous, true);
}

/**
 * Persist approved edits without evaluating cells. Pass the original readDocument snapshot
 * for in-place writes. Save As and format conversions require a new destination.
 * Unchanged source and unmodified archives retain their exact bytes.
 * @param path - Destination. New bare v1 names default to .mdz. Use .mtsw for YAML.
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
  // Node's native relative() resolves both paths and folds case on Windows.
  // Determine replacement rights before appending an inferred extension.
  const same = original && relative(original.path, path) === '';
  const target = same ? path : creationPath(path, workbook.version);
  const format = fileFormat(target);
  const originalBytesHash = original ? hash(original.bytes) : undefined;
  const originalSourceHash = original ? hash(original.source) : undefined;
  if (
    original &&
    (originalBytesHash !== original.sha256 ||
      originalSourceHash !== original.sourceSha256 ||
      // Only cache canonical YAML derived from the actual source bytes.
      (original.format === 'mtsw' &&
        (originalSourceHash !== originalBytesHash ||
          original.content !== new TextDecoder('utf-8', { fatal: true }).decode(original.source))))
  ) {
    throw new Error('Document snapshot was modified. Reopen the file.');
  }
  let prior: VerifiedDistribution | undefined;
  let takePriorDocument: (() => Document | undefined) | undefined;
  if (original?.format === 'mdz') {
    const cached = getCachedVerifiedMdz(originalBytesHash!, originalSourceHash!);
    if (cached) {
      prior = {
        source: original.source,
        info: cached.info,
        preview: cached.preview,
        workbook: cached.workbook,
      };
      takePriorDocument = () => {
        const doc = cached.document;
        cached.document = undefined;
        return doc;
      };
    } else {
      prior = verifyDistribution(original.bytes);
      takePriorDocument = () => {
        const doc = prior?.document;
        if (prior) prior.document = undefined;
        return doc;
      };
    }
  }
  let source: Buffer;
  let canonicalForWritten: string | undefined;
  let prevalidated = false;
  let validatedForMdz: { raw: unknown; workbook: Workbook; document?: Document } | undefined;
  let sourceUnchanged = false;
  if (original && (prior || format === 'mdz')) {
    if (original.source.length > MAX_SOURCE_BYTES) throw new Error('Workbook exceeds 8 MiB');
    if (!prior) readSource(original.source);
    const updated = updateSourceDetailed(
      prior?.source ?? original.source,
      workbook,
      prior ? { workbook: prior.workbook, takeDocument: takePriorDocument } : undefined
    );
    source = updated.source;
    sourceUnchanged = updated.unchanged;
    if (updated.raw !== undefined) {
      validatedForMdz = {
        raw: updated.raw,
        workbook: updated.workbook,
        document: updated.document,
      };
    }
    if (format === 'mtsw') {
      if (validatedForMdz) {
        validateSourceModel(validatedForMdz.raw, validatedForMdz.workbook);
      } else if (!sourceUnchanged || !prior) {
        readSource(source);
      }
      prevalidated = true;
    }
  } else {
    const validated = validateWorkbookObject(workbook);
    if (!validated.workbook || validated.warnings?.length) {
      throw new Error(validated.errors?.[0] ?? 'Expected workbook cells');
    }
    assertSupportedVersion(validated.workbook.version);
    const serialized = serializeWorkbook(validated.workbook);
    canonicalForWritten = serialized;
    prevalidated = true;

    if (!original) {
      source = Buffer.from(serialized);
    } else if (original.content === serialized) {
      source = original.source;
    } else {
      let prevCanonical = getCachedCanonical(original.sourceSha256);
      if (prevCanonical === undefined) {
        const previous = parseWorkbook(original.content).workbook;
        if (previous) {
          prevCanonical = serializeWorkbook(previous);
          setCachedCanonical(original.sourceSha256, prevCanonical);
        }
      }
      source = prevCanonical === serialized ? original.source : Buffer.from(serialized);
    }
  }
  let bytes: Buffer;
  let preverifiedMdz: VerifiedDistribution | undefined;
  if (format === 'mtsw') {
    bytes = source;
  } else if (original && prior && (sourceUnchanged || source.equals(prior.source))) {
    bytes = original.bytes;
    preverifiedMdz = prior;
  } else {
    const encoded = encodeDistributionDetailed(source, prior?.info, validatedForMdz);
    bytes = encoded.bytes;
    preverifiedMdz = encoded;
  }
  const written = publish(
    target,
    bytes,
    same && !options.createOnly ? original : undefined,
    prevalidated,
    preverifiedMdz
  );
  if (canonicalForWritten !== undefined) {
    setCachedCanonical(written.sourceSha256, canonicalForWritten);
  }
  return written;
}
