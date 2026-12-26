/**
 * Additional parity routines from the FN-NUM-3 batch (Mathematica symbols):
 * - Gaussian Process Bayesian Optimization: `BayesianMinimization`, `BayesianMinimizationObject`,
 *   `BayesianMaximization`, `BayesianMaximizationObject` (and camelCase aliases)
 * - Edge-preserving O(N) Guided Filter: `guidedFilter` / `GuidedFilter`
 * - Uniform point distributions on the unit sphere S^2: `spherePoints` / `SpherePoints`
 *
 * @packageDocumentation
 */

import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  assertOptCallable,
  assertKnownOptions,
  optCholeskyFactor,
  normalizeBounds,
  solveLower,
  solveUpperFromLowerT,
  type BoxBoundsInput,
} from './validation.js';

// =============================================================================
// Gaussian Process Bayesian Optimization
// =============================================================================

/** Options for {@link bayesianMinimization} and {@link bayesianMaximization}. */
export interface BayesianOptOptions {
  /** Number of initial space-filling evaluations (default `max(5, 2 * dim)`). */
  initialPoints?: number;
  /** Maximum number of Bayesian acquisition iterations after initialization (default `25`). */
  maxIterations?: number;
  /** Acquisition function (`'ei'` Expected Improvement default, or `'ucb'` Upper Confidence Bound). */
  acquisition?: 'ei' | 'ucb';
  /** Exploration weight (`xi` for EI default `0.01`, `kappa` for UCB default `2.0`). */
  exploration?: number;
  /** Number of random candidates evaluated when maximizing the acquisition function (default `256`). */
  candidates?: number;
  /** RBF kernel length scale (default auto-scaled from box diameter). */
  lengthScale?: number;
  /** Observation noise variance nugget (default `1e-6`). */
  noise?: number;
  /** Deterministic RNG seed (default `0`). */
  seed?: number;
}

const BAYESIAN_ALLOWED = new Set([
  'initialPoints',
  'maxIterations',
  'acquisition',
  'exploration',
  'candidates',
  'lengthScale',
  'noise',
  'seed',
]);

/** Standard normal PDF. */
function normPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

/** Standard normal CDF using Abramowitz & Stegun 7.1.26 erf approximation (max error 1.5e-7). */
function normCdf(z: number): number {
  const x = z / Math.SQRT2;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erfVal = sign * (1 - poly * Math.exp(-ax * ax));
  return 0.5 * (1 + erfVal);
}

/** Gaussian Process posterior prediction at a query point. */
export interface GpPrediction {
  /** Posterior mean prediction. */
  mean: number;
  /** Posterior standard deviation (uncertainty). */
  std: number;
}

/**
 * Result and GP surrogate object returned by {@link bayesianMinimization} /
 * {@link BayesianMinimization}, matching Mathematica `BayesianMinimizationObject`.
 */
export class BayesianMinimizationObject {
  /** Best input point found. */
  readonly minimumPoint: number[];
  /** Minimum objective value found. */
  readonly minimumValue: number;
  /** All evaluated input configurations. */
  readonly configurations: number[][];
  /** Corresponding objective evaluations. */
  readonly evaluationValues: number[];
  /** Number of Bayesian optimization iterations performed. */
  readonly iterations: number;
  /** Surrogate Gaussian Process predictor returning `{ mean, std }` at any point. */
  readonly predictor: (x: readonly number[]) => GpPrediction;

  /** Construct a {@link BayesianMinimizationObject}. */
  constructor(init: {
    minimumPoint: number[];
    minimumValue: number;
    configurations: number[][];
    evaluationValues: number[];
    iterations: number;
    predictor: (x: readonly number[]) => GpPrediction;
  }) {
    this.minimumPoint = init.minimumPoint.slice();
    this.minimumValue = init.minimumValue;
    this.configurations = init.configurations.map((p) => p.slice());
    this.evaluationValues = init.evaluationValues.slice();
    this.iterations = init.iterations;
    this.predictor = init.predictor;
  }
}

