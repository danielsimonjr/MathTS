/**
 * MATLAB Curve Fitting Toolbox knot utilities:
 * `sorted`, `brk2knt`, `knt2brk`, `knt2mlt`, `augknt`, `aveknt`,
 * `aptknt`, `chbpnt`, `optknt`, `newknt`.
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertNonDecreasing,
  assertStrictIncreasing,
  searchSortedRight,
  solveDenseLinear,
  toNumericArray,
  type SplineVectorInput,
} from './helpers.js';
import { PPoly, type PPForm } from './ppoly.js';

/** Result of {@link knt2brk}: unique sorted breaks and their multiplicities. */
export interface Knt2BrkResult {
  /** Strictly increasing unique breakpoints. */
  breaks: number[];
  /** Multiplicity of each breakpoint. */
  mults: number[];
}

/** Result of {@link knt2mlt}: per-knot prior multiplicities and sorted knot vector. */
export interface Knt2MltResult {
  /** Multiplicity index `m[i]` = number of earlier knots equal to `t[i]`. */
  m: number[];
  /** Sorted knot vector. */
  t: number[];
}

/**
 * Evaluate B-spline basis functions of order `k` (degree `k - 1`) on knot vector `t`
 * at scalar `x`. Returns `{ span, values }` where `values[j] = B_{span - k + 1 + j, k}(x)`.
 *
 * @param t - Non-decreasing knot sequence of length `n + k`
 * @param k - Spline order (`degree + 1 >= 1`)
 * @param x - Evaluation point
 * @returns Active knot span and `k` basis values
 */
export function evalBSplineBasisOrder(
  t: readonly number[],
  k: number,
  x: number
): { span: number; values: number[] } {
  const p = k - 1;
  const n = t.length - k;
  if (n <= 0) {
    throw new RangeError('evalBSplineBasisOrder: knot sequence too short for order k');
  }
  let span: number;
  if (x >= t[n]) {
    // Last non-degenerate span strictly before t[n]
    span = n - 1;
    while (span > p && t[span] === t[span + 1]) span--;
  } else if (x <= t[p]) {
    span = p;
    while (span < n - 1 && t[span] === t[span + 1]) span++;
  } else {
    let lo = p;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (t[mid] <= x) lo = mid;
      else hi = mid;
    }
    span = lo;
  }

  const N = new Array<number>(k).fill(0);
  N[0] = 1;
  const left = new Array<number>(k).fill(0);
  const right = new Array<number>(k).fill(0);
  for (let j = 1; j <= p; j++) {
    left[j] = x - t[span + 1 - j];
    right[j] = t[span + j] - x;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      const denom = right[r + 1] + left[j - r];
      const temp = denom === 0 ? 0 : N[r] / denom;
      N[r] = saved + right[r + 1] * temp;
      saved = left[j - r] * temp;
    }
    N[j] = saved;
  }
  return { span, values: N };
}

/**
 * MATLAB Curve Fitting Toolbox `sorted(meshsites, sites)`.
 *
 * For each value `s` in `sites` (sorted non-decreasing, matching MATLAB),
 * returns the count of entries in `meshsites` that are `<= s`.
 *
 * @param meshsites - Reference mesh sites (non-decreasing)
 * @param sites - Query sites
 * @returns Pointer index array of length `sites.length`
 *
 * @example
 * sorted([1, 2, 3], [0.5, 1, 2.5, 4]); // [0, 1, 2, 3]
 */
export function sorted(meshsites: SplineVectorInput, sites: SplineVectorInput): number[] {
  const mesh = toNumericArray('sorted', meshsites, 'meshsites');
  const pts = toNumericArray('sorted', sites, 'sites');
  assertFiniteArray('sorted', mesh, 'meshsites');
  assertFiniteArray('sorted', pts, 'sites');
  const sortedMesh = [...mesh].sort((a, b) => a - b);
  const sortedPts = [...pts].sort((a, b) => a - b);
  return sortedPts.map((s) => searchSortedRight(sortedMesh, s));
}

/**
 * Convert breakpoints and multiplicities into a knot sequence (MATLAB `brk2knt`).
 *
 * @param breaks - Breakpoint sequence
 * @param mults - Single positive integer multiplicity or array matching `breaks.length`
 * @returns Expanded knot sequence
 *
 * @example
 * brk2knt([0, 1, 2], [3, 1, 3]); // [0, 0, 0, 1, 2, 2, 2]
 */
