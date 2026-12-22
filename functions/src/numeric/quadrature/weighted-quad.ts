/**
 * Weighted 1-D adaptive quadrature matching SciPy / QUADPACK weight functions:
 * - `'cos'` / `'sin'` (`wvar = omega`): modified Clenshaw-Curtis on 25 Chebyshev-Lobatto
 *   nodes with exact oscillatory Chebyshev moments (tridiagonal Thomas solve for `|theta| < 26`,
 *   forward recurrence for `|theta| >= 26`), plus half-period Wynn epsilon acceleration on
 *   semi-infinite intervals `[a, +∞)` and `(-∞, b]`.
 * - `'alg'`, `'alg-loga'`, `'alg-logb'`, `'alg-log'` (`wvar = [alpha, beta]` with `alpha, beta > -1`):
 *   midpoint split with power substitutions `u = (x - a)^(alpha + 1)` and `v = (b - x)^(beta + 1)`
 *   that analytically remove algebraic endpoint singularities before adaptive GK21 quadrature.
 * - `'cauchy'` (`wvar = c`): symmetric singularity folding around `c` for Cauchy principal value
 *   `P.V. ∫_a^b f(x) / (x - c) dx` plus adaptive GK21 on the remaining asymmetric subinterval.
 *
 * @packageDocumentation
 */

import { evalScalarGK, GK15_RULE, GK21_RULE, MaxHeap } from './kronrod-rules.js';

/** Supported SciPy QUADPACK weight identifiers for {@link quad}. */
export type QuadWeight = 'cos' | 'sin' | 'alg' | 'alg-loga' | 'alg-logb' | 'alg-log' | 'cauchy';

/** Weight parameter paired with {@link QuadWeight}. */
export type QuadWeightParam = number | readonly [number, number];

/** Detailed result returned internally by weighted quadrature engines. */
export interface WeightedQuadResult {
  /** Estimated integral value. */
  value: number;
  /** Estimated absolute error. */
  error: number;
  /** True when the requested tolerance was satisfied with finite results. */
  converged: boolean;
  /** Total integrand evaluations performed. */
  neval: number;
  /** Number of adaptive subintervals / cycles used. */
  subdivisions: number;
}

/** Valid set of QUADPACK weight strings. */
export const VALID_QUAD_WEIGHTS: ReadonlySet<string> = new Set<string>([
  'cos',
  'sin',
  'alg',
  'alg-loga',
  'alg-logb',
  'alg-log',
  'cauchy',
]);

const CHEB_N = 24;
// Precomputed Chebyshev-Lobatto nodes cos(pi * j / N) and DCT cosine matrix for N = 24.
const CHEB_NODES = new Float64Array(CHEB_N + 1);
const CHEB_COS_TABLE = new Float64Array((CHEB_N + 1) * (CHEB_N + 1));
for (let j = 0; j <= CHEB_N; j++) {
  CHEB_NODES[j] = Math.cos((Math.PI * j) / CHEB_N);
  for (let k = 0; k <= CHEB_N; k++) {
    CHEB_COS_TABLE[k * (CHEB_N + 1) + j] = Math.cos((Math.PI * j * k) / CHEB_N);
  }
}

/**
 * Compute exact Chebyshev oscillatory moments `m[k]` for `k = 0..N`:
 * - even `k`: `∫_{-1}^{1} T_k(t) cos(theta * t) dt`
 * - odd `k`: `∫_{-1}^{1} T_k(t) sin(theta * t) dt`
 */