/**
 * Result and GP surrogate object returned by {@link bayesianMaximization} /
 * {@link BayesianMaximization}, matching Mathematica `BayesianMaximizationObject`.
 */
export class BayesianMaximizationObject {
  /** Best input point found. */
  readonly maximumPoint: number[];
  /** Maximum objective value found. */
  readonly maximumValue: number;
  /** All evaluated input configurations. */
  readonly configurations: number[][];
  /** Corresponding objective evaluations. */
  readonly evaluationValues: number[];
  /** Number of Bayesian optimization iterations performed. */
  readonly iterations: number;
  /** Surrogate Gaussian Process predictor returning `{ mean, std }` at any point. */
  readonly predictor: (x: readonly number[]) => GpPrediction;

  /** Construct a {@link BayesianMaximizationObject}. */
  constructor(init: {
    maximumPoint: number[];
    maximumValue: number;
    configurations: number[][];
    evaluationValues: number[];
    iterations: number;
    predictor: (x: readonly number[]) => GpPrediction;
  }) {
    this.maximumPoint = init.maximumPoint.slice();
    this.maximumValue = init.maximumValue;
    this.configurations = init.configurations.map((p) => p.slice());
    this.evaluationValues = init.evaluationValues.slice();
    this.iterations = init.iterations;
    this.predictor = init.predictor;
  }
}

/** Fit an RBF Gaussian Process surrogate to `(X, y)` and return posterior `{ mean, std }`. */
function fitGpSurrogate(
  X: readonly (readonly number[])[],
  y: readonly number[],
  lengthScale: number,
  noise: number
): (x: readonly number[]) => GpPrediction {
  const m = X.length;
  const yMean = y.reduce((s, v) => s + v, 0) / m;
  const yCent = y.map((v) => v - yMean);
  const yVar = Math.max(1e-8, yCent.reduce((s, v) => s + v * v, 0) / Math.max(1, m));
  const inv2L2 = 0.5 / (lengthScale * lengthScale);

  const kernel = (a: readonly number[], b: readonly number[]): number => {
    let d2 = 0;
    for (let i = 0; i < a.length; i++) {
      const diff = a[i] - b[i];
      d2 += diff * diff;
    }
    return yVar * Math.exp(-d2 * inv2L2);
  };

  const K: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from(
      { length: m },
      (_, j) => kernel(X[i], X[j]) + (i === j ? Math.max(noise, 1e-8 * yVar) : 0)
    )
  );
  let L = optCholeskyFactor(K);
  let jitter = Math.max(noise, 1e-6 * yVar);
  while (!L && jitter < 1e4) {
    for (let i = 0; i < m; i++) K[i][i] += jitter;
    L = optCholeskyFactor(K);
    jitter *= 10;
  }

  if (!L) {
    return () => ({ mean: yMean, std: Math.sqrt(yVar) });
  }
  const alpha = solveUpperFromLowerT(L, solveLower(L, yCent));

  return (pt: readonly number[]): GpPrediction => {
    const kStar = new Array<number>(m);
    let mu = yMean;
    for (let i = 0; i < m; i++) {
      const ki = kernel(pt, X[i]);
      kStar[i] = ki;
      mu += ki * alpha[i];
    }
    const v = solveLower(L!, kStar);
    let vSq = 0;
    for (let i = 0; i < m; i++) vSq += v[i] * v[i];
    const variance = Math.max(0, yVar - vSq);
    return { mean: mu, std: Math.sqrt(variance) };
  };
}

/**
 * Bayesian minimization of an expensive black-box objective `f` over box `bounds`
 * using a Gaussian Process surrogate with Expected Improvement (or UCB) acquisition,
 * matching Mathematica `BayesianMinimization`.
 *
 * @param f - Objective function `f(x) => number`.
 * @param boundsInput - Compact box bounds `[lo, hi][]` (all endpoints must be finite with `lo < hi`).
 * @param opts - Initial design size, iterations, acquisition function, kernel length scale, and seed.
 * @returns A {@link BayesianMinimizationObject}.
 */
