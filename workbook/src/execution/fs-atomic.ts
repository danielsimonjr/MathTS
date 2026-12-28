/**
 * Atomic file write shared by the CLI write commands and the serve session.
 */

import {
  closeSync,
  fchmodSync,
  lstatSync,
  openSync,
  readSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from 'node:fs';

/**
 * Reserve MDZ paths for the binary workbook writer.
 *
 * @param path - The requested input or output filename.
 * @returns Whether the .mdz suffix matches, including case and trailing Windows aliases.
 */
export function isMdzPath(path: string): boolean {
  return /\.mdz[. ]*$/i.test(path);
}

/** Recognize ordinary ZIP headers, including an empty or split archive. */
export function hasZipHeader(bytes: Buffer): boolean {
  return bytes.length >= 4 && [0x04034b50, 0x06054b50, 0x08074b50].includes(bytes.readUInt32LE(0));
}

/** Keep plain-text exports away from archives, even if someone renamed one. */
export function assertTextTarget(file: string): void {
  if (isMdzPath(file)) throw new Error('Use mtsw pack to create an MDZ archive');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return;
  if (!stat.isFile()) throw new Error('Expected a regular output file');
  const fd = openSync(file, 'r');
  try {
    const bytes = Buffer.alloc(4);
    if (readSync(fd, bytes, 0, 4, 0) === 4 && hasZipHeader(bytes)) {
      throw new Error('Refusing to overwrite a ZIP archive with text');
    }
  } finally {
    closeSync(fd);
  }
}

let counter = 0;

/** Rename attempts before the error is thrown. */
const RENAME_ATTEMPTS = 12;

/**
 * Error codes of a rename that fails because another process holds the target open. On Windows a
 * reader of the target (an antivirus scan, the search indexer) makes the rename fail with
 * `EPERM`, `EBUSY` or `EACCES` until it lets go.
 */
const LOCK_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);

/** Options for tests: the rename to use and how to wait between attempts. */
export interface AtomicWriteOptions {
  rename?: typeof renameSync;
  sleepMs?: (ms: number) => void;
  beforeReplace?: () => void;
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Write `content` to `file` atomically: write a uniquely-named sibling temp
 * file (exclusive create, so a pre-planted symlink can't be hijacked), then
 * rename over the target (atomic on the same filesystem; replaces a symlink
 * rather than writing through it). A rename that fails because another process
 * holds the target open is retried a few times with a growing wait; any other
 * error is thrown at once. On any failure the temp file is removed.
 */
export function writeFileAtomic(
  file: string,
  content: string,
  options: AtomicWriteOptions = {}
): void {
  assertTextTarget(file);
  writeBytesAtomic(file, Buffer.from(content), options);
}

/** Stage verified workbook bytes in the destination directory before replacing a document. */
export function writeBytesAtomic(
  file: string,
  content: Buffer,
  options: AtomicWriteOptions = {}
): void {
  const rename = options.rename ?? renameSync;
  const sleep = options.sleepMs ?? sleepSync;
  const tmp = `${file}.${process.pid}.${counter++}.tmp`;
  const previous = lstatSync(file, { throwIfNoEntry: false });
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, content);
      // New files stay private. A replacement keeps the original's ordinary
      // permission bits, even when the writer's umask would strip group access.
      if (process.platform !== 'win32' && previous?.isFile()) {
        fchmodSync(fd, previous.mode & 0o777);
      }
    } finally {
      closeSync(fd);
    }
    for (let attempt = 1; ; attempt++) {
      options.beforeReplace?.();
      try {
        rename(tmp, file);
        return;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt >= RENAME_ATTEMPTS || code === undefined || !LOCK_CODES.has(code)) throw error;
        sleep(Math.min(10 * attempt, 50));
      }
    }
  } catch (error) {
    try {
      unlinkSync(tmp);
    } catch {
      // best-effort cleanup
    }
    throw error;
  }
}
