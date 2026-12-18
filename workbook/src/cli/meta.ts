import { writeFileAtomic } from '../execution/fs-atomic.js';
import { parseWorkbook, serializeWorkbook } from '../document/parser.js';
import { setMetadata } from '../document/edit.js';
import { type Workbook } from '../types.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, flagValue, readFile, errMessage, positionals } from './helpers.js';

/**
 * Read or change the workbook metadata (`mtsw meta get|set`).
 *
 * `set` accepts `--title`, `--author`, `--description` and `--tags` (a comma-separated
 * list). `set` writes the file with an atomic write.
 *
 * @param args - Command arguments after `meta`. The first argument is `get` or `set`.
 * @returns Exit code 0 on success. Exit code 1 for a usage, read, parse or write
 * error, or for `set` with no field to change.
 */
export function metaCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const fail = (problems: string[]): CommandResult =>
    json
      ? { stdout: jsonEnvelope('meta', false, null, problems), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problems.join('\n'), exitCode: 1 };

  const verb = args[0];
  if (verb !== 'get' && verb !== 'set') return fail(['Usage: mtsw meta <get|set> <file> ...']);
  const vargs = args.slice(1);
  const file = positionals(vargs)[0];
  if (!file) return fail([`Usage: mtsw meta ${verb} <file> ...`]);

  const read = readFile(file);
  if (read.error) return fail([read.error]);
  const parsed = parseWorkbook(read.content!);
  if (!parsed.success) return fail(parsed.errors ?? ['Parse error']);
  const wb = parsed.workbook!;

  if (verb === 'get') {
    if (json)
      return { stdout: jsonEnvelope('meta', true, wb.metadata, []), stderr: '', exitCode: 0 };
    const lines = Object.entries(wb.metadata).map(
      ([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`
    );
    return { stdout: lines.join('\n') || '(no metadata)', stderr: '', exitCode: 0 };
  }

  const changes: { title?: string; author?: string; description?: string; tags?: string[] } = {};
  const title = flagValue(vargs, '--title');
  if (title !== undefined) changes.title = title;
  const author = flagValue(vargs, '--author');
  if (author !== undefined) changes.author = author;
  const description = flagValue(vargs, '--description');
  if (description !== undefined) changes.description = description;
  const tags = flagValue(vargs, '--tags');
  if (tags !== undefined)
    changes.tags = tags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  if (Object.keys(changes).length === 0) {
    return fail(['meta set requires at least one of --title/--author/--description/--tags']);
  }

  let next: Workbook;
  try {
    next = setMetadata(wb, changes);
  } catch (error) {
    return fail([errMessage(error)]);
  }
  try {
    writeFileAtomic(file, serializeWorkbook(next));
  } catch (error) {
    return fail([`Failed to write '${file}': ${errMessage(error)}`]);
  }
  if (json)
    return { stdout: jsonEnvelope('meta', true, next.metadata, []), stderr: '', exitCode: 0 };
  return { stdout: '', stderr: `Updated metadata in ${file}`, exitCode: 0 };
}
