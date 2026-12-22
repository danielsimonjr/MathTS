/**
 * Convergent finite and infinite numerical series summation (`nsum`), mirroring
 * `scipy.integrate.nsum`.
 *
 * Evaluates `Σ_{k=0}^{N} f(a + k * step)` where `N = floor((b - a) / step)` (or `N = ∞` when
 * `b = Infinity`). Short finite series are summed directly with compensated summation; large
 * finite and infinite smooth series use the Euler-Maclaurin summation formula combining a
 * direct head sum, adaptive Gauss-Kronrod integration of the tail, and Bernoulli odd-derivative
 * endpoint corrections. Also supports `log: true` for log-space terms.
 *
 * @packageDocumentation
 */

import { assertAllowedKeys } from '../differentiation/nd-array-utils.js';
import { finiteDifferenceCoefficients } from '../root-finding/finite-differences.js';
import { quad } from './adaptive-quad.js';

/** Options for {@link nsum}. */
export interface NsumOptions {
  /** Positive finite spacing between consecutive summed indices (default `1`). */
  step?: number;
  /** When `true`, `f(x)` returns `ln(term(x))` and the result is returned on the natural-log scale. */
  log?: boolean;
  /** Maximum number of direct term evaluations allowed (default `1048576` = `2^20`). */
  maxterms?: number;
  /** Relative tolerance on the sum (default `1e-12`). */
  rtol?: number;
  /** Absolute tolerance on the sum (default `1e-14`). */
  atol?: number;
}

/** Result returned by {@link nsum}. */
export interface NsumResult {
  /** Estimated series sum (or `ln(sum)` when `log: true`). */
  sum: number;
  /** Estimated absolute error bound. */
  error: number;
  /** True when the requested tolerance was satisfied with finite values. */
  converged: boolean;
  /** Convergence status (`0` success, `1` not converged / budget reached, `2` non-finite). */
  status: 0 | 1 | 2;
  /** Total calls to `f` performed. */
  nfev: number;
}

const NSUM_KEYS: ReadonlySet<string> = new Set(['step', 'log', 'maxterms', 'rtol', 'atol']);

// Bernoulli coefficients B_{2j} / (2j)! for j = 1..4 (orders 1, 3, 5, 7).
const EM_BERNOULLI: readonly number[] = [
  1 / 12, // B_2 / 2! = (1/6) / 2
  -1 / 720, // B_4 / 4! = (-1/30) / 24
  1 / 30240, // B_6 / 6! = (1/42) / 720
  -1 / 1209600, // B_8 / 8! = (-1/30) / 40320
];

// Exact 9-point central Fornberg weights on offsets [-4..4] for odd derivatives of orders 1, 3, 5, 7.
const CENTRAL_OFFSETS: readonly number[] = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const CENTRAL_ODD_WEIGHTS: readonly (readonly number[])[] = [1, 3, 5, 7].map((order) =>
  finiteDifferenceCoefficients(order, CENTRAL_OFFSETS)
);

/** Estimate odd derivatives g^(1), g^(3), g^(5), g^(7) at `t0` with step `h` using 9-point stencil. */
function oddDerivativesAt(
  g: (t: number) => number,
  t0: number,
  h: number
): { derivs: number[]; nfev: number } {
  const vals = new Float64Array(9);
  for (let k = -4; k <= 4; k++) {
    vals[k + 4] = k === 0 ? 0 : g(t0 + k * h);
  }
  const derivs = new Array<number>(4);
  for (let j = 0; j < 4; j++) {
    const w = CENTRAL_ODD_WEIGHTS[j];
    let acc = 0;
    for (let i = 0; i < 9; i++) {
      if (w[i] !== 0) acc += w[i] * vals[i];
    }
    const order = 2 * j + 1;
    derivs[j] = acc / Math.pow(h, order);
  }
  return { derivs, nfev: 8 };
}

/** Kahan compensated summation of `g(k)` for `k = start .. end` inclusive. */
function directSumRange(g: (t: number) => number, start: number, end: number): number {
  let sum = 0;
  let comp = 0;
  for (let k = start; k <= end; k++) {
    const y = g(k) - comp;
    const t = sum + y;
    comp = t - sum - y;
    sum = t;
  }
  return sum;
}

