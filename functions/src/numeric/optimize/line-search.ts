/**
 * Minimum bracketing (`bracket`), strong Wolfe line search (`lineSearch`),
 * and finite-difference gradient/Jacobian checkers (`checkGrad`, `checkGradients`).
 *
 * @packageDocumentation
 */

import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  SQRT_EPS,
  CBRT_EPS,
  assertOptCallable,
  assertOptFiniteScalar,
  assertOptFiniteVector,
  assertKnownOptions,
  vecDot as dot,
  norm2,
} from './validation.js';

/** Golden ratio `(1 + sqrt(5)) / 2 ≈ 1.618034`. */
const GOLDEN_RATIO = 1.618034;

/** Options for {@link bracket}. */
export interface BracketOptions {
  /** Maximum magnification limit for parabolic extrapolation (default 110.0). */
  growLimit?: number;
  /** Maximum number of bracketing iterations (default 1000). */
  maxiter?: number;
}

/** Result of {@link bracket}. */
export interface BracketResult {
  /** Left endpoint of the bracket. */
  xa: number;
  /** Interior point with `fb <= fa` and `fb <= fc`. */
  xb: number;
  /** Right endpoint of the bracket. */
  xc: number;
  /** Function value at `xa`. */
  fa: number;
  /** Function value at `xb`. */
  fb: number;
  /** Function value at `xc`. */
  fc: number;
  /** Number of objective evaluations performed. */
  funcCalls: number;
}

const BRACKET_ALLOWED = new Set(['growLimit', 'maxiter']);

/**
 * Bracket a local minimum of a scalar function `f` downhill from `(xa, xb)`,
 * matching `scipy.optimize.bracket`.
 *
 * Returns three points `(xa, xb, xc)` such that `xb` lies strictly between `xa`
 * and `xc` and `fb <= fa`, `fb <= fc`.
 *
 * @param f - Scalar objective function.
 * @param xa - First initial guess (default `0`).
 * @param xb - Second initial guess (default `1`).
 * @param opts - Optional `growLimit` and `maxiter`.
 * @returns Bracket endpoints, function values, and evaluation count.
 */
export function bracket(
  f: (x: number) => number,
  xa = 0.0,
  xb = 1.0,
  opts: BracketOptions = {}
): BracketResult {
  assertOptCallable('bracket', f, 'f');
  assertOptFiniteScalar('bracket', xa, 'xa');
  assertOptFiniteScalar('bracket', xb, 'xb');
  assertKnownOptions('bracket', opts, BRACKET_ALLOWED);

  const growLimit = opts.growLimit ?? 110.0;
  const maxiter = opts.maxiter ?? 1000;
  const verySmall = 1e-21;

  let a = xa;
  let b = xb;
  let fa = f(a);
  let fb = f(b);
  let funcCalls = 2;

  if (fa < fb) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  let c = b + GOLDEN_RATIO * (b - a);
  let fc = f(c);
  funcCalls++;

  let iter = 0;
  while (fc < fb) {
    const tmp1 = (b - a) * (fb - fc);
    const tmp2 = (b - c) * (fb - fa);
    const val = tmp2 - tmp1;
    const denom = Math.abs(val) < verySmall ? 2.0 * verySmall : 2.0 * val;
    let w = b - ((b - c) * tmp2 - (b - a) * tmp1) / denom;
    const wlim = b + growLimit * (c - b);

    if (iter > maxiter) {
      throw new RangeError('bracket: exceeded maximum iterations without bracketing a minimum');
    }
    iter++;

    let fw: number;
    if ((w - c) * (b - w) > 0.0) {
      fw = f(w);
      funcCalls++;
      if (fw < fc) {
        a = b;
        b = w;
        fa = fb;
        fb = fw;
        return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
      } else if (fw > fb) {
        c = w;
        fc = fw;
        return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
      }
      w = c + GOLDEN_RATIO * (c - b);
      fw = f(w);
      funcCalls++;
    } else if ((w - wlim) * (wlim - c) >= 0.0) {
      w = wlim;
      fw = f(w);
      funcCalls++;
    } else if ((w - wlim) * (c - w) > 0.0) {
      fw = f(w);
      funcCalls++;
      if (fw < fc) {
        b = c;
        c = w;
        w = c + GOLDEN_RATIO * (c - b);
        fb = fc;
        fc = fw;
        fw = f(w);
        funcCalls++;
      }
    } else {
      w = c + GOLDEN_RATIO * (c - b);
      fw = f(w);
      funcCalls++;
    }

    a = b;
    b = c;
    c = w;
    fa = fb;
    fb = fc;
    fc = fw;
  }

  return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
}