export function brk2knt(breaks: SplineVectorInput, mults: number | SplineVectorInput): number[] {
  const brk = toNumericArray('brk2knt', breaks, 'breaks');
  assertFiniteArray('brk2knt', brk, 'breaks');
  const mArr =
    typeof mults === 'number'
      ? new Array<number>(brk.length).fill(mults)
      : toNumericArray('brk2knt', mults, 'mults');
  if (mArr.length !== brk.length) {
    throw new RangeError('brk2knt: breaks and mults must have the same length');
  }
  const out: number[] = [];
  for (let i = 0; i < brk.length; i++) {
    const mult = mArr[i];
    if (!Number.isInteger(mult) || mult < 0) {
      throw new RangeError('brk2knt: multiplicities must be non-negative integers');
    }
    for (let r = 0; r < mult; r++) out.push(brk[i]);
  }
  return out;
}

/**
 * Extract unique sorted breakpoints and their multiplicities from a knot sequence (MATLAB `knt2brk`).
 *
 * @param t - Knot sequence
 * @returns `{ breaks, mults }`
 *
 * @example
 * knt2brk([0, 0, 0, 1, 2, 2, 2]); // { breaks: [0, 1, 2], mults: [3, 1, 3] }
 */
export function knt2brk(t: SplineVectorInput): Knt2BrkResult {
  const arr = toNumericArray('knt2brk', t, 't');
  if (arr.length === 0) return { breaks: [], mults: [] };
  assertFiniteArray('knt2brk', arr, 't');
  const s = [...arr].sort((a, b) => a - b);
  const breaks: number[] = [s[0]];
  const mults: number[] = [1];
  for (let i = 1; i < s.length; i++) {
    if (s[i] === breaks[breaks.length - 1]) {
      mults[mults.length - 1]++;
    } else {
      breaks.push(s[i]);
      mults.push(1);
    }
  }
  return { breaks, mults };
}

/**
 * Compute knot multiplicities (MATLAB `knt2mlt`).
 *
 * Returns `{ m, t }` where `t` is sorted non-decreasing and `m[i]` is the number
 * of knots strictly before position `i` that equal `t[i]` (`0` for the first occurrence).
 *
 * @param t - Knot sequence
 * @returns `{ m, t }`
 *
 * @example
 * knt2mlt([0, 0, 0, 1, 2, 2]); // { m: [0, 1, 2, 0, 0, 1], t: [0, 0, 0, 1, 2, 2] }
 */
export function knt2mlt(t: SplineVectorInput): Knt2MltResult {
  const arr = toNumericArray('knt2mlt', t, 't');
  assertFiniteArray('knt2mlt', arr, 't');
  const s = [...arr].sort((a, b) => a - b);
  const m = new Array<number>(s.length);
  for (let i = 0; i < s.length; i++) {
    m[i] = i > 0 && s[i] === s[i - 1] ? m[i - 1] + 1 : 0;
  }
  return { m, t: s };
}

/**
 * Augment a breakpoint sequence into a clamped knot sequence of order `k` (MATLAB `augknt`).
 *
 * Places multiplicity `k` at both endpoints and multiplicity `mults` (default `1`) at
 * every interior breakpoint.
 *
 * @param breaks - Strictly increasing breakpoints (length >= 2)
 * @param k - Spline order (`degree + 1 >= 1`)
 * @param mults - Optional interior multiplicity (scalar or array of length `breaks.length - 2`)
 * @returns Augmented knot sequence
 *
 * @example
 * augknt([0, 1, 2], 4); // [0, 0, 0, 0, 1, 2, 2, 2, 2]
 */
export function augknt(
  breaks: SplineVectorInput,
  k: number,
  mults: number | SplineVectorInput = 1
): number[] {
  const brk = toNumericArray('augknt', breaks, 'breaks');
  assertStrictIncreasing('augknt', brk, 2, 'breaks');
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('augknt: order k must be a positive integer');
  }
  const nInterior = brk.length - 2;
  let innerMults: number[];
  if (typeof mults === 'number') {
    if (!Number.isInteger(mults) || mults < 0) {
      throw new RangeError('augknt: mults must be a non-negative integer');
    }
    innerMults = new Array<number>(nInterior).fill(mults);
  } else {
    const arr = toNumericArray('augknt', mults, 'mults');
    if (arr.length === nInterior) {
      innerMults = arr;
    } else if (arr.length === brk.length) {
      // MATLAB also accepts full-length mults array
      return brk2knt(brk, arr);
    } else {
      throw new RangeError(
        `augknt: mults length (${arr.length}) must equal interior break count (${nInterior})`
      );
    }
  }
  const allMults = [k, ...innerMults, k];
  return brk2knt(brk, allMults);
}

