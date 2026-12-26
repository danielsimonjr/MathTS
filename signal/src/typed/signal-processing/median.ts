import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import { vectorMatrixEntries, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Median Filter
// =============================================================================

/** Options for {@link medfilt} controlling boundary padding and NaN handling (MATLAB `medfilt1` parity). */
export interface MedfiltOptions {
  /** Boundary handling: `'zeropad'` (default, SciPy/MATLAB default) or `'truncate'` (shrunk edge windows). */
  padding?: 'zeropad' | 'truncate';
  /** NaN handling: `'includenan'` (default) or `'omitnan'` (ignore NaNs inside each window). */
  nanFlag?: 'includenan' | 'omitnan';
}

/**
 * Apply a median filter to a signal, as `scipy.signal.medfilt` does, with optional
 * MATLAB `medfilt1` boundary (`'truncate'`) and NaN (`'omitnan'`) policies.
 *
 * By default the signal is padded with zeros at both ends, so every window holds `n` values.
 * An even `n` is increased by one when `opts` is omitted (SciPy convention).
 *
 * @param x - Input signal
 * @param n - Window size (default 3). An even size is increased by one in default mode.
 * @param opts - Optional `{ padding?, nanFlag? }` settings (`'zeropad' | 'truncate'`, `'includenan' | 'omitnan'`)
 * @returns Filtered signal
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 * @throws RangeError if `n` is not a positive integer or an option value is invalid
 */
export const medfilt = /* @__PURE__ */ mathTyped('medfilt', {
  any: (x: readonly number[] | VectorMatrix) => medfiltDispatch(x, 3, undefined),
  'any, number | undefined': (x: readonly number[] | VectorMatrix, n?: number) =>
    medfiltDispatch(x, n, undefined),
  'any, number | undefined, Object | undefined': (
    x: readonly number[] | VectorMatrix,
    n?: number,
    opts?: MedfiltOptions
  ) => medfiltDispatch(x, n, opts),
}) as {
  (x: readonly number[] | Float64Array, n?: number, opts?: MedfiltOptions): number[];
  (x: VectorMatrix, n?: number, opts?: MedfiltOptions): OutputMatrix;
};

function medfiltDispatch(
  x: readonly number[] | VectorMatrix,
  n?: number,
  opts?: MedfiltOptions
): number[] | OutputMatrix {
  if (matrixVector(x)) {
    const samples = vectorMatrixEntries('medfilt', x) as number[];
    return vectorResult(x, medfiltArray(samples, n, opts));
  }
  return medfiltArray(x, n, opts);
}

/** Compute median of a non-empty sorted finite array (standard average of middle two for even length). */
function sortedMedian(sorted: readonly number[]): number {
  const m = sorted.length;
  const mid = m >> 1;
  return m % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function medfiltArray(x: readonly number[], n: i32 = 3, opts?: MedfiltOptions): number[] {
  if (!Array.isArray(x)) x = Array.from(toSamples('medfilt', x, 'x'));
  if (!(Number.isInteger(n) && n >= 1)) {
    throw new RangeError(`medfilt: n must be a positive integer (got ${n})`);
  }
  const padding = opts?.padding ?? 'zeropad';
  const nanFlag = opts?.nanFlag ?? 'includenan';
  if (padding !== 'zeropad' && padding !== 'truncate') {
    throw new RangeError(
      `medfilt: padding must be 'zeropad' or 'truncate' (got ${String(padding)})`
    );
  }
  if (nanFlag !== 'includenan' && nanFlag !== 'omitnan') {
    throw new RangeError(
      `medfilt: nanFlag must be 'includenan' or 'omitnan' (got ${String(nanFlag)})`
    );
  }

  if (opts === undefined && n % 2 === 0) n += 1;
  const left = Math.floor(n / 2);
  const right = n - 1 - left;
  const len: i32 = x.length;
  const result: number[] = new Array(len);

  for (let i: i32 = 0; i < len; i++) {
    const lo: i32 = Math.max(0, i - left);
    const hi: i32 = Math.min(len - 1, i + right);
    const finite: number[] = [];
    let hasNaN = false;
    for (let j: i32 = lo; j <= hi; j++) {
      const v = x[j];
      if (Number.isNaN(v)) {
        hasNaN = true;
      } else {
        finite.push(v);
      }
    }
    if (hasNaN && nanFlag === 'includenan') {
      result[i] = NaN;
      continue;
    }
    const zeros: i32 = padding === 'zeropad' ? n - (hi - lo + 1) : 0;
    const total: i32 = finite.length + zeros;
    if (total === 0) {
      result[i] = NaN;
      continue;
    }
    finite.sort((a, b) => a - b);
    if (zeros === 0) {
      result[i] = sortedMedian(finite);
      continue;
    }
    // Count negative values so we can index into the sorted sequence with `zeros` zeros without allocating them.
    let negatives: i32 = 0;
    while (negatives < finite.length && finite[negatives] < 0) negatives++;
    const at = (idx: i32): number => {
      if (idx < negatives) return finite[idx];
      if (idx < negatives + zeros) return 0;
      return finite[idx - zeros];
    };
    const mid: i32 = total >> 1;
    result[i] = total % 2 === 1 ? at(mid) : 0.5 * (at(mid - 1) + at(mid));
  }

  return result;
}
