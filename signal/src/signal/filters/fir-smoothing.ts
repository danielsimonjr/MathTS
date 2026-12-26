/**
 * Phase 6 Task 3 — FIR bandpass design, least-squares/equiripple FIR design,
 * Savitzky-Golay smoothing, the Wiener adaptive filter, and polynomial
 * (FIR) deconvolution. Matches `scipy.signal` for `savgol`, `deconvolve`,
 * `firwinBandpass`, `firls`, and `remez` (the last is now the exact
 * Parks-McClellan / Remez exchange — see `./remez-exchange.ts`).
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  assertAllocSize,
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { sincScalar as sinc } from './filter-design.js';
import { convDirect } from '../correlation/conv.js';
import { remezExchange, type RemezType } from './remez-exchange.js';
import { savgolFilter, type SavgolFilterOptions } from './smoothing-extra.js';
import { assertLoopOrder } from '../../shared/limits.js';

type Vec = readonly number[] | Float64Array;

/** Polynomial/deconvolution division result: `signal = conv(divisor, quotient) + remainder`. */
export interface DeconvolveResult {
  quotient: number[];
  remainder: number[];
}

// --- Small dense linear solve, shared by savgol's per-window polynomial fit
// and firls/remez's normal-equations solve. Gaussian elimination with partial
// pivoting — matrices here are tiny (window length / basis size), so this is
// simple and adequately stable. ----------------------------------------------

function solveLinearSystem(Ain: readonly (readonly number[])[], bin: readonly number[]): number[] {
  const n = bin.length;
  const A = Ain.map((row) => row.slice());
  const b = bin.slice();
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (piv !== col) {
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
    }
    const pivotVal = A[col][col];
    if (Math.abs(pivotVal) < 1e-14)
      throw new NumericError({
        reason: 'singular',
        fn: 'solveLinearSystem',
        message: 'solveLinearSystem: singular matrix',
      });
    for (let r = col + 1; r < n; r++) {
      const factor = A[r][col] / pivotVal;
      if (factor === 0) continue;
      for (let c = col; c < n; c++) A[r][c] -= factor * A[col][c];
      b[r] -= factor * b[col];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = b[row];
    for (let c = row + 1; c < n; c++) sum -= A[row][c] * x[c];
    x[row] = sum / A[row][row];
  }
  return x;
}

// --- firwinBandpass ----------------------------------------------------------

/**
 * FIR bandpass filter coefficients by the windowed-sinc method (Hamming
 * window): `h[n] = (f2·sinc(f2·(n−M/2)) − f1·sinc(f1·(n−M/2)))·hamming[n]`,
 * `M = numtaps−1`. `[f1, f2]` are cutoffs normalized to Nyquist (1 = Nyquist).
 * The taps are scaled so the gain at the passband centre is 1.
 * This is the array-cutoff (bandpass) case the scalar-only `firwin` in
 * `./filter-design.ts` didn't support (resolves the Phase-0 note).
 */
export function firwinBandpass(numtaps: number, cutoffs: readonly [number, number]): number[] {
  if (!Number.isInteger(numtaps) || numtaps < 2)
    throw new Error('firwinBandpass: numtaps must be an integer >= 2');
  const [f1, f2] = cutoffs;
  if (!(f1 > 0 && f1 < f2 && f2 < 1))
    throw new Error('firwinBandpass: require 0 < f1 < f2 < 1 (normalized to Nyquist)');
  const M = numtaps - 1;
  const h = new Array<number>(numtaps);
  for (let n = 0; n <= M; n++) {
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / M); // Hamming
    h[n] = (f2 * sinc(f2 * (n - M / 2)) - f1 * sinc(f1 * (n - M / 2))) * w;
  }
  // Scale so the gain is 1 at the centre of the passband, as MATLAB fir1 and
  // scipy.signal.firwin(..., scale=True) do (#1595).
  const fc = (f1 + f2) / 2;
  let gainRe = 0;
  let gainIm = 0;
  for (let n = 0; n <= M; n++) {
    const angle = Math.PI * fc * (n - M / 2);
    gainRe += h[n] * Math.cos(angle);
    gainIm -= h[n] * Math.sin(angle);
  }
  const gain = Math.hypot(gainRe, gainIm);
  if (gain > 0) for (let n = 0; n <= M; n++) h[n] /= gain;
  return h;
}

// --- savgol -------------------------------------------------------------------