/**
 * Compute Greville abscissae / knot averages (MATLAB `aveknt`).
 *
 * For a knot sequence `t` of length `n + k` and spline order `k`, returns the `n`
 * averages `tstar[i] = (t[i + 1] + ... + t[i + k - 1]) / (k - 1)` (or midpoints
 * `(t[i] + t[i + 1]) / 2` when `k === 1`).
 *
 * @param t - Non-decreasing knot sequence
 * @param k - Spline order (`>= 1`)
 * @returns Knot averages of length `t.length - k`
 *
 * @example
 * aveknt([0, 0, 0, 0, 1, 2, 2, 2, 2], 4); // [0, 1/3, 1, 5/3, 2]
 */
export function aveknt(t: SplineVectorInput, k: number): number[] {
  const knots = toNumericArray('aveknt', t, 't');
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('aveknt: order k must be a positive integer');
  }
  assertNonDecreasing('aveknt', knots, k + 1, 't');
  const n = knots.length - k;
  const out = new Array<number>(n);
  if (k === 1) {
    for (let i = 0; i < n; i++) out[i] = 0.5 * (knots[i] + knots[i + 1]);
    return out;
  }
  const invKm1 = 1 / (k - 1);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 1; j < k; j++) sum += knots[i + j];
    out[i] = sum * invKm1;
  }
  return out;
}

/**
 * Compute an acceptable knot sequence of order `k` for spline interpolation at
 * sites `tau` (MATLAB `aptknt`, Schoenberg-Whitney guaranteed).
 *
 * @param tau - Non-decreasing interpolation sites (strictly increasing at distance `k - 1`)
 * @param k - Desired spline order (clamped to `min(k, tau.length)` as in MATLAB)
 * @returns Knot sequence of length `tau.length + kEff`
 *
 * @example
 * aptknt([0, 1, 2, 3, 4], 4); // [0, 0, 0, 0, 2, 4, 4, 4, 4]
 */
export function aptknt(tau: SplineVectorInput, k: number): number[] {
  const sites = toNumericArray('aptknt', tau, 'tau');
  assertNonDecreasing('aptknt', sites, 2, 'tau');
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('aptknt: order k must be a positive integer');
  }
  const n = sites.length;
  const kEff = Math.min(k, n);
  const out: number[] = [];
  for (let i = 0; i < kEff; i++) out.push(sites[0]);
  if (n > kEff) {
    const inner = aveknt(sites, kEff);
    // aveknt on sites (length n) with order kEff has length n - kEff
    for (let i = 0; i < inner.length; i++) out.push(inner[i]);
  }
  for (let i = 0; i < kEff; i++) out.push(sites[n - 1]);
  return out;
}

/**
 * Evaluate a single 1-D B-spline sum `sum_j c[j] * B_{j, k}(x)`.
 */
function evalBSplineScalar(
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number
): number {
  const { span, values } = evalBSplineBasisOrder(t, k, x);
  let sum = 0;
  for (let j = 0; j < k; j++) {
    sum += values[j] * c[span - k + 1 + j];
  }
  return sum;
}

/**
 * Compute Chebyshev-Demko points for the spline space `S_{k, t}` (MATLAB `chbpnt`).
 *
 * Uses Remez exchange starting from {@link aveknt} to locate the `n = t.length - k`
 * alternation extrema of the Chebyshev spline in `S_{k, t}`.
 *
 * @param t - Clamped non-decreasing knot sequence
 * @param k - Spline order (`>= 1`)
 * @param tol - Convergence tolerance on alternation equioscillation (default `1e-10`)
 * @returns Array of `t.length - k` Chebyshev-Demko sites
 */