function oscillatoryChebyshevMoments(theta: number, N: number): Float64Array {
  const m = new Float64Array(N + 1);
  const absTheta = Math.abs(theta);
  if (absTheta === 0) {
    for (let k = 0; k <= N; k += 2) {
      m[k] = 2 / (1 - k * k);
    }
    return m;
  }

  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const m0 = (2 * s) / theta;
  const m1 = (2 * (s - theta * c)) / (theta * theta);

  if (absTheta >= N + 2) {
    // Stable forward recurrence for large |theta|.
    m[0] = m0;
    m[1] = m1;
    m[2] = (2 * (theta * theta - 4) * s + 8 * theta * c) / (theta * theta * theta);
    for (let k = 2; k < N; k++) {
      if ((k & 1) === 0) {
        m[k + 1] = (k + 1) * ((2 * m[k] + (4 * c) / (k * k - 1)) / theta + m[k - 1] / (k - 1));
      } else {
        m[k + 1] = (k + 1) * (m[k - 1] / (k - 1) - (2 * m[k] + (4 * s) / (k * k - 1)) / theta);
      }
    }
    return m;
  }

  // Strictly positive-definite symmetric part (A + A^T = 4I) tridiagonal Thomas solve for k = 2..M.
  const M = N + 40;
  const sz = M - 1;
  const diag = new Float64Array(sz);
  const rhs = new Float64Array(sz);
  const superDiag = new Float64Array(sz);
  const subDiag = new Float64Array(sz);

  for (let idx = 0; idx < sz; idx++) {
    const k = idx + 2;
    diag[idx] = 2;
    if ((k & 1) === 0) {
      rhs[idx] = (-4 * c) / (k * k - 1);
      if (idx === 0) {
        rhs[idx] -= (theta / (k - 1)) * m1;
      } else {
        subDiag[idx] = theta / (k - 1);
      }
      if (idx + 1 < sz) {
        superDiag[idx] = -theta / (k + 1);
      }
    } else {
      rhs[idx] = (-4 * s) / (k * k - 1);
      subDiag[idx] = -theta / (k - 1);
      if (idx + 1 < sz) {
        superDiag[idx] = theta / (k + 1);
      }
    }
  }

  // Thomas forward elimination (every pivot >= 2 because sub * super < 0).
  for (let idx = 1; idx < sz; idx++) {
    const factor = subDiag[idx] / diag[idx - 1];
    diag[idx] -= factor * superDiag[idx - 1];
    rhs[idx] -= factor * rhs[idx - 1];
  }

  // Back substitution.
  const sol = new Float64Array(sz);
  sol[sz - 1] = rhs[sz - 1] / diag[sz - 1];
  for (let idx = sz - 2; idx >= 0; idx--) {
    sol[idx] = (rhs[idx] - superDiag[idx] * sol[idx + 1]) / diag[idx];
  }

  m[0] = m0;
  m[1] = m1;
  for (let k = 2; k <= N; k++) {
    m[k] = sol[k - 2];
  }
  return m;
}