/** Least-squares fit of a degree-`polyorder` polynomial to `(offsets[i], values[i])`; returns coefficients c[0..polyorder] (ascending powers), solved via the normal equations `(AᵀA)c = Aᵀy`. */
function polyFitCoeffs(
  offsets: readonly number[],
  values: readonly number[],
  polyorder: number
): number[] {
  const p = polyorder + 1;
  const A = offsets.map((t) => Array.from({ length: p }, (_, k) => Math.pow(t, k)));
  const AtA = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => A.reduce((s, row) => s + row[i] * row[j], 0))
  );
  const Atb = Array.from({ length: p }, (_, i) =>
    A.reduce((s, row, idx) => s + row[i] * values[idx], 0)
  );
  return solveLinearSystem(AtA, Atb);
}

function evalPoly(c: readonly number[], t: number): number {
  let s = 0;
  let tk = 1;
  for (let k = 0; k < c.length; k++) {
    s += c[k] * tk;
    tk *= t;
  }
  return s;
}

/**
 * Savitzky-Golay smoothing (`scipy.signal.savgol_filter`, default `mode = 'interp'`).
 *
 * Accepts optional `{ deriv?, delta?, mode?, cval? }` (matching {@link savgolFilter}).
 * Defaults (`deriv = 0`, `delta = 1`, `mode = 'interp'`) preserve exact existing behaviour.
 */
export const savgol = /* @__PURE__ */ mathTyped('savgol', {
  'any, number, number': (x: Vec | VectorMatrix, windowLength: number, polyorder: number) =>
    savgolDispatch(x, windowLength, polyorder, undefined),
  'any, number, number, Object | undefined': (
    x: Vec | VectorMatrix,
    windowLength: number,
    polyorder: number,
    opts?: SavgolFilterOptions
  ) => savgolDispatch(x, windowLength, polyorder, opts),
}) as {
  (x: Vec, windowLength: number, polyorder: number, opts?: SavgolFilterOptions): number[];
  (
    x: VectorMatrix,
    windowLength: number,
    polyorder: number,
    opts?: SavgolFilterOptions
  ): OutputMatrix;
};

function savgolDispatch(
  x: Vec | VectorMatrix,
  windowLength: number,
  polyorder: number,
  opts?: SavgolFilterOptions
): number[] | OutputMatrix {
  if (matrixVector(x)) {
    const samples = vectorMatrixEntries('savgol', x) as number[];
    return vectorResult(x, savgolValue(samples, windowLength, polyorder, opts));
  }
  return savgolValue(x, windowLength, polyorder, opts);
}

function savgolValue(
  x: Vec,
  windowLength: number,
  polyorder: number,
  opts?: SavgolFilterOptions
): number[] {
  const xx = numberVector('savgol', x);
  if (opts !== undefined) {
    return savgolFilter(xx, windowLength, polyorder, opts);
  }
  const n = xx.length;
  if (!Number.isInteger(windowLength) || windowLength < 1 || windowLength % 2 === 0)
    throw new Error('savgol: windowLength must be a positive odd integer');
  if (!Number.isInteger(polyorder) || polyorder < 0 || polyorder >= windowLength)
    throw new Error('savgol: polyorder must satisfy 0 <= polyorder < windowLength');
  if (windowLength > n) throw new Error('savgol: windowLength must not exceed the signal length');

  const half = (windowLength - 1) / 2;
  const offsets = Array.from({ length: windowLength }, (_, j) => j - half); // -half..half
  const out = new Array<number>(n);

  for (let i = half; i <= n - 1 - half; i++) {
    const values = offsets.map((_, j) => xx[i - half + j]);
    out[i] = polyFitCoeffs(offsets, values, polyorder)[0]; // p(0) at the window center
  }

  if (half > 0) {
    const cLeft = polyFitCoeffs(offsets, xx.slice(0, windowLength), polyorder);
    for (let i = 0; i < half; i++) out[i] = evalPoly(cLeft, i - half);

    const cRight = polyFitCoeffs(offsets, xx.slice(n - windowLength, n), polyorder);
    const rightCenter = n - 1 - half;
    for (let i = n - half; i < n; i++) out[i] = evalPoly(cRight, i - rightCenter);
  }

  return out;
}

// --- deconvolve ----------------------------------------------------------------

/**
 * FIR/polynomial deconvolution (`scipy.signal.deconvolve`): standard
 * synthetic long division so that `signal = conv(divisor, quotient) + remainder`,
 * with `quotient` of length `signal.length - divisor.length + 1` and
 * `remainder` the same length as `signal` (zero when `divisor` exactly divides).
 */
