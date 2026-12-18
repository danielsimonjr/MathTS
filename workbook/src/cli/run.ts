import { createHash } from 'node:crypto';
import { writeFileAtomic } from '../execution/fs-atomic.js';
import { parseWorkbook, serializeWorkbook } from '../document/parser.js';
import { createExecutor } from '../execution/executor.js';
import { formatResult } from '../render/formatter.js';
import { type CellResult, type Workbook, type RunResult } from '../types.js';
import { runWorkbookWithTimeout } from '../timeout-runner.js';
import { type CommandResult } from './types.js';
import {
  jsonEnvelope,
  firstPositional,
  flagValue,
  readFile,
  bullets,
  errMessage,
} from './helpers.js';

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

/** Write a run's results back onto the workbook cells (for `run --write`). */
function applyResults(workbook: Workbook, results: CellResult[]): void {
  for (const result of results) {
    const cell = workbook.cells.find((c) => c.id === result.id);
    if (!cell) continue;
    cell.output = result.output;
    cell.error = result.error;
  }
}

/**
 * Cell results in --json shape. `output` is the raw value (same convention as
 * `describe`, so the GUI sees one type for the field); `null` when absent. The
 * envelope's cycle/BigInt-safe replacer keeps even exotic live values safe.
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

  const file = firstPositional(args);
  if (!file) {
    return json
      ? fail(['Usage: mtsw run <file> [-c <id>] [-v] [--json] [--write]'])
      : {
          stdout: '',
          stderr: 'Usage: mtsw run <file> [-c <id>] [-v] [--json] [--write]',
          exitCode: 1,
        };
  }

  const read = readFile(file);
  if (read.error) return fail([read.error]);

  const expectHash = flagValue(args, '--expect-hash');
  if (expectHash !== undefined) {
    const actual = createHash('sha256').update(read.content!, 'utf8').digest('hex');
    if (actual.toLowerCase() !== expectHash.toLowerCase()) {
      return fail([`--expect-hash mismatch: file SHA-256 is ${actual}, expected ${expectHash}`]);
    }
  }

  const parsed = parseWorkbook(read.content!);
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

  const cellId = flagValue(args, '-c') ?? flagValue(args, '--cell');
  if (cellId !== undefined && !parsed.workbook!.cells.some((c) => c.id === cellId)) {
    return json
      ? fail([`No such cell: '${cellId}'`], { cells: [] })
      : {
          stdout: '',
          stderr: `No such cell: '${cellId}'`,
          exitCode: 1,
        };
  }

  const timeoutStr = flagValue(args, '--timeout');
  const verbose = args.includes('-v') || args.includes('--verbose');
  let report: RunResult;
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
      report = await runWorkbookWithTimeout(read.content!, { timeoutMs });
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

  if (args.includes('--write')) {
    applyResults(parsed.workbook!, report.cells);
    try {
      writeFileAtomic(file, serializeWorkbook(parsed.workbook!));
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