/** Log-space direct summation `log(sum_{k=start}^{end} exp(fLog(k)))`. */
function directLogSumRange(fLog: (t: number) => number, start: number, end: number): number {
  const count = end - start + 1;
  if (count <= 0) return -Infinity;
  const vals = new Float64Array(count);
  let maxV = -Infinity;
  for (let i = 0; i < count; i++) {
    const v = fLog(start + i);
    if (Number.isNaN(v)) return NaN;
    vals[i] = v;
    if (v > maxV) maxV = v;
  }
  if (maxV === -Infinity) return -Infinity;
  if (maxV === Infinity) return Infinity;
  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum += Math.exp(vals[i] - maxV);
  }
  return maxV + Math.log(sum);
}

/**
 * Evaluate a convergent finite or infinite series `Σ_{k=0}^{N} f(a + k * step)`,
 * mirroring `scipy.integrate.nsum`.
 *
 * When `b` is finite, includes `floor((b - a) / step) + 1` terms. When `b` is `Infinity`,
 * sums to infinity using Euler-Maclaurin acceleration (direct partial sum + adaptive
 * quadrature tail + Bernoulli derivative corrections).
 *
 * @param f - Term function `f(x)` defined on all reals in `[a, b]`
 * @param a - Finite lower limit of summation
 * @param b - Upper limit of summation (finite `>= a` or `Infinity`)
 * @param opts - Optional `{ step, log, maxterms, rtol, atol }`
 * @returns `{ sum, error, converged, status, nfev }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on NaN limits, `a > b`, non-finite `a`, or non-positive `step`
 *
 * @example
 * nsum((k) => 1 / (k * k), 1, Infinity).sum // => ~pi^2 / 6
 * nsum((k) => k, 1, 100).sum                // => 5050
 */