/** Evaluate modified Clenshaw-Curtis oscillatory rule on `[a, b]` with embedded N/2 error estimate. */
function evalOscillatoryPanel(
  f: (x: number) => number,
  a: number,
  b: number,
  omega: number,
  isCos: boolean
): { value: number; error: number; neval: number } {
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  const theta = omega * half;

  if (Math.abs(theta) <= 4) {
    // Low-frequency panel: direct G10-K21 is exact to machine precision and avoids endpoints.
    const wf = isCos
      ? (x: number) => f(x) * Math.cos(omega * x)
      : (x: number) => f(x) * Math.sin(omega * x);
    return evalScalarGK(GK21_RULE, wf, a, b);
  }

  // Sample f at the 25 Chebyshev-Lobatto points (avoiding exact endpoint overflow only if needed).
  const vals = new Float64Array(CHEB_N + 1);
  for (let j = 0; j <= CHEB_N; j++) {
    const x = mid + half * CHEB_NODES[j];
    vals[j] = f(x);
  }

  // Compute Chebyshev coefficients c_0..c_24 via DCT-I (halved endpoint weights).
  const coeffs24 = new Float64Array(CHEB_N + 1);
  const scale24 = 2 / CHEB_N;
  for (let k = 0; k <= CHEB_N; k++) {
    const rowOff = k * (CHEB_N + 1);
    let sum =
      0.5 * (vals[0] * CHEB_COS_TABLE[rowOff] + vals[CHEB_N] * CHEB_COS_TABLE[rowOff + CHEB_N]);
    for (let j = 1; j < CHEB_N; j++) {
      sum += vals[j] * CHEB_COS_TABLE[rowOff + j];
    }
    coeffs24[k] = scale24 * sum;
  }
  coeffs24[0] *= 0.5;
  coeffs24[CHEB_N] *= 0.5;

  // Embedded 12-interval Chebyshev approximation reusing even-indexed samples vals[0, 2, ..., 24].
  const halfN = CHEB_N / 2;
  const coeffs12 = new Float64Array(halfN + 1);
  const scale12 = 2 / halfN;
  for (let k = 0; k <= halfN; k++) {
    let sum = 0.5 * (vals[0] + (k % 2 === 0 ? vals[CHEB_N] : -vals[CHEB_N]));
    for (let j = 1; j < halfN; j++) {
      // cos(pi * j * k / (N/2)) = cos(pi * (2*j) * k / N)
      sum += vals[2 * j] * CHEB_COS_TABLE[k * (CHEB_N + 1) + 2 * j];
    }
    coeffs12[k] = scale12 * sum;
  }
  coeffs12[0] *= 0.5;
  coeffs12[halfN] *= 0.5;

  const moments = oscillatoryChebyshevMoments(theta, CHEB_N);
  let cosPart24 = 0;
  let sinPart24 = 0;
  for (let k = 0; k <= CHEB_N; k += 2) cosPart24 += coeffs24[k] * moments[k];
  for (let k = 1; k < CHEB_N; k += 2) sinPart24 += coeffs24[k] * moments[k];

  let cosPart12 = 0;
  let sinPart12 = 0;
  for (let k = 0; k <= halfN; k += 2) cosPart12 += coeffs12[k] * moments[k];
  for (let k = 1; k < halfN; k += 2) sinPart12 += coeffs12[k] * moments[k];

  const cm = Math.cos(omega * mid);
  const sm = Math.sin(omega * mid);
  const val24 = isCos
    ? half * (cm * cosPart24 - sm * sinPart24)
    : half * (sm * cosPart24 + cm * sinPart24);
  const val12 = isCos
    ? half * (cm * cosPart12 - sm * sinPart12)
    : half * (sm * cosPart12 + cm * sinPart12);

  return {
    value: val24,
    error: Math.abs(val24 - val12),
    neval: CHEB_N + 1,
  };
}

interface ScalarPanelItem {
  a: number;
  b: number;
  value: number;
  error: number;
  level: number;
  priority: number;
}

