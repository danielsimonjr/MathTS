import type { VectorSignatures } from '@danielsimonjr/mathts-geometry/internal';
/**
 * Elementwise / cumulative / log-domain primitives (Wave A of the gap analysis).
 *
 * Compositions over existing reductions (`max`, `sum`) where one exists; the
 * cumulative scans (`cumprod`/`cummax`/`cummin`) and `cumtrapz` have no prior
 * equivalent (only `cumsum` existed) and are written as plain O(n) scans.
 * See `docs/roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md` (C1, Wave A).
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  type BridgeDenseMatrix,
  type BridgeSparseMatrix,
  assertNumberScalar,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { isMatrix } from '@danielsimonjr/mathts-core/internal';
import { sum as _sum } from '@danielsimonjr/mathts-arithmetic/internal';

type Vec = readonly number[] | Float64Array;

/**
 * Spread-free maximum. `Math.max(...arr)` throws `RangeError: Maximum call stack
 * size exceeded` once the array exceeds the engine's argument limit (~1e5–1e6),
 * so `logsumexp`/`softmax` — precisely the primitives applied to large
 * log-probability vectors — must compute the max with an O(n) loop.
 */
const maxOf = (a: number[]): number => {
  let m = -Infinity;
  for (let i = 0; i < a.length; i++) {
    if (Number.isNaN(a[i])) return NaN;
    if (a[i] > m) m = a[i];
  }
  return m;
};

type NumericMatrix = DenseMatrix | SparseMatrix | BridgeDenseMatrix | BridgeSparseMatrix;
type NumericTree = number | readonly NumericTree[];
type MappedNumbers<T> = T extends readonly (infer Entry)[] ? MappedNumbers<Entry>[] : number;

function mapNumbers(
  name: string,
  input: NumericTree | VectorMatrix,
  fn: (value: number) => number
): unknown {
  const scalar = (value: unknown) => {
    assertNumberScalar(name, value);
    return fn(value);
  };
  if (isNativeSparse(input) && fn(0) === 0) return input.mapNonZeros(scalar);
  if (isNativeMatrix(input)) return input.map(scalar);
  if (isMatrix(input))
    return (input as BridgeDenseMatrix | BridgeSparseMatrix).map(scalar, fn(0) === 0);
  const visit = (value: NumericTree): unknown =>
    Array.isArray(value) ? value.map(visit) : scalar(value);
  return visit(input as NumericTree);
}

function clampValues(x: number, lo: number, hi: number): number;
function clampValues<T extends readonly NumericTree[]>(
  x: T,
  lo: number,
  hi: number
): MappedNumbers<T>;
function clampValues(x: VectorMatrix, lo: number, hi: number): NumericMatrix;
function clampValues(x: NumericTree | VectorMatrix, lo: number, hi: number): unknown {
  assertNumberScalar('clamp', lo);
  assertNumberScalar('clamp', hi);
  const limit =
    Number.isNaN(lo) || Number.isNaN(hi)
      ? () => NaN
      : (v: number) => (v < lo ? lo : v > hi ? hi : v);
  return mapNumbers('clamp', x, limit);
}

/** Clamp each entry to the given interval and preserve the collection's shape and storage. */
export const clamp = mathTyped<VectorSignatures<NumericTree>>('clamp', {
  'any, any, any': clampValues,
}) as typeof clampValues;

function sigmoidValues(x: number): number;
function sigmoidValues<T extends readonly NumericTree[]>(x: T): MappedNumbers<T>;
function sigmoidValues(x: VectorMatrix): NumericMatrix;
function sigmoidValues(x: NumericTree | VectorMatrix): unknown {
  return mapNumbers('sigmoid', x, (v) =>
    v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v))
  );
}

/** Apply the stable logistic sigmoid to a scalar or collection. */
export const sigmoid = mathTyped<VectorSignatures<NumericTree>>('sigmoid', {
  any: sigmoidValues,
}) as typeof sigmoidValues;

/**
 * Log-sum-exp: `log(Σ exp(xᵢ))`, shifted by the max for numerical stability.
 * Reuses `max`/`sum`. The backbone of log-probability arithmetic.
 */
export function logsumexp(x: Vec): number {
  const a = numberVector('logsumexp', x);
  if (a.length === 0) return -Infinity;
  const m = maxOf(a);
  if (!Number.isFinite(m)) return m; // all -Inf → -Inf; any +Inf → +Inf
  let acc = 0;
  for (let i = 0; i < a.length; i++) acc += Math.exp(a[i] - m);
  return m + Math.log(acc);
}

/** Softmax: `exp(xᵢ − max) / Σ exp(x − max)`. Returns a probability vector. */
export function softmax(x: Vec): number[] {
  const a = numberVector('softmax', x);
  if (a.length === 0) return [];
  const m = maxOf(a);
  const e = a.map((v) => Math.exp(v - m));
  const z = _sum(e) as number;
  return e.map((v) => v / z);
}

/** Cumulative product (running ∏). Output has the same length as the input. */
export function cumprod(x: Vec): number[] {
  const a = numberVector('cumprod', x);
  const out = new Array<number>(a.length);
  let p = 1;
  for (let i = 0; i < a.length; i++) {
    p *= a[i];
    out[i] = p;
  }
  return out;
}

/**
 * Prefix extreme. `replace(value, extreme)` is true when `value` should
 * become the running extreme. `cummax` uses `>` and seed `-Infinity`;
 * `cummin` uses `<` and seed `Infinity`. A NaN becomes the extreme and stays it, as in NumPy
 * (`maximum.accumulate`): the relational operators are false for NaN, so no later value
 * replaces a NaN extreme.
 */
function cumulativeExtreme(
  name: string,
  x: Vec,
  seed: number,
  replace: (value: number, extreme: number) => boolean
): number[] {
  const a = numberVector(name, x);
  const out = new Array<number>(a.length);
  let extreme = seed;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== a[i] || replace(a[i], extreme)) extreme = a[i];
    out[i] = extreme;
  }
  return out;
}

/** Cumulative maximum (running max). */
export function cummax(x: Vec): number[] {
  return cumulativeExtreme('cummax', x, -Infinity, (value, extreme) => value > extreme);
}

/** Cumulative minimum (running min). */
export function cummin(x: Vec): number[] {
  return cumulativeExtreme('cummin', x, Infinity, (value, extreme) => value < extreme);
}

/**
 * Cumulative trapezoidal integral of samples `y` (optionally over abscissae
 * `x`, else unit spacing or a scalar `dx`). Output has the same length as `y`
 * with a leading 0 (the MATLAB `cumtrapz` convention).
 */
export function cumtrapz(y: Vec, x?: Vec | number): number[] {
  const a = numberVector('cumtrapz', y);
  const out = new Array<number>(a.length).fill(0);
  let dxAt: (i: number) => number;
  if (typeof x === 'number') {
    dxAt = () => x;
  } else if (x !== undefined) {
    const xs = numberVector('cumtrapz', x);
    if (xs.length < a.length)
      throw new Error(
        `cumtrapz: abscissa x (length ${xs.length}) is shorter than y (length ${a.length})`
      );
    dxAt = (i: number) => xs[i + 1] - xs[i];
  } else {
    dxAt = () => 1;
  }
  let acc = 0;
  for (let i = 1; i < a.length; i++) {
    acc += ((a[i] + a[i - 1]) / 2) * dxAt(i - 1);
    out[i] = acc;
  }
  return out;
}