export const deconvolve = /* @__PURE__ */ mathTyped('deconvolve', {
  'any, any': deconvolveValue,
}) as typeof deconvolveValue;

function deconvolveValue(
  signal: Vec | VectorMatrix,
  divisor: Vec | VectorMatrix
): DeconvolveResult {
  const s = numberVector(
    'deconvolve',
    matrixVector(signal) ? vectorMatrixEntries('deconvolve', signal) : signal
  );
  const d = numberVector(
    'deconvolve',
    matrixVector(divisor) ? vectorMatrixEntries('deconvolve', divisor) : divisor
  );
  const N = s.length;
  const D = d.length;
  if (D === 0) throw new Error('deconvolve: divisor must be non-empty');
  if (d[0] === 0) throw new Error('deconvolve: divisor[0] (leading coefficient) must be nonzero');
  if (D > N) return { quotient: [], remainder: s.slice() };

  const remainder = s.slice();
  const quotient = new Array<number>(N - D + 1).fill(0);
  for (let i = 0; i < quotient.length; i++) {
    const c = remainder[i] / d[0];
    quotient[i] = c;
    for (let j = 0; j < D; j++) remainder[i + j] -= c * d[j];
  }
  return { quotient, remainder };
}

// --- wiener --------------------------------------------------------------------

/**
 * Wiener adaptive filter (`scipy.signal.wiener`-style, per-sample noise
 * estimate): local mean `m` and variance `v` over a sliding window of size
 * `mysize` (same-length, zero-padded at the edges — matches `convDirect`'s
 * `'same'` convention), noise power `= mean(v)`; output
 * `m + max(0, v−noise)/max(v, noise)·(x−m)` (0 where both `v` and `noise` are 0).
 */
export const wiener = /* @__PURE__ */ mathTyped('wiener', {
  any: wienerValue,
  'any, number': wienerValue,
}) as { (x: Vec, mysize?: number): number[]; (x: VectorMatrix, mysize?: number): OutputMatrix };

function wienerValue(x: Vec | VectorMatrix, mysize = 3): number[] | OutputMatrix {
  const samples = matrixVector(x) ? (vectorMatrixEntries('wiener', x) as number[]) : x;
  const result = wienerArray(samples, mysize);
  return matrixVector(x) ? vectorResult(x, result) : result;
}

function wienerArray(x: Vec, mysize: number): number[] {
  const xx = numberVector('wiener', x);
  const n = xx.length;
  if (!Number.isInteger(mysize) || mysize < 1)
    throw new Error('wiener: mysize must be a positive integer');
  assertAllocSize('wiener', [mysize]);

  const kernel = new Array<number>(mysize).fill(1 / mysize);
  const lMean = convDirect(xx, kernel, 'same');
  const lMeanSq = convDirect(
    xx.map((v) => v * v),
    kernel,
    'same'
  );
  const lVar = lMeanSq.map((v, i) => Math.max(0, v - lMean[i] * lMean[i]));
  const noise = lVar.reduce((a, b) => a + b, 0) / n;

  return xx.map((xi, i) => {
    const v = lVar[i];
    const denom = Math.max(v, noise);
    if (denom === 0) return lMean[i];
    return lMean[i] + (Math.max(0, v - noise) / denom) * (xi - lMean[i]);
  });
}

// --- firls / remez: least-squares & (approximate) equiripple FIR design ------

interface FirBasis {
  type1: boolean; // true: odd numtaps (Type I), false: even numtaps (Type II)
  M: number;
  nBasis: number;
  phi(k: number, w: number): number; // k in [0, nBasis)
}

function makeBasis(numtaps: number): FirBasis {
  const type1 = numtaps % 2 === 1;
  const M = type1 ? (numtaps - 1) / 2 : numtaps / 2;
  const nBasis = type1 ? M + 1 : M;
  return {
    type1,
    M,
    nBasis,
    phi: (k, w) => (type1 ? Math.cos(k * Math.PI * w) : Math.cos((k + 0.5) * Math.PI * w)),
  };
}

/** Map the basis coefficients (a_k / b_k for Type I / Type II) back to symmetric FIR taps. */
function coeffsToTaps(numtaps: number, basis: FirBasis, coeffs: readonly number[]): number[] {
  const h = new Array<number>(numtaps).fill(0);
  const { M, type1 } = basis;
  if (type1) {
    h[M] = coeffs[0];
    for (let k = 1; k <= M; k++) {
      h[M - k] = coeffs[k] / 2;
      h[M + k] = coeffs[k] / 2;
    }
  } else {
    for (let k = 1; k <= M; k++) {
      const v = coeffs[k - 1] / 2;
      h[M - k] = v;
      h[M - 1 + k] = v;
    }
  }
  return h;
}

