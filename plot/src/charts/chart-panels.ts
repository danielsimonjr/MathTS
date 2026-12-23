import { linearScale, logScale, niceTicks } from '../render/scale.js';
import type { Prim } from '../render/scene.js';
import { THEMES, type Theme, fmt } from '../render/svg.js';

/** One curve of a chart panel. */
export interface PanelCurve {
  /** Horizontal coordinates; a non-finite value breaks the curve. */
  x: readonly number[];
  /** Vertical coordinates; a non-finite value breaks the curve. */
  y: readonly number[];
  /** Stroke color. */
  stroke: string;
  /** Stroke width in pixels. */
  w: number;
}

/** One marker of a chart panel. */
export interface PanelMarker {
  /** Horizontal coordinate. */
  x: number;
  /** Vertical coordinate. */
  y: number;
  /** Shape of the marker. */
  shape: 'cross' | 'ring' | 'dot';
  /** Color of the marker. */
  color: string;
}

/** Contents and axes of one chart panel. */
export interface PanelSpec {
  /** Domain of the horizontal axis. */
  xdom: [number, number];
  /** Domain of the vertical axis. */
  ydom: [number, number];
  /** Decade grid on a logarithmic horizontal axis. */
  xlog?: boolean;
  /** Axis label below the panel. */
  xLabel?: string;
  /** Axis label left of the panel. */
  yLabel?: string;
  /** Filled regions under the curves. */
  regions?: { pts: [number, number][]; fill: string }[];
  /** Chart grid lines, drawn under the curves. */
  chart?: PanelCurve[];
  /** Curves of the panel. */
  curves: PanelCurve[];
  /** Markers over the curves. */
  markers?: PanelMarker[];
  /**
   * Text at data coordinates, kept inside the panel. Each text appears once, and a text that
   * would cover an earlier one is left out.
   */
  labels?: { x: number; y: number; s: string; color: string }[];
}

/** Clip a segment to a box (Liang-Barsky); undefined when it lies outside. */
export function clipSegment(
  a: readonly [number, number],
  b: readonly [number, number],
  box: readonly [number, number, number, number]
): [[number, number], [number, number]] | undefined {
  const [x0, y0, x1, y1] = box;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let lo = 0;
  let hi = 1;
  for (const [p, q] of [
    [-dx, a[0] - x0],
    [dx, x1 - a[0]],
    [-dy, a[1] - y0],
    [dy, y1 - a[1]],
  ]) {
    if (p === 0) {
      if (q < 0) return undefined;
      continue;
    }
    const t = q / p;
    if (p < 0) lo = Math.max(lo, t);
    else hi = Math.min(hi, t);
  }
  if (lo > hi) return undefined;
  return [
    [a[0] + lo * dx, a[1] + lo * dy],
    [a[0] + hi * dx, a[1] + hi * dy],
  ];
}

