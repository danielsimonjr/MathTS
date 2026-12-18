import { formatResult } from '../render/formatter.js';
import { type CellResult, type Workbook } from '../types.js';
import { type RenderDoc, type RenderCell } from '../render/html.js';
import { parseYamlSafe } from '../document/yaml-safe.js';
import { errMessage } from './helpers.js';

/** Map a workbook (+ optional run results) to the generic render document. */
export function buildRenderDoc(
  workbook: Workbook,
  byId: Map<string, CellResult> | null
): RenderDoc {
  // Resolve a chart data reference: a cell id -> that cell's output, or an inline array.
  const lookup = (ref: unknown): unknown => {
    if (typeof ref !== 'string') return ref;
    return byId?.get(ref)?.output ?? workbook.cells.find((c) => c.id === ref)?.output;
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
          } else if (workbook.cells.find((x) => x.id === ref)?.output === undefined) {
            unresolved.push(ref);
          }
        }
        if (unresolved.length > 0) {
          rc.note = `chart data did not resolve: ${unresolved.join(', ')}${byId ? '' : ' (try without --no-run)'}`;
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

  return {
    title: workbook.metadata.title,
    author: workbook.metadata.author,
    description: workbook.metadata.description,
    tags: workbook.metadata.tags,
    cells,
  };
}
