/**
 * Fractal meshes (`CantorMesh`), space-filling & fractal curves (`HilbertCurve`,
 * `KochCurve`), and unordered point-cloud curve reconstruction (`FindCurvePath`)
 * for #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { createMeshRegion } from './meshes-polyhedra.js';
import {
  type MeshCells,
  type DiscreteMeshRegionObject,
  assertRegionFiniteScalar,
  assertIntRange,
  toPoints,
  vecDist,
} from './region-types.js';

/** Options for {@link findCurvePath}. */
export interface FindCurvePathOptions {
  /** Maximum jump ratio relative to median neighbor spacing before splitting into separate curves (default `3.5`). */
  maxJumpRatio?: number;
}

// =============================================================================
// CantorMesh (Row 22 — Mathematica CantorMesh[n, d])
// =============================================================================

/**
 * Generate the `n`-th iteration of the middle-thirds Cantor set in `d` dimensions
 * (`d` in `{1, 2, 3}`, default `1`) as a {@link MeshRegion}, matching Mathematica
 * `CantorMesh[n]` and `CantorMesh[n, d]`.
 *
 * - `d = 1`: `2^n` intervals of length `3^-n` in `[0, 1]`, total measure `(2/3)^n`.
 * - `d = 2`: `4^n` squares of side `3^-n` in `[0, 1]^2`, total measure `(4/9)^n`.
 * - `d = 3`: `8^n` cubes of side `3^-n` in `[0, 1]^3`, total measure `(8/27)^n`.
 *
 * @param n - Iteration order (integer `>= 0`; max `12` in 1-D, `6` in 2-D, `4` in 3-D)
 * @param d - Spatial dimension (`1`, `2`, or `3`; default `1`)
 * @returns Resulting {@link MeshRegion}
 */
export function cantorMesh(n: number, d: number = 1): DiscreteMeshRegionObject {
  const dim = assertIntRange('cantorMesh', 'd', d, 1, 3);
  const maxN = dim === 1 ? 12 : dim === 2 ? 6 : 4;
  const order = assertIntRange('cantorMesh', 'n', n, 0, maxN);

  // Build 1-D intervals [lo, hi] recursively
  let intervals: [number, number][] = [[0, 1]];
  for (let iter = 0; iter < order; iter++) {
    const next: [number, number][] = [];
    for (const [lo, hi] of intervals) {
      const third = (hi - lo) / 3;
      next.push([lo, lo + third]);
      next.push([hi - third, hi]);
    }
    intervals = next;
  }

  const vertices: number[][] = [];
  const cells: MeshCells = {};

  if (dim === 1) {
    const segs: number[][] = [];
    for (const [lo, hi] of intervals) {
      const i0 = vertices.length;
      vertices.push([lo], [hi]);
      segs.push([i0, i0 + 1]);
    }
    cells[1] = segs;
    return createMeshRegion(vertices, cells, 'mesh', 1);
  }

  if (dim === 2) {
    const quads: number[][] = [];
    for (const [x0, x1] of intervals) {
      for (const [y0, y1] of intervals) {
        const b = vertices.length;
        vertices.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
        quads.push([b, b + 1, b + 2, b + 3]);
      }
    }
    cells[2] = quads;
    return createMeshRegion(vertices, cells, 'mesh', 2);
  }

  const hexes: number[][] = [];
  for (const [x0, x1] of intervals) {
    for (const [y0, y1] of intervals) {
      for (const [z0, z1] of intervals) {
        const b = vertices.length;
        vertices.push(
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y1, z0],
          [x0, y1, z0],
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1]
        );
        hexes.push([b, b + 1, b + 2, b + 3, b + 4, b + 5, b + 6, b + 7]);
      }
    }
  }
  cells[3] = hexes;
  return createMeshRegion(vertices, cells, 'mesh', 3);
}

// =============================================================================
// HilbertCurve (Row 76 — Mathematica HilbertCurve[n, d])
// =============================================================================