/** Global adaptive priority-queue integrator for finite scalar panels with QAGS/QAGP Wynn acceleration. */
function adaptiveScalarPanels(
  evalPanel: (a: number, b: number) => { value: number; error: number; neval: number },
  a: number,
  b: number,
  epsabs: number,
  epsrel: number,
  limit: number,
  breakpoints?: readonly number[]
): WeightedQuadResult {
  if (a === b) {
    return { value: 0, error: 0, converged: true, neval: 0, subdivisions: 0 };
  }
  const sign = a <= b ? 1 : -1;
  const lo = sign > 0 ? a : b;
  const hi = sign > 0 ? b : a;

  const edges: number[] = [lo];
  if (breakpoints) {
    for (const p of breakpoints) {
      if (p > lo && p < hi) edges.push(p);
    }
  }
  edges.push(hi);

  const heap = new MaxHeap<ScalarPanelItem>();
  let totalValue = 0;
  let totalError = 0;
  let totalNeval = 0;

  for (let i = 0; i < edges.length - 1; i++) {
    const r = evalPanel(edges[i], edges[i + 1]);
    totalValue += r.value;
    totalError += r.error;
    totalNeval += r.neval;
    heap.push({
      a: edges[i],
      b: edges[i + 1],
      value: r.value,
      error: r.error,
      level: 0,
      priority: Number.isNaN(r.error) ? Infinity : r.error,
    });
  }

  let subdivisions = edges.length - 1;
  let converged = false;
  let extrapLevel = 0;
  const partialSums: number[] = [];
  let bestExtrapVal = NaN;
  let bestExtrapErr = Infinity;

  while (true) {
    if (!Number.isFinite(totalValue) || !Number.isFinite(totalError)) {
      converged = false;
      break;
    }
    const tol = Math.max(epsabs, epsrel * Math.abs(totalValue));
    if (totalError <= tol) {
      converged = true;
      break;
    }
    if (subdivisions >= limit) {
      converged = false;
      break;
    }
    const worst = heap.pop();
    if (!worst) break;

    // QAGS/QAGP extrapolation: each time all panels at `extrapLevel` have been refined,
    // record the running integral sum and accelerate endpoint-singularity convergence via Wynn epsilon.
    if (worst.level > extrapLevel) {
      extrapLevel = worst.level;
      partialSums.push(totalValue);
      if (partialSums.length > 24) {
        partialSums.shift();
      }
      if (partialSums.length >= 5) {
        const acc = wynnEpsilonAccelerate(partialSums);
        const sanityBound = 100 * totalError + tol;
        if (
          Number.isFinite(acc.estimate) &&
          Number.isFinite(acc.error) &&
          Math.abs(acc.estimate - totalValue) <= sanityBound
        ) {
          if (acc.error < bestExtrapErr) {
            bestExtrapVal = acc.estimate;
            bestExtrapErr = acc.error;
          }
          const extrapTol = Math.max(epsabs, epsrel * Math.abs(acc.estimate));
          if (acc.error <= extrapTol && acc.error < totalError) {
            return {
              value: sign * acc.estimate,
              error: acc.error,
              converged: true,
              neval: totalNeval,
              subdivisions,
            };
          }
        }
      }
    }

    const mid = 0.5 * (worst.a + worst.b);
    if (mid <= worst.a || mid >= worst.b) {
      heap.push(worst);
      converged = totalError <= Math.max(epsabs, epsrel * Math.abs(totalValue));
      break;
    }
    const left = evalPanel(worst.a, mid);
    const right = evalPanel(mid, worst.b);
    totalNeval += left.neval + right.neval;
    totalValue += left.value + right.value - worst.value;
    totalError += left.error + right.error - worst.error;
    const nextLevel = worst.level + 1;
    heap.push({
      a: worst.a,
      b: mid,
      value: left.value,
      error: left.error,
      level: nextLevel,
      priority: Number.isNaN(left.error) ? Infinity : left.error,
    });
    heap.push({
      a: mid,
      b: worst.b,
      value: right.value,
      error: right.error,
      level: nextLevel,
      priority: Number.isNaN(right.error) ? Infinity : right.error,
    });
    subdivisions++;
  }

  if (!converged && Number.isFinite(bestExtrapVal) && bestExtrapErr < totalError) {
    const extrapTol = Math.max(epsabs, epsrel * Math.abs(bestExtrapVal));
    return {
      value: sign * bestExtrapVal,
      error: bestExtrapErr,
      converged: bestExtrapErr <= extrapTol,
      neval: totalNeval,
      subdivisions,
    };
  }

  return {
    value: sign * totalValue,
    error: totalError,
    converged,
    neval: totalNeval,
    subdivisions,
  };
}

/**
 * Wynn's epsilon algorithm for accelerating a slowly convergent alternating series `S_0, S_1, ...`.
 * Returns the best accelerated estimate from the even-column diagonal.
 */
