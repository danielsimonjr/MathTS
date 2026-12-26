import { boundaryFaces, type Simplex } from './complex.js';
import { validateChains } from './homology.js';

/** One nonempty simplex and its first appearance in an increasing filtration. */
export interface FilteredFace {
  readonly face: Simplex;
  readonly value: number;
}

/** A half-open interval. Infinity denotes a class still alive at the last step. */
export interface PersistenceBar {
  readonly dimension: number;
  readonly birth: number;
  readonly death: number;
}

/** Enumerate Euclidean Vietoris–Rips simplices up to the given dimension and diameter. */
export function ripsFiltration(
  points: readonly (readonly number[])[],
  dimension: number,
  diameter = Infinity
): FilteredFace[] {
  if (!Number.isInteger(dimension) || dimension < 0 || dimension > 12 || !(diameter >= 0))
    throw new RangeError('Invalid filtration bounds');
  if (
    points.length > 256 ||
    points.some(
      (p) =>
        !p.length ||
        p.length > 1024 ||
        p.length !== points[0].length ||
        !Array.from(p).every(Number.isFinite)
    )
  )
    throw new RangeError('Invalid point cloud');
  const distances = points.map((p) =>
    points.map((q) => {
      const value = Math.hypot(...p.map((x, j) => x - q[j]));
      if (!Number.isFinite(value)) throw new RangeError('Distance overflow');
      return value;
    })
  );
  const out: FilteredFace[] = [];
  function extend(face: number[], start: number, value: number) {
    for (let i = start; i < points.length; i++) {
      const radius = Math.max(value, ...face.map((j) => distances[i][j]));
      if (radius > diameter) continue;
      if (out.length >= 2048) throw new RangeError('At most 2048 simplices');
      const next = [...face, i];
      out.push({ face: next, value: radius });
      if (next.length <= dimension) extend(next, i + 1, radius);
    }
  }
  extend([], 0, 0);
  return out.sort(order);
}
function order(a: FilteredFace, b: FilteredFace) {
  return a.value - b.value || a.face.length - b.face.length;
}

function low(column: Map<number, number>) {
  let index = -1;
  for (const i of column.keys()) if (i > index) index = i;
  return index;
}

/**
 * Reduce ordered boundary columns over a prime field. Multiply both columns
 * by the opposite pivot before subtraction to avoid modular division.
 * At most 2048 faces, 10 million coefficient updates, and p <= 65521.
 */
export function persistenceBarcode(
  filtration: readonly FilteredFace[],
  prime: number
): PersistenceBar[] {
  if (typeof prime !== 'number' || prime > 65521 || filtration.length > 2048)
    throw new RangeError('Field or filtration too large');
  validateChains([], prime);
  const entries = [...filtration].sort(order);
  const ids = new Map<string, number>();
  const pivots = new Map<number, Map<number, number>>();
  const deaths = new Map<number, number>();
  const births: number[] = [];
  let work = 0;
  for (const [j, { face, value }] of entries.entries()) {
    if (
      !Number.isFinite(value) ||
      !face.length ||
      face.length > 14 ||
      Array.from(face).some(
        (x, i) => !Number.isSafeInteger(x) || x < 0 || (i > 0 && x <= face[i - 1])
      ) ||
      ids.has(face.join())
    )
      throw new RangeError('Invalid or duplicate filtered simplex');
    ids.set(face.join(), j);
    const col = new Map<number, number>();
    if (face.length > 1)
      boundaryFaces(face).forEach((f, i) => {
        const row = ids.get(f.join());
        if (row === undefined) throw new RangeError('Missing or late boundary face');
        col.set(row, i % 2 ? prime - 1 : 1);
      });
    while (col.size) {
      const i = low(col);
      const earlier = pivots.get(i);
      if (!earlier) {
        pivots.set(i, col);
        deaths.set(i, value);
        break;
      }
      work += earlier.size + col.size;
      if (work > 10000000) throw new RangeError('Reduction work limit');
      const a = col.get(i)!,
        b = earlier.get(i)!;
      for (const [k, x] of col) col.set(k, (x * b) % prime);
      for (const [k, x] of earlier) {
        const n = ((col.get(k) ?? 0) - a * x) % prime;
        if (n === 0) col.delete(k);
        else col.set(k, n);
      }
    }
    if (!col.size) births.push(j);
  }
  return births
    .map((i) => ({
      dimension: entries[i].face.length - 1,
      birth: entries[i].value,
      death: deaths.get(i) ?? Infinity,
    }))
    .filter((bar) => bar.birth < bar.death);
}