export function chbpnt(t: SplineVectorInput, k: number, tol = 1e-10): number[] {
  const knots = toNumericArray('chbpnt', t, 't');
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('chbpnt: order k must be a positive integer');
  }
  assertNonDecreasing('chbpnt', knots, k + 1, 't');
  const n = knots.length - k;
  const tau = aveknt(knots, k);
  if (n <= 2 || k === 1) return tau;

  const rhs = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 1 : -1));
  const phi = 0.5 * (Math.sqrt(5) - 1);

  for (let iter = 0; iter < 30; iter++) {
    // Build collocation matrix B(tau_i)
    const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      const { span, values } = evalBSplineBasisOrder(knots, k, tau[i]);
      for (let j = 0; j < k; j++) {
        A[i][span - k + 1 + j] = values[j];
      }
    }
    const c = solveDenseLinear(A, rhs, 'chbpnt');

    let maxErr = 0;
    const nextTau = [...tau];
    // Maximize (-1)^i * S(x) on each interior interval [tau[i-1], tau[i+1]] via golden-section search
    for (let i = 1; i < n - 1; i++) {
      const sign = rhs[i];
      let a = tau[i - 1];
      let b = tau[i + 1];
      let x1 = b - phi * (b - a);
      let x2 = a + phi * (b - a);
      let f1 = sign * evalBSplineScalar(knots, c, k, x1);
      let f2 = sign * evalBSplineScalar(knots, c, k, x2);
      for (let step = 0; step < 50; step++) {
        if (b - a < 1e-13 * Math.max(1, Math.abs(b))) break;
        if (f1 > f2) {
          b = x2;
          x2 = x1;
          f2 = f1;
          x1 = b - phi * (b - a);
          f1 = sign * evalBSplineScalar(knots, c, k, x1);
        } else {
          a = x1;
          x1 = x2;
          f1 = f2;
          x2 = a + phi * (b - a);
          f2 = sign * evalBSplineScalar(knots, c, k, x2);
        }
      }
      const bestX = 0.5 * (a + b);
      const bestVal = sign * evalBSplineScalar(knots, c, k, bestX);
      maxErr = Math.max(maxErr, Math.abs(bestVal - 1));
      nextTau[i] = bestX;
    }

    for (let i = 1; i < n - 1; i++) tau[i] = nextTau[i];
    if (maxErr <= tol) break;
  }
  return tau;
}

/**
 * Evaluate the normalized B-spline `M_{j, k}(x) = k / (tau[j+k] - tau[j]) * B_{j, k}(x)`
 * and its antiderivative `I_{j, k}(x) = int_{tau[0]}^x M_{j, k}(s) ds` for all `j = 0..n-k-1`.
 *
 * Uses the exact B-spline integral identity:
 * `I_{j, k}(x) = sum_{r = j}^{n - 1} B_{r, k + 1}(x)` on augmented knots `tauExt`.
 */
function evalMAndIntegral(
  tau: readonly number[],
  k: number,
  x: number
): { M: number[]; I: number[] } {
  const n = tau.length;
  const N = n - k;
  const M = new Array<number>(N).fill(0);
  const I = new Array<number>(N).fill(0);

  // Extended knots for order k+1: add one extra copy of tau[0] on left and tau[n-1] on right
  // Actually for M_{j, k} on knots tau[j..j+k], its antiderivative is:
  // sum_{r = j}^{n - k - 1} ... Wait: standard identity (de Boor X.26):
  // int_{-inf}^x (k / (t_{j+k} - t_j)) B_{j, k}(s) ds = sum_{r = j}^{m} B_{r, k+1}(x)
  // provided the knot vector has >= k+1 copies of tau[n-1] on the right!
  const tauExt: number[] = [...tau];
  for (let r = 0; r < k + 1; r++) tauExt.push(tau[n - 1]);

  // Evaluate B-splines of order k on tau
  const p = k - 1;
  if (x >= tau[0] && x <= tau[n - 1]) {
    // Find span in tau (length n): valid basis indices j satisfy tau[j] <= x < tau[j+k]
    let span = p;
    if (x >= tau[n - 1]) {
      span = n - 2;
    } else {
      let lo = 0;
      let hi = n - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >>> 1;
        if (tau[mid] <= x) lo = mid;
        else hi = mid;
      }
      span = lo;
    }
    // Cox-de Boor for order k on tauExt (padded left with tau[0] if span < p)
    const padLeft = k;
    const padded = [...new Array<number>(padLeft).fill(tau[0]), ...tauExt];
    const sPad = span + padLeft;
    // Order k basis values at x on `padded`
    const Nk = new Array<number>(k).fill(0);
    Nk[0] = 1;
    const left = new Array<number>(k + 1).fill(0);
    const right = new Array<number>(k + 1).fill(0);
    for (let d = 1; d <= p; d++) {
      left[d] = x - padded[sPad + 1 - d];
      right[d] = padded[sPad + d] - x;
      let saved = 0;
      for (let r = 0; r < d; r++) {
        const denom = right[r + 1] + left[d - r];
        const temp = denom === 0 ? 0 : Nk[r] / denom;
        Nk[r] = saved + right[r + 1] * temp;
        saved = left[d - r] * temp;
      }
      Nk[d] = saved;
    }
    for (let r = 0; r < k; r++) {
      const idxPadded = sPad - p + r;
      const j = idxPadded - padLeft;
      if (j >= 0 && j < N) {
        const width = tau[j + k] - tau[j];
        M[j] = width > 0 ? (k * Nk[r]) / width : 0;
      }
    }

    // Order k + 1 basis values at x on `padded`
    const Nk1 = new Array<number>(k + 1).fill(0);
    Nk1[0] = 1;
    for (let d = 1; d <= k; d++) {
      left[d] = x - padded[sPad + 1 - d];
      right[d] = padded[sPad + d] - x;
      let saved = 0;
      for (let r = 0; r < d; r++) {
        const denom = right[r + 1] + left[d - r];
        const temp = denom === 0 ? 0 : Nk1[r] / denom;
        Nk1[r] = saved + right[r + 1] * temp;
        saved = left[d - r] * temp;
      }
      Nk1[d] = saved;
    }
    // B_{r, k+1}(x) is nonzero for r in [sPad - k, sPad], sums to 1 for all r >= sPad - k
    // Therefore sum_{r >= idx} B_{r, k+1}(x):
    //   = 1 if idx <= sPad - k
    //   = 0 if idx > sPad
    //   = sum_{m = idx - (sPad - k)}^{k} Nk1[m] otherwise
    for (let j = 0; j < N; j++) {
      const idx = j + padLeft;
      if (idx <= sPad - k) {
        I[j] = 1;
      } else if (idx > sPad) {
        I[j] = 0;
      } else {
        let s = 0;
        for (let m = idx - (sPad - k); m <= k; m++) s += Nk1[m];
        I[j] = s;
      }
    }
  } else if (x > tau[n - 1]) {
    I.fill(1);
  }
  return { M, I };
}