export function nsum(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: NsumOptions = {}
): NsumResult {
  if (typeof f !== 'function') {
    throw new TypeError('nsum: f must be a function');
  }
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError('nsum: a and b must be numbers');
  }
  assertAllowedKeys('nsum', opts, NSUM_KEYS);

  const step = opts.step ?? 1;
  const logMode = opts.log ?? false;
  const maxterms = opts.maxterms ?? 1048576;
  const rtol = opts.rtol ?? 1e-12;
  const atol = opts.atol ?? 1e-14;

  if (typeof step !== 'number' || !Number.isFinite(step) || step <= 0) {
    throw new RangeError('nsum: step must be a finite positive number');
  }
  if (typeof logMode !== 'boolean') {
    throw new TypeError('nsum: log must be a boolean');
  }
  if (typeof maxterms !== 'number' || !Number.isInteger(maxterms) || maxterms < 1) {
    throw new RangeError('nsum: maxterms must be a positive integer');
  }
  if (typeof rtol !== 'number' || !Number.isFinite(rtol) || rtol < 0) {
    throw new RangeError('nsum: rtol must be a finite non-negative number');
  }
  if (typeof atol !== 'number' || !Number.isFinite(atol) || atol < 0) {
    throw new RangeError('nsum: atol must be a finite non-negative number');
  }
  if (Number.isNaN(a) || Number.isNaN(b)) {
    throw new RangeError('nsum: a and b must not be NaN');
  }
  if (!Number.isFinite(a)) {
    throw new RangeError('nsum: lower limit a must be finite');
  }
  if (b < a) {
    return { sum: logMode ? -Infinity : 0, error: 0, converged: true, status: 0, nfev: 0 };
  }

  // Scaled index function gRaw(t) = f(a + t * step)
  let evalCount = 0;
  const gRaw = (t: number): number => {
    evalCount++;
    const v = f(a + t * step);
    if (typeof v !== 'number') {
      throw new TypeError('nsum: f must return a number');
    }
    return v;
  };

  const isInfinite = b === Infinity;
  const nLast = isInfinite ? Infinity : Math.floor((b - a) / step);
  const directCutoff = Math.min(4096, maxterms);

  // Direct exact summation for short finite series
  if (!isInfinite && nLast + 1 <= directCutoff) {
    const val = logMode ? directLogSumRange(gRaw, 0, nLast) : directSumRange(gRaw, 0, nLast);
    if (!Number.isFinite(val) && !(logMode && val === -Infinity)) {
      return { sum: val, error: NaN, converged: false, status: 2, nfev: evalCount };
    }
    return { sum: val, error: 0, converged: true, status: 0, nfev: evalCount };
  }

  // For logMode on large/infinite series, find an anchor shift from initial terms to avoid overflow/underflow.
  let logShift = 0;
  if (logMode) {
    let peak = -Infinity;
    const probeN = isInfinite ? 32 : Math.min(32, nLast);
    for (let k = 0; k <= probeN; k++) {
      const v = gRaw(k);
      if (Number.isNaN(v)) {
        return { sum: NaN, error: NaN, converged: false, status: 2, nfev: evalCount };
      }
      if (v > peak) peak = v;
    }
    if (peak === -Infinity) {
      return { sum: -Infinity, error: 0, converged: true, status: 0, nfev: evalCount };
    }
    logShift = peak;
  }

  const g = logMode ? (t: number) => Math.exp(gRaw(t) - logShift) : gRaw;

  // Euler-Maclaurin refinement: double head count M until error <= atol + rtol * |sum|.
  let headSum = 0;
  let headEnd = -1; // highest integer k already accumulated into headSum
  let bestSum = NaN;
  let bestErr = Infinity;
  let converged = false;

  const maxHead = Math.min(maxterms, isInfinite ? maxterms : Math.floor(nLast / 2) - 5);
  let M = Math.min(32, Math.max(8, maxHead));

  for (let round = 0; round < 16; round++) {
    // Extend direct head sum up to M - 1
    if (M - 1 > headEnd) {
      headSum += directSumRange(g, headEnd + 1, M - 1);
      headEnd = M - 1;
    }

    const gM = g(M);
    if (!Number.isFinite(headSum) || !Number.isFinite(gM)) {
      return { sum: NaN, error: NaN, converged: false, status: 2, nfev: evalCount };
    }

    // Choose derivative step h <= 1 keeping M - 4h >= 0
    const hLeft = Math.min(1, M / 8);
    const leftD = oddDerivativesAt(g, M, hLeft);

    let integralVal: number;
    let integralErr: number;
    let integralConv: boolean;
    let endHalf = 0;
    let tailDirect = 0;
    let emCorrection = 0;
    let emLastTerm = 0;

    if (isInfinite) {
      const q = quad(g, M, Infinity, {
        tol: Math.min(rtol * 0.1, 1e-13),
        atol: Math.min(atol * 0.1, 1e-15),
        maxPanels: 10000,
      });
      integralVal = q.value;
      integralErr = q.error;
      integralConv = q.converged;
      endHalf = 0.5 * gM;
      for (let j = 0; j < 4; j++) {
        const term = -EM_BERNOULLI[j] * leftD.derivs[j];
        emCorrection += term;
        if (j === 3) emLastTerm = Math.abs(term);
      }
    } else {
      // Finite large sum: leave a 5-point cushion at the right endpoint for the central stencil
      const R = nLast - 5;
      const gR = g(R);
      const hRight = Math.min(1, (nLast - R) / 4);
      const rightD = oddDerivativesAt(g, R, hRight);
      const q = quad(g, M, R, {
        tol: Math.min(rtol * 0.1, 1e-13),
        atol: Math.min(atol * 0.1, 1e-15),
        maxPanels: 10000,
      });
      integralVal = q.value;
      integralErr = q.error;
      integralConv = q.converged;
      endHalf = 0.5 * (gM + gR);
      tailDirect = directSumRange(g, R + 1, nLast);
      for (let j = 0; j < 4; j++) {
        const term = EM_BERNOULLI[j] * (rightD.derivs[j] - leftD.derivs[j]);
        emCorrection += term;
        if (j === 3) emLastTerm = Math.abs(term);
      }
    }

    const total = headSum + integralVal + endHalf + emCorrection + tailDirect;
    const errEst = integralErr + emLastTerm * 10;

    if (Number.isFinite(total) && Number.isFinite(errEst)) {
      if (errEst < bestErr || !Number.isFinite(bestSum)) {
        bestSum = total;
        bestErr = errEst;
      }
      const targetTol = atol + rtol * Math.abs(total);
      if (integralConv && errEst <= targetTol) {
        converged = true;
        break;
      }
    }

    if (M >= maxHead || evalCount >= maxterms) {
      break;
    }
    M = Math.min(maxHead, M * 2);
  }

  if (!Number.isFinite(bestSum)) {
    return { sum: NaN, error: NaN, converged: false, status: 2, nfev: evalCount };
  }

  if (logMode) {
    if (bestSum <= 0) {
      return {
        sum: -Infinity,
        error: bestErr,
        converged,
        status: converged ? 0 : 1,
        nfev: evalCount,
      };
    }
    const logVal = logShift + Math.log(bestSum);
    const logErr = bestErr / bestSum;
    return {
      sum: logVal,
      error: logErr,
      converged,
      status: converged ? 0 : 1,
      nfev: evalCount,
    };
  }

  return {
    sum: bestSum,
    error: bestErr,
    converged,
    status: converged ? 0 : 1,
    nfev: evalCount,
  };
}
