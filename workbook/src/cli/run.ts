import { parseArgs } from 'node:util';
import { saveDocument } from '../execution/document-file.js';
import { updateWorkbookResults } from '../execution/worker-protocol.js';
import { parseWorkbook } from '../document/parser.js';
import { createExecutor } from '../execution/executor.js';
import { formatResult } from '../render/formatter.js';
import { type CellResult, type RunResult } from '../types.js';
import { runWorkbookForCli, runWorkbookWithTimeout } from '../timeout-runner.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, readFile, bullets, errMessage } from './helpers.js';

function statusMark(status: CellResult['status']): string {
  return status === 'success' || status === 'pass' ? '✓' : '✗';
}

function humanCellLine(cell: CellResult): string {
  const mark = statusMark(cell.status);
  const body =
    cell.status === 'error' || cell.status === 'fail'
      ? (cell.error ?? '(failed)')
      : formatResult(cell.output);
  return `${mark} ${cell.id} (${cell.type}): ${body}`;
}

function failureSummary(cells: CellResult[]): string {
  const failures = cells.filter((c) => c.status === 'error' || c.status === 'fail');
  if (failures.length === 0) return '';
  return `${failures.length} cell(s) failed:\n${bullets(failures.map((c) => `${c.id}: ${c.error ?? '(failed)'}`))}`;
}

/**
 * Cell results in --json shape. In-process runs use raw values and --timeout
 * runs use formatted worker strings, including with --write. An absent output
 * is null. The envelope's replacer handles cycles and BigInt.
 */
function jsonCells(cells: CellResult[]): unknown[] {
  return cells.map((c) => ({
    id: c.id,
    type: c.type,
    status: c.status,
    output: c.output ?? null,
    error: c.error ?? null,
  }));
}

/** Failed/errored cells as a problems[] list for the envelope. */
function failureList(cells: CellResult[]): string[] {
  return cells
    .filter((c) => c.status === 'error' || c.status === 'fail')
    .map((c) => `${c.id}: ${c.error ?? '(failed)'}`);
}

/**
 * Run a workbook file (`mtsw run`) and report each cell result.
 *
 * The command first checks the optional `--expect-hash` SHA-256, then parses the file.
 * With `--timeout <ms>`, the run occurs in a worker thread that is terminated when the
 * budget expires. `--timeout` refuses `-c` and `-v`. Without `--timeout`, the run uses
 * `runReport()`, so one failed cell does not stop the other cells. `--write` stores the
 * results back into the file with an atomic write.
 *
 * @param args - Command arguments after `run`.
 * @returns Exit code 0 if every reported cell succeeds or passes. Exit code 1 for a
 * usage, read, hash, parse, unknown-cell, timeout or write error, or for any failed cell.
 */
