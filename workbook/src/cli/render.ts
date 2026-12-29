import { formatResult } from '../render/formatter.js';
import { type CellResult, type Workbook } from '../types.js';
import { type RenderDoc, type RenderCell } from '../render/html.js';
import { parseYamlSafe } from '../document/yaml-safe.js';
import { errMessage } from './helpers.js';

/** Map a workbook (+ optional run results) to the generic render document. */
export function buildRenderDoc(
  workbook: Workbook,
  byId: Map<string, CellResult> | null,
  staticArchive = false
): RenderDoc {
  let cellById: Map<string, Workbook['cells'][number]> | undefined;
  const getCell = (id: string) => {
    if (!cellById) {
      cellById = new Map();
      for (const cell of workbook.cells) {
        if (!cellById.has(cell.id)) cellById.set(cell.id, cell);
      }
    }
    return cellById.get(id);
  };

  // Resolve a chart data reference: a cell id -> that cell's output, or an inline array.
  const lookup = (ref: unknown): unknown => {
    if (typeof ref !== 'string') return ref;
    if (!byId) return getCell(ref)?.output;
    const result = byId.get(ref);
    return result?.status === 'success' || result?.status === 'pass' ? result.output : undefined;
  };

  const cells = workbook.cells.map((c): RenderCell => {
    const rc: RenderCell = { type: c.type, content: c.content, id: c.id };
    if (c.type === 'markdown' || c.type === 'equation') return rc;
    if (c.type === 'visualization') {
      rc.type = 'chart';
      try {
        const spec = parseYamlSafe(c.content) as {
          type?: 'line' | 'scatter' | 'bar';
          title?: string;
          x?: { label?: string; data?: unknown };
          y?: { label?: string; data?: unknown };
        };
        // The exporter renders the chart from these settings and data.
        rc.chart = {
          spec: {
            type: spec?.type,
            title: spec?.title,
            xLabel: spec?.x?.label,
            yLabel: spec?.y?.label,
          },
          x: lookup(spec?.x?.data),
          y: lookup(spec?.y?.data),
        };
        // Diagnostic: flag data references that didn't resolve to a value, so an
        // empty chart explains itself instead of silently showing "no data".
        const unresolved: string[] = [];
        for (const ref of [spec?.x?.data, spec?.y?.data]) {
          if (typeof ref !== 'string') continue;
          if (byId) {
            const r = byId.get(ref);
            if (!r || r.status === 'error' || r.status === 'fail') unresolved.push(ref);
          } else if (getCell(ref)?.output === undefined) {
            unresolved.push(ref);
          }
        }
        if (unresolved.length > 0) {
          // A partial series would show axes for data that could not be calculated.
          if (byId) delete rc.chart;
          const hint = staticArchive
            ? ' (inspect the source before using --run --trust)'
            : ' (try without --no-run)';
          rc.note = `chart data did not resolve: ${unresolved.join(', ')}${byId ? '' : hint}`;
        }
      } catch (error) {
        rc.chart = { spec: {}, x: [], y: [] }; // "no data" placeholder
        rc.note = `invalid chart spec: ${errMessage(error)}`;
      }
      return rc;
    }

    const r = byId?.get(c.id);
    const status = r?.status;
    const output = r ? r.output : c.output;
    const error = r ? r.error : c.error;

    if (c.type === 'test') {
      // Stored assertions in a distribution cannot attest that a test passed.
      if (staticArchive) return rc;
      if (status === 'error') rc.error = error ?? 'error';
      else if (status !== undefined) rc.passed = status === 'pass';
      else if (typeof output === 'boolean') rc.passed = output;
      // else: never run and no cached result → leave `passed` undefined (neutral badge)
      return rc;
    }
    if (status === 'error' || status === 'fail' || (status === undefined && error !== undefined)) {
      rc.error = error ?? 'error';
    } else if (output !== undefined) {
      rc.output = formatResult(output);
    }
    return rc;
  });

  if (staticArchive) {
    cells.unshift({
      type: 'markdown',
      content: 'Static MDZ preview. Stored values may be stale. No cells or tests were run.',
    });
  }
  return {
    title: workbook.metadata.title,
    author: workbook.metadata.author,
    description: workbook.metadata.description,
    tags: workbook.metadata.tags,
    cells,
  };
}
