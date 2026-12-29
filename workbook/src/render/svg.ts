/**
 * Adapter: workbook ChartSpec → @danielsimonjr/mathts-plot per-type functions.
 * Coerces workbook's value types (Unit via toNumeric, Matrix-like via toArray)
 * to plain numbers, then delegates all rendering (scales/axes/marks/SVG) to the
 * plot package. Never throws. Replaces workbook's former private SVG plotter.
 */
import { createRequire } from 'node:module';
import type * as MathPlot from '@danielsimonjr/mathts-plot';

type MathPlotModule = Pick<typeof MathPlot, 'line' | 'scatter' | 'bar'>;

let plotModule: MathPlotModule | undefined;

function getPlotModule(): MathPlotModule {
  if (!plotModule) {
    const req = createRequire(import.meta.url);
    plotModule = req('@danielsimonjr/mathts-plot') as MathPlotModule;
  }
  return plotModule;
}

/**
 * Chart settings for `renderChart()`. The default `type` is `line`.
 */
export interface ChartSpec {
  type?: 'line' | 'scatter' | 'bar';
  title?: string;
  xLabel?: string;
  yLabel?: string;
}

function coerce(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  const u = v as { toNumeric?: () => unknown } | null;
  if (u && typeof u.toNumeric === 'function') {
    try {
      return Number(u.toNumeric());
    } catch {
      return NaN;
    }
  }
  return Number(v as number);
}

function toNums(raw: unknown): number[] {
  let arr: unknown = raw;
  const m = raw as { toArray?: () => unknown } | null;
  if (m && typeof m.toArray === 'function') {
    try {
      arr = m.toArray(); // mathjs Matrix -> nested array
    } catch {
      arr = raw;
    }
  }
  return Array.isArray(arr) ? arr.flat(Infinity).map(coerce) : [];
}

/** Render an SVG (default) or embeddable TikZ chart from a spec plus raw x/y data. */
export function renderChart(
  spec: ChartSpec,
  xRaw: unknown,
  yRaw: unknown,
  format: 'svg' | 'tikz' = 'svg'
): string {
  return renderChartWithData(spec, xRaw, yRaw, format).markup;
}

/** Keep the table and image on the same normalized values, including matrices and units. */
export function renderChartWithData(
  spec: ChartSpec,
  xRaw: unknown,
  yRaw: unknown,
  format: 'svg' | 'tikz' = 'svg'
): { markup: string; xs: number[]; ys: number[] } {
  const xs = toNums(xRaw);
  const ys = toNums(yRaw);
  const opts =
    format === 'tikz'
      ? {
          title: spec.title,
          xLabel: spec.xLabel,
          yLabel: spec.yLabel,
          format: 'tikz' as const,
          tikz: { standalone: false },
        }
      : { title: spec.title, xLabel: spec.xLabel, yLabel: spec.yLabel };
  const { line, scatter, bar } = getPlotModule();
  const render = spec.type === 'scatter' ? scatter : spec.type === 'bar' ? bar : line;
  return { markup: render(xs, ys, opts), xs, ys };
}
