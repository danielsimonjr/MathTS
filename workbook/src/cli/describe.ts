import { parseWorkbook } from '../document/parser.js';
import { describeData } from '../document/doc.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, readFile, bullets } from './helpers.js';
import { computeProblems } from './problems.js';

/**
 * Print the structure of a workbook file (`mtsw describe`): cells, types and the
 * dependency graph. With `--json`, include the document format and digests.
 * Use `--preview` to read the verified source-only Markdown in an MDZ archive.
 * The command does not run the cells.
 *
 * @param args - Command arguments after `describe`.
 * @returns Exit code 0 if the file parses with no problems, else exit code 1.
 */
export function describeCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const file = firstPositional(args);
  if (!file) {
    return json
      ? {
          stdout: jsonEnvelope('describe', false, null, ['Usage: mtsw describe <file>']),
          stderr: '',
          exitCode: 1,
        }
      : { stdout: '', stderr: 'Usage: mtsw describe <file>', exitCode: 1 };
  }

  const read = readFile(file);
  if ('error' in read) {
    return json
      ? { stdout: jsonEnvelope('describe', false, null, [read.error]), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: read.error, exitCode: 1 };
  }

  const identity = {
    format: read.format,
    sha256: read.sha256,
    sourceSha256: read.sourceSha256,
    documentId: read.documentId,
  };
  if (args.includes('--preview')) {
    if (read.preview === undefined) {
      const message = 'Only an MDZ workbook contains an embedded preview.';
      return json
        ? { stdout: jsonEnvelope('describe', false, null, [message]), stderr: '', exitCode: 1 }
        : { stdout: '', stderr: message, exitCode: 1 };
    }
    return {
      stdout: json
        ? jsonEnvelope('describe', true, { ...identity, preview: read.preview })
        : read.preview,
      stderr: '',
      exitCode: 0,
    };
  }
  const parsed = parseWorkbook(read.content);
  const problems = computeProblems(parsed);
  const ok = parsed.success && problems.length === 0;
  const data = { ...describeData(parsed.workbook), ...identity };
  const cells = data.cells;

  if (json) {
    return {
      stdout: jsonEnvelope('describe', ok, data, problems),
      stderr: '',
      exitCode: ok ? 0 : 1,
    };
  }

  if (!parsed.success) {
    return { stdout: '', stderr: `Parse errors:\n${bullets(problems)}`, exitCode: 1 };
  }
  const byType = cells.reduce<Record<string, number>>((acc, c) => {
    acc[c.type] = (acc[c.type] ?? 0) + 1;
    return acc;
  }, {});
  const summary = [
    `${data.metadata.title ?? '(untitled)'} — ${cells.length} cell(s)`,
    ...Object.entries(byType).map(([t, n]) => `  ${t}: ${n}`),
    problems.length ? `${problems.length} problem(s)` : 'no problems',
  ].join('\n');
  return { stdout: summary, stderr: '', exitCode: ok ? 0 : 1 };
}
