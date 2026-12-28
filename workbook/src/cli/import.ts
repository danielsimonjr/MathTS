import { readFileSync } from 'node:fs';
import { saveDocument, type DocumentFile } from '../execution/document-file.js';
import { serializeWorkbook, importWorkbook, parseWorkbook } from '../document/parser.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, flagValue, readFile, errMessage } from './helpers.js';

/**
 * Convert structured JSON/YAML or verified MDZ into a workbook (`mtsw import`). Input comes from a
 * file, or from stdin if the file argument is absent or `-`. With `-o`, the command
 * creates a new workbook. Otherwise it prints the source as YAML.
 *
 * @param args - Command arguments after `import`.
 * @returns Exit code 0 on success. Exit code 1 if no input is available, or for a
 * read, import or write error.
 */
export function importCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const fail = (problems: string[]): CommandResult =>
    json
      ? { stdout: jsonEnvelope('import', false, null, problems), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problems.join('\n'), exitCode: 1 };

  const file = firstPositional(args);
  let original: DocumentFile | undefined;
  let input: string;
  if (!file || file === '-') {
    if (process.stdin.isTTY) return fail(['Provide an input file, or pipe JSON/YAML to stdin']);
    try {
      input = readFileSync(0, 'utf-8');
    } catch (error) {
      return fail([`Failed to read stdin: ${errMessage(error)}`]);
    }
  } else {
    const read = readFile(file);
    if ('error' in read) return fail([read.error]);
    input = read.content;
    if (read.format === 'mdz') original = read;
  }

  const result = original ? parseWorkbook(input) : importWorkbook(input);
  if (!result.success || !result.workbook) return fail(result.errors ?? ['Import failed']);
  const count = result.workbook.cells.length;

  const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
  if (!outPath && (args.includes('-o') || args.includes('--output')))
    return fail(['Missing import output path']);
  if (outPath) {
    try {
      saveDocument(outPath, result.workbook, original, { createOnly: true });
    } catch (error) {
      return fail([`Failed to write '${outPath}': ${errMessage(error)}`]);
    }
    if (json)
      return {
        stdout: jsonEnvelope('import', true, { path: outPath, cells: count }, []),
        stderr: '',
        exitCode: 0,
      };
    return { stdout: '', stderr: `Imported ${count} cell(s) -> ${outPath}`, exitCode: 0 };
  }
  const content = original?.content ?? serializeWorkbook(result.workbook);
  if (json)
    return {
      stdout: jsonEnvelope('import', true, { content, cells: count }, []),
      stderr: '',
      exitCode: 0,
    };
  return { stdout: content, stderr: '', exitCode: 0 };
}
