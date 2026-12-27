/**
 * The limit of a function read from samples, for the expressions that no symbolic rule decides.
 *
 * The samples give a value only when they have converged. A sample near the point is not a limit
 * by itself: `x^0.001` is 0.98 at `x = 1e-10` and tends to 0.
 *
 * @packageDocumentation
 */

/** Distances from the point of the samples. */
const DISTANCES = [1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8, 1e-9, 1e-10];

/** Two estimates agree when they differ by at most this fraction of the samples. */
const AGREEMENT = 1e-6;

/**
 * Steps of a convergent sequence shrink at least by this factor from one distance to the next.
 * `x^a` shrinks by `10^-a`: 0.32 for a square root, and 0.998 for `x^0.001`, which the samples
 * cannot tell from a constant.
 */
const SHRINK = 0.7;

/** Differences below this fraction of the value are rounding noise. */
const NOISE = 1e-11;

/** Values that grow by this factor over the last three decades of the distance diverge. */
const GROWTH = 1.9;

/** The one-sided limit that the samples show. */
export interface SampledLimit {
  /** False when the function has no real value beside the point on this side. */
  isDefined: boolean;
  /** The limit, an infinity, or NaN when the samples do not converge. */
  value: number;
}

/** Whether each step of `values` has the sign of `wanted`. */
function movesBy(values: readonly number[], wanted: 1 | -1): boolean {
  return values.every((v, i) => i === 0 || Math.sign(v - values[i - 1]) === wanted);
}

/** An infinity when the sizes grow without a sign of an end, or undefined. */
function divergence(values: readonly number[]): number | undefined {
  const tail = values.slice(-6);
  if (tail.length < 6) return undefined;
  const sign = Math.sign(tail[5]);
  if (sign === 0 || !tail.every((v) => Math.sign(v) === sign) || !movesBy(tail, sign as 1 | -1)) {
    return undefined;
  }
  if (Math.abs(tail[5]) > GROWTH * Math.abs(tail[2]) && Math.abs(tail[2]) > GROWTH * 0.9) {
    const grows = Math.abs(tail[5] - tail[4]) >= Math.abs(tail[2] - tail[1]);
    if (grows) return sign * Infinity;
  }
  // The logarithm: equal steps for equal factors of the distance.
  const steps = tail.slice(1).map((v, i) => Math.abs(v - tail[i]));
  const isSteady = steps.every((d, i) => i === 0 || d >= 0.95 * steps[i - 1]);
  return isSteady && steps[4] >= 0.02 * Math.abs(tail[5]) ? sign * Infinity : undefined;
}

/** The value to which the samples converge, or NaN. */
function convergence(values: readonly number[]): number {
  let best = NaN;
  let bestError = Infinity;
  for (let i = 2; i < values.length; i++) {
    const v = values[i];
    const step = v - values[i - 1];
    const before = values[i - 1] - values[i - 2];
    const size = Math.max(...values.slice(Math.max(0, i - 3), i + 1).map(Math.abs));
    if (size === 0) return bestError <= AGREEMENT ? best : 0;
    const isShrinking =
      Math.abs(before) <= NOISE * size || Math.abs(step) <= SHRINK * Math.abs(before);
    if (!isShrinking) {
      if (bestError <= AGREEMENT) break;
      continue;
    }
    // Aitken's extrapolation of a geometric sequence, from two neighbouring triples
    const ratio = before === 0 ? 0 : step / before;
    const estimate = Math.abs(before) <= NOISE * size ? v : v + (step * ratio) / (1 - ratio);
    let error = Math.abs(step);
    if (i >= 3) {
      const last = values[i - 2] - values[i - 3];
      const earlier = last === 0 ? 0 : before / last;
      if (Math.abs(earlier) <= SHRINK) {
        const previous = values[i - 1] + (before * earlier) / (1 - earlier);
        error = Math.min(error, Math.abs(estimate - previous) + NOISE * size);
      }
    }
    // After the samples have converged, a larger error is the cancellation of the rounded values
    // very near the point: (1 - cos(h)) / h^2 is 0 there in doubles.
    if (error / size >= bestError) {
      if (bestError <= AGREEMENT) break;
      continue;
    }
    bestError = error / size;
    best = estimate;
  }
  if (!(bestError <= AGREEMENT)) return NaN;
  return Math.abs(best) <= 1e-12 * Math.max(...values.map(Math.abs)) ? 0 : best;
}

/**
 * Whether the size of the samples falls by a factor of 10 for a factor of 1000 in the distance,
 * twice in turn: an oscillation that dies out (`besselJ(0, x)` at infinity) or `sqrt(x)*log(x)`.
 */
function vanishes(values: readonly number[]): boolean {
  if (values.length < 9) return false;
  const [far, middle, near] = [0, 3, 6].map((i) =>
    Math.max(...values.slice(i, i + 3).map(Math.abs))
  );
  return near <= 0.1 * middle && middle <= 0.1 * far;
}

function limitOf(values: readonly number[]): number {
  const diverging = divergence(values);
  if (diverging !== undefined) return diverging;
  const value = convergence(values);
  return Number.isNaN(value) && vanishes(values) ? 0 : value;
}

/**
 * The limit of `f(h)` as the distance `h` falls to 0.
 *
 * @param f - The function; it may throw or return NaN where it has no real value
 */
export function sampledLimit(f: (h: number) => number): SampledLimit {
  const values: number[] = [];
  let overflow = 0;
  for (const h of DISTANCES) {
    let v: number;
    try {
      v = f(h);
    } catch {
      v = NaN;
    }
    if (typeof v !== 'number') v = NaN;
    if (Number.isFinite(v)) {
      values.push(v);
      overflow = 0;
    } else if (v === Infinity || v === -Infinity) {
      overflow =
        Math.sign(v) === Math.sign(overflow) || overflow === 0 ? overflow + Math.sign(v) : 0;
    }
  }
  // The samples nearest the point overflow to one infinity, as exp(1/x) does.
  if (Math.abs(overflow) >= 2) return { isDefined: true, value: Math.sign(overflow) * Infinity };
  if (values.length === 0) return { isDefined: overflow !== 0, value: NaN };
  if (values.length < 3) return { isDefined: true, value: NaN };
  return { isDefined: true, value: limitOf(values) };
}