export function bayesianMinimization(
  f: (x: number[]) => number,
  boundsInput: BoxBoundsInput,
  opts: BayesianOptOptions = {}
): BayesianMinimizationObject {
  assertOptCallable('bayesianMinimization', f, 'f');
  assertKnownOptions('bayesianMinimization', opts, BAYESIAN_ALLOWED);

  const dim = Array.isArray(boundsInput)
    ? boundsInput.length
    : Array.isArray((boundsInput as { lb: readonly unknown[] }).lb)
      ? (boundsInput as { lb: readonly unknown[] }).lb.length
      : 0;
  if (dim <= 0) {
    throw new RangeError('bayesianMinimization: bounds must be non-empty');
  }
  const bounds = normalizeBounds('bayesianMinimization', boundsInput, dim)!;
  let diagSq = 0;
  for (let i = 0; i < dim; i++) {
    const [lo, hi] = bounds[i];
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(lo < hi)) {
      throw new RangeError(`bayesianMinimization: bounds[${i}] must be finite with lo < hi`);
    }
    diagSq += (hi - lo) * (hi - lo);
  }

  const nInit = opts.initialPoints ?? Math.max(5, 2 * dim);
  const maxIter = opts.maxIterations ?? 25;
  const acq = opts.acquisition ?? 'ei';
  if (acq !== 'ei' && acq !== 'ucb') {
    throw new TypeError(`bayesianMinimization: acquisition must be 'ei' or 'ucb'`);
  }
  const explore = opts.exploration ?? (acq === 'ei' ? 0.01 : 2.0);
  const nCand = opts.candidates ?? 256;
  const lengthScale = opts.lengthScale ?? Math.max(1e-6, 0.35 * Math.sqrt(diagSq));
  const noise = opts.noise ?? 1e-6;
  const rng = createRng(opts.seed ?? 0);

  const sampleUniform = (): number[] => bounds.map(([lo, hi]) => lo + rng() * (hi - lo));

  const X: number[][] = [];
  const y: number[] = [];

  // Latin-hypercube-style stratified initial design for uniform coverage.
  for (let k = 0; k < nInit; k++) {
    const pt = bounds.map(([lo, hi]) => lo + ((k + rng()) / nInit) * (hi - lo));
    const val = f(pt.slice());
    if (Number.isFinite(val)) {
      X.push(pt);
      y.push(val);
    }
  }
  while (X.length < Math.min(2, nInit)) {
    const pt = sampleUniform();
    const val = f(pt.slice());
    X.push(pt);
    y.push(Number.isFinite(val) ? val : 1e12);
  }

  let bestIdx = 0;
  for (let i = 1; i < y.length; i++) {
    if (y[i] < y[bestIdx]) bestIdx = i;
  }

  let gp = fitGpSurrogate(X, y, lengthScale, noise);
  for (let iter = 0; iter < maxIter; iter++) {
    const fBest = y[bestIdx];
    let bestCand = sampleUniform();
    let bestScore = -Infinity;

    for (let c = 0; c < nCand; c++) {
      // Mix global uniform candidates with local perturbations around current best.
      const cand =
        c < nCand * 0.75
          ? sampleUniform()
          : bounds.map(([lo, hi], d) => {
              const span = (hi - lo) * 0.15;
              const v = X[bestIdx][d] + (rng() * 2 - 1) * span;
              return Math.min(hi, Math.max(lo, v));
            });
      const { mean, std } = gp(cand);
      let score: number;
      if (acq === 'ei') {
        if (std <= 1e-12) {
          score = Math.max(0, fBest - mean - explore);
        } else {
          const imp = fBest - mean - explore;
          const z = imp / std;
          score = imp * normCdf(z) + std * normPdf(z);
        }
      } else {
        score = -(mean - explore * std);
      }
      if (score > bestScore) {
        bestScore = score;
        bestCand = cand;
      }
    }

    const val = f(bestCand.slice());
    if (Number.isFinite(val)) {
      X.push(bestCand);
      y.push(val);
      if (val < y[bestIdx]) bestIdx = y.length - 1;
      gp = fitGpSurrogate(X, y, lengthScale, noise);
    }
  }

  return new BayesianMinimizationObject({
    minimumPoint: X[bestIdx],
    minimumValue: y[bestIdx],
    configurations: X,
    evaluationValues: y,
    iterations: maxIter,
    predictor: gp,
  });
}

