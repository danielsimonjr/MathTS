import { randomUUID } from 'node:crypto';
import fs, {
  closeSync,
  constants,
  fstatSync,
  linkSync,
  openSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

/** Read from one descriptor, limiting allocation even if the file grows during the read. */
export function readBounded(path: string, limit: number): Buffer {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new Error('Expected a regular input file');
    if (stat.size > limit) throw new Error(`Input exceeds the ${limit} byte limit`);
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (!count) throw new Error('Input truncated during read');
      offset += count;
    }
    if (readSync(fd, Buffer.alloc(1), 0, 1, null)) throw new Error('Input grew during read');
    return bytes;
  } finally {
    closeSync(fd);
  }
}

/** Publish only a completed file. Linking fails if the destination exists, even a dangling symlink. */
export function createExclusive(path: string, bytes: Buffer): void {
  const tmp = join(dirname(path), `.mtsw-${randomUUID()}.tmp`);
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, bytes);
    } finally {
      closeSync(fd);
    }
    linkSync(tmp, path);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error(`Destination already exists: ${path}`, { cause: error });
    }
    throw error;
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // Cleanup cannot undo a published file or replace the primary write error.
    }
  }
}
