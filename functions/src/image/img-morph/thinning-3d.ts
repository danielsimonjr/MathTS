/**
 * Skeletons and 3 x 3 x 3 morphology of binary images and volumes: `bwskel` and `bwmorph3`
 * (MATLAB).
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type Image3D,
  type NDImage,
  assertImageFiniteNumber,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { type PaddedWindow, padForKernel, withDataOf, toBinary } from './neighborhood.js';
import { connectivityKernel } from './reconstruction.js';

/** Displacements of the 26 neighbours of a voxel, `[plane, row, column]`. */
const NEIGHBORS: readonly (readonly [number, number, number])[] = Array.from(
  { length: 27 },
  (_, i) => [Math.floor(i / 9) - 1, (Math.floor(i / 3) % 3) - 1, (i % 3) - 1] as const
).filter((o) => o.some((c) => c !== 0));

/** For each neighbour, a bit mask of the neighbours that touch it. */
const TOUCHING: Int32Array = Int32Array.from(NEIGHBORS, (a) =>
  NEIGHBORS.reduce((m, b, j) => (a.every((c, d) => Math.abs(c - b[d]) <= 1) ? m | (1 << j) : m), 0)
);

/**
 * The vertices, edges and faces of a voxel: the neighbours that share each of them, and its sign
 * in the Euler characteristic.
 */
const CELLS: readonly { sharedBy: number; sign: number }[] = NEIGHBORS.map((cell) => {
  // The cell towards direction `cell`: a face (one non-zero entry), an edge or a vertex.
  const sharedBy = NEIGHBORS.reduce(
    (m, b, j) => (b.every((c, d) => c === 0 || c === cell[d]) ? m | (1 << j) : m),
    0
  );
  const rank = cell.filter((c) => c !== 0).length;
  return { sharedBy, sign: rank === 2 ? -1 : 1 };
});

/** True when removing the voxel keeps the Euler characteristic (26-connected foreground). */
function keepsEuler(bits: number): boolean {
  let change = -1; // the volume cell
  for (const { sharedBy, sign } of CELLS) if ((bits & sharedBy) === 0) change += sign;
  return change === 0;
}

/** True when the neighbours form at most one 26-connected group. */
function isSimple(bits: number): boolean {
  if (bits === 0) return true;
  let group = bits & -bits;
  let front = group;
  while (front !== 0) {
    const j = 31 - Math.clz32(front & -front);
    front &= front - 1;
    const more = TOUCHING[j] & bits & ~group;
    group |= more;
    front |= more;
  }
  return group === bits;
}

/** Lee, Kashyap and Chu's medial axis thinning on a padded volume, in place. */
function thinLee(w: PaddedWindow, planar: boolean): void {
  const { data, positions, deltas } = w;
  const bitsAt = (p: number): number => {
    let bits = 0;
    for (let j = 0; j < 26; j++) if (data[p + deltas[j]] !== 0) bits |= 1 << j;
    return bits;
  };
  const delta = (o: readonly number[]): number =>
    deltas[NEIGHBORS.findIndex((n) => n.every((c, d) => c === o[d]))];
  // The six border types, visited in the order of the reference implementation (scikit-image).
  const borders = [
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [1, 0, 0],
    [-1, 0, 0],
  ]
    .slice(0, planar ? 4 : 6)
    .map(delta);
  for (let unchanged = 0; unchanged < borders.length;) {
    unchanged = 0;
    for (const side of borders) {
      const candidates: number[] = [];
      for (const p of positions) {
        if (data[p] === 0 || data[p + side] !== 0) continue;
        const bits = bitsAt(p);
        const isEnd = bits !== 0 && (bits & (bits - 1)) === 0;
        if (!isEnd && keepsEuler(bits) && isSimple(bits)) candidates.push(p);
      }
      let changed = false;
      for (const p of candidates) {
        // Deleting the previous candidates can have made this one necessary.
        if (!isSimple(bitsAt(p))) continue;
        data[p] = 0;
        changed = true;
      }
      if (!changed) unchanged++;
    }
  }
}

/** Removes the branches with fewer than `min` elements between a free end and a junction. */
function pruneBranches(w: PaddedWindow, min: number): void {
  const { data, positions, deltas } = w;
  const degree = (p: number): number => deltas.reduce((s, d) => s + data[p + d], 0);
  const degrees = new Map<number, number>();
  for (const p of positions) if (data[p] !== 0) degrees.set(p, degree(p));
  const seen = new Set<number>();
  const doomed: number[] = [];
  for (const [end, deg] of degrees) {
    if (deg !== 1 || seen.has(end)) continue;
    const branch = [end];
    let meetsJunction = false;
    seen.add(end);
    for (let head = 0; head < branch.length; head++) {
      for (const d of deltas) {
        const q = branch[head] + d;
        const dq = degrees.get(q);
        if (dq === undefined || seen.has(q)) continue;
        if (dq >= 3) {
          meetsJunction = true;
        } else {
          seen.add(q);
          branch.push(q);
        }
      }
    }
    if (meetsJunction && branch.length < min) doomed.push(...branch);
  }
  for (const p of doomed) data[p] = 0;
}