/** Options for {@link lineSearch}. */
export interface LineSearchOptions {
  /** Precomputed gradient at `xk`. */
  gfk?: readonly number[];
  /** Precomputed objective value at `xk`. */
  oldFval?: number;
  /** Objective value at previous iteration `x_{k-1}` (used to pick initial step). */
  oldOldFval?: number;
  /** Armijo sufficient-decrease parameter `c1` (default `1e-4`). */
  c1?: number;
  /** Strong Wolfe curvature parameter `c2` (default `0.9`). */
  c2?: number;
  /** Maximum step size `amax` (default `50`). */
  amax?: number;
  /** Maximum line search iterations (default `10`). */
  maxiter?: number;
}

/** Result of {@link lineSearch}, matching the 6-tuple returned by `scipy.optimize.line_search`. */
export interface LineSearchResult {
  /** Step length satisfying strong Wolfe conditions, or `null` if line search did not converge. */
  alpha: number | null;
  /** Number of function evaluations made. */
  fc: number;
  /** Number of gradient evaluations made. */
  gc: number;
  /** Objective value `f(xk + alpha * pk)` (or `null` when `alpha` is `null`). */
  fval: number | null;
  /** Objective value `f(xk)` at the start of the line search. */
  oldFval: number;
  /** Gradient at `xk + alpha * pk` (or `null` when `alpha` is `null`). */
  grad: number[] | null;
}

const LINE_SEARCH_ALLOWED = new Set([
  'gfk',
  'oldFval',
  'oldOldFval',
  'c1',
  'c2',
  'amax',
  'maxiter',
]);

/** Cubic minimizer through `(a, fa, fpa)` and `(b, fb, fpb)` or `(a, fa, fpa)`, `(b, fb)`, `(c, fc)`. */
function cubicMin(
  a: number,
  fa: number,
  fpa: number,
  b: number,
  fb: number,
  c: number,
  fc: number
): number | null {
  const db = b - a;
  const dc = c - a;
  const denom = db * db * dc * dc * (b - c);
  if (denom === 0 || !Number.isFinite(denom)) return null;
  const d1 = fb - fa - fpa * db;
  const d2 = fc - fa - fpa * dc;
  const A = (dc * dc * d1 - db * db * d2) / denom;
  const B = (-dc * dc * dc * d1 + db * db * db * d2) / denom;
  const radical = B * B - 3 * A * fpa;
  if (radical < 0 || !Number.isFinite(radical) || A === 0) return null;
  const xmin = a + (-B + Math.sqrt(radical)) / (3 * A);
  return Number.isFinite(xmin) ? xmin : null;
}

/** Quadratic minimizer through `(a, fa, fpa)` and `(b, fb)`. */
function quadMin(a: number, fa: number, fpa: number, b: number, fb: number): number | null {
  const db = b - a;
  const denom = 2 * (fb - fa - fpa * db);
  if (denom <= 0 || !Number.isFinite(denom)) return null;
  const xmin = a - (fpa * db * db) / denom;
  return Number.isFinite(xmin) ? xmin : null;
}

/**
 * Find step length `alpha` satisfying the strong Wolfe conditions along direction `pk`
 * from `xk` (Nocedal & Wright Algorithms 3.5 & 3.6), matching `scipy.optimize.line_search`.
 *
 * @param f - Scalar objective function `f(x)`.
 * @param fprime - Gradient function `grad(x)`.
 * @param xk - Starting point.
 * @param pk - Search direction (must be a descent direction: `grad(xk)^T pk < 0`).
 * @param opts - Line search parameters (`c1`, `c2`, `amax`, `maxiter`, cached values).
 * @returns Line search result `{ alpha, fc, gc, fval, oldFval, grad }`.
 */