export async function runCommand(args: string[]): Promise<CommandResult> {
  const json = args.includes('--json');
  const fail = (problems: string[], data: unknown = null): CommandResult =>
    json
      ? { stdout: jsonEnvelope('run', false, data, problems), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problems.join('\n'), exitCode: 1 };

  // Parse the whole request before opening a document. Missing or ambiguous
  // options must never downgrade a bounded or selected run to a full execution.
  let options;
  try {
    options = parseArgs({
      args,
      allowPositionals: true,
      options: {
        cell: { type: 'string', short: 'c', multiple: true },
        timeout: { type: 'string', multiple: true },
        'expect-hash': { type: 'string', multiple: true },
        verbose: { type: 'boolean', short: 'v' },
        trust: { type: 'boolean' },
        write: { type: 'boolean' },
        json: { type: 'boolean' },
      },
    });
  } catch (error) {
    return fail([errMessage(error)]);
  }
  const { values, positionals } = options;
  if (
    positionals.length !== 1 ||
    [values.cell, values.timeout, values['expect-hash']].some(
      (items) => items && items.length !== 1
    )
  ) {
    return fail([
      'Usage: mtsw run <file> [-c <id>] [-v] [--json] [--write] [--trust] [--timeout <ms>] [--expect-hash <sha256>]',
    ]);
  }

  const file = positionals[0];
  const read = readFile(file);
  if ('error' in read) return fail([read.error]);
  if (read.format === 'mdz' && !values.trust) {
    return fail(['Inspect this MDZ workbook first. Use --trust only to run reviewed source.']);
  }

  const expectHash = values['expect-hash']?.[0];
  if (expectHash !== undefined) {
    const actual = read.sha256;
    if (actual.toLowerCase() !== expectHash.toLowerCase()) {
      return fail([`--expect-hash mismatch: file SHA-256 is ${actual}, expected ${expectHash}`]);
    }
  }

  const parsed = parseWorkbook(read.content);
  if (!parsed.success) {
    const problems = parsed.errors ?? [];
    return json
      ? fail(problems, { cells: [] })
      : {
          stdout: '',
          stderr: `Parse errors:\n${bullets(problems)}`,
          exitCode: 1,
        };
  }

  const cellId = values.cell?.[0];
  if (cellId !== undefined && !parsed.workbook!.cells.some((c) => c.id === cellId)) {
    return json
      ? fail([`No such cell: '${cellId}'`], { cells: [] })
      : {
          stdout: '',
          stderr: `No such cell: '${cellId}'`,
          exitCode: 1,
        };
  }

  const timeoutStr = values.timeout?.[0];
  const verbose = values.verbose;
  let report: RunResult;
  let writeCells: CellResult[] | undefined;
  const events: string[] = [];

  if (timeoutStr !== undefined) {
    const timeoutMs = Number(timeoutStr);
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      return fail([`--timeout must be a positive number of milliseconds (got '${timeoutStr}')`]);
    }
    if (cellId !== undefined || verbose) {
      return fail([
        '--timeout does not support -c/--cell or -v/--verbose (it runs the whole workbook, in a worker, to completion or termination)',
      ]);
    }
    try {
      if (values.write) {
        ({ report, writeCells } = await runWorkbookForCli(read.content, { timeoutMs }));
      } else {
        report = await runWorkbookWithTimeout(read.content, { timeoutMs });
      }
    } catch (error) {
      return fail([error instanceof Error ? error.message : String(error)], { cells: [] });
    }
  } else {
    const executor = createExecutor(parsed.workbook!);
    if (verbose) {
      executor.on((event) => events.push(`[${event.type}] ${event.cellId ?? ''}`.trimEnd()));
    }
    report = await executor.runReport(cellId !== undefined ? { only: cellId } : {});
  }

  const problems = report.ok ? [] : failureList(report.cells);
  const humanFailures = report.ok ? '' : failureSummary(report.cells);

  if (values.write) {
    try {
      saveDocument(file, updateWorkbookResults(parsed.workbook!, writeCells ?? report.cells), read);
    } catch (error) {
      return fail([`Failed to write '${file}': ${errMessage(error)}`], {
        cells: jsonCells(report.cells),
      });
    }
    if (json) {
      const stdout = jsonEnvelope(
        'run',
        report.ok,
        { cells: jsonCells(report.cells), written: file },
        problems
      );
      return { stdout, stderr: '', exitCode: report.ok ? 0 : 1 };
    }
    // Keep stdout clean for pipelines; confirmation + any failures to stderr.
    return {
      stdout: '',
      stderr: [`Updated ${file}`, humanFailures].filter(Boolean).join('\n'),
      exitCode: report.ok ? 0 : 1,
    };
  }

  if (json) {
    const stdout = jsonEnvelope('run', report.ok, { cells: jsonCells(report.cells) }, problems);
    return { stdout, stderr: '', exitCode: report.ok ? 0 : 1 };
  }

  const body = report.cells.map(humanCellLine).join('\n');
  const stdout = verbose && events.length > 0 ? `${events.join('\n')}\n\n${body}` : body;
  return { stdout, stderr: humanFailures, exitCode: report.ok ? 0 : 1 };
}
