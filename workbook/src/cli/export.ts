import { statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { leanCommand } from './lean.js';
import { assertTextTarget, writeFileAtomic } from '../execution/fs-atomic.js';
import { transferCommand } from './transfer.js';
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
import { jsonEnvelope, readFile, errMessage } from './helpers.js';
import { buildRenderDoc } from './render.js';

/** Keep existing abbreviated formats and single-dash output names (e.g. -o -final.html). */
function normalizeExportArgs(args: string[]): string[] {
  const normalized: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') return normalized.concat(args.slice(i));
    const next = args[i + 1];
    if (
      (arg === '-o' || arg === '--output') &&
      next &&
      /^-[^-].+/.test(next) &&
      !/^-([of]=|f(?:html|tex|json|pdf|ipynb|lean|mdz)$)/.test(next)
    ) {
      normalized.push('--output=' + next);
      i++;
    } else {
      normalized.push(arg.replace(/^-f=/, '--format=').replace(/^-o=/, '--output='));
    }
  }
  return normalized;
}

/** Compare the actual files, including relative names, linked directories and hard links. */
function assertExportTarget(input: string, output: string): void {
  assertTextTarget(output);
  const target = statSync(output, { bigint: true, throwIfNoEntry: false });
  if (!target) return;
  const source = statSync(input, { bigint: true });
  if (source.dev === target.dev && source.ino === target.ino) {
    throw new Error('Export output must be different from the input workbook.');
  }
}

/**
 * Export a workbook as HTML, TeX, JSON, PDF, ipynb, Lean or MDZ (`mtsw export`).
 *
 * Lean and MDZ outputs are static. Other formats run a YAML workbook unless
 * `--no-run` is given. MDZ inputs require both `--run` and `--trust` to run cells.
 * A whole-run failure (for example, a dependency cycle)
 * stops the export with exit code 1. JSON requires a run. PDF and MDZ require
 * an explicit output path. Other formats default to standard output.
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

  // Resolve output, format and consent together before any default HTML execution.
  const normalized = normalizeExportArgs(args);
  let options;
  try {
    options = parseArgs({
      args: normalized,
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o', multiple: true },
        format: { type: 'string', short: 'f', multiple: true },
        fragment: { type: 'boolean' },
        'no-run': { type: 'boolean' },
        run: { type: 'boolean' },
        trust: { type: 'boolean' },
        json: { type: 'boolean' },
      },
    });
  } catch (error) {
    return fail([errMessage(error)]);
  }
  const { values, positionals } = options;
  if (positionals.length !== 1)
    return fail([
      'Usage: mtsw export <file> [--format html|tex|json|pdf|ipynb|lean|mdz] [--fragment] [-o out] [--no-run]',
    ]);
  if ((values.format?.length ?? 0) > 1) return fail(['Conflicting export formats']);
  if ((values.output?.length ?? 0) > 1) return fail(['Specify only one export output path']);
  const file = positionals[0];
  const outPath = values.output?.[0];
  if (values.output && !outPath?.trim()) return fail(['Missing export output path']);
  const format = values.format?.[0] ?? 'html';
  if (format === 'mdz') return transferCommand('export', normalized);
  if (outPath) {
    try {
      assertExportTarget(file, outPath);
    } catch (error) {
      return fail([errMessage(error)]);
    }
  }
  if (format === 'lean') return leanCommand(args, { file, outPath });
  if (
    format !== 'html' &&
    format !== 'tex' &&
    format !== 'json' &&
    format !== 'pdf' &&
    format !== 'ipynb'
  ) {
    return fail([`Unknown format '${format}' (supported: html, tex, json, pdf, ipynb, lean, mdz)`]);
  }

  const read = readFile(file);
  if ('error' in read) return fail([read.error]);
  const parsed = parseWorkbook(read.content);
  if (!parsed.success) return fail(parsed.errors ?? ['Parse error']);
  const workbook = parsed.workbook!;
  const requested = values.run;
  const noRun = values['no-run'];
  const mdz = read.format === 'mdz';
  if (requested && noRun) return fail(['Choose either --run or --no-run']);
  if (mdz && requested && !values.trust) {
    return fail(['Use --run --trust only after reviewing the MDZ workbook.']);
  }

  let byId: Map<string, CellResult> | null = null;
  let report: RunResult | null = null;
  if (mdz ? requested : !noRun) {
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
      return fail([
        mdz
          ? '--format json requires --run --trust for MDZ workbooks'
          : '--format json requires running the notebook (remove --no-run)',
      ]);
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

  const document = buildRenderDoc(workbook, byId, mdz && !report);
  if (format === 'pdf') {
    if (!outPath) return fail(['--format pdf requires an output path: -o <file.pdf>']);
    try {
      await toPDF(document, outPath, { parse });
    } catch (error) {
      return fail([`PDF export failed: ${errMessage(error)}`]);
    }
    return json
      ? { stdout: jsonEnvelope('export', true, { path: outPath }, []), stderr: '', exitCode: 0 }
      : { stdout: '', stderr: `Exported ${file} -> ${outPath}`, exitCode: 0 };
  }

  const fragment = values.fragment;
  const rendered =
    format === 'tex'
      ? toTeX(document, { parse, fragment })
      : format === 'ipynb'
        ? toIpynb(document)
        : toHTML(document, { parse });
  const bytes = Buffer.byteLength(rendered, 'utf-8');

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