export function lineSearch(
  f: (x: number[]) => number,
  fprime: (x: number[]) => number[],
  xk: readonly number[],
  pk: readonly number[],
  opts: LineSearchOptions = {}
): LineSearchResult {
  assertOptCallable('lineSearch', f, 'f');
  assertOptCallable('lineSearch', fprime, 'fprime');
  const x0 = assertOptFiniteVector('lineSearch', xk, 'xk');
  const p = assertOptFiniteVector('lineSearch', pk, 'pk');
  if (x0.length !== p.length) {
    throw new RangeError(`lineSearch: pk length (${p.length}) must match xk length (${x0.length})`);
  }
  assertKnownOptions('lineSearch', opts, LINE_SEARCH_ALLOWED);

  const c1 = opts.c1 ?? 1e-4;
  const c2 = opts.c2 ?? 0.9;
  const amax = opts.amax ?? 50;
  const maxiter = opts.maxiter ?? 10;

  let fc = 0;
  let gc = 0;
  let lastGrad: number[] | null = null;

  const evalPhi = (alpha: number): number => {
    fc++;
    const x = new Array<number>(x0.length);
    for (let i = 0; i < x0.length; i++) x[i] = x0[i] + alpha * p[i];
    return f(x);
  };

  const evalDphi = (alpha: number): number => {
    gc++;
    const x = new Array<number>(x0.length);
    for (let i = 0; i < x0.length; i++) x[i] = x0[i] + alpha * p[i];
    lastGrad = fprime(x);
    return dot(lastGrad, p);
  };

  const phi0 = opts.oldFval !== undefined ? opts.oldFval : evalPhi(0);
  const g0 =
    opts.gfk !== undefined
      ? Array.from(opts.gfk)
      : (() => {
          gc++;
          return fprime(x0.slice());
        })();
  const derphi0 = dot(g0, p);

  if (!(derphi0 < 0)) {
    return { alpha: null, fc, gc, fval: null, oldFval: phi0, grad: null };
  }

  let alpha0 = 0;
  let alpha1: number;
  if (opts.oldOldFval !== undefined && derphi0 !== 0) {
    alpha1 = Math.min(1.0, (1.01 * (2 * (phi0 - opts.oldOldFval))) / derphi0);
    if (!(alpha1 > 0)) alpha1 = 1.0;
  } else {
    alpha1 = 1.0;
  }
  if (alpha1 > amax) alpha1 = amax;

  const zoom = (
    aLoInit: number,
    aHiInit: number,
    phiLoInit: number,
    phiHiInit: number,
    derphiLoInit: number
  ): { alpha: number | null; fval: number | null } => {
    let aLo = aLoInit;
    let aHi = aHiInit;
    let phiLo = phiLoInit;
    let phiHi = phiHiInit;
    let derphiLo = derphiLoInit;
    let aRec = 0;
    let phiRec = phi0;
    const delta1 = 0.2;
    const delta2 = 0.1;

    for (let i = 0; i < maxiter; i++) {
      const dalpha = aHi - aLo;
      const a = dalpha < 0 ? aHi : aLo;
      const b = dalpha < 0 ? aLo : aHi;

      let aj: number | null = null;
      if (i > 0) {
        const cchk = delta1 * dalpha;
        aj = cubicMin(aLo, phiLo, derphiLo, aHi, phiHi, aRec, phiRec);
        if (aj === null || aj > b - Math.abs(cchk) || aj < a + Math.abs(cchk)) {
          aj = null;
        }
      }
      if (aj === null) {
        const qchk = delta2 * dalpha;
        aj = quadMin(aLo, phiLo, derphiLo, aHi, phiHi);
        if (aj === null || aj > b - Math.abs(qchk) || aj < a + Math.abs(qchk)) {
          aj = 0.5 * (aLo + aHi);
        }
      }

      const phiAj = evalPhi(aj);
      if (phiAj > phi0 + c1 * aj * derphi0 || phiAj >= phiLo || !Number.isFinite(phiAj)) {
        phiRec = phiHi;
        aRec = aHi;
        aHi = aj;
        phiHi = phiAj;
      } else {
        const derphiAj = evalDphi(aj);
        if (Math.abs(derphiAj) <= -c2 * derphi0) {
          return { alpha: aj, fval: phiAj };
        }
        if (derphiAj * (aHi - aLo) >= 0) {
          phiRec = phiHi;
          aRec = aHi;
          aHi = aLo;
          phiHi = phiLo;
        } else {
          phiRec = phiLo;
          aRec = aLo;
        }
        aLo = aj;
        phiLo = phiAj;
        derphiLo = derphiAj;
      }
      if (Math.abs(aHi - aLo) <= 1e-15 * Math.max(1, Math.abs(aLo))) {
        return { alpha: aLo > 0 ? aLo : null, fval: aLo > 0 ? phiLo : null };
      }
    }
    return { alpha: null, fval: null };
  };

  let phiA0 = phi0;
  let derphiA0 = derphi0;
  let phiA1 = evalPhi(alpha1);

  for (let i = 0; i < maxiter; i++) {
    if (alpha1 === 0) break;
    if (
      phiA1 > phi0 + c1 * alpha1 * derphi0 ||
      (phiA1 >= phiA0 && i > 0) ||
      !Number.isFinite(phiA1)
    ) {
      const z = zoom(alpha0, alpha1, phiA0, phiA1, derphiA0);
      return {
        alpha: z.alpha,
        fc,
        gc,
        fval: z.fval,
        oldFval: phi0,
        grad: z.alpha !== null ? lastGrad : null,
      };
    }

    const derphiA1 = evalDphi(alpha1);
    if (Math.abs(derphiA1) <= -c2 * derphi0) {
      return { alpha: alpha1, fc, gc, fval: phiA1, oldFval: phi0, grad: lastGrad };
    }

    if (derphiA1 >= 0) {
      const z = zoom(alpha1, alpha0, phiA1, phiA0, derphiA1);
      return {
        alpha: z.alpha,
        fc,
        gc,
        fval: z.fval,
        oldFval: phi0,
        grad: z.alpha !== null ? lastGrad : null,
      };
    }

    const alpha2 = Math.min(2 * alpha1, amax);
    alpha0 = alpha1;
    phiA0 = phiA1;
    derphiA0 = derphiA1;
    alpha1 = alpha2;
    phiA1 = evalPhi(alpha1);
    if (alpha0 === amax) break;
  }

  return { alpha: null, fc, gc, fval: null, oldFval: phi0, grad: null };
}