/**
 * Compute optimal knot sequence for spline interpolation of order `k` at sites `tau`
 * (MATLAB `optknt`, Micchelli-Rivlin-Winograd / Gaffney-Powell / de Boor algorithm).
 *
 * Solves Newton's method for the interior knots `xi_1 < ... < xi_{n-k}` where the
 * optimal recovery spline equioscillates, returning a clamped knot sequence of length `n + k`.
 *
 * @param tau - Strictly increasing interpolation sites (length `>= k`)
 * @param k - Spline order (`>= 1`)
 * @param maxiter - Maximum Newton iterations (default `20`)
 * @returns Optimal clamped knot sequence of length `tau.length + k`
 */
export function optknt(tau: SplineVectorInput, k: number, maxiter = 20): number[] {
  const sites = toNumericArray('optknt', tau, 'tau');
  assertStrictIncreasing('optknt', sites, 2, 'tau');
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('optknt: order k must be a positive integer');
  }
  const n = sites.length;
  if (n < k) {
    throw new RangeError(`optknt: need at least k=${k} sites, got ${n}`);
  }
  const N = n - k;
  if (N === 0) {
    return augknt([sites[0], sites[n - 1]], k);
  }
  if (k === 1) {
    return aptknt(sites, 1);
  }

  // Initial guess: interior knots from aptknt
  const initKnots = aptknt(sites, k);
  const xi = initKnots.slice(k, k + N);

  for (let iter = 0; iter < maxiter; iter++) {
    // Evaluate F_j(xi) = (-1)^N + 2 * sum_{r=0}^{N-1} (-1)^r * I_j(xi[r])
    // and Jacobian J_{j, r} = 2 * (-1)^r * M_j(xi[r])
    const F = new Array<number>(N).fill(N % 2 === 0 ? 1 : -1);
    const J: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    for (let r = 0; r < N; r++) {
      const sign = r % 2 === 0 ? 2 : -2;
      const { M, I } = evalMAndIntegral(sites, k, xi[r]);
      for (let j = 0; j < N; j++) {
        F[j] += sign * I[j];
        J[j][r] = sign * M[j];
      }
    }

    let maxF = 0;
    for (let j = 0; j < N; j++) maxF = Math.max(maxF, Math.abs(F[j]));
    if (maxF < 1e-12) break;

    let delta: number[];
    try {
      delta = solveDenseLinear(
        J,
        F.map((v) => -v),
        'optknt'
      );
    } catch {
      break;
    }

    // Damped Newton step keeping tau[0] < xi[0] < ... < xi[N-1] < tau[n-1]
    let alpha = 1;
    while (alpha > 1e-6) {
      let valid = true;
      let prev = sites[0];
      for (let r = 0; r < N; r++) {
        const cand = xi[r] + alpha * delta[r];
        if (!(cand > prev && cand < sites[n - 1])) {
          valid = false;
          break;
        }
        prev = cand;
      }
      if (valid) break;
      alpha *= 0.5;
    }
    let maxStep = 0;
    for (let r = 0; r < N; r++) {
      const step = alpha * delta[r];
      xi[r] += step;
      maxStep = Math.max(maxStep, Math.abs(step));
    }
    if (maxStep < 1e-12 * Math.max(1, sites[n - 1] - sites[0])) break;
  }

  const out: number[] = [];
  for (let i = 0; i < k; i++) out.push(sites[0]);
  for (let i = 0; i < N; i++) out.push(xi[i]);
  for (let i = 0; i < k; i++) out.push(sites[n - 1]);
  return out;
}

