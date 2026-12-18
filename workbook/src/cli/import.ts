import { readFileSync } from 'node:fs';
import { writeFileAtomic } from '../execution/fs-atomic.js';
import { serializeWorkbook, importWorkbook } from '../document/parser.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, flagValue, readFile, errMessage } from './helpers.js';

/**
 * Convert JSON or YAML input into a workbook (`mtsw import`). The input comes from a
 * file, or from stdin if the file argument is absent or `-`. With `-o`, the command
 * writes the result with an atomic write. Otherwise it prints the result.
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
    if (read.error) return fail([read.error]);
    input = read.content!;
  }

  const result = importWorkbook(input);
  if (!result.success || !result.workbook) return fail(result.errors ?? ['Import failed']);
  const content = serializeWorkbook(result.workbook);
  const count = result.workbook.cells.length;

  const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
  if (outPath) {
    try {
      writeFileAtomic(outPath, content);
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
  if (json)
    return {
      stdout: jsonEnvelope('import', true, { content, cells: count }, []),
      stderr: '',
      exitCode: 0,
    };
  return { stdout: content, stderr: '', exitCode: 0 };
}