/** Options for {@link checkGrad}. */
export interface CheckGradOptions {
  /** Forward finite-difference step size (default `sqrt(Number.EPSILON)`). */
  epsilon?: number;
  /** `'all'` (default) checks all coordinates; `'random'` checks one random unit direction. */
  direction?: 'all' | 'random';
  /** Seed for random direction when `direction === 'random'`. */
  seed?: number;
}

const CHECK_GRAD_ALLOWED = new Set(['epsilon', 'direction', 'seed']);

/**
 * Check the correctness of a gradient function against forward finite-difference
 * approximation, matching `scipy.optimize.check_grad`.
 *
 * Returns the Euclidean 2-norm `||grad(x0) - approx_grad(x0)||_2`.
 *
 * @param func - Scalar objective function `func(x)` (or vector-valued function).
 * @param grad - Analytic gradient function `grad(x)`.
 * @param x0 - Point at which to check the gradient.
 * @param opts - Optional `epsilon`, `direction` (`'all' | 'random'`), and `seed`.
 * @returns Euclidean norm of the difference between analytic and numeric gradients.
 */
export function checkGrad(
  func: (x: number[]) => number,
  grad: (x: number[]) => number[],
  x0: readonly number[],
  opts: CheckGradOptions = {}
): number {
  assertOptCallable('checkGrad', func, 'func');
  assertOptCallable('checkGrad', grad, 'grad');
  const x = assertOptFiniteVector('checkGrad', x0, 'x0');
  assertKnownOptions('checkGrad', opts, CHECK_GRAD_ALLOWED);

  const step = opts.epsilon ?? SQRT_EPS;
  if (!(step > 0) || !Number.isFinite(step)) {
    throw new RangeError('checkGrad: epsilon must be a positive finite number');
  }
  const direction = opts.direction ?? 'all';
  if (direction !== 'all' && direction !== 'random') {
    throw new TypeError(`checkGrad: direction must be 'all' or 'random'`);
  }

  const analytic = assertOptFiniteVector('checkGrad', grad(x.slice()), 'grad(x0)');
  if (analytic.length !== x.length) {
    throw new RangeError(
      `checkGrad: grad(x0) length (${analytic.length}) must match x0 length (${x.length})`
    );
  }

  const f0 = func(x.slice());
  if (direction === 'random') {
    const rng = createRng(opts.seed ?? 0);
    const dir = new Array<number>(x.length);
    for (let i = 0; i < x.length; i++) {
      // Box-Muller normal deviate for isotropic unit vector.
      const u1 = Math.max(1e-15, rng());
      const u2 = rng();
      dir[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    const dNorm = norm2(dir);
    for (let i = 0; i < x.length; i++) dir[i] /= dNorm;
    const xStep = x.map((xi, i) => xi + step * dir[i]);
    const numericDir = (func(xStep) - f0) / step;
    const analyticDir = dot(analytic, dir);
    return Math.abs(analyticDir - numericDir);
  }

  const diff = new Array<number>(x.length);
  const work = x.slice();
  for (let i = 0; i < x.length; i++) {
    work[i] = x[i] + step;
    const fPlus = func(work);
    work[i] = x[i];
    const approx = (fPlus - f0) / step;
    diff[i] = analytic[i] - approx;
  }
  return norm2(diff);
}

/** Options for {@link checkGradients}. */
export interface CheckGradientsOptions {
  /** Finite-difference scheme (`'central'` default, matching MATLAB R2026b, or `'forward'`). */
  finiteDifferenceType?: 'central' | 'forward';
  /** Finite-difference step size (defaults to `cbrt(eps)` for central, `sqrt(eps)` for forward). */
  stepSize?: number;
  /** Maximum acceptable relative error for `valid` (default `1e-6`). */
  tolerance?: number;
}

/** Result of {@link checkGradients}, matching MATLAB `checkGradients`. */
export interface CheckGradientsResult {
  /** True when `maxRelDiff <= tolerance`. */
  valid: boolean;
  /** Maximum relative error across all entries. */
  maxRelDiff: number;
  /** Maximum absolute error across all entries. */
  maxAbsDiff: number;
  /** Analytic gradient (or Jacobian for vector-valued `f`). */
  analyticGrad: number[] | number[][];
  /** Finite-difference gradient (or Jacobian). */
  finiteDiffGrad: number[] | number[][];
  /** Elementwise relative errors. */
  relativeErrors: number[] | number[][];
}

const CHECK_GRADIENTS_ALLOWED = new Set(['finiteDifferenceType', 'stepSize', 'tolerance']);

/**
 * Compare user-supplied analytic gradients (or Jacobians) against finite-difference
 * derivatives at `x0`, matching MATLAB `checkGradients`.
 *
 * @param f - Scalar objective `f(x) => number` or vector map `f(x) => number[]`.
 * @param grad - Analytic gradient `(x) => number[]` or Jacobian `(x) => number[][]`.
 * @param x0 - Evaluation point.
 * @param opts - Scheme (`'central' | 'forward'`), `stepSize`, and `tolerance`.
 * @returns Structured comparison `{ valid, maxRelDiff, maxAbsDiff, analyticGrad, finiteDiffGrad, relativeErrors }`.
 */
export function checkGradients(
  f: (x: number[]) => number | number[],
  grad: (x: number[]) => number[] | number[][],
  x0: readonly number[],
  opts: CheckGradientsOptions = {}
): CheckGradientsResult {
  assertOptCallable('checkGradients', f, 'f');
  assertOptCallable('checkGradients', grad, 'grad');
  const x = assertOptFiniteVector('checkGradients', x0, 'x0');
  assertKnownOptions('checkGradients', opts, CHECK_GRADIENTS_ALLOWED);

  const scheme = opts.finiteDifferenceType ?? 'central';
  if (scheme !== 'central' && scheme !== 'forward') {
    throw new TypeError(`checkGradients: finiteDifferenceType must be 'central' or 'forward'`);
  }
  const tol = opts.tolerance ?? 1e-6;
  const defaultStep = scheme === 'central' ? CBRT_EPS : SQRT_EPS;
  const hOverride = opts.stepSize;
  if (hOverride !== undefined && (!(hOverride > 0) || !Number.isFinite(hOverride))) {
    throw new RangeError('checkGradients: stepSize must be a positive finite number');
  }

  const f0 = f(x.slice());
  const n = x.length;

  if (typeof f0 === 'number') {
    const analytic = assertOptFiniteVector('checkGradients', grad(x.slice()), 'grad(x0)');
    if (analytic.length !== n) {
      throw new RangeError(
        `checkGradients: grad(x0) length (${analytic.length}) must match x0 length (${n})`
      );
    }
    const fd = new Array<number>(n);
    const relErr = new Array<number>(n);
    let maxRelDiff = 0;
    let maxAbsDiff = 0;
    const work = x.slice();
    for (let i = 0; i < n; i++) {
      const h = hOverride ?? Math.max(1, Math.abs(x[i])) * defaultStep;
      work[i] = x[i] + h;
      const fp = f(work) as number;
      if (scheme === 'central') {
        work[i] = x[i] - h;
        const fm = f(work) as number;
        fd[i] = (fp - fm) / (2 * h);
      } else {
        fd[i] = (fp - f0) / h;
      }
      work[i] = x[i];
      const absErr = Math.abs(analytic[i] - fd[i]);
      const denom = Math.max(1, Math.abs(analytic[i]), Math.abs(fd[i]));
      const rel = absErr / denom;
      relErr[i] = rel;
      if (absErr > maxAbsDiff) maxAbsDiff = absErr;
      if (rel > maxRelDiff) maxRelDiff = rel;
    }
    return {
      valid: maxRelDiff <= tol,
      maxRelDiff,
      maxAbsDiff,
      analyticGrad: analytic,
      finiteDiffGrad: fd,
      relativeErrors: relErr,
    };
  }

  if (!Array.isArray(f0)) {
    throw new TypeError('checkGradients: f(x0) must return a number or number[]');
  }
  const m = f0.length;
  const analyticRaw = grad(x.slice());
  if (!Array.isArray(analyticRaw) || analyticRaw.length !== m || !Array.isArray(analyticRaw[0])) {
    throw new RangeError(`checkGradients: Jacobian must be a ${m} x ${n} matrix`);
  }
  const analyticJ = (analyticRaw as number[][]).map((row) => row.slice());
  const fdJ: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const relJ: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));

  let maxRelDiff = 0;
  let maxAbsDiff = 0;
  const work = x.slice();
  for (let j = 0; j < n; j++) {
    const h = hOverride ?? Math.max(1, Math.abs(x[j])) * defaultStep;
    work[j] = x[j] + h;
    const fp = f(work) as number[];
    const fm = scheme === 'central' ? ((work[j] = x[j] - h), f(work) as number[]) : f0;
    work[j] = x[j];
    const denomH = scheme === 'central' ? 2 * h : h;
    for (let i = 0; i < m; i++) {
      const v = (fp[i] - fm[i]) / denomH;
      fdJ[i][j] = v;
      const absErr = Math.abs(analyticJ[i][j] - v);
      const scale = Math.max(1, Math.abs(analyticJ[i][j]), Math.abs(v));
      const rel = absErr / scale;
      relJ[i][j] = rel;
      if (absErr > maxAbsDiff) maxAbsDiff = absErr;
      if (rel > maxRelDiff) maxRelDiff = rel;
    }
  }

  return {
    valid: maxRelDiff <= tol,
    maxRelDiff,
    maxAbsDiff,
    analyticGrad: analyticJ,
    finiteDiffGrad: fdJ,
    relativeErrors: relJ,
  };
}
