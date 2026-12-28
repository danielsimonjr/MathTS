import { readFileSync } from 'node:fs';
import { hasZipHeader, isMdzPath } from '../execution/fs-atomic.js';
import { saveDocument } from '../execution/document-file.js';
import { parseWorkbook, serializeWorkbook } from '../document/parser.js';
import { describeData } from '../document/doc.js';
import {
  addCell,
  editCell,
  removeCell,
  moveCell,
  renameCell,
  type CellPosition,
} from '../document/edit.js';
import { type Workbook, type CellType } from '../types.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, flagValue, readFile, errMessage, positionals } from './helpers.js';

/** Parse `--depends-on a,b` into a trimmed, de-duplicated, non-empty list. */
function parseDependsOn(args: string[]): string[] | undefined {
  const value = flagValue(args, '--depends-on');
  if (value === undefined) return undefined;
  return [
    ...new Set(
      value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ];
}

function parsePosition(args: string[]): CellPosition | undefined {
  const before = flagValue(args, '--before');
  if (before !== undefined) return { before };
  const after = flagValue(args, '--after');
  if (after !== undefined) return { after };
  const at = flagValue(args, '--at');
  if (at !== undefined) {
    const n = Number(at);
    if (!Number.isInteger(n)) throw new Error(`--at must be an integer (got '${at}')`);
    return { at: n };
  }
  return undefined;
}

/** Resolve cell content from --content (inline) or --content-file (path | - for stdin). */
function resolveContent(args: string[]): { content?: string; error?: string } {
  const inline = flagValue(args, '--content');
  const fromFile = flagValue(args, '--content-file');
  if (inline !== undefined && fromFile !== undefined) {
    return { error: 'Use only one of --content / --content-file' };
  }
  if (inline !== undefined) return { content: inline };
  if (fromFile !== undefined) {
    if (fromFile === '-') {
      if (process.stdin.isTTY) {
        return {
          error: 'No piped input for --content-file - (pipe content via stdin, or use --content)',
        };
      }
      try {
        return { content: readFileSync(0, 'utf-8') };
      } catch (error) {
        return { error: `Cannot read stdin: ${errMessage(error)}` };
      }
    }
    // Cell content is plain text, never an entire extracted workbook.
    if (isMdzPath(fromFile)) return { error: 'Expected a text file for --content-file' };
    try {
      const bytes = readFileSync(fromFile);
      if (hasZipHeader(bytes)) return { error: 'Expected a text file for --content-file' };
      return { content: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) };
    } catch (error) {
      return { error: `Cannot read file '${fromFile}': ${errMessage(error)}` };
    }
  }
  return {};
}

const CELL_VERBS = ['add', 'edit', 'rm', 'move', 'rename'];

/**
 * Add, edit, remove, move or rename one cell in a workbook file (`mtsw cell`).
 *
 * Each verb calls the related function in `edit.ts`. If that function throws, the
 * command writes nothing and returns exit code 1. `--dry-run` prints the result and
 * does not write. The command writes the file only if the content changed.
 *
 * @param args - Command arguments after `cell`. The first argument is the verb.
 * @returns Exit code 0 on success, which includes "no change". Exit code 1 for a
 * usage, read, parse, edit or write error.
 */
export function cellCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const fail = (problems: string[]): CommandResult =>
    json
      ? { stdout: jsonEnvelope('cell', false, null, problems), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problems.join('\n'), exitCode: 1 };

  const verb = args[0];
  if (!verb || !CELL_VERBS.includes(verb)) {
    return fail([`Usage: mtsw cell <${CELL_VERBS.join('|')}> <file> ...`]);
  }
  const vargs = args.slice(1);
  const pos = positionals(vargs);
  const file = pos[0];
  if (!file) return fail([`Usage: mtsw cell ${verb} <file> ...`]);

  const read = readFile(file);
  if ('error' in read) return fail([read.error]);
  const parsed = parseWorkbook(read.content);
  if (!parsed.success) return fail(parsed.errors ?? ['Parse error']);
  const wb = parsed.workbook!;

  let result: Workbook;
  let changedCells: string[] = [];
  try {
    switch (verb) {
      case 'add': {
        const id = flagValue(vargs, '--id');
        const type = flagValue(vargs, '--type') ?? flagValue(vargs, '-t');
        if (!id) return fail(['cell add requires --id']);
        if (!type) return fail(['cell add requires --type']);
        const content = resolveContent(vargs);
        if (content.error) return fail([content.error]);
        result = addCell(
          wb,
          {
            id,
            type: type as CellType,
            content: content.content,
            dependsOn: parseDependsOn(vargs),
          },
          parsePosition(vargs)
        );
        break;
      }
      case 'edit': {
        const id = pos[1];
        if (!id) return fail(['cell edit requires <id>']);
        const content = resolveContent(vargs);
        if (content.error) return fail([content.error]);
        const type = flagValue(vargs, '--type') ?? flagValue(vargs, '-t');
        const deps = parseDependsOn(vargs);
        const changes: { content?: string; type?: CellType; dependsOn?: string[] } = {};
        if (content.content !== undefined) changes.content = content.content;
        if (type !== undefined) changes.type = type as CellType;
        if (deps !== undefined) changes.dependsOn = deps;
        result = editCell(wb, id, changes);
        break;
      }
      case 'rm': {
        const id = pos[1];
        if (!id) return fail(['cell rm requires <id>']);
        const removed = removeCell(wb, id, { force: vargs.includes('--force') });
        result = removed.workbook;
        changedCells = removed.changedCells;
        break;
      }
      case 'move': {
        const id = pos[1];
        if (!id) return fail(['cell move requires <id>']);
        const position = parsePosition(vargs);
        if (!position) return fail(['cell move requires --before/--after/--at']);
        result = moveCell(wb, id, position);
        break;
      }
      case 'rename': {
        const oldId = pos[1];
        const newId = pos[2];
        if (!oldId || !newId) return fail(['cell rename requires <oldId> <newId>']);
        result = renameCell(wb, oldId, newId);
        break;
      }
      default:
        return fail([`Unknown cell verb: ${verb}`]);
    }
  } catch (error) {
    return fail([errMessage(error)]);
  }

  const after = serializeWorkbook(result);
  const changed = after !== serializeWorkbook(wb);

  if (vargs.includes('--dry-run')) {
    if (json) {
      const data = {
        dryRun: true,
        changed,
        content: after,
        ...(changedCells.length ? { changedCells } : {}),
      };
      return { stdout: jsonEnvelope('cell', true, data, []), stderr: '', exitCode: 0 };
    }
    return { stdout: after, stderr: '', exitCode: 0 };
  }

  if (changed) {
    try {
      saveDocument(file, result, read);
    } catch (error) {
      return fail([`Failed to write '${file}': ${errMessage(error)}`]);
    }
  }

  if (json) {
    const data = {
      changed,
      ...(changedCells.length ? { changedCells } : {}),
      ...describeData(result),
    };
    return { stdout: jsonEnvelope('cell', true, data, []), stderr: '', exitCode: 0 };
  }
  const note = changed ? `Updated ${file}` : `No change (${file})`;
  const detached = changedCells.length ? `\nDetached from: ${changedCells.join(', ')}` : '';
  return { stdout: '', stderr: note + detached, exitCode: 0 };
}