function validateBandsDesired(
  numtaps: number,
  bands: readonly number[],
  desired: readonly number[]
): void {
  if (!Number.isInteger(numtaps) || numtaps < 3)
    throw new Error('firls/remez: numtaps must be an integer >= 3');
  if (bands.length < 2 || bands.length % 2 !== 0)
    throw new Error('firls/remez: bands must be a non-empty list of [lo, hi] pairs');
  if (desired.length !== bands.length)
    throw new Error('firls/remez: desired must have the same length as bands');
  for (let i = 0; i < bands.length; i += 2) {
    if (!(bands[i] >= 0 && bands[i] < bands[i + 1] && bands[i + 1] <= 1))
      throw new Error('firls/remez: each band pair must satisfy 0 <= lo < hi <= 1');
  }
}

/** Weighted least-squares solve of the cosine-basis normal equations over `pts`. */
/**
 * Least-squares FIR coefficients from closed-form band integrals (#1595).
 *
 * Minimizes the integral of `(H(w) - D(w))^2` over the specified bands, where
 * `H(w) = sum_k a_k phi_k(w)` and `D` is linear within each band. The normal
 * equations `Q a = b` use exact antiderivatives of `phi_a phi_c` and
 * `phi_a D`, instead of a sampled trapezoid quadrature.
 */
function solveFirlsClosedForm(
  basis: FirBasis,
  bands: readonly number[],
  desired: readonly number[],
  weight?: readonly number[]
): number[] {
  const n = basis.nBasis;
  const freq = (k: number): number => (basis.type1 ? k : k + 0.5);
  // Integral of cos(p*pi*w): sin(p*pi*w)/(p*pi), or w when p = 0.
  const intCos = (p: number, w: number): number =>
    p === 0 ? w : Math.sin(p * Math.PI * w) / (p * Math.PI);
  // Integral of w*cos(p*pi*w): w*sin(p*pi*w)/(p*pi) + cos(p*pi*w)/(p*pi)^2, or w^2/2 when p = 0.
  const intWCos = (p: number, w: number): number =>
    p === 0
      ? (w * w) / 2
      : (w * Math.sin(p * Math.PI * w)) / (p * Math.PI) +
        Math.cos(p * Math.PI * w) / (p * Math.PI) ** 2;

  const Q = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = new Array<number>(n).fill(0);
  for (let band = 0; band < bands.length; band += 2) {
    const w0 = bands[band];
    const w1 = bands[band + 1];
    if (w1 === w0) continue;
    const wt = weight ? weight[band >> 1] : 1;
    const d0 = desired[band];
    const slope = (desired[band + 1] - d0) / (w1 - w0);
    const c0 = d0 - slope * w0; // D(w) = c0 + slope*w
    for (let a = 0; a < n; a++) {
      const fa = freq(a);
      b[a] +=
        wt * (c0 * (intCos(fa, w1) - intCos(fa, w0)) + slope * (intWCos(fa, w1) - intWCos(fa, w0)));
      for (let c = 0; c < n; c++) {
        const fc = freq(c);
        Q[a][c] +=
          wt *
          (0.5 * (intCos(fa + fc, w1) - intCos(fa + fc, w0)) +
            0.5 * (intCos(fa - fc, w1) - intCos(fa - fc, w0)));
      }
    }
  }
  return solveLinearSystem(Q, b);
}

/**
 * Least-squares linear-phase FIR design (`scipy.signal.firls`):
 * `bands` is a flat list of `[lo, hi]` band-edge pairs (normalized to Nyquist by
 * default, `fs = 2`) and `desired` the corresponding response values at those edges.
 * Optional `weight` assigns one non-negative weight per band (multiplying the
 * squared-error integrand linearly, matching `scipy.signal.firls`) and optional
 * `fs` scales the frequency grid.
 */
export const firls = /* @__PURE__ */ mathTyped('firls', {
  'number, any, any': firlsValue,
  'number, any, any, any': firlsValue,
  'number, any, any, any, number': firlsValue,
}) as typeof firlsArray &
  ((
    n: number,
    bands: VectorMatrix,
    desired: readonly number[] | VectorMatrix,
    weight?: readonly number[] | VectorMatrix,
    fs?: number
  ) => OutputMatrix) &
  ((
    n: number,
    bands: readonly number[],
    desired: VectorMatrix,
    weight?: readonly number[] | VectorMatrix,
    fs?: number
  ) => OutputMatrix) &
  typeof firlsValue;

