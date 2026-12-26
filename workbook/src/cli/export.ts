import { leanCommand } from './lean.js';
import { writeFileAtomic } from '../execution/fs-atomic.js';
import { parseWorkbook } from '../document/parser.js';
import { createExecutor } from '../execution/executor.js';
import { formatResult } from '../render/formatter.js';
import { type CellResult, type RunResult } from '../types.js';
import { parse } from '@danielsimonjr/mathts-functions';
import { toHTML } from '../render/html.js';
import { toTeX } from '../render/tex.js';
import { toPDF } from '../render/pdf.js';
import { toIpynb } from '../render/ipynb.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, flagValue, readFile, errMessage } from './helpers.js';
import { buildRenderDoc } from './render.js';

/**
 * Export a workbook as HTML, TeX, JSON, PDF or ipynb (`mtsw export`).
 *
 * Lean export is static. Other formats run the workbook first, unless `--no-run` is given. If the run fails as a
 * whole (a result with the id `(workbook)`, for example a dependency cycle), the export
 * stops with exit code 1. The `json` format needs a run. The `pdf` format needs `-o`.
 * Without `-o`, the rendered text goes to stdout.
 *
 * @param args - Command arguments after `export`.
 * @returns Exit code 0 on success. Exit code 1 for an unknown format, a usage, read,
 * parse or write error, a whole-run failure, or a PDF render error.
 */
export async function exportCommand(args: string[]): Promise<CommandResult> {
  const json = args.includes('--json');
  const fail = (problems: string[]): CommandResult =>
    json
      ? { stdout: jsonEnvelope('export', false, null, problems), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problems.join('\n'), exitCode: 1 };

  // Alternate spellings must never turn a static Lean request into a default HTML run.
  const formats = args.flatMap((a, i) =>
    a === '--format' || a === '-f' ? [args[i + 1]] : a.startsWith('--format=') ? [a.slice(9)] : []
  );
  if (formats.includes('lean') && formats.length > 1) return fail(['Conflicting export formats']);
  const format = formats[0] ?? 'html';
  if (format === 'lean') return leanCommand(args, 'export');
  if (
    format !== 'html' &&
    format !== 'tex' &&
    format !== 'json' &&
    format !== 'pdf' &&
    format !== 'ipynb'
  ) {
    return fail([`Unknown format '${format}' (supported: html, tex, json, pdf, ipynb, lean)`]);
  }

  const file = firstPositional(args);
  if (!file)
    return fail([
      'Usage: mtsw export <file> [--format html|tex|json|pdf|ipynb|lean] [--fragment] [-o out] [--no-run]',
    ]);

  const read = readFile(file);
  if (read.error) return fail([read.error]);
  const parsed = parseWorkbook(read.content!);
  if (!parsed.success) return fail(parsed.errors ?? ['Parse error']);
  const workbook = parsed.workbook!;

  let byId: Map<string, CellResult> | null = null;
  let report: RunResult | null = null;
  if (!args.includes('--no-run')) {
    report = await createExecutor(workbook).runReport();
    // A whole-run failure (e.g. a dependency cycle) surfaces as a synthetic
    // '(workbook)' result that maps to no real cell — fail loudly rather than
    // emit a misleading "nothing ran" document with exit 0.
    const fatal = report.cells.find((r) => r.id === '(workbook)');
    if (fatal) return fail([fatal.error ?? 'workbook run failed']);
    byId = new Map(report.cells.map((r) => [r.id, r]));
  }

  if (format === 'json') {
    // Unlike html/tex (which can render a static, never-run document), the
    // json export IS the run report — there's nothing meaningful to emit
    // with --no-run.
    if (!report) {
      return fail(['--format json requires running the notebook (remove --no-run)']);
    }
    const payload = {
      ok: report.ok,
      cells: report.cells.map((c) => ({
        id: c.id,
        type: c.type,
        status: c.status,
        output: c.output === undefined ? undefined : formatResult(c.output),
        error: c.error,
      })),
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
    if (outPath) {
      try {
        writeFileAtomic(outPath, jsonStr);
      } catch (error) {
        return fail([`Failed to write '${outPath}': ${errMessage(error)}`]);
      }
      if (json)
        return {
          stdout: jsonEnvelope(
            'export',
            true,
            { path: outPath, bytes: Buffer.byteLength(jsonStr) },
            []
          ),
          stderr: '',
          exitCode: 0,
        };
      return {
        stdout: '',
        stderr: `Exported ${file} -> ${outPath} (${Buffer.byteLength(jsonStr)} bytes)`,
        exitCode: 0,
      };
    }
    return { stdout: jsonStr, stderr: '', exitCode: 0 };
  }

  if (format === 'pdf') {
    const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
    if (!outPath) return fail(['--format pdf requires an output path: -o <file.pdf>']);
    try {
      await toPDF(buildRenderDoc(workbook, byId), outPath, { parse });
    } catch (error) {
      return fail([`PDF export failed: ${errMessage(error)}`]);
    }
    return json
      ? { stdout: jsonEnvelope('export', true, { path: outPath }, []), stderr: '', exitCode: 0 }
      : { stdout: '', stderr: `Exported ${file} -> ${outPath}`, exitCode: 0 };
  }

  const fragment = args.includes('--fragment');
  const rendered =
    format === 'tex'
      ? toTeX(buildRenderDoc(workbook, byId), { parse, fragment })
      : format === 'ipynb'
        ? toIpynb(buildRenderDoc(workbook, byId))
        : toHTML(buildRenderDoc(workbook, byId), { parse });
  const bytes = Buffer.byteLength(rendered, 'utf-8');
  const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');

  if (outPath) {
    try {
      writeFileAtomic(outPath, rendered);
    } catch (error) {
      return fail([`Failed to write '${outPath}': ${errMessage(error)}`]);
    }
    if (json)
      return {
        stdout: jsonEnvelope('export', true, { path: outPath, bytes }, []),
        stderr: '',
        exitCode: 0,
      };
    return { stdout: '', stderr: `Exported ${file} -> ${outPath} (${bytes} bytes)`, exitCode: 0 };
  }
  if (json) return { stdout: jsonEnvelope('export', true, { bytes }, []), stderr: '', exitCode: 0 };
  return { stdout: rendered, stderr: '', exitCode: 0 };
}