/** Clip a polygon to a box (Sutherland-Hodgman). */
export function clipPolygon(
  pts: readonly (readonly [number, number])[],
  box: readonly [number, number, number, number]
): [number, number][] {
  let out = pts.map(([x, y]): [number, number] => [x, y]);
  const sides: [0 | 1, number, 1 | -1][] = [
    [0, box[0], 1],
    [1, box[1], 1],
    [0, box[2], -1],
    [1, box[3], -1],
  ];
  for (const [axis, limit, sign] of sides) {
    const input = out;
    out = [];
    input.forEach((p, i) => {
      const q = input[(i + 1) % input.length];
      const a = sign * (p[axis] - limit);
      const b = sign * (q[axis] - limit);
      if (a >= 0) out.push(p);
      if (a * b < 0) {
        const t = a / (a - b);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
  }
  return out;
}

/** Font size of the labels on chart grid lines. */
const LABEL_SIZE = 9;

/** Powers of ten inside a domain, or nice linear ticks when there are fewer than two. */
function decadeTicks([lo, hi]: [number, number]): number[] {
  const out: number[] = [];
  const first = Math.ceil(Math.log10(lo) - 1e-9);
  const last = Math.floor(Math.log10(hi) + 1e-9);
  const step = Math.max(1, Math.ceil((last - first) / 8));
  for (let k = first; k <= last; k += step) out.push(10 ** k);
  return out.length >= 2 ? out : niceTicks(lo, hi);
}

/**
 * Primitives of one panel: grid, axes, tick labels, regions, clipped curves and markers.
 *
 * @param spec - Contents of the panel
 * @param box - Pixel box `[left, top, right, bottom]` of the plotting area
 * @param theme - Colors
 * @returns Primitives in drawing order
 */
export function panelPrims(
  spec: PanelSpec,
  box: readonly [number, number, number, number],
  theme: Theme
): Prim[] {
  const [left, top, right, bottom] = box;
  const px = (spec.xlog ? logScale : linearScale)(spec.xdom, [left, right]);
  const py = linearScale(spec.ydom, [bottom, top]);
  const inside = (t: number, d: [number, number]): boolean =>
    t >= d[0] - 1e-9 * (d[1] - d[0]) && t <= d[1] + 1e-9 * (d[1] - d[0]);
  const prims: Prim[] = [];
  const xticks = (spec.xlog ? decadeTicks(spec.xdom) : niceTicks(...spec.xdom)).filter((t) =>
    inside(t, spec.xdom)
  );
  const yticks = niceTicks(...spec.ydom).filter((t) => inside(t, spec.ydom));
  for (const { pts, fill } of spec.regions ?? []) {
    const clipped = clipPolygon(
      pts.map(([x, y]) => [px(x), py(y)] as const),
      box
    );
    if (clipped.length >= 3) prims.push({ k: 'polygon', pts: clipped, fill, stroke: 'none' });
  }
  const rule = (x1: number, y1: number, x2: number, y2: number, stroke: string): void => {
    prims.push({ k: 'line', x1, y1, x2, y2, stroke, w: 1 });
  };
  for (const t of xticks) rule(px(t), bottom, px(t), top, theme.grid);
  for (const t of yticks) rule(left, py(t), right, py(t), theme.grid);
  rule(left, bottom, right, bottom, theme.axis);
  rule(left, top, left, bottom, theme.axis);
  const label = (
    x: number,
    y: number,
    s: string,
    anchor: 'start' | 'middle' | 'end',
    size: number,
    fill: string,
    rotate?: number
  ): void => {
    prims.push({ k: 'text', x, y, s, fill, anchor, size, ...(rotate ? { rotate } : {}) });
  };
  for (const t of xticks) label(px(t), bottom + 15, fmt(t), 'middle', 10, theme.muted);
  for (const t of yticks) label(left - 6, py(t) + 4, fmt(t), 'end', 10, theme.muted);
  if (spec.xLabel) label((left + right) / 2, bottom + 31, spec.xLabel, 'middle', 12, theme.fg);
  if (spec.yLabel) label(left - 46, (top + bottom) / 2, spec.yLabel, 'middle', 12, theme.fg, -90);
  for (const c of [...(spec.chart ?? []), ...spec.curves]) {
    let run: [number, number][] = [];
    const flush = (): void => {
      if (run.length > 1) prims.push({ k: 'polyline', pts: run, stroke: c.stroke, w: c.w });
      run = [];
    };
    for (let i = 1; i < c.x.length; i++) {
      const p: [number, number] = [px(c.x[i - 1]), py(c.y[i - 1])];
      const q: [number, number] = [px(c.x[i]), py(c.y[i])];
      const s = [...p, ...q].every(Number.isFinite) ? clipSegment(p, q, box) : undefined;
      if (s === undefined) {
        flush();
        continue;
      }
      const end = run[run.length - 1];
      if (end === undefined || end[0] !== s[0][0] || end[1] !== s[0][1]) {
        flush();
        run.push(s[0]);
      }
      run.push(s[1]);
      if (s[1][0] !== q[0] || s[1][1] !== q[1]) flush();
    }
    flush();
  }
  for (const m of spec.markers ?? []) {
    if (!inside(m.x, spec.xdom) || !inside(m.y, spec.ydom)) continue;
    const x = px(m.x);
    const y = py(m.y);
    if (m.shape === 'cross') {
      prims.push({ k: 'line', x1: x - 5, y1: y - 5, x2: x + 5, y2: y + 5, stroke: m.color, w: 2 });
      prims.push({ k: 'line', x1: x - 5, y1: y + 5, x2: x + 5, y2: y - 5, stroke: m.color, w: 2 });
    } else if (m.shape === 'ring') {
      prims.push({ k: 'circle', cx: x, cy: y, r: 5, fill: 'none', stroke: m.color, w: 2 });
    } else {
      prims.push({ k: 'circle', cx: x, cy: y, r: 4, fill: m.color });
    }
  }
  const taken: { x0: number; x1: number; y: number }[] = [];
  const shown = new Set<string>();
  for (const t of spec.labels ?? []) {
    if (shown.has(t.s) || !inside(t.x, spec.xdom) || !inside(t.y, spec.ydom)) continue;
    const width = LABEL_SIZE * 0.6 * t.s.length;
    const x0 = Math.min(px(t.x) + 3, right - width);
    const y = Math.max(py(t.y) - 3, top + LABEL_SIZE);
    const covers = taken.some(
      (o) => x0 < o.x1 && x0 + width > o.x0 && Math.abs(y - o.y) < LABEL_SIZE
    );
    if (covers) continue;
    taken.push({ x0, x1: x0 + width, y });
    shown.add(t.s);
    label(x0, y, t.s, 'start', LABEL_SIZE, t.color);
  }
  return prims;
}

/** Colors of a theme name. */
export function themeOf(name: 'light' | 'dark' | undefined): Theme {
  return THEMES[name ?? 'light'];
}