function wynnEpsilonAccelerate(partialSums: readonly number[]): {
  estimate: number;
  error: number;
} {
  const n = partialSums.length;
  if (n === 0) return { estimate: 0, error: Infinity };
  if (n === 1) return { estimate: partialSums[0], error: Math.abs(partialSums[0]) };

  // Build epsilon table row-by-row keeping previous two columns; use last even column values.
  const eps: number[][] = [];
  for (let i = 0; i < n; i++) {
    eps.push([partialSums[i]]);
  }
  let bestEstimate = partialSums[n - 1];
  let bestError = Math.abs(partialSums[n - 1] - partialSums[n - 2]);

  for (let col = 1; col < n; col++) {
    for (let i = 0; i < n - col; i++) {
      const prevCol = col >= 2 ? eps[i + 1][col - 2] : 0;
      const diff = eps[i + 1][col - 1] - eps[i][col - 1];
      if (diff === 0 || !Number.isFinite(diff)) {
        eps[i].push(eps[i + 1][col - 1]);
      } else {
        const val = prevCol + 1 / diff;
        eps[i].push(Number.isFinite(val) ? val : eps[i + 1][col - 1]);
      }
    }
    if ((col & 1) === 0 && n - col >= 2) {
      const lastIdx = n - col - 1;
      const cur = eps[lastIdx][col];
      const prev = eps[lastIdx - 1][col];
      if (Number.isFinite(cur) && Number.isFinite(prev)) {
        const err = Math.abs(cur - prev);
        if (err < bestError) {
          bestError = err;
          bestEstimate = cur;
        }
      }
    }
  }
  return { estimate: bestEstimate, error: bestError };
}

/** Semi-infinite Fourier integral `∫_a^∞ f(x) trig(omega * x) dx` via half-period Wynn epsilon. */
function semiInfiniteFourier(
  f: (x: number) => number,
  a: number,
  omega: number,
  isCos: boolean,
  epsabs: number,
  epsrel: number,
  limit: number
): WeightedQuadResult {
  if (omega === 0) {
    if (!isCos) {
      return { value: 0, error: 0, converged: true, neval: 0, subdivisions: 0 };
    }
    throw new RangeError(
      'quad: oscillatory weight with wvar=0 on an infinite interval is not supported'
    );
  }
  const absOmega = Math.abs(omega);
  const halfPeriod = Math.PI / absOmega;
  const maxCycles = Math.max(50, Math.min(limit, 200));

  const partialSums: number[] = [];
  let running = 0;
  let panelErrorSum = 0;
  let totalNeval = 0;
  let bestValue = 0;
  let bestError = Infinity;
  let converged = false;

  for (let k = 0; k < maxCycles; k++) {
    const x0 = a + k * halfPeriod;
    const x1 = x0 + halfPeriod;
    const seg = adaptiveScalarPanels(
      (lo, hi) => evalOscillatoryPanel(f, lo, hi, omega, isCos),
      x0,
      x1,
      epsabs * 0.05,
      epsrel * 0.1,
      Math.max(50, limit)
    );
    running += seg.value;
    panelErrorSum += seg.error;
    totalNeval += seg.neval;
    partialSums.push(running);

    if (!Number.isFinite(running)) {
      throw new RangeError('quad: the improper integral estimate is not finite');
    }

    if (k >= 2) {
      const acc = wynnEpsilonAccelerate(partialSums);
      const errEst = acc.error + panelErrorSum;
      if (errEst < bestError) {
        bestError = errEst;
        bestValue = acc.estimate;
      }
      const tol = Math.max(epsabs, epsrel * Math.abs(bestValue));
      if (k >= 4 && bestError <= tol) {
        converged = true;
        break;
      }
    } else {
      bestValue = running;
      bestError = Math.abs(seg.value) + panelErrorSum;
    }
  }

  return {
    value: bestValue,
    error: bestError,
    converged,
    neval: totalNeval,
    subdivisions: partialSums.length,
  };
}

