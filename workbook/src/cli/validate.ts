import { parseWorkbook } from '../document/parser.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, readFile, bullets } from './helpers.js';
import { computeProblems } from './problems.js';

/**
 * Parse a workbook file and list its problems (`mtsw validate`). The command does not
 * run the cells.
 *
 * @param args - Command arguments after `validate`.
 * @returns Exit code 0 if the file has no problems. Exit code 1 for a usage or read
 * error, or if the file has one or more problems.
 */
export function validateCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const file = firstPositional(args);
  if (!file) {
    return json
      ? {
          stdout: jsonEnvelope('validate', false, null, ['Usage: mtsw validate <file>']),
          stderr: '',
          exitCode: 1,
        }
      : { stdout: '', stderr: 'Usage: mtsw validate <file>', exitCode: 1 };
  }

  const read = readFile(file);
  if ('error' in read) {
    return json
      ? { stdout: jsonEnvelope('validate', false, null, [read.error]), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: read.error, exitCode: 1 };
  }

  const parsed = parseWorkbook(read.content);
  const problems = computeProblems(parsed);
  const ok = problems.length === 0;
  const cellCount = parsed.workbook ? parsed.workbook.cells.length : 0;

  if (json) {
    return {
      stdout: jsonEnvelope('validate', ok, { cellCount }, problems),
      stderr: '',
      exitCode: ok ? 0 : 1,
    };
  }
  if (ok) {
    return { stdout: `OK: '${file}' is valid (${cellCount} cell(s))`, stderr: '', exitCode: 0 };
  }
  return { stdout: '', stderr: `Invalid workbook:\n${bullets(problems)}`, exitCode: 1 };
}
