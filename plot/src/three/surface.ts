import { coerce2d } from '../render/coerce.js';
import { project, type Camera } from './project.js';
import { viridis } from '../render/palette.js';
import { THEMES } from '../render/svg.js';
import type { Prim, Scene } from '../render/scene.js';
import { emit } from '../render/emit.js';
import type { PlotOptions } from '../render/types.js';

const MARGIN = 40;

/**
 * Depth tolerance for the painter's sort. Every vertex is normalised into the cube
 * [-1, 1]^3 before projection, so |depth| <= sqrt(3) whatever the input data scale.
 * Float rounding in the projection and the 4-corner mean moves a depth by a few ulp
 * (~1e-16 at this scale); a real geometric difference between two quads of any grid
 * up to 10^6 cells per side is >= ~1e-6. 1e-9 sits many orders of magnitude from both.
 */
export const DEPTH_EPS = 1e-9;

/**
 * Painter's-order comparator: far (large depth) first. Depths within {@link DEPTH_EPS}
 * are a tie, and a tie falls back to the face index (lower index first), so the order
 * never depends on the last bit of a float (which differs between runtimes' Math.sin).
 */
export function compareDepth(
  a: { depth: number; index: number },
  b: { depth: number; index: number }
): number {
  const d = b.depth - a.depth;
  if (Math.abs(d) > DEPTH_EPS) return d;
  return a.index - b.index;
}

function isMeshInput(v: unknown): v is { X: unknown; Y: unknown; Z: unknown } {
  return typeof v === 'object' && v !== null && 'X' in v && 'Y' in v && 'Z' in v;
}

function gridBounds(grid: number[][]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const row of grid)
    for (const v of row)
      if (Number.isFinite(v)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
  return [lo, hi];
}

/** 3-D surface from a 2-D grid `z[row][col]` or a `{ X, Y, Z }` mesh from `createMesh`, projected to 2-D SVG/TikZ. Painter's algorithm for `filled`. */
export function surface(
  z: unknown,
  opts: Omit<PlotOptions, 'kind'> & {
    azim?: number;
    elev?: number;
    kind?: 'wireframe' | 'filled';
  } = {}
): string {
  const width = opts.width ?? 520;
  const height = opts.height ?? 320;
  const theme = THEMES[opts.theme ?? 'light'];
  const mesh = isMeshInput(z);
  const xGrid = mesh ? coerce2d(z.X) : null;
  const yGrid = mesh ? coerce2d(z.Y) : null;
  const grid = mesh ? coerce2d(z.Z) : coerce2d(z);
  const rows = grid.length;
  const cols = rows ? grid[0].length : 0;
  const meshValid =
    !mesh ||
    (xGrid !== null &&
      yGrid !== null &&
      xGrid.length === rows &&
      yGrid.length === rows &&
      rows > 0 &&
      xGrid[0].length === cols &&
      yGrid[0].length === cols);
  if (rows < 2 || cols < 2 || !meshValid) {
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
  const cam: Camera = { azim: opts.azim ?? 45, elev: opts.elev ?? 25 };
  const [zlo, zhi] = gridBounds(grid);
  const zspan = zhi > zlo ? zhi - zlo : 1;
  const [xlo, xhi] = xGrid !== null ? gridBounds(xGrid) : [0, 1];
  const xspan = xhi > xlo ? xhi - xlo : 1;
  const [ylo, yhi] = yGrid !== null ? gridBounds(yGrid) : [0, 1];
  const yspan = yhi > ylo ? yhi - ylo : 1;

  // project every grid vertex into screen space; collect for bounds
  const proj: Array<Array<[number, number, number]>> = [];
  let sxlo = Infinity,
    sxhi = -Infinity,
    sylo = Infinity,
    syhi = -Infinity;
  for (let r = 0; r < rows; r++) {
    const prow: Array<[number, number, number]> = [];
    for (let c = 0; c < cols; c++) {
      const wx = xGrid !== null ? ((xGrid[r][c] - xlo) / xspan) * 2 - 1 : (c / (cols - 1)) * 2 - 1;
      const wy = yGrid !== null ? ((yGrid[r][c] - ylo) / yspan) * 2 - 1 : (r / (rows - 1)) * 2 - 1;
      const wz = ((grid[r][c] - zlo) / zspan) * 2 - 1;
      const p = project([wx, wy, wz], cam);
      prow.push(p);
      if (p[0] < sxlo) sxlo = p[0];
      if (p[0] > sxhi) sxhi = p[0];
      if (p[1] < sylo) sylo = p[1];
      if (p[1] > syhi) syhi = p[1];
    }
    proj.push(prow);
  }
  const sxSpan = sxhi > sxlo ? sxhi - sxlo : 1;
  const sySpan = syhi > sylo ? syhi - sylo : 1;
  const toScreen = (p: [number, number, number]): [number, number] => [
    MARGIN + ((p[0] - sxlo) / sxSpan) * (width - 2 * MARGIN),
    height - MARGIN - ((p[1] - sylo) / sySpan) * (height - 2 * MARGIN),
  ];

  const kind = opts.kind ?? 'filled';
  const prims: Prim[] = [];
  if (kind === 'wireframe') {
    for (let r = 0; r < rows; r++)
      prims.push({ k: 'polyline', pts: proj[r].map(toScreen), stroke: theme.series[0], w: 1 });
    for (let c = 0; c < cols; c++)
      prims.push({
        k: 'polyline',
        pts: proj.map((row) => toScreen(row[c])),
        stroke: theme.series[0],
        w: 1,
      });
  } else {
    // build quads, sort back-to-front by mean depth (painter's algorithm)
    const quads: Array<{
      depth: number;
      index: number;
      pts: Array<[number, number]>;
      shade: number;
    }> = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const corners = [proj[r][c], proj[r][c + 1], proj[r + 1][c + 1], proj[r + 1][c]];
        const depth = (corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4;
        const meanZ = (grid[r][c] + grid[r][c + 1] + grid[r + 1][c + 1] + grid[r + 1][c]) / 4;
        quads.push({
          depth,
          index: quads.length,
          pts: corners.map(toScreen),
          shade: (meanZ - zlo) / zspan,
        });
      }
    }
    quads.sort(compareDepth); // far (large depth) first — painter's: draw far first, near last; ties by face index
    for (const q of quads)
      prims.push({ k: 'polygon', pts: q.pts, fill: viridis(q.shade), stroke: theme.grid });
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
