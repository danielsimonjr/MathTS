import { createHash, randomUUID } from 'node:crypto';
import fs, {
  closeSync,
  constants,
  fstatSync,
  linkSync,
  openSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { extractWorkbook, packWorkbook } from '../document/mdz.js';
import { MAX_ARCHIVE_BYTES, MAX_SOURCE_BYTES } from '../document/mdz-zip.js';
import { errMessage, jsonEnvelope } from './helpers.js';
import type { CommandResult } from './types.js';

/** Read from one descriptor, limiting allocation even if the file grows during the read. */
function readBounded(path: string, limit: number): Buffer {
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
function createExclusive(path: string, bytes: Buffer): void {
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

/**
 * Transfer the original workbook bytes without invoking the render/export execution path.
 * Both operations require explicit paths and never overwrite the destination.
 *
 * @param command - CLI name, including the static `export --format mdz` alias.
 * @param args - Arguments after the command name.
 * @returns The destination and byte count, or a diagnostic with exit code 1.
 */
export function transferCommand(
  command: 'pack' | 'extract' | 'export',
  args: string[]
): CommandResult {
  const json = args.includes('--json');
  const pack = command !== 'extract';
  const [from, to] = pack ? ['.mtsw', '.mdz'] : ['.mdz', '.mtsw'];
  const verb = command === 'export' ? 'export --format mdz' : command;
  const usage = `Usage: mtsw ${verb} <input${from}> -o <new${to}> [--json]`;
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o', multiple: true },
        format: { type: 'string', short: 'f', multiple: true },
        'no-run': { type: 'boolean' },
        json: { type: 'boolean' },
      },
    });
    if (command === 'export') {
      if (values.format?.length !== 1 || values.format[0] !== 'mdz') throw new Error(usage);
    } else if (values.format || values['no-run']) {
      throw new Error(usage);
    }
    if (positionals.length !== 1 || values.output?.length !== 1) throw new Error(usage);
    const input = positionals[0];
    const path = values.output[0];
    if (extname(input).toLowerCase() !== from || extname(path).toLowerCase() !== to) {
      throw new Error(usage);
    }

    const source = readBounded(input, pack ? MAX_SOURCE_BYTES : MAX_ARCHIVE_BYTES);
    const output = pack ? packWorkbook(source) : extractWorkbook(source);
    const sourceSha256 = createHash('sha256')
      .update(pack ? source : output)
      .digest('hex');
    createExclusive(path, output);
    const data = { path, bytes: output.length, sourceSha256 };
    return {
      stdout: json ? jsonEnvelope(command, true, data) : `Created ${path} (${data.bytes} bytes)`,
      stderr: '',
      exitCode: 0,
    };
  } catch (error) {
    const message = errMessage(error);
    return {
      stdout: json ? jsonEnvelope(command, false, null, [message]) : '',
      stderr: json ? '' : message,
      exitCode: 1,
    };
  }
}
