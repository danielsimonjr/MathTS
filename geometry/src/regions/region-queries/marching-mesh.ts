/**
 * Marching-simplices mesh of a region known only through its membership test.
 *
 * @packageDocumentation
 */

import {
  embeddedFromSimplices,
  onceUsedFacets,
  simplexCell,
  simplexFacets,
  solidFromBoundary,
  type PiecewiseLinear,
} from './piecewise-linear.js';

/** Default grid cells per axis for 1-D, 2-D and 3-D meshes. */
const GRID = [0, 4096, 96, 22];

/**
 * Indexed simplicial mesh of `{ x : contains(x) }` inside a box.
 *
 * The box is covered by a Kuhn triangulation of a uniform grid; crossing edges are cut
 * where the membership test flips, found by bisection to `1e-13` of the edge.
 */
export function marchingSimplices(
  contains: (p: readonly number[]) => boolean,
  min: readonly number[],
  max: readonly number[],
  grid?: number
): { points: number[][]; cells: number[][] } {
  const d = min.length;
  const n = grid ?? GRID[d];
  // The grid overhangs the box by an irrational fraction of a cell so that flat faces of
  // the region do not coincide with grid planes.
  const ext = min.map((lo, i) => Math.max(max[i] - lo, 1e-300));
  const lo = min.map((x, i) => x - (0.2071 * ext[i]) / n);
  const step = ext.map((e) => (e * (1 + 0.4397 / n)) / n);
  const stride = Array.from({ length: d }, (_, i) => (n + 1) ** i);
  const total = (n + 1) ** d;
  const coord = (id: number): number[] =>
    stride.map((s, i) => lo[i] + step[i] * (Math.floor(id / s) % (n + 1)));
  const inside = new Uint8Array(total);
  for (let i = 0; i < total; i++) inside[i] = contains(coord(i)) ? 1 : 0;
  // Edge crossings: far below the discretization error of the grid.
  const halvings = d === 3 ? 30 : 44;
  const points: number[][] = [];
  const nodeIds = new Map<number, number>();
  const cutIds = new Map<string, number>();
  const node = (id: number): number => {
    let k = nodeIds.get(id);
    if (k === undefined) {
      k = points.push(coord(id)) - 1;
      nodeIds.set(id, k);
    }
    return k;
  };
  const cut = (a: number, b: number): number => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    let k = cutIds.get(key);
    if (k === undefined) {
      const p = coord(inside[a] ? a : b);
      const q = coord(inside[a] ? b : a);
      let t0 = 0;
      let t1 = 1;
      for (let it = 0; it < halvings; it++) {
        const t = 0.5 * (t0 + t1);
        if (contains(p.map((x, i) => x + t * (q[i] - x)))) t0 = t;
        else t1 = t;
      }
      k = points.push(p.map((x, i) => x + t0 * (q[i] - x))) - 1;
      cutIds.set(key, k);
    }
    return k;
  };
  const perms = permutations(d);
  const cells: number[][] = [];
  for (let id = 0; id < total; id++) {
    if (stride.some((s) => Math.floor(id / s) % (n + 1) === n)) continue;
    for (const perm of perms) {
      const s = [id];
      for (const a of perm) s.push(s[s.length - 1] + stride[a]);
      const ins = s.filter((v) => inside[v] === 1);
      if (ins.length === 0) continue;
      if (ins.length === d + 1) {
        cells.push(s.map(node));
        continue;
      }
      const outs = s.filter((v) => inside[v] === 0);
      if (ins.length === 1) cells.push([node(ins[0]), ...outs.map((o) => cut(ins[0], o))]);
      else if (outs.length === 1 && d === 2) {
        const [a, b] = ins.map(node);
        const [ca, cb] = ins.map((v) => cut(v, outs[0]));
        cells.push(...splitQuad([a, b, cb, ca]));
      } else if (outs.length === 1) {
        cells.push(...splitPrism([...ins.map(node), ...ins.map((v) => cut(v, outs[0]))]));
      } else {
        const [a, b] = ins;
        cells.push(
          ...splitPrism([
            node(a),
            cut(a, outs[0]),
            cut(a, outs[1]),
            node(b),
            cut(b, outs[0]),
            cut(b, outs[1]),
          ])
        );
      }
    }
  }
  return { points, cells };
}

function permutations(d: number): number[][] {
  if (d === 0) return [[]];
  return permutations(d - 1).flatMap((p) =>
    Array.from({ length: d }, (_, i) => [...p.slice(0, i), d - 1, ...p.slice(i)])
  );
}

/** Splits a quadrilateral through its smallest vertex index (neighbours then agree). */
export function splitQuad(q: readonly number[]): number[][] {
  const [a, b, c, d] = q;
  return Math.min(a, c) < Math.min(b, d)
    ? [
        [a, b, c],
        [a, c, d],
      ]
    : [
        [a, b, d],
        [b, c, d],
      ];
}

/** Splits a triangular prism `[a0, a1, a2, b0, b1, b2]` into tetrahedra, conforming across prisms. */
export function splitPrism(p: readonly number[]): number[][] {
  const least = p.indexOf(Math.min(...p));
  // Rotate (and mirror) the prism so that its smallest vertex index comes first.
  const top = least >= 3;
  const r = least % 3;
  const v = [0, 1, 2, 3, 4, 5].map((i) => {
    const upper = i >= 3 !== top;
    return p[((i + r) % 3) + (upper ? 3 : 0)];
  });
  const [a, b, c, d, e, f] = v;
  return Math.min(b, f) < Math.min(c, e)
    ? [
        [a, b, c, f],
        [a, b, f, e],
        [a, e, f, d],
      ]
    : [
        [a, b, c, e],
        [a, e, c, f],
        [a, e, f, d],
      ];
}

/** Piecewise-linear region of {@link marchingSimplices}. */
export function marchingSimplexMesh(
  contains: (p: readonly number[]) => boolean,
  min: readonly number[],
  max: readonly number[],
  grid?: number
): PiecewiseLinear {
  const { points, cells } = marchingSimplices(contains, min, max, grid);
  const d = min.length;
  const coords = cells.map((c) => c.map((i) => points[i]));
  if (d === 1) return embeddedFromSimplices(coords, 1, 1);
  const outward = new Map<string, number[][]>();
  const keyOf = (f: readonly number[]): string =>
    f
      .slice()
      .sort((a, b) => a - b)
      .join(',');
  const boundary = new Set(onceUsedFacets(cells).map(keyOf));
  cells.forEach((c, k) => {
    const ids = new Map(coords[k].map((p, i) => [p, c[i]] as const));
    for (const f of simplexFacets(coords[k])) {
      const key = keyOf(f.map((p) => ids.get(p) ?? -1));
      if (boundary.has(key)) outward.set(key, f);
    }
  });
  const pl = solidFromBoundary([...outward.values()], () => coords.map((s) => simplexCell(s)));
  pl.emb = d;
  pl.dim = d;
  return pl;
}