/**
 * Compute a new knot distribution for a spline `f` (MATLAB `newknt`, de Boor's
 * adaptive knot redistribution).
 *
 * Equidistributes the `1/k`-th root of the estimated `k`-th derivative across
 * `newl` polynomial pieces and returns the augmented knot sequence of order `k`.
 *
 * @param f - Piecewise polynomial (`PPForm` or `PPoly`)
 * @param newl - Desired number of polynomial pieces (default `f.pieces`)
 * @returns Augmented knot sequence of order `f.order`
 */
export function newknt(f: PPForm | PPoly, newl?: number): number[] {
  const pp: PPForm = f instanceof PPoly ? f.toPPForm() : f;
  if (!pp || pp.form !== 'pp') {
    throw new TypeError('newknt: expected a PPForm or PPoly');
  }
  const L = pp.pieces;
  const k = pp.order;
  const targetL = newl ?? L;
  if (!Number.isInteger(targetL) || targetL < 1) {
    throw new RangeError('newknt: newl must be a positive integer');
  }
  const breaks = pp.breaks;
  if (targetL === 1 || L === 1) {
    return augknt([breaks[0], breaks[L]], k);
  }

  // Estimate |f^(k)|^(1/k) on each piece from jumps in the leading coefficient (order k-1 derivative)
  // Average across components if dim > 1
  const lead = new Array<number>(L).fill(0);
  for (let i = 0; i < L; i++) {
    let s = 0;
    for (let d = 0; d < pp.dim; d++) {
      s += Math.abs(pp.coefs[i * pp.dim + d][0]);
    }
    lead[i] = s / pp.dim;
  }

  const jumps = new Array<number>(L - 1);
  for (let i = 0; i < L - 1; i++) {
    const span = 0.5 * (breaks[i + 2] - breaks[i]);
    jumps[i] = span > 0 ? Math.abs(lead[i + 1] - lead[i]) / span : 0;
  }

  const weights = new Array<number>(L);
  weights[0] = jumps[0];
  weights[L - 1] = jumps[L - 2];
  for (let i = 1; i < L - 1; i++) {
    weights[i] = 0.5 * (jumps[i - 1] + jumps[i]);
  }

  const invK = 1 / k;
  const cum = new Array<number>(L + 1).fill(0);
  for (let i = 0; i < L; i++) {
    const h = breaks[i + 1] - breaks[i];
    cum[i + 1] = cum[i] + h * Math.pow(weights[i], invK);
  }

  const total = cum[L];
  const newBreaks = new Array<number>(targetL + 1);
  newBreaks[0] = breaks[0];
  newBreaks[targetL] = breaks[L];

  if (total <= 1e-15) {
    // Uniform fallback when spline is an exact polynomial of degree < k
    for (let j = 1; j < targetL; j++) {
      newBreaks[j] = breaks[0] + (j / targetL) * (breaks[L] - breaks[0]);
    }
  } else {
    let seg = 0;
    for (let j = 1; j < targetL; j++) {
      const target = (j / targetL) * total;
      while (seg < L - 1 && cum[seg + 1] < target) seg++;
      const dCum = cum[seg + 1] - cum[seg];
      const frac = dCum > 0 ? (target - cum[seg]) / dCum : 0;
      newBreaks[j] = breaks[seg] + frac * (breaks[seg + 1] - breaks[seg]);
    }
  }
  return augknt(newBreaks, k);
}
