import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { saveDocument, savedPath, type DocumentFile } from '../execution/document-file.js';
import { serializeWorkbook, importWorkbook, parseWorkbook } from '../document/parser.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, readFile, errMessage, workbookTarget } from './helpers.js';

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

  let file: string | undefined;
  let outPath: string | undefined;
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o', multiple: true },
        format: { type: 'string', short: 'f', multiple: true },
        json: { type: 'boolean' },
      },
    });
    if (positionals.length > 1 || (values.output?.length ?? 0) > 1)
      return fail(['Specify one input and at most one output path']);
    file = positionals[0];
    outPath = values.output?.[0];
    if (values.output && !outPath?.trim()) return fail(['Missing import output path']);
    if (values.format) {
      if (!outPath) return fail(['--format requires an import output path (-o)']);
      outPath = workbookTarget(outPath, values.format).target;
    }
  } catch (error) {
    return fail([errMessage(error)]);
  }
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

  if (outPath) {
    try {
      const saved = saveDocument(outPath, result.workbook, original, { createOnly: true });
      outPath = savedPath(outPath, saved);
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
