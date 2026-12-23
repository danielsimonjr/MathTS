/**
 * Space-filling curves and self-similar meshes, matching Mathematica `MengerMesh`,
 * `SierpinskiMesh`, `PeanoCurve` and `SierpinskiCurve`.
 *
 * @packageDocumentation
 */

import { createMeshRegion } from './meshes-polyhedra.js';
import { assertIntRange, type DiscreteMeshRegionObject } from './region-types.js';

/**
 * `n`-th iteration of the Menger sponge (`d = 3`) or the Sierpinski carpet (`d = 2`) in the
 * unit cube or square, matching Mathematica `MengerMesh[n, d]`. Vertices are shared between
 * neighbouring cells.
 *
 * - `d = 2`: `8^n` squares of side `3^-n`, area `(8/9)^n`
 * - `d = 3`: `20^n` cubes of side `3^-n` (VTK corner order), volume `(20/27)^n`
 *
 * @param n - Iteration (0 to 5 in 2-D, 0 to 3 in 3-D)
 * @param d - Dimension, 2 or 3 (default 3)
 */
export function mengerMesh(n: number, d: number = 3): DiscreteMeshRegionObject {
  const dim = assertIntRange('mengerMesh', 'd', d, 2, 3);
  const order = assertIntRange('mengerMesh', 'n', n, 0, dim === 2 ? 5 : 3);
  let cells: number[][] = [new Array<number>(dim).fill(0)];
  const step = Array.from({ length: 3 ** dim }, (_, i) =>
    Array.from({ length: dim }, (_u, a) => Math.floor(i / 3 ** a) % 3)
  ).filter((s) => s.filter((x) => x === 1).length < 2);
  for (let k = 0; k < order; k++) {
    cells = cells.flatMap((c) => step.map((s) => c.map((x, a) => 3 * x + s[a])));
  }
  const side = 3 ** order;
  const corner =
    dim === 2
      ? [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]
      : [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
          [0, 1, 0],
          [0, 0, 1],
          [1, 0, 1],
          [1, 1, 1],
          [0, 1, 1],
        ];
  const id = new Map<number, number>();
  const vertices: number[][] = [];
  const index = cells.map((c) =>
    corner.map((q) => {
      const g = c.map((x, a) => x + q[a]);
      const key = g.reduce((s, x) => s * (side + 1) + x, 0);
      let i = id.get(key);
      if (i === undefined) {
        i = vertices.length;
        id.set(key, i);
        vertices.push(g.map((x) => x / side));
      }
      return i;
    })
  );
  return createMeshRegion(vertices, { [dim]: index }, 'mesh', dim);
}

/**
 * `n`-th iteration of the Sierpinski triangle (`d = 2`) or tetrahedron (`d = 3`) with unit
 * edges, matching Mathematica `SierpinskiMesh[n, d]`.
 *
 * - `d = 2`: `3^n` triangles of side `2^-n`, area `(sqrt(3) / 4) (3/4)^n`
 * - `d = 3`: `4^n` tetrahedra of side `2^-n`, volume `2^-n / (6 sqrt(2))`
 *
 * @param n - Iteration (0 to 9 in 2-D, 0 to 7 in 3-D)
 * @param d - Dimension, 2 or 3 (default 2)
 */