/** Algebraic-logarithmic weight quadrature on finite `[a, b]` using singularity-removing substitutions. */
function algebraicLogQuad(
  f: (x: number) => number,
  a: number,
  b: number,
  weight: 'alg' | 'alg-loga' | 'alg-logb' | 'alg-log',
  alpha: number,
  beta: number,
  epsabs: number,
  epsrel: number,
  limit: number
): WeightedQuadResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new RangeError(`quad: weight "${weight}" requires finite integration limits`);
  }
  if (!Number.isFinite(alpha) || !Number.isFinite(beta) || alpha <= -1 || beta <= -1) {
    throw new RangeError(
      `quad: weight "${weight}" requires wvar=[alpha, beta] with alpha > -1 and beta > -1`
    );
  }
  if (a === b) {
    return { value: 0, error: 0, converged: true, neval: 0, subdivisions: 0 };
  }
  const sign = a < b ? 1 : -1;
  const lo = sign > 0 ? a : b;
  const hi = sign > 0 ? b : a;
  const len = hi - lo;

  const hasLogA = weight === 'alg-loga' || weight === 'alg-log';
  const hasLogB = weight === 'alg-logb' || weight === 'alg-log';
  const pa = alpha + 1;
  const pb = beta + 1;

  // Left half [lo, mid]: substitute x = lo + u^(1/(alpha+1)), u in (0, (len/2)^(alpha+1)]
  // (x - lo)^alpha dx = (1/pa) du.
  const uMaxLeft = Math.pow(0.5 * len, pa);
  const leftIntegrand = (u: number): number => {
    const dx = Math.pow(u, 1 / pa);
    const x = lo + dx;
    const distB = hi - x;
    let w = Math.pow(distB, beta) / pa;
    if (hasLogA) w *= Math.log(dx);
    if (hasLogB) w *= Math.log(distB);
    return w * f(x);
  };

  // Right half [mid, hi]: substitute x = hi - v^(1/(beta+1)), v in (0, (len/2)^(beta+1)]
  // (hi - x)^beta dx = (1/pb) dv.
  const vMaxRight = Math.pow(0.5 * len, pb);
  const rightIntegrand = (v: number): number => {
    const dy = Math.pow(v, 1 / pb);
    const x = hi - dy;
    const distA = x - lo;
    let w = Math.pow(distA, alpha) / pb;
    if (hasLogA) w *= Math.log(distA);
    if (hasLogB) w *= Math.log(dy);
    return w * f(x);
  };

  const halfLimit = Math.max(25, Math.floor(limit / 2));
  const left = adaptiveScalarPanels(
    (u0, u1) => evalScalarGK(GK21_RULE, leftIntegrand, u0, u1),
    0,
    uMaxLeft,
    epsabs * 0.5,
    epsrel,
    halfLimit
  );
  const right = adaptiveScalarPanels(
    (v0, v1) => evalScalarGK(GK21_RULE, rightIntegrand, v0, v1),
    0,
    vMaxRight,
    epsabs * 0.5,
    epsrel,
    halfLimit
  );

  return {
    value: sign * (left.value + right.value),
    error: left.error + right.error,
    converged: left.converged && right.converged,
    neval: left.neval + right.neval,
    subdivisions: left.subdivisions + right.subdivisions,
  };
}