/** Options for {@link bwskel}. */
export interface BwskelOptions {
  /**
   * Remove the branches with fewer elements than this, counted from a free end to the element
   * before the junction. Default 0: keep all branches.
   */
  minBranchLength?: number;
}

/** A 2-D image or 3-D volume as a volume. */
function asVolume(fn: string, input: NDImage): { volume: FlatND; shape: number[] } {
  const img = toBinary(flattenND(fn, input));
  const { shape } = img;
  if (img.data.length === 0) return { volume: img, shape };
  if (shape.length !== 2 && shape.length !== 3) {
    throw new TypeError(`${fn}: expected a 2-D image or a 3-D volume`);
  }
  const [rows, cols] = shape;
  return shape.length === 3
    ? { volume: img, shape }
    : {
        volume: { data: img.data, shape: [1, rows, cols], strides: [rows * cols, cols, 1] },
        shape,
      };
}

/**
 * Skeleton of a 2-D binary image or a 3-D binary volume (MATLAB `bwskel`), by the medial axis
 * thinning of Lee, Kashyap and Chu (1994). The skeleton is 8-connected in 2-D and 26-connected
 * in 3-D, and has the topology of the input.
 *
 * @param bw - Image or volume; non-zero elements are true
 * @param options - Minimum branch length
 * @returns Array of 0 and 1
 *
 * @example
 * bwskel([[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]) // [[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], ...]
 */
export function bwskel(bw: NDImage, options: BwskelOptions = {}): NDImage {
  const fn = 'bwskel';
  const { volume, shape } = asVolume(fn, bw);
  const min = assertImageFiniteNumber(fn, 'minBranchLength', options.minBranchLength ?? 0);
  if (!Number.isInteger(min) || min < 0) {
    throw new RangeError(`${fn}: minBranchLength must be a non-negative integer`);
  }
  if (volume.data.length === 0) return unflattenND(volume.data, shape);
  const w = padForKernel(volume, connectivityKernel(fn, 26, 3), 'constant', 0);
  thinLee(w, shape.length === 2);
  if (min > 1) pruneBranches(w, min);
  return unflattenND(
    Float64Array.from(w.positions, (p) => w.data[p]),
    shape
  );
}

/** Operations of {@link bwmorph3}. */
export type Bwmorph3Operation =
  'branchpoints' | 'clean' | 'endpoints' | 'fill' | 'majority' | 'remove';

/**
 * Morphological operations on a binary volume (MATLAB `bwmorph3`). Voxels outside the volume are
 * 0.
 *
 * | Operation | Result for a voxel |
 * | --- | --- |
 * | `'branchpoints'` | 1 for a set voxel with at least three set 26-neighbours |
 * | `'clean'` | clears a set voxel without a set 26-neighbour |
 * | `'endpoints'` | 1 for a set voxel with exactly one set 26-neighbour |
 * | `'fill'` | sets a voxel whose six face neighbours are all set |
 * | `'majority'` | 1 when at least 14 voxels of the 3 x 3 x 3 neighbourhood are set |
 * | `'remove'` | clears a set voxel whose six face neighbours are all set |
 *
 * The first and the third operation expect a skeleton, for instance from `bwskel`.
 *
 * @param volume - 3-D array; non-zero elements are true
 * @param operation - Name of the operation
 * @returns Array of 0 and 1
 */
export function bwmorph3(volume: Image3D, operation: Bwmorph3Operation): Image3D {
  const fn = 'bwmorph3';
  const img = toBinary(flattenND(fn, volume));
  if (img.shape.length !== 3) throw new TypeError(`${fn}: expected a 3-D volume`);
  const count = (conn: 6 | 26): Float64Array => {
    const w = padForKernel(img, connectivityKernel(fn, conn, 3), 'constant', 0);
    return Float64Array.from(w.positions, (p) => w.deltas.reduce((s, d) => s + w.data[p + d], 0));
  };
  const select = (conn: 6 | 26, rule: (on: boolean, n: number) => boolean): Image3D => {
    const n = count(conn);
    return unflattenND(
      withDataOf(
        img,
        img.data.map((v, i) => (rule(v === 1, n[i]) ? 1 : 0))
      ).data,
      img.shape
    ) as Image3D;
  };
  switch (operation) {
    case 'branchpoints':
      return select(26, (on, n) => on && n >= 3);
    case 'clean':
      return select(26, (on, n) => on && n > 0);
    case 'endpoints':
      return select(26, (on, n) => on && n === 1);
    case 'fill':
      return select(6, (on, n) => on || n === 6);
    case 'majority':
      return select(26, (on, n) => n + (on ? 1 : 0) >= 14);
    case 'remove':
      return select(6, (on, n) => on && n < 6);
    default:
      throw new TypeError(`${fn}: unknown operation "${String(operation)}"`);
  }
}