export function sierpinskiMesh(n: number, d: number = 2): DiscreteMeshRegionObject {
  const dim = assertIntRange('sierpinskiMesh', 'd', d, 2, 3);
  const order = assertIntRange('sierpinskiMesh', 'n', n, 0, dim === 2 ? 9 : 7);
  const h = Math.sqrt(3) / 2;
  const edges =
    dim === 2
      ? [
          [1, 0],
          [0.5, h],
        ]
      : [
          [1, 0, 0],
          [0.5, h, 0],
          [0.5, h / 3, Math.sqrt(2 / 3)],
        ];
  // Integer coordinates along the edge vectors keep shared vertices exact.
  const unit = Array.from({ length: dim + 1 }, (_, i) =>
    Array.from({ length: dim }, (_u, a) => (i === a + 1 ? 1 : 0))
  );
  let cells: number[][] = [new Array<number>(dim).fill(0)];
  for (let k = 0; k < order; k++) {
    cells = cells.flatMap((c) => unit.map((u) => c.map((x, a) => 2 * x + u[a])));
  }
  const side = 2 ** order;
  const id = new Map<number, number>();
  const vertices: number[][] = [];
  const index = cells.map((c) =>
    unit.map((u) => {
      const g = c.map((x, a) => x + u[a]);
      const key = g.reduce((s, x) => s * (side + 1) + x, 0);
      let i = id.get(key);
      if (i === undefined) {
        i = vertices.length;
        id.set(key, i);
        vertices.push(
          Array.from({ length: dim }, (_, r) =>
            g.reduce((s, x, a) => s + (x * edges[a][r]) / side, 0)
          )
        );
      }
      return i;
    })
  );
  return createMeshRegion(vertices, { [dim]: index }, 'mesh', dim);
}

/**
 * Vertices of the `n`-th Peano curve, matching Mathematica `PeanoCurve[n, d]`: a path that
 * visits every point of a grid with `3^n` points per axis, from one corner of the unit cube
 * to the opposite one. Consecutive vertices are `1 / (3^n - 1)` apart.
 *
 * @param n - Order (1 to 5 in 2-D, 1 to 3 in 3-D)
 * @param d - Dimension, 2 (default) or 3
 * @returns `3^(d n)` points in `[0, 1]^d`
 */
export function peanoCurve(n: number, d: number = 2): number[][] {
  const dim = assertIntRange('peanoCurve', 'd', d, 2, 3);
  const order = assertIntRange('peanoCurve', 'n', n, 1, dim === 2 ? 5 : 3);
  const digits = dim * order;
  const side = 3 ** order;
  return Array.from({ length: 3 ** digits }, (_, t) => {
    const sums = new Array<number>(dim).fill(0);
    const x = new Array<number>(dim).fill(0);
    let total = 0;
    for (let k = 0; k < digits; k++) {
      const q = Math.floor(t / 3 ** (digits - 1 - k)) % 3;
      const a = k % dim;
      // A digit is mirrored when the earlier digits of the other axes have an odd sum.
      x[a] = 3 * x[a] + ((total - sums[a]) % 2 === 1 ? 2 - q : q);
      sums[a] += q;
      total += q;
    }
    return x.map((v) => v / (side - 1));
  });
}

/**
 * Vertices of the `n`-th closed Sierpinski curve, matching Mathematica
 * `SierpinskiCurve[n]`, scaled to touch every side of the unit square. The last vertex
 * joins the first; the vertices are not repeated.
 *
 * @param n - Order (1 to 8)
 * @returns `4^(n + 1)` points, counterclockwise
 */
export function sierpinskiCurve(n: number): [number, number][] {
  const order = assertIntRange('sierpinskiCurve', 'n', n, 1, 8);
  const pts: [number, number][] = [];
  let x = 0;
  let y = 0;
  const move = (dx: number, dy: number): void => {
    pts.push([x, y]);
    x += dx;
    y += dy;
  };
  // The four sides differ by quarter turns: along `u`, with the interior on the left.
  const side = (k: number, u: readonly [number, number]): void => {
    if (k === 0) return;
    const [a, b] = u;
    const left: [number, number] = [-b, a];
    const right: [number, number] = [b, -a];
    side(k - 1, u);
    move(a - b, b + a);
    side(k - 1, left);
    move(2 * a, 2 * b);
    side(k - 1, right);
    move(a + b, b - a);
    side(k - 1, u);
  };
  for (const u of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const) {
    side(order, u);
    move(u[0] - u[1], u[1] + u[0]);
  }
  const lo = [0, 1].map((i) => pts.reduce((s, p) => Math.min(s, p[i]), Infinity));
  const span = pts.reduce((s, p) => Math.max(s, p[0] - lo[0]), 0);
  return pts.map((p) => [(p[0] - lo[0]) / span, (p[1] - lo[1]) / span]);
}
