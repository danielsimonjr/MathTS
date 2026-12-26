/**
 * Time-frequency ridges (`tfridge`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Time-frequency matrix with one row per frequency: magnitudes, or real and imaginary parts. */
export type TimeFrequencyMatrix =
  | readonly (readonly number[])[]
  | { readonly re: readonly (readonly number[])[]; readonly im: readonly (readonly number[])[] };

/** Options for {@link tfridge}. */
export interface TfridgeOptions {
  /** Number of ridges (default 1). */
  numRidges?: number;
  /** Bins on both sides of a ridge that the next ridges may not use (default 4). */
  numFrequencyBins?: number;
}

/** Result of {@link tfridge}. */
export interface TfridgeResult {
  /** Frequency of each ridge at each time. */
  frequencies: number[][];
  /** Row index of each ridge at each time. */
  indices: number[][];
}

/** Magnitudes of a time-frequency matrix. */
export function magnitudeRows(fn: string, tfm: TimeFrequencyMatrix): number[][] {
  const rows = (m: unknown): number[][] => {
    if (!Array.isArray(m)) throw new TypeError(`${fn}: the matrix must be an array of rows`);
    const out = m.map((r: unknown) => numberVector(fn, r));
    if (out.length === 0 || out[0].length === 0) throw new RangeError(`${fn}: the matrix is empty`);
    if (out.some((r) => r.length !== out[0].length)) {
      throw new RangeError(`${fn}: the rows must have the same length`);
    }
    if (out.some((r) => r.some((v) => !Number.isFinite(v)))) {
      throw new RangeError(`${fn}: the matrix must be finite`);
    }
    return out;
  };
  if (typeof tfm !== 'object' || tfm === null) {
    throw new TypeError(`${fn}: the matrix must be an array of rows or { re, im }`);
  }
  if (!('re' in tfm)) return rows(tfm).map((r) => r.map(Math.abs));
  const [re, im] = [rows(tfm.re), rows(tfm.im)];
  if (re.length !== im.length || re[0].length !== im[0].length) {
    throw new RangeError(`${fn}: re and im must have the same size`);
  }
  return re.map((r, i) => r.map((v, j) => Math.hypot(v, im[i][j])));
}

/**
 * Path through the columns with the smallest sum of `cost` plus `penalty` times the squared change
 * of the row, by dynamic programming. The best predecessors of all rows are the lower envelope of
 * parabolas (Felzenszwalb and Huttenlocher), so each column costs `O(rows)`.
 */
export function smoothPath(
  cost: (row: number, column: number) => number,
  rows: number,
  columns: number,
  penalty: number
): number[] {
  let total = Float64Array.from({ length: rows }, (_, i) => cost(i, 0));
  const previous: Int32Array[] = [];
  const apex = new Int32Array(rows);
  const from = new Float64Array(rows + 1);
  for (let c = 1; c < columns; c++) {
    const back = new Int32Array(rows);
    const next = new Float64Array(rows);
    if (penalty === 0) {
      back.fill(total.indexOf(Math.min(...total)));
    } else {
      let last = -1;
      for (let q = 0; q < rows; q++) {
        if (total[q] === Infinity) continue;
        let start = -Infinity;
        while (last >= 0) {
          const p = apex[last];
          start = (total[q] - total[p]) / (2 * penalty * (q - p)) + (q + p) / 2;
          if (start > from[last]) break;
          last--;
          start = -Infinity;
        }
        apex[++last] = q;
        from[last] = start;
      }
      from[last + 1] = Infinity;
      for (let i = 0, k = 0; i < rows; i++) {
        while (k < last && from[k + 1] < i) k++;
        back[i] = apex[k];
      }
    }
    for (let i = 0; i < rows; i++) {
      next[i] = total[back[i]] + penalty * (i - back[i]) ** 2 + cost(i, c);
    }
    previous.push(back);
    total = next;
  }
  const path = [total.indexOf(Math.min(...total))];
  for (let c = previous.length - 1; c >= 0; c--) path.push(previous[c][path[path.length - 1]]);
  return path.reverse();
}

/**
 * Ridges of a time-frequency matrix, matching MATLAB `[fridge, iridge] = tfridge(tfm, f, penalty)`:
 * the path with the largest sum of `ln |tfm|` less `penalty` times the squared jumps in bins.
 *
 * The path is the global optimum. Further ridges come from the matrix without the bins near the
 * ridges before them.
 *
 * @param tfm - Matrix with one row per frequency and one column per time
 * @param f - Frequency of each row
 * @param penalty - Penalty for a change of frequency (default 0: the largest value of each column)
 * @param opts - {@link TfridgeOptions}
 */
export function tfridge(
  tfm: TimeFrequencyMatrix,
  f: SignalInput,
  penalty = 0,
  opts?: TfridgeOptions
): TfridgeResult {
  const fn = 'tfridge';
  const o = checkOptions(fn, opts, ['numRidges', 'numFrequencyBins']);
  const magnitude = magnitudeRows(fn, tfm);
  const frequencies = finiteSignal(fn, f, 'f');
  const [rows, columns] = [magnitude.length, magnitude[0].length];
  if (frequencies.length !== rows) {
    throw new RangeError(
      `${fn}: f must have one value per row (got ${frequencies.length} for ${rows})`
    );
  }
  if (typeof penalty !== 'number') throw new TypeError(`${fn}: penalty must be a number`);
  if (!(penalty >= 0) || penalty === Infinity) {
    throw new RangeError(`${fn}: penalty must not be negative (got ${penalty})`);
  }
  const count = integerInRange(fn, 'numRidges', o.numRidges ?? 1, 1, rows);
  const width = integerInRange(fn, 'numFrequencyBins', o.numFrequencyBins ?? 4, 0, rows);
  assertAllocSize(fn, [rows, columns]);
  const tiny = Number.MIN_VALUE;
  const cost = magnitude.map((r) => r.map((v) => -Math.log(Math.max(v, tiny))));
  const indices: number[][] = [];
  for (let k = 0; k < count; k++) {
    const path = smoothPath((i, j) => cost[i][j], rows, columns, penalty);
    if (path.some((i, j) => cost[i][j] === Infinity)) {
      throw new RangeError(`${fn}: the matrix has no room for ${count} ridges`);
    }
    indices.push(path);
    path.forEach((i, j) => {
      for (let r = Math.max(0, i - width); r <= Math.min(rows - 1, i + width); r++) {
        cost[r][j] = Infinity;
      }
    });
  }
  return { frequencies: indices.map((path) => path.map((i) => frequencies[i])), indices };
}
