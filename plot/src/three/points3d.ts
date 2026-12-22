import { coerce1d } from '../render/coerce.js';
import { project, type Camera } from './project.js';
import { THEMES } from '../render/svg.js';
import type { Prim, Scene } from '../render/scene.js';
import { emit } from '../render/emit.js';
import type { PlotOptions } from '../render/types.js';

const MARGIN = 40;

interface P3Opts extends PlotOptions {
  azim?: number;
  elev?: number;
}

function minOf(a: readonly number[]): number {
  let m = Infinity;
  for (const v of a) if (v < m) m = v;
  return m;
}
function maxOf(a: readonly number[]): number {
  let m = -Infinity;
  for (const v of a) if (v > m) m = v;
  return m;
}

function projectAll(
  x: unknown,
  y: unknown,
  z: unknown,
  cam: Camera
): { screen: Array<[number, number, number]> } {
  const xs = coerce1d(x);
  const ys = coerce1d(y);
  const zs = coerce1d(z);
  const n = Math.min(xs.length, ys.length, zs.length);
  const nx = (a: number[]) => {
    const lo = minOf(a);
    const hi = maxOf(a);
    const s = hi > lo ? hi - lo : 1;
    return (v: number) => ((v - lo) / s) * 2 - 1;
  };
  const fx = nx(xs.slice(0, n));
  const fy = nx(ys.slice(0, n));
  const fz = nx(zs.slice(0, n));
  const screen: Array<[number, number, number]> = [];
  for (let i = 0; i < n; i++) screen.push(project([fx(xs[i]), fy(ys[i]), fz(zs[i])], cam));
  return { screen };
}

function render(x: unknown, y: unknown, z: unknown, opts: P3Opts, mode: 'points' | 'line'): string {
  const width = opts.width ?? 520;
  const height = opts.height ?? 320;
  const theme = THEMES[opts.theme ?? 'light'];
  const cam: Camera = { azim: opts.azim ?? 45, elev: opts.elev ?? 25 };
  const { screen } = projectAll(x, y, z, cam);
  if (screen.length === 0) {
    const scene: Scene = {
      width,
      height,
      bg: theme.bg,
      prims: [
        {
          k: 'text',
          x: width / 2,
          y: height / 2,
          s: 'no data',
          fill: theme.muted,
          anchor: 'middle',
          size: 13,
        },
      ],
    };
    return emit(scene, opts);
  }
  let sxlo = Infinity,
    sxhi = -Infinity,
    sylo = Infinity,
    syhi = -Infinity;
  for (const p of screen) {
    if (p[0] < sxlo) sxlo = p[0];
    if (p[0] > sxhi) sxhi = p[0];
    if (p[1] < sylo) sylo = p[1];
    if (p[1] > syhi) syhi = p[1];
  }
  const sxSpan = sxhi > sxlo ? sxhi - sxlo : 1;
  const sySpan = syhi > sylo ? syhi - sylo : 1;
  const toScreen = (p: [number, number, number]): [number, number] => [
    MARGIN + ((p[0] - sxlo) / sxSpan) * (width - 2 * MARGIN),
    height - MARGIN - ((p[1] - sylo) / sySpan) * (height - 2 * MARGIN),
  ];
  const color = theme.series[0];
  const prims: Prim[] = [];
  if (mode === 'line') {
    const depths = screen.map((p) => p[2]);
    const dlo = minOf(depths);
    const dhi = maxOf(depths);
    const dspan = dhi > dlo ? dhi - dlo : 1;
    const segs: Array<{ a: [number, number, number]; b: [number, number, number]; depth: number }> =
      [];
    for (let i = 0; i + 1 < screen.length; i++) {
      const a = screen[i];
      const b = screen[i + 1];
      segs.push({ a, b, depth: (a[2] + b[2]) / 2 });
    }
    segs.sort((s1, s2) => s2.depth - s1.depth); // far first — painter's order
    for (const sg of segs) {
      const near = 1 - (sg.depth - dlo) / dspan;
      const opacity = 0.4 + 0.6 * near;
      const [x1, y1] = toScreen(sg.a);
      const [x2, y2] = toScreen(sg.b);
      prims.push({ k: 'line', x1, y1, x2, y2, stroke: color, w: 2, opacity });
    }
  } else {
    const depths = screen.map((p) => p[2]);
    const dlo = minOf(depths);
    const dhi = maxOf(depths);
    const dspan = dhi > dlo ? dhi - dlo : 1;
    const sorted = screen.slice().sort((a, b) => b[2] - a[2]); // far (large depth) first — painter's order
    for (const p of sorted) {
      const [sx, sy] = toScreen(p);
      const near = 1 - (p[2] - dlo) / dspan; // 1 = nearest, 0 = farthest
      const opacity = 0.4 + 0.6 * near; // nearest fully opaque (1.0), farthest 0.4
      prims.push({ k: 'circle', cx: sx, cy: sy, r: 3, fill: color, opacity });
    }
  }
  if (opts.title)
    prims.push({
      k: 'text',
      x: width / 2,
      y: 20,
      s: opts.title,
      fill: theme.fg,
      anchor: 'middle',
      size: 14,
    });
  return emit({ width, height, bg: theme.bg, prims }, opts);
}

function isSpaceInput(v: unknown): v is { X: unknown; Y: unknown; Z: unknown } {
  return typeof v === 'object' && v !== null && 'X' in v && 'Y' in v && 'Z' in v;
}

function isP3Opts(v: unknown): v is P3Opts {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Float64Array);
}

/** 3-D scatter of `(x, y, z)` point triples or a `{ X, Y, Z }` object from `createSpace`, projected to 2-D SVG/TikZ. */
export function scatter3d(space: { X: unknown; Y: unknown; Z: unknown }, opts?: P3Opts): string;
export function scatter3d(x: unknown, y: unknown, z: unknown, opts?: P3Opts): string;
export function scatter3d(
  xOrSpace: unknown,
  yOrOpts?: unknown,
  z?: unknown,
  opts: P3Opts = {}
): string {
  if (isSpaceInput(xOrSpace) && z === undefined) {
    return render(xOrSpace.X, xOrSpace.Y, xOrSpace.Z, isP3Opts(yOrOpts) ? yOrOpts : {}, 'points');
  }
  return render(xOrSpace, yOrOpts, z, opts, 'points');
}

/** Parametric 3-D curve through `(x, y, z)` coordinate arrays or a `{ X, Y, Z }` object from `createSpace`. */
export function curve3d(space: { X: unknown; Y: unknown; Z: unknown }, opts?: P3Opts): string;
export function curve3d(x: unknown, y: unknown, z: unknown, opts?: P3Opts): string;
export function curve3d(
  xOrSpace: unknown,
  yOrOpts?: unknown,
  z?: unknown,
  opts: P3Opts = {}
): string {
  if (isSpaceInput(xOrSpace) && z === undefined) {
    return render(xOrSpace.X, xOrSpace.Y, xOrSpace.Z, isP3Opts(yOrOpts) ? yOrOpts : {}, 'line');
  }
  return render(xOrSpace, yOrOpts, z, opts, 'line');
}
