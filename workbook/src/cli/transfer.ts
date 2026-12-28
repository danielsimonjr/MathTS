import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { parseArgs } from 'node:util';
import { Document, isNode, visit } from 'yaml';
import { readBounded, createExclusive } from '../execution/file-bytes.js';
import { extractWorkbook, packWorkbook, readSourceDocument } from '../document/mdz.js';
import { stringifySource } from '../document/update-source.js';
import { MAX_ARCHIVE_BYTES, MAX_SOURCE_BYTES } from '../document/mdz-zip.js';
import { errMessage, jsonEnvelope } from './helpers.js';
import type { CommandResult } from './types.js';

// Strip unlisted fields rather than trying to identify private metadata by key.
// Cell content (including code, Markdown and data) is still visible to every reader.
function redactedSource(source: Buffer): Buffer {
  const { workbook, document: raw } = readSourceDocument(source);
  // Retain structured data and original numeric tokens. Reconstructing cell
  // content from the execution model could round unquoted identifiers.
  const clean = new Document({
    version: workbook.version,
    metadata: {},
    runtime: {
      ...workbook.runtime,
      timeout:
        workbook.runtime.timeout === undefined
          ? undefined
          : raw.getIn(['runtime', 'timeout'], true),
    },
    cells: workbook.cells.map(({ id, type, dependsOn }, index) => ({
      id,
      [type]: raw.getIn(['cells', index, type], true),
      depends_on: dependsOn,
    })),
  });
  visit(clean, (_key, node) => {
    if (isNode(node)) {
      delete node.comment;
      delete node.commentBefore;
      if ('anchor' in node) delete node.anchor;
    }
  });
  return Buffer.from(stringifySource(clean));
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
  const usage = `Usage: mtsw ${verb} <input${from}> -o <new${to}>${command === 'pack' ? ' [--redact]' : ''} [--json]`;
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o', multiple: true },
        format: { type: 'string', short: 'f', multiple: true },
        'no-run': { type: 'boolean' },
        redact: { type: 'boolean' },
        json: { type: 'boolean' },
      },
    });
    if (command === 'export') {
      if (values.format?.length !== 1 || values.format[0] !== 'mdz') throw new Error(usage);
    } else if (values.format || values['no-run']) {
      throw new Error(usage);
    }
    if (values.redact && command !== 'pack') throw new Error(usage);
    if (positionals.length !== 1 || values.output?.length !== 1) throw new Error(usage);
    const input = positionals[0];
    const path = values.output[0];
    if (extname(input).toLowerCase() !== from || extname(path).toLowerCase() !== to) {
      throw new Error(usage);
    }

    const raw = readBounded(input, pack ? MAX_SOURCE_BYTES : MAX_ARCHIVE_BYTES);
    const source = values.redact ? redactedSource(raw) : raw;
    const output = pack ? packWorkbook(source) : extractWorkbook(source);
    const sourceSha256 = createHash('sha256')
      .update(pack ? source : output)
      .digest('hex');
    createExclusive(path, output);
    const data = {
      path,
      bytes: output.length,
      sourceSha256,
      ...(values.redact ? { redacted: true } : {}),
    };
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
