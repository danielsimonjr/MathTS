/**
 * Dynamic time warping with an optional Sakoe-Chiba band.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { checkOptions, integerInRange, oneOf } from '../spectral/spectral-options.js';
import {
  channelSignal,
  SAMPLE_METRICS,
  sampleDistance,
  straightLineBand,
  type SampleMetric,
} from './edit-distance.js';

type Vec = readonly number[] | Float64Array;
type Channels = readonly (readonly number[] | Float64Array)[];

/** Options for {@link dtw}. */
export interface DtwOptions {
  /**
   * Sakoe-Chiba band half-width in samples. Widened automatically to at least
   * |a.length - b.length|. Default: unconstrained.
   */
  window?: number;
  /** Local cost between two samples of 1-D signals (default `|x - y|`). */
  dist?: (x: number, y: number) => number;
  /**
   * Named local cost, instead of `dist` (default `'euclidean'`, which is `|x - y|` for 1-D
   * signals). It also measures signals with several channels.
   */
  metric?: SampleMetric;
  /**
   * MATLAB `maxsamp`: the path stays within this number of samples of the straight line between
   * its ends. `window` limits `|i - j|` instead.
   */
  maxsamp?: number;
}

/** Result of {@link dtw}. */
export interface DtwResult {
  /** Accumulated cost of the optimal warping path. */
  distance: number;
  /** Optimal alignment as (i, j) index pairs from [0, 0] to [n-1, m-1]. */
  path: Array<[number, number]>;
  /** Warping path into the first sequence: the first index of each pair of `path`. */
  ix: number[];
  /** Warping path into the second sequence. */
  iy: number[];
}

/** Length of both inputs and the cost of a pair of samples. */
function localCost(
  a: Vec | Channels,
  b: Vec | Channels,
  opts: Partial<DtwOptions>
): { n: number; m: number; cost: (i: number, j: number) => number } {
  const nested = (v: Vec | Channels): boolean =>
    Array.isArray(v) && (Array.isArray(v[0]) || ArrayBuffer.isView(v[0]));
  if (nested(a) || nested(b) || opts.metric !== undefined) {
    if (opts.dist !== undefined) {
      throw new RangeError('dtw: dist applies to 1-D signals without a metric');
    }
    const metric = oneOf('dtw', 'metric', opts.metric ?? 'euclidean', SAMPLE_METRICS);
    const x = channelSignal('dtw', a, 'a');
    const y = channelSignal('dtw', b, 'b');
    return { n: x.length, m: y.length, cost: sampleDistance('dtw', x, y, metric) };
  }
  const x = numberVector('dtw', a);
  const y = numberVector('dtw', b);
  const dist = opts.dist ?? ((p: number, q: number) => Math.abs(p - q));
  return { n: x.length, m: y.length, cost: (i, j) => dist(x[i], y[j]) };
}

/**
 * Dynamic time warping between two sequences.
 *
 * @param a - First signal, or a matrix with one channel per row
 * @param b - Second signal with the same number of channels
 * @param opts - {@link DtwOptions}
 * @returns `{ distance, path, ix, iy }`
 * @example
 * dtw([1, 2, 3], [1, 2, 2, 3]).distance; // 0
 */
export function dtw(a: Vec | Channels, b: Vec | Channels, opts?: DtwOptions): DtwResult {
  const o = checkOptions('dtw', opts, ['window', 'dist', 'metric', 'maxsamp']);
  const { n, m, cost: local } = localCost(a, b, o);
  if (n === 0 || m === 0) throw new RangeError('dtw: inputs must be non-empty');

  const band = Math.max(o.window ?? Infinity, Math.abs(n - m));
  const nearLine =
    o.maxsamp === undefined
      ? () => true
      : straightLineBand(n, m, integerInRange('dtw', 'maxsamp', o.maxsamp, 0));

  const D: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(Infinity));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      if (Math.abs(i - j) > band || !nearLine(i, j)) continue;
      const cost = local(i, j);
      if (i === 0 && j === 0) {
        D[i][j] = cost;
        continue;
      }
      const up = i > 0 ? D[i - 1][j] : Infinity;
      const left = j > 0 ? D[i][j - 1] : Infinity;
      const diag = i > 0 && j > 0 ? D[i - 1][j - 1] : Infinity;
      D[i][j] = cost + Math.min(diag, up, left);
    }
  }

  if (o.maxsamp !== undefined && D[n - 1][m - 1] === Infinity) {
    throw new RangeError(`dtw: no path stays within ${o.maxsamp} samples of the straight line`);
  }

  // Backtrack from (n-1, m-1); ties prefer the diagonal step.
  const path: Array<[number, number]> = [];
  let i = n - 1;
  let j = m - 1;
  path.push([i, j]);
  while (i > 0 || j > 0) {
    // Only moves that stay inside the matrix are candidates: with infinite
    // costs (an overflowing distance, or a custom metric returning Infinity)
    // `Infinity <= Infinity` would otherwise pick a predecessor at index −1.
    const canDiag = i > 0 && j > 0;
    const canUp = i > 0;
    const canLeft = j > 0;
    const diag = canDiag ? D[i - 1][j - 1] : Infinity;
    const up = canUp ? D[i - 1][j] : Infinity;
    const left = canLeft ? D[i][j - 1] : Infinity;
    if (canDiag && diag <= up && diag <= left) {
      i -= 1;
      j -= 1;
    } else if (canUp && (up <= left || !canLeft)) {
      i -= 1;
    } else {
      j -= 1;
    }
    path.push([i, j]);
  }
  path.reverse();

  return {
    distance: D[n - 1][m - 1],
    path,
    ix: path.map((p) => p[0]),
    iy: path.map((p) => p[1]),
  };
}