/** Cauchy principal value `P.V. ∫_a^b f(x) / (x - c) dx` via symmetric folding around `c`. */
function cauchyPrincipalValueQuad(
  f: (x: number) => number,
  a: number,
  b: number,
  c: number,
  epsabs: number,
  epsrel: number,
  limit: number,
  breakpoints?: readonly number[]
): WeightedQuadResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new RangeError('quad: weight "cauchy" requires finite integration limits');
  }
  if (!Number.isFinite(c)) {
    throw new RangeError('quad: weight "cauchy" requires a finite scalar wvar');
  }
  if (a === b) {
    return { value: 0, error: 0, converged: true, neval: 0, subdivisions: 0 };
  }
  const sign = a < b ? 1 : -1;
  const lo = sign > 0 ? a : b;
  const hi = sign > 0 ? b : a;

  if (c === lo || c === hi) {
    throw new RangeError('quad: Cauchy principal value pole c cannot coincide with an endpoint');
  }

  // Pole outside [lo, hi]: ordinary smooth integral of f(x) / (x - c).
  if (c < lo || c > hi) {
    const r = adaptiveScalarPanels(
      (x0, x1) => evalScalarGK(GK21_RULE, (x) => f(x) / (x - c), x0, x1),
      lo,
      hi,
      epsabs,
      epsrel,
      limit,
      breakpoints
    );
    return { ...r, value: sign * r.value };
  }

  // Pole strictly inside (lo, hi): fold symmetric subinterval [c - delta, c + delta].
  const delta = Math.min(c - lo, hi - c);
  const foldedPts: number[] = [];
  if (breakpoints) {
    for (const p of breakpoints) {
      const dist = Math.abs(p - c);
      if (dist > 0 && dist < delta) foldedPts.push(dist);
    }
    foldedPts.sort((x, y) => x - y);
  }
  const halfLimit = Math.max(25, Math.floor(limit / 2));
  const sym = adaptiveScalarPanels(
    (t0, t1) => evalScalarGK(GK21_RULE, (t) => (f(c + t) - f(c - t)) / t, t0, t1),
    0,
    delta,
    epsabs * 0.5,
    epsrel,
    halfLimit,
    foldedPts
  );

  // Remaining asymmetric interval (either [lo, c - delta] or [c + delta, hi]).
  let rem: WeightedQuadResult = {
    value: 0,
    error: 0,
    converged: true,
    neval: 0,
    subdivisions: 0,
  };
  if (c - delta > lo) {
    rem = adaptiveScalarPanels(
      (x0, x1) => evalScalarGK(GK21_RULE, (x) => f(x) / (x - c), x0, x1),
      lo,
      c - delta,
      epsabs * 0.5,
      epsrel,
      halfLimit,
      breakpoints
    );
  } else if (c + delta < hi) {
    rem = adaptiveScalarPanels(
      (x0, x1) => evalScalarGK(GK21_RULE, (x) => f(x) / (x - c), x0, x1),
      c + delta,
      hi,
      epsabs * 0.5,
      epsrel,
      halfLimit,
      breakpoints
    );
  }

  return {
    value: sign * (sym.value + rem.value),
    error: sym.error + rem.error,
    converged: sym.converged && rem.converged,
    neval: sym.neval + rem.neval,
    subdivisions: sym.subdivisions + rem.subdivisions,
  };
}

/**
 * Evaluate a weighted 1-D integral `∫_a^b w(x) f(x) dx` for any SciPy QUADPACK weight function.
 *
 * @param f - Scalar integrand
 * @param a - Lower limit (finite, or `±Infinity` for `'cos'`/`'sin'`)
 * @param b - Upper limit (finite, or `±Infinity` for `'cos'`/`'sin'`)
 * @param weight - QUADPACK weight identifier
 * @param wvar - Weight parameter (`omega` for `'cos'`/`'sin'`, `[alpha, beta]` for `'alg*'`, `c` for `'cauchy'`)
 * @param epsabs - Absolute error tolerance
 * @param epsrel - Relative error tolerance
 * @param limit - Maximum adaptive subdivisions / cycles
 * @param breakpoints - Optional sorted interior breakpoints
 * @returns {@link WeightedQuadResult}
 */