/**
 * Bayesian maximization of an expensive black-box objective `f` over box `bounds`,
 * matching Mathematica `BayesianMaximization`.
 *
 * @param f - Objective function `f(x) => number`.
 * @param boundsInput - Compact box bounds `[lo, hi][]`.
 * @param opts - Bayesian optimization options.
 * @returns A {@link BayesianMaximizationObject}.
 */
export function bayesianMaximization(
  f: (x: number[]) => number,
  boundsInput: BoxBoundsInput,
  opts: BayesianOptOptions = {}
): BayesianMaximizationObject {
  assertOptCallable('bayesianMaximization', f, 'f');
  const minRes = bayesianMinimization((x) => -f(x), boundsInput, opts);
  const negPred = minRes.predictor;
  return new BayesianMaximizationObject({
    maximumPoint: minRes.minimumPoint,
    maximumValue: -minRes.minimumValue,
    configurations: minRes.configurations,
    evaluationValues: minRes.evaluationValues.map((v) => -v),
    iterations: minRes.iterations,
    predictor: (x: readonly number[]): GpPrediction => {
      const p = negPred(x);
      return { mean: -p.mean, std: p.std };
    },
  });
}

/** Mathematica-named alias for {@link bayesianMinimization}. */
export const BayesianMinimization = bayesianMinimization;
/** Mathematica-named alias for {@link bayesianMaximization}. */
export const BayesianMaximization = bayesianMaximization;

// =============================================================================
// Guided Filter (He, Sun, Tang 2013 — Mathematica `GuidedFilter`)
// =============================================================================

/** Box mean filter on a 1-D array with window half-width `radius` (clamped border). */
function boxMean1D(arr: readonly number[], r: number): number[] {
  const n = arr.length;
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + arr[i];
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - r);
    const hi = Math.min(n - 1, i + r);
    out[i] = (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
  }
  return out;
}

/** Box mean filter on a 2-D matrix using summed-area tables in O(H * W) time. */
function boxMean2D(img: readonly (readonly number[])[], r: number): number[][] {
  const h = img.length;
  const w = img[0].length;
  // Integral image of size (h+1) x (w+1)
  const sat: Float64Array[] = Array.from({ length: h + 1 }, () => new Float64Array(w + 1));
  for (let i = 0; i < h; i++) {
    let rowSum = 0;
    const prev = sat[i];
    const curr = sat[i + 1];
    const row = img[i];
    for (let j = 0; j < w; j++) {
      rowSum += row[j];
      curr[j + 1] = prev[j + 1] + rowSum;
    }
  }
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let i = 0; i < h; i++) {
    const r0 = Math.max(0, i - r);
    const r1 = Math.min(h - 1, i + r);
    const rowCount = r1 - r0 + 1;
    const satTop = sat[r0];
    const satBot = sat[r1 + 1];
    for (let j = 0; j < w; j++) {
      const c0 = Math.max(0, j - r);
      const c1 = Math.min(w - 1, j + r);
      const count = rowCount * (c1 - c0 + 1);
      const sum = satBot[c1 + 1] - satTop[c1 + 1] - satBot[c0] + satTop[c0];
      out[i][j] = sum / count;
    }
  }
  return out;
}

