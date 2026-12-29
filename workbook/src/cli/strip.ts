import { saveDocument } from '../execution/document-file.js';
import { parseWorkbook, serializeWorkbook, stripOutputs } from '../document/parser.js';
import { type CommandResult } from './types.js';
import { firstPositional, readFile, bullets, errMessage, jsonEnvelope } from './helpers.js';

/**
 * Remove the stored outputs from a workbook file (`mtsw strip`). The command prints the
 * result. With `-w` or `--write`, the command writes the result back into the file with
 * an atomic write.
 *
 * @param args - Command arguments after `strip`.
 * @returns Exit code 0 on success. Exit code 1 for a usage, read, parse or write error.
 */
export function stripCommand(args: string[]): CommandResult {
  if (args.includes('--json')) {
    return {
      stdout: jsonEnvelope('strip', false, null, [
        'strip has no --json output. Omit --json to strip workbook outputs.',
      ]),
      stderr: '',
      exitCode: 1,
    };
  }

  const file = firstPositional(args);
  if (!file) {
    return { stdout: '', stderr: 'Usage: mtsw strip <file> [-w|--write]', exitCode: 1 };
  }

  const read = readFile(file);
  if ('error' in read) return { stdout: '', stderr: read.error, exitCode: 1 };

  const parsed = parseWorkbook(read.content);
  if (!parsed.success) {
    return { stdout: '', stderr: `Parse errors:\n${bullets(parsed.errors ?? [])}`, exitCode: 1 };
  }

  const clean = stripOutputs(parsed.workbook!);

  if (args.includes('-w') || args.includes('--write')) {
    try {
      saveDocument(file, clean, read);
    } catch (error) {
      return { stdout: '', stderr: `Failed to write '${file}': ${errMessage(error)}`, exitCode: 1 };
    }
    return { stdout: '', stderr: `Stripped outputs -> ${file}`, exitCode: 0 };
  }

  return { stdout: serializeWorkbook(clean), stderr: '', exitCode: 0 };
}