/** Convert Hilbert index `idx` in `[0, side^2)` to integer grid `(x, y)` in `[0, side)^2`. */
function hilbertD2XY(side: number, idx: number): [number, number] {
  let x = 0;
  let y = 0;
  let t = idx;
  for (let s = 1; s < side; s <<= 1) {
    const rx = 1 & (t >> 1);
    const ry = 1 & (t ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    t >>= 2;
  }
  return [x, y];
}

/**
 * Exact Skilling (2004) Gray-code Hilbert curve decoder in `d` dimensions for order `order`.
 * Maps index `h` in `[0, 2^(d * order) - 1]` to integer coordinates in `[0, 2^order - 1]^d`,
 * guaranteeing every consecutive pair differs by exactly 1 along a single axis.
 */
function hilbertSkillingCoords(h: number, order: number, d: number): number[] {
  const X = new Int32Array(d);
  for (let bit = 0; bit < order; bit++) {
    const bitPos = order - 1 - bit;
    for (let j = 0; j < d; j++) {
      const srcBit = bitPos * d + (d - 1 - j);
      if (((h >>> srcBit) & 1) !== 0) X[j] |= 1 << bitPos;
    }
  }
  const t = X[d - 1] >>> 1;
  for (let i = d - 1; i > 0; i--) X[i] ^= X[i - 1];
  X[0] ^= t;
  const N = 1 << order;
  for (let Q = 2; Q !== N; Q <<= 1) {
    const P = Q - 1;
    for (let i = d - 1; i >= 0; i--) {
      if ((X[i] & Q) !== 0) {
        X[0] ^= P;
      } else {
        const sw = (X[0] ^ X[i]) & P;
        X[0] ^= sw;
        X[i] ^= sw;
      }
    }
  }
  return Array.from(X);
}

/**
 * Generate the `n`-th step Hilbert space-filling curve in `d` dimensions (`d = 2`
 * or `d = 3`), matching Mathematica `HilbertCurve[n]` and `HilbertCurve[n, d]`.
 *
 * Returns `2^(d*n)` vertices normalized into `[0, 1]^d` (e.g. `4^n` vertices in
 * 2-D with consecutive grid spacing `1 / (2^n - 1)`, total length `(4^n - 1) / (2^n - 1)`).
 *
 * @param n - Curve order (integer `>= 1`; max `8` in 2-D, `5` in 3-D)
 * @param d - Dimension (`2` default, or `3`)
 * @returns Ordered array of `2^(d*n)` vertex coordinates in `[0, 1]^d`
 */
export function hilbertCurve(n: number, d: number = 2): number[][] {
  const dim = assertIntRange('hilbertCurve', 'd', d, 2, 3);
  const maxN = dim === 2 ? 8 : 5;
  const order = assertIntRange('hilbertCurve', 'n', n, 1, maxN);
  const side = 1 << order;
  const scale = side - 1;

  if (dim === 2) {
    const total = side * side;
    const pts = new Array<number[]>(total);
    for (let i = 0; i < total; i++) {
      const [ix, iy] = hilbertD2XY(side, i);
      pts[i] = [ix / scale, iy / scale];
    }
    return pts;
  }

  const total = 1 << (dim * order);
  const pts = new Array<number[]>(total);
  for (let h = 0; h < total; h++) {
    const coords = hilbertSkillingCoords(h, order, dim);
    pts[h] = [coords[0] / scale, coords[1] / scale, coords[2] / scale];
  }
  return pts;
}

// =============================================================================
// KochCurve (Row 86 — Mathematica KochCurve[n])
// =============================================================================

/**
 * Generate the `n`-th iteration of the planar Koch curve from `[0, 0]` to `[1, 0]`,
 * matching Mathematica `KochCurve[n]`.
 *
 * Produces `4^n + 1` vertices with exact total arc length `(4/3)^n`.
 *
 * @param n - Iteration order (integer in `[0, 8]`)
 * @returns Ordered array of `[x, y]` vertices
 */
export function kochCurve(n: number): [number, number][] {
  const order = assertIntRange('kochCurve', 'n', n, 0, 8);
  let pts: [number, number][] = [
    [0, 0],
    [1, 0],
  ];
  const cos60 = 0.5;
  const sin60 = Math.sqrt(3) * 0.5;

  for (let iter = 0; iter < order; iter++) {
    const next: [number, number][] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const dx = (x1 - x0) / 3;
      const dy = (y1 - y0) / 3;
      const p1: [number, number] = [x0 + dx, y0 + dy];
      const p3: [number, number] = [x0 + 2 * dx, y0 + 2 * dy];
      const p2: [number, number] = [
        p1[0] + dx * cos60 - dy * sin60,
        p1[1] + dx * sin60 + dy * cos60,
      ];
      next.push([x0, y0], p1, p2, p3);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

// =============================================================================
// FindCurvePath (Row 55 — Mathematica FindCurvePath[pts])
// =============================================================================

/**
 * Reconstruct ordered curve path(s) through an unordered cloud of 2-D or 3-D points,
 * matching Mathematica `FindCurvePath[pts]`.
 *
 * Uses nearest-neighbor chaining with bidirectional growth and 2-opt uncrossing,
 * splitting disconnected curve branches when inter-point jumps exceed
 * `maxJumpRatio` times the median nearest-neighbor spacing.
 * Returns 0-based index lists into `points`.
 *
 * @param points - Unordered array of `d`-D points
 * @param opts - Optional `{ maxJumpRatio?: number }`
 * @returns Array of ordered 0-based index arrays (one per curve component)
 */
export function findCurvePath(
  points: readonly (readonly number[])[],
  opts?: FindCurvePathOptions
): number[][] {
  const pts = toPoints('findCurvePath', points);
  const n = pts.length;
  if (n === 0) return [];
  if (n === 1) return [[0]];
  if (n === 2) return [[0, 1]];

  const maxJumpRatio = opts?.maxJumpRatio ?? 3.5;
  assertRegionFiniteScalar('findCurvePath', 'maxJumpRatio', maxJumpRatio);
  if (!(maxJumpRatio > 0)) {
    throw new RangeError(`findCurvePath: maxJumpRatio must be > 0, got ${maxJumpRatio}`);
  }

  // Compute nearest-neighbor distances to estimate typical curve step size
  const nnDists = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let best = Infinity;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const d = vecDist(pts[i], pts[j]);
      if (d < best) best = d;
    }
    nnDists[i] = best;
  }
  const sortedNN = nnDists.slice().sort((a, b) => a - b);
  const medianNN = sortedNN[Math.floor(sortedNN.length / 2)];
  const splitThreshold = medianNN > 0 ? maxJumpRatio * medianNN : Infinity;

  const visited = new Uint8Array(n);
  const paths: number[][] = [];

  for (let seed = 0; seed < n; seed++) {
    if (visited[seed]) continue;
    visited[seed] = 1;
    const chain: number[] = [seed];

    // Grow forward from tail
    while (true) {
      const tail = chain[chain.length - 1];
      let bestIdx = -1;
      let bestDist = splitThreshold;
      for (let j = 0; j < n; j++) {
        if (visited[j]) continue;
        const d = vecDist(pts[tail], pts[j]);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = j;
        }
      }
      if (bestIdx === -1) break;
      visited[bestIdx] = 1;
      chain.push(bestIdx);
    }

    // Grow backward from head
    while (true) {
      const head = chain[0];
      let bestIdx = -1;
      let bestDist = splitThreshold;
      for (let j = 0; j < n; j++) {
        if (visited[j]) continue;
        const d = vecDist(pts[head], pts[j]);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = j;
        }
      }
      if (bestIdx === -1) break;
      visited[bestIdx] = 1;
      chain.unshift(bestIdx);
    }

    // 2-opt local refinement to remove any local crossings
    if (chain.length >= 4) {
      let improved = true;
      for (let pass = 0; pass < 30 && improved; pass++) {
        improved = false;
        for (let i = 0; i < chain.length - 2; i++) {
          for (let j = i + 2; j < chain.length - 1; j++) {
            const cur =
              vecDist(pts[chain[i]], pts[chain[i + 1]]) + vecDist(pts[chain[j]], pts[chain[j + 1]]);
            const swapped =
              vecDist(pts[chain[i]], pts[chain[j]]) + vecDist(pts[chain[i + 1]], pts[chain[j + 1]]);
            if (swapped + 1e-12 < cur) {
              // Reverse chain[i+1 .. j]
              let lo = i + 1;
              let hi = j;
              while (lo < hi) {
                const tmp = chain[lo];
                chain[lo] = chain[hi];
                chain[hi] = tmp;
                lo++;
                hi--;
              }
              improved = true;
            }
          }
        }
      }
    }

    paths.push(chain);
  }
  return paths;
}