/** Options for {@link guidedFilter}. */
export interface GuidedFilterOptions {
  /** Guide signal/image of the same shape as `input` (defaults to self-guided `input`). */
  guide?: readonly number[] | readonly (readonly number[])[];
  /** Local window radius (non-negative integer, default `2`). */
  radius?: number;
  /** Regularization parameter `eps > 0` controlling edge-preservation smoothness (default `0.01`). */
  eps?: number;
}

const GUIDED_ALLOWED = new Set(['guide', 'radius', 'eps']);

/**
 * Edge-preserving O(N) guided filter (He, Sun, Tang 2013), matching Mathematica `GuidedFilter`.
 *
 * Supports both 1-D signals (`number[]`) and 2-D grayscale images (`number[][]`),
 * either self-guided (default) or guided by a separate `guide` of identical shape.
 *
 * @param input - 1-D signal or 2-D image matrix to filter.
 * @param opts - Optional `guide`, `radius` (default `2`), and `eps` (default `0.01`).
 * @returns Filtered signal or image of the same shape.
 */
export function guidedFilter(input: readonly number[], opts?: GuidedFilterOptions): number[];
export function guidedFilter(
  input: readonly (readonly number[])[],
  opts?: GuidedFilterOptions
): number[][];
export function guidedFilter(
  input: readonly number[] | readonly (readonly number[])[],
  opts: GuidedFilterOptions = {}
): number[] | number[][] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new TypeError('guidedFilter: input must be a non-empty 1-D or 2-D array');
  }
  assertKnownOptions('guidedFilter', opts, GUIDED_ALLOWED);

  const radius = opts.radius ?? 2;
  const eps = opts.eps ?? 0.01;
  if (!Number.isInteger(radius) || radius < 0) {
    throw new RangeError('guidedFilter: radius must be a non-negative integer');
  }
  if (typeof eps !== 'number' || !(eps > 0) || !Number.isFinite(eps)) {
    throw new RangeError('guidedFilter: eps must be a positive finite number');
  }

  if (Array.isArray(input[0])) {
    const p = input as readonly (readonly number[])[];
    const h = p.length;
    const w = p[0].length;
    if (w === 0) throw new TypeError('guidedFilter: 2-D input must have non-empty rows');
    for (let i = 0; i < h; i++) {
      if (!Array.isArray(p[i]) || p[i].length !== w) {
        throw new RangeError('guidedFilter: 2-D input must be rectangular');
      }
      for (let j = 0; j < w; j++) {
        if (typeof p[i][j] !== 'number' || !Number.isFinite(p[i][j])) {
          throw new TypeError(`guidedFilter: input[${i}][${j}] must be a finite number`);
        }
      }
    }
    const I = (opts.guide ?? p) as readonly (readonly number[])[];
    if (
      !Array.isArray(I) ||
      I.length !== h ||
      I.some((row) => !Array.isArray(row) || row.length !== w)
    ) {
      throw new RangeError('guidedFilter: guide must have the same shape as input');
    }

    const meanI = boxMean2D(I, radius);
    const meanP = boxMean2D(p, radius);
    const Ip = Array.from({ length: h }, (_, i) =>
      Array.from({ length: w }, (_, j) => I[i][j] * p[i][j])
    );
    const II = Array.from({ length: h }, (_, i) =>
      Array.from({ length: w }, (_, j) => I[i][j] * I[i][j])
    );
    const meanIp = boxMean2D(Ip, radius);
    const meanII = boxMean2D(II, radius);

    const a: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    const b: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let i = 0; i < h; i++) {
      for (let j = 0; j < w; j++) {
        const covIp = meanIp[i][j] - meanI[i][j] * meanP[i][j];
        const varI = meanII[i][j] - meanI[i][j] * meanI[i][j];
        const aij = covIp / (varI + eps);
        a[i][j] = aij;
        b[i][j] = meanP[i][j] - aij * meanI[i][j];
      }
    }
    const meanA = boxMean2D(a, radius);
    const meanB = boxMean2D(b, radius);
    return Array.from({ length: h }, (_, i) =>
      Array.from({ length: w }, (_, j) => meanA[i][j] * I[i][j] + meanB[i][j])
    );
  }

  // 1-D path
  const p = input as readonly number[];
  const n = p.length;
  for (let i = 0; i < n; i++) {
    if (typeof p[i] !== 'number' || !Number.isFinite(p[i])) {
      throw new TypeError(`guidedFilter: input[${i}] must be a finite number`);
    }
  }
  const I = (opts.guide ?? p) as readonly number[];
  if (!Array.isArray(I) || I.length !== n) {
    throw new RangeError('guidedFilter: guide must have the same length as input');
  }

  const meanI = boxMean1D(I, radius);
  const meanP = boxMean1D(p, radius);
  const meanIp = boxMean1D(
    I.map((v, i) => v * p[i]),
    radius
  );
  const meanII = boxMean1D(
    I.map((v) => v * v),
    radius
  );

  const a = new Array<number>(n);
  const b = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const covIp = meanIp[i] - meanI[i] * meanP[i];
    const varI = meanII[i] - meanI[i] * meanI[i];
    a[i] = covIp / (varI + eps);
    b[i] = meanP[i] - a[i] * meanI[i];
  }
  const meanA = boxMean1D(a, radius);
  const meanB = boxMean1D(b, radius);
  return meanA.map((ai, i) => ai * I[i] + meanB[i]);
}