export function weightedQuad(
  f: (x: number) => number,
  a: number,
  b: number,
  weight: QuadWeight,
  wvar: QuadWeightParam | undefined,
  epsabs: number,
  epsrel: number,
  limit: number,
  breakpoints?: readonly number[]
): WeightedQuadResult {
  if (weight === 'cos' || weight === 'sin') {
    if (typeof wvar !== 'number' || !Number.isFinite(wvar)) {
      throw new TypeError(
        `quad: weight "${weight}" requires a finite numeric wvar (frequency omega)`
      );
    }
    const isCos = weight === 'cos';
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return adaptiveScalarPanels(
        (x0, x1) => evalOscillatoryPanel(f, x0, x1, wvar, isCos),
        a,
        b,
        epsabs,
        epsrel,
        limit,
        breakpoints
      );
    }
    if (a === b) {
      throw new RangeError('quad: infinite limits are not supported when equal');
    }
    if (!Number.isFinite(a) && !Number.isFinite(b)) {
      // Split (-∞, ∞) at 0 into (-∞, 0] + [0, ∞).
      const sign = a < b ? 1 : -1;
      const pos = semiInfiniteFourier(f, 0, wvar, isCos, epsabs * 0.5, epsrel, limit);
      // ∫_{-∞}^0 f(x) cos(wx) dx = ∫_0^∞ f(-x) cos(wx) dx; sin flips sign.
      const neg = semiInfiniteFourier(
        (x) => (isCos ? f(-x) : -f(-x)),
        0,
        wvar,
        isCos,
        epsabs * 0.5,
        epsrel,
        limit
      );
      return {
        value: sign * (pos.value + neg.value),
        error: pos.error + neg.error,
        converged: pos.converged && neg.converged,
        neval: pos.neval + neg.neval,
        subdivisions: pos.subdivisions + neg.subdivisions,
      };
    }
    if (b === Infinity || a === Infinity) {
      const sign = b === Infinity ? 1 : -1;
      const start = b === Infinity ? a : b;
      const r = semiInfiniteFourier(f, start, wvar, isCos, epsabs, epsrel, limit);
      return { ...r, value: sign * r.value };
    }
    // (-Infinity, finite] or [finite, -Infinity)
    const sign = a === -Infinity ? 1 : -1;
    const end = a === -Infinity ? b : a;
    // Substitute x = -t: ∫_{-∞}^{end} f(x) cos/sin(wx) dx = ∫_{-end}^{∞} f(-t) cos(-wt)/sin(-wt) dt
    const r = semiInfiniteFourier(
      (t) => (isCos ? f(-t) : -f(-t)),
      -end,
      wvar,
      isCos,
      epsabs,
      epsrel,
      limit
    );
    return { ...r, value: sign * r.value };
  }

  if (weight === 'cauchy') {
    if (typeof wvar !== 'number') {
      throw new TypeError('quad: weight "cauchy" requires a numeric wvar (pole location c)');
    }
    return cauchyPrincipalValueQuad(f, a, b, wvar, epsabs, epsrel, limit, breakpoints);
  }

  // Algebraic / logarithmic weights: wvar = [alpha, beta]
  if (
    !Array.isArray(wvar) ||
    wvar.length !== 2 ||
    typeof wvar[0] !== 'number' ||
    typeof wvar[1] !== 'number'
  ) {
    throw new TypeError(`quad: weight "${weight}" requires wvar = [alpha, beta]`);
  }
  return algebraicLogQuad(f, a, b, weight, wvar[0], wvar[1], epsabs, epsrel, limit);
}

/**
 * Global adaptive G7-K15 integration used when `fullOutput: true` or `points` are requested
 * on unweighted scalar integrals, returning exact evaluation and subdivision counts.
 */
export function adaptiveScalarGK15(
  f: (x: number) => number,
  a: number,
  b: number,
  epsabs: number,
  epsrel: number,
  limit: number,
  breakpoints?: readonly number[]
): WeightedQuadResult {
  return adaptiveScalarPanels(
    (x0, x1) => evalScalarGK(GK15_RULE, f, x0, x1),
    a,
    b,
    epsabs,
    epsrel,
    limit,
    breakpoints
  );
}