function firlsValue(
  n: number,
  bands: readonly number[] | VectorMatrix,
  desired: readonly number[] | VectorMatrix,
  weight?: readonly number[] | VectorMatrix,
  fs?: number
) {
  const edges = matrixVector(bands) ? (vectorMatrixEntries('firls', bands) as number[]) : bands;
  const response = matrixVector(desired)
    ? (vectorMatrixEntries('firls', desired) as number[])
    : desired;
  const weights =
    weight === undefined
      ? undefined
      : matrixVector(weight)
        ? (vectorMatrixEntries('firls', weight) as number[])
        : weight;
  const taps = firlsArray(n, edges, response, weights, fs);
  if (matrixVector(bands)) return vectorResult(bands, taps);
  return matrixVector(desired) ? vectorResult(desired, taps) : taps;
}

function firlsArray(
  numtaps: number,
  bands: readonly number[],
  desired: readonly number[],
  weight?: readonly number[],
  fs = 2
): number[] {
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`firls: fs must be a positive finite number (got ${fs})`);
  }
  const nyq = fs / 2;
  const normBands = fs === 2 ? bands : bands.map((v) => v / nyq);
  validateBandsDesired(numtaps, normBands, desired);
  if (weight !== undefined) {
    const numBands = normBands.length / 2;
    if (weight.length !== numBands) {
      throw new RangeError(`firls: weight must have length bands.length / 2 = ${numBands}`);
    }
    for (const w of weight) {
      if (!(w > 0) || !Number.isFinite(w)) {
        throw new RangeError(`firls: weights must be positive finite numbers (got ${w})`);
      }
    }
  }
  assertLoopOrder('firls', 'numtaps', numtaps, 3001);
  const basis = makeBasis(numtaps);
  const coeffs = solveFirlsClosedForm(basis, normBands, desired, weight);
  return coeffsToTaps(numtaps, basis, coeffs);
}

/**
 * Optimal equiripple FIR design (`scipy.signal.remez`) via the exact
 * Parks-McClellan / Remez exchange algorithm (delegates to `remezExchange`).
 *
 * Band edges are normalized to `[0, fs/2]` (default `fs = 1`, `0.5 = Nyquist`),
 * and `desired`/`weight` carry one value per band (`bands.length / 2`).
 * `type` is `'bandpass'` (symmetric, default), `'differentiator'`, or `'hilbert'`
 * (antisymmetric).
 */
export const remez = /* @__PURE__ */ mathTyped('remez', {
  'number, any, any': remezValue,
  'number, any, any, any': remezValue,
  'number, any, any, any, string': remezValue,
  'number, any, any, any, string, number': remezValue,
}) as {
  (
    numtaps: number,
    bands: readonly number[],
    desired: readonly number[],
    weight?: readonly number[],
    type?: RemezType,
    fs?: number
  ): number[];
  (
    numtaps: number,
    bands: VectorMatrix,
    desired: FilterVector,
    weight?: FilterVector,
    type?: RemezType,
    fs?: number
  ): OutputMatrix;
  (
    numtaps: number,
    bands: FilterVector,
    desired: VectorMatrix,
    weight?: FilterVector,
    type?: RemezType,
    fs?: number
  ): OutputMatrix;
  (
    numtaps: number,
    bands: FilterVector,
    desired: FilterVector,
    weight: VectorMatrix,
    type?: RemezType,
    fs?: number
  ): OutputMatrix;
};

type FilterVector = readonly number[] | VectorMatrix;

function remezValue(
  numtaps: number,
  bands: FilterVector,
  desired: FilterVector,
  weight?: FilterVector,
  type: RemezType = 'bandpass',
  fs = 1
): number[] | OutputMatrix {
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`remez: fs must be a positive finite number (got ${fs})`);
  }
  const entries = (v: FilterVector) =>
    matrixVector(v) ? numberVector('remez', vectorMatrixEntries('remez', v)) : v;
  const rawBands = entries(bands);
  const normBands = fs === 1 ? rawBands : rawBands.map((v) => v / fs);
  const taps = remezExchange(
    numtaps,
    normBands,
    entries(desired),
    weight === undefined ? undefined : entries(weight),
    type
  );
  for (const input of [bands, desired, weight]) {
    if (matrixVector(input)) return vectorResult(input, taps);
  }
  return taps;
}