/** Mathematica-named alias for {@link guidedFilter}. */
export const GuidedFilter = guidedFilter;

// =============================================================================
// Uniform points on the unit sphere S^2 (Mathematica `SpherePoints`)
// =============================================================================

/**
 * Distribute `n` points approximately uniformly on the unit sphere `S^2 ⊂ R^3`,
 * matching Mathematica `SpherePoints[n]`.
 *
 * Uses exact Platonic/symmetric configurations for small `n` (`0, 1, 2, 3, 4, 6, 12`)
 * and the golden-angle Fibonacci spiral lattice for general `n`. Every point has
 * unit Euclidean norm `||p||_2 = 1`.
 *
 * @param n - Non-negative integer number of points.
 * @returns Array of `n` unit 3-D vectors `[x, y, z]`.
 */
export function spherePoints(n: number): [number, number, number][] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError('spherePoints: n must be a non-negative integer');
  }
  if (n === 0) return [];
  if (n === 1) return [[0, 0, 1]];
  if (n === 2) {
    return [
      [0, 0, 1],
      [0, 0, -1],
    ];
  }
  if (n === 3) {
    const s = Math.sqrt(3) / 2;
    return [
      [1, 0, 0],
      [-0.5, s, 0],
      [-0.5, -s, 0],
    ];
  }
  if (n === 4) {
    // Regular tetrahedron inscribed in unit sphere
    const c = 1 / Math.sqrt(3);
    return [
      [c, c, c],
      [c, -c, -c],
      [-c, c, -c],
      [-c, -c, c],
    ];
  }
  if (n === 6) {
    // Regular octahedron
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
  }
  if (n === 12) {
    // Regular icosahedron vertices normalized to unit sphere
    const phi = (1 + Math.sqrt(5)) / 2;
    const inv = 1 / Math.hypot(1, phi);
    const a = inv;
    const b = phi * inv;
    return [
      [0, a, b],
      [0, -a, b],
      [0, a, -b],
      [0, -a, -b],
      [a, b, 0],
      [-a, b, 0],
      [a, -b, 0],
      [-a, -b, 0],
      [b, 0, a],
      [-b, 0, a],
      [b, 0, -a],
      [-b, 0, -a],
    ];
  }

  // Golden-angle Fibonacci spiral lattice on S^2
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const pts: [number, number, number][] = new Array<[number, number, number]>(n);
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const theta = goldenAngle * i;
    pts[i] = [r * Math.cos(theta), r * Math.sin(theta), z];
  }
  return pts;
}

/** Mathematica-named alias for {@link spherePoints}. */
export const SpherePoints = spherePoints;
