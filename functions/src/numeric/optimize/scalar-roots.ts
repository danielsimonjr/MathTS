/**
 * Scalar root-finding and 1-D minimization suite:
 * - Bracketing solvers: `bisect`, `brenth`, `toms748`, `fzero`
 * - Unified dispatcher: `rootScalar` returning `RootResults`
 * - 1-D minimization: `golden`, `fminbnd`
 * - Elementwise vectorized solvers: `bracketMinimum`, `bracketRoot`, `findMinimum`, `findRootElementwise`
 * - Polynomial Laguerre roots: `laguerreRoots` / `LaGuerre`
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { bracket } from './line-search.js';
import { RootResults } from './results.js';
import {
  CBRT_EPS,
  MACHINE_EPS,
  assertOptCallable,
  assertOptFiniteScalar,
  assertKnownOptions,
  convergenceError,
} from './validation.js';

/** Default absolute tolerance matching SciPy `scipy.optimize.zeros._xtol`. */
const DEFAULT_XTOL = 2e-12;
/** Default relative tolerance matching SciPy `scipy.optimize.zeros._rtol`. */
const DEFAULT_RTOL = 4 * MACHINE_EPS;
/** Golden section step ratio `(3 - sqrt(5)) / 2`. */
const GOLD_CONJ = (3 - Math.sqrt(5)) / 2;
/** Golden section ratio `(sqrt(5) - 1) / 2`. */
const GOLD_RATIO = (Math.sqrt(5) - 1) / 2;

/** Common options for bracketing scalar root finders (`bisect`, `brenth`, `toms748`). */
export interface BracketRootFinderOptions {
  /** Absolute tolerance on the root (default `2e-12`). */
  xtol?: number;
  /** Relative tolerance on the root (default `4 * Number.EPSILON`). */
  rtol?: number;
  /** Maximum number of iterations (default `100`). */
  maxiter?: number;
  /** When `true`, return `{ root, results: RootResults }` instead of a bare number. */
  fullOutput?: boolean;
}

/** Options specific to {@link toms748}. */
export interface Toms748Options extends BracketRootFinderOptions {
  /** Number of inverse-interpolation steps per iteration (`1` or `2`, default `2`). */
  k?: 1 | 2;
}

const BRACKET_ROOT_ALLOWED = new Set(['xtol', 'rtol', 'maxiter', 'fullOutput']);
const TOMS748_ALLOWED = new Set(['xtol', 'rtol', 'maxiter', 'fullOutput', 'k']);

function validateBracketEndpoints(
  name: string,
  f: (x: number) => number,
  a: number,
  b: number
): { a: number; b: number; fa: number; fb: number } {
  assertOptCallable(name, f, 'f');
  assertOptFiniteScalar(name, a, 'a');
  assertOptFiniteScalar(name, b, 'b');
  const fa = f(a);
  const fb = f(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    throw new RangeError(`${name}: f(a) and f(b) must be finite numbers`);
  }
  if (fa !== 0 && fb !== 0 && Math.sign(fa) === Math.sign(fb)) {
    throw new RangeError(`${name}: f(a) and f(b) must have opposite signs`);
  }
  return { a, b, fa, fb };
}

/** Internal bisect returning `RootResults`. */
function bisectCore(
  f: (x: number) => number,
  aIn: number,
  bIn: number,
  xtol = DEFAULT_XTOL,
  rtol = DEFAULT_RTOL,
  maxiter = 100
): RootResults {
  let { a, b, fa, fb } = validateBracketEndpoints('bisect', f, aIn, bIn);
  let fcalls = 2;
  if (fa === 0)
    return new RootResults({
      root: a,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'bisect',
    });
  if (fb === 0)
    return new RootResults({
      root: b,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'bisect',
    });
  if (a > b) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  let dm = b - a;
  let iter = 0;
  for (; iter < maxiter; iter++) {
    dm *= 0.5;
    const xm = a + dm;
    const fm = f(xm);
    fcalls++;
    if (fm * fa >= 0) {
      a = xm;
      fa = fm;
    } else {
      b = xm;
      fb = fm;
    }
    if (fm === 0 || Math.abs(dm) < xtol + rtol * Math.abs(xm)) {
      return new RootResults({
        root: xm,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'bisect',
      });
    }
  }
  return new RootResults({
    root: 0.5 * (a + b),
    iterations: maxiter,
    functionCalls: fcalls,
    converged: false,
    flag: 'convergence error',
    method: 'bisect',
  });
}

/**
 * Find a root of `f(x) = 0` on bracket `[a, b]` using pure bisection,
 * matching `scipy.optimize.bisect`.
 *
 * @param f - Continuous scalar function with `f(a) * f(b) <= 0`.
 * @param a - Left bracket endpoint.
 * @param b - Right bracket endpoint.
 * @param opts - Tolerance and iteration options.
 * @returns Approximate root (or `{ root, results }` when `fullOutput: true`).
 */
export function bisect(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: BracketRootFinderOptions & { fullOutput?: false }
): number;
export function bisect(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: BracketRootFinderOptions & { fullOutput: true }
): { root: number; results: RootResults };
export function bisect(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: BracketRootFinderOptions = {}
): number | { root: number; results: RootResults } {
  assertKnownOptions('bisect', opts, BRACKET_ROOT_ALLOWED);
  const res = bisectCore(
    f,
    a,
    b,
    opts.xtol ?? DEFAULT_XTOL,
    opts.rtol ?? DEFAULT_RTOL,
    opts.maxiter ?? 100
  );
  if (!res.converged && !opts.fullOutput) {
    throw convergenceError(
      'bisect',
      `bisect: failed to converge within ${res.iterations} iterations`
    );
  }
  return opts.fullOutput ? { root: res.root, results: res } : res.root;
}

/** Internal Brent (brentq) returning `RootResults`. */
function brentqCore(
  f: (x: number) => number,
  aIn: number,
  bIn: number,
  xtol = DEFAULT_XTOL,
  rtol = DEFAULT_RTOL,
  maxiter = 100
): RootResults {
  const { a, b, fa, fb } = validateBracketEndpoints('brentq', f, aIn, bIn);
  let fcalls = 2;
  if (fa === 0)
    return new RootResults({
      root: a,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'brentq',
    });
  if (fb === 0)
    return new RootResults({
      root: b,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'brentq',
    });

  let xpre = a;
  let xcur = b;
  let fpre = fa;
  let fcur = fb;
  let xblk = 0;
  let fblk = 0;
  let spre = 0;
  let scur = 0;

  for (let iter = 0; iter < maxiter; iter++) {
    if (fpre !== 0 && fcur !== 0 && Math.sign(fpre) !== Math.sign(fcur)) {
      xblk = xpre;
      fblk = fpre;
      spre = scur = xcur - xpre;
    }
    if (Math.abs(fblk) < Math.abs(fcur)) {
      xpre = xcur;
      xcur = xblk;
      xblk = xpre;
      fpre = fcur;
      fcur = fblk;
      fblk = fpre;
    }

    const delta = (xtol + rtol * Math.abs(xcur)) / 2;
    const sbis = (xblk - xcur) / 2;
    if (fcur === 0 || Math.abs(sbis) < delta) {
      return new RootResults({
        root: xcur,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'brentq',
      });
    }

    if (Math.abs(spre) > delta && Math.abs(fcur) < Math.abs(fpre)) {
      let stry: number;
      if (xpre === xblk) {
        stry = (-fcur * (xcur - xpre)) / (fcur - fpre);
      } else {
        const dpre = (fpre - fcur) / (xpre - xcur);
        const dblk = (fblk - fcur) / (xblk - xcur);
        stry = (-fcur * (fblk * dblk - fpre * dpre)) / (dblk * dpre * (fblk - fpre));
      }
      if (2 * Math.abs(stry) < Math.min(Math.abs(spre), 3 * Math.abs(sbis) - delta)) {
        spre = scur;
        scur = stry;
      } else {
        spre = sbis;
        scur = sbis;
      }
    } else {
      spre = sbis;
      scur = sbis;
    }

    xpre = xcur;
    fpre = fcur;
    if (Math.abs(scur) > delta) {
      xcur += scur;
    } else {
      xcur += sbis > 0 ? delta : -delta;
    }
    fcur = f(xcur);
    fcalls++;
  }

  return new RootResults({
    root: xcur,
    iterations: maxiter,
    functionCalls: fcalls,
    converged: false,
    flag: 'convergence error',
    method: 'brentq',
  });
}

/** Internal hyperbolic Brent (`brenth`) returning `RootResults`, matching SciPy `Zeros/brenth.c`. */
function brenthCore(
  f: (x: number) => number,
  aIn: number,
  bIn: number,
  xtol = DEFAULT_XTOL,
  rtol = DEFAULT_RTOL,
  maxiter = 100
): RootResults {
  const { a, b, fa, fb } = validateBracketEndpoints('brenth', f, aIn, bIn);
  let fcalls = 2;
  if (fa === 0)
    return new RootResults({
      root: a,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'brenth',
    });
  if (fb === 0)
    return new RootResults({
      root: b,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'brenth',
    });

  let xpre = a;
  let xcur = b;
  let fpre = fa;
  let fcur = fb;
  let xblk = 0;
  let fblk = 0;
  let spre = 0;
  let scur = 0;

  for (let iter = 0; iter < maxiter; iter++) {
    if (fpre !== 0 && fcur !== 0 && Math.sign(fpre) !== Math.sign(fcur)) {
      xblk = xpre;
      fblk = fpre;
      spre = scur = xcur - xpre;
    }
    if (Math.abs(fblk) < Math.abs(fcur)) {
      xpre = xcur;
      xcur = xblk;
      xblk = xpre;
      fpre = fcur;
      fcur = fblk;
      fblk = fpre;
    }

    const delta = (xtol + rtol * Math.abs(xcur)) / 2;
    const sbis = (xblk - xcur) / 2;
    if (fcur === 0 || Math.abs(sbis) < delta) {
      return new RootResults({
        root: xcur,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'brenth',
      });
    }

    if (Math.abs(spre) > delta && Math.abs(fcur) < Math.abs(fpre)) {
      let stry: number;
      if (xpre === xblk) {
        stry = (-fcur * (xcur - xpre)) / (fcur - fpre);
      } else {
        const dpre = (fpre - fcur) / (xpre - xcur);
        const dblk = (fblk - fcur) / (xblk - xcur);
        stry = (-fcur * (fblk - fpre)) / (fblk * dpre - fpre * dblk);
      }
      if (2 * Math.abs(stry) < Math.min(Math.abs(spre), 3 * Math.abs(sbis) - delta)) {
        spre = scur;
        scur = stry;
      } else {
        spre = sbis;
        scur = sbis;
      }
    } else {
      spre = sbis;
      scur = sbis;
    }

    xpre = xcur;
    fpre = fcur;
    if (Math.abs(scur) > delta) {
      xcur += scur;
    } else {
      xcur += sbis > 0 ? delta : -delta;
    }
    fcur = f(xcur);
    fcalls++;
  }

  return new RootResults({
    root: xcur,
    iterations: maxiter,
    functionCalls: fcalls,
    converged: false,
    flag: 'convergence error',
    method: 'brenth',
  });
}

/**
 * Find a root of `f(x) = 0` on `[a, b]` using Brent's method with hyperbolic extrapolation,
 * matching `scipy.optimize.brenth`.
 *
 * @param f - Continuous scalar function with `f(a) * f(b) <= 0`.
 * @param a - Left bracket endpoint.
 * @param b - Right bracket endpoint.
 * @param opts - Tolerance and iteration options.
 * @returns Approximate root (or `{ root, results }` when `fullOutput: true`).
 */
export function brenth(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: BracketRootFinderOptions & { fullOutput?: false }
): number;
export function brenth(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: BracketRootFinderOptions & { fullOutput: true }
): { root: number; results: RootResults };
export function brenth(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: BracketRootFinderOptions = {}
): number | { root: number; results: RootResults } {
  assertKnownOptions('brenth', opts, BRACKET_ROOT_ALLOWED);
  const res = brenthCore(
    f,
    a,
    b,
    opts.xtol ?? DEFAULT_XTOL,
    opts.rtol ?? DEFAULT_RTOL,
    opts.maxiter ?? 100
  );
  if (!res.converged && !opts.fullOutput) {
    throw convergenceError(
      'brenth',
      `brenth: failed to converge within ${res.iterations} iterations`
    );
  }
  return opts.fullOutput ? { root: res.root, results: res } : res.root;
}

/** Newton-quadratic interpolation step used by TOMS Algorithm 748. */
function newtonQuadratic(
  a: number,
  b: number,
  d: number,
  fa: number,
  fb: number,
  fd: number,
  steps: number
): number {
  const B = (fb - fa) / (b - a);
  const A = ((fd - fb) / (d - b) - B) / (d - a);
  if (A === 0 || !Number.isFinite(A)) {
    return a - fa / B;
  }
  let c = A * fa > 0 ? a : b;
  for (let i = 0; i < steps; i++) {
    const pc = fa + (B + A * (c - b)) * (c - a);
    const pdc = B + A * (2 * c - a - b);
    if (pdc === 0 || !Number.isFinite(pdc)) return a - fa / B;
    c -= pc / pdc;
  }
  return c;
}

/** Inverse cubic interpolation through four distinct points `(a, fa), (b, fb), (d, fd), (e, fe)`. */
function inverseCubic(
  a: number,
  b: number,
  d: number,
  e: number,
  fa: number,
  fb: number,
  fd: number,
  fe: number
): number {
  const q11 = ((d - e) * fd) / (fe - fd);
  const q21 = ((b - d) * fb) / (fd - fb);
  const q31 = ((a - b) * fa) / (fb - fa);
  const d21 = ((b - d) * fd) / (fd - fb);
  const d31 = ((a - b) * fb) / (fb - fa);
  const q22 = ((d21 - q11) * fb) / (fe - fb);
  const q32 = ((d31 - q21) * fa) / (fd - fa);
  const d32 = ((d31 - q21) * fd) / (fd - fa);
  const q33 = ((d32 - q22) * fa) / (fe - fa);
  return a + q31 + q32 + q33;
}

/** Internal Alefeld-Potra-Shi Algorithm 748 returning `RootResults`. */
function toms748Core(
  f: (x: number) => number,
  aIn: number,
  bIn: number,
  xtol = DEFAULT_XTOL,
  rtol = DEFAULT_RTOL,
  maxiter = 100,
  k: 1 | 2 = 2
): RootResults {
  let { a, b, fa, fb } = validateBracketEndpoints('toms748', f, aIn, bIn);
  let fcalls = 2;
  if (fa === 0)
    return new RootResults({
      root: a,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'toms748',
    });
  if (fb === 0)
    return new RootResults({
      root: b,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'toms748',
    });
  if (a > b) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  const getTol = (lo: number, hi: number): number =>
    xtol + rtol * Math.max(Math.abs(lo), Math.abs(hi));

  const bracketUpdate = (c: number, fc: number): { d: number; fd: number; exact: boolean } => {
    if (fc === 0) return { d: c, fd: 0, exact: true };
    if (Math.sign(fa) !== Math.sign(fc)) {
      const oldB = b;
      const oldFb = fb;
      b = c;
      fb = fc;
      return { d: oldB, fd: oldFb, exact: false };
    }
    const oldA = a;
    const oldFa = fa;
    a = c;
    fa = fc;
    return { d: oldA, fd: oldFa, exact: false };
  };

  const clampInterior = (c: number): number => {
    const tol = 2 * getTol(a, b);
    if (b - a <= 2 * tol) return 0.5 * (a + b);
    if (!Number.isFinite(c) || c <= a + tol || c >= b - tol) {
      return a + 0.5 * (b - a);
    }
    return c;
  };

  // Initial secant step to obtain d.
  let c = clampInterior(a - (fa * (b - a)) / (fb - fa));
  let fc = f(c);
  fcalls++;
  const first = bracketUpdate(c, fc);
  if (first.exact) {
    return new RootResults({
      root: c,
      iterations: 1,
      functionCalls: fcalls,
      converged: true,
      method: 'toms748',
    });
  }
  let d = first.d;
  let fd = first.fd;
  let e = d;
  let fe = fd;

  const mu = 0.5;
  for (let iter = 1; iter <= maxiter; iter++) {
    const tol = getTol(a, b);
    if (b - a <= tol) {
      const root = Math.abs(fa) <= Math.abs(fb) ? a : b;
      return new RootResults({
        root,
        iterations: iter,
        functionCalls: fcalls,
        converged: true,
        method: 'toms748',
      });
    }
    const abWidth = b - a;
    const allDistinctF =
      iter > 1 && fa !== fb && fa !== fd && fa !== fe && fb !== fd && fb !== fe && fd !== fe;

    // Step 1: Inverse cubic if 4 distinct function values, else Newton quadratic.
    let cTry = allDistinctF
      ? inverseCubic(a, b, d, e, fa, fb, fd, fe)
      : newtonQuadratic(a, b, d, fa, fb, fd, 2);
    if (!Number.isFinite(cTry) || cTry <= a || cTry >= b) {
      cTry = newtonQuadratic(a, b, d, fa, fb, fd, 2);
    }
    c = clampInterior(cTry);
    fc = f(c);
    fcalls++;
    const u1 = bracketUpdate(c, fc);
    if (u1.exact) {
      return new RootResults({
        root: c,
        iterations: iter,
        functionCalls: fcalls,
        converged: true,
        method: 'toms748',
      });
    }
    e = d;
    fe = fd;
    d = u1.d;
    fd = u1.fd;

    if (k === 2 && b - a > getTol(a, b)) {
      const distinct2 = fa !== fb && fa !== fd && fa !== fe && fb !== fd && fb !== fe && fd !== fe;
      let c2 = distinct2
        ? inverseCubic(a, b, d, e, fa, fb, fd, fe)
        : newtonQuadratic(a, b, d, fa, fb, fd, 3);
      if (!Number.isFinite(c2) || c2 <= a || c2 >= b) {
        c2 = newtonQuadratic(a, b, d, fa, fb, fd, 3);
      }
      c = clampInterior(c2);
      fc = f(c);
      fcalls++;
      const u2 = bracketUpdate(c, fc);
      if (u2.exact) {
        return new RootResults({
          root: c,
          iterations: iter,
          functionCalls: fcalls,
          converged: true,
          method: 'toms748',
        });
      }
      e = d;
      fe = fd;
      d = u2.d;
      fd = u2.fd;
    }

    // Double-length secant step
    if (b - a > getTol(a, b)) {
      const uPt = Math.abs(fa) < Math.abs(fb) ? a : b;
      const fu = Math.abs(fa) < Math.abs(fb) ? fa : fb;
      const sec = uPt - (2 * fu * (b - a)) / (fb - fa);
      const cSec = Math.abs(sec - uPt) > 0.5 * (b - a) ? 0.5 * (a + b) : clampInterior(sec);
      const fSec = f(cSec);
      fcalls++;
      const u3 = bracketUpdate(cSec, fSec);
      if (u3.exact) {
        return new RootResults({
          root: cSec,
          iterations: iter,
          functionCalls: fcalls,
          converged: true,
          method: 'toms748',
        });
      }
      e = d;
      fe = fd;
      d = u3.d;
      fd = u3.fd;
    }

    // Bisection safeguard if interval did not shrink by factor mu
    if (b - a > mu * abWidth && b - a > getTol(a, b)) {
      const mid = 0.5 * (a + b);
      const fMid = f(mid);
      fcalls++;
      const u4 = bracketUpdate(mid, fMid);
      if (u4.exact) {
        return new RootResults({
          root: mid,
          iterations: iter,
          functionCalls: fcalls,
          converged: true,
          method: 'toms748',
        });
      }
      e = d;
      fe = fd;
      d = u4.d;
      fd = u4.fd;
    }
  }

  const root = Math.abs(fa) <= Math.abs(fb) ? a : b;
  return new RootResults({
    root,
    iterations: maxiter,
    functionCalls: fcalls,
    converged: b - a <= getTol(a, b),
    flag: b - a <= getTol(a, b) ? 'converged' : 'convergence error',
    method: 'toms748',
  });
}

/**
 * Find a root of `f(x) = 0` on `[a, b]` using Alefeld, Potra & Shi's Algorithm 748,
 * matching `scipy.optimize.toms748`.
 *
 * @param f - Continuous scalar function with `f(a) * f(b) <= 0`.
 * @param a - Left bracket endpoint.
 * @param b - Right bracket endpoint.
 * @param opts - Tolerance, iteration, and `k` (`1 | 2`) options.
 * @returns Approximate root (or `{ root, results }` when `fullOutput: true`).
 */
export function toms748(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: Toms748Options & { fullOutput?: false }
): number;
export function toms748(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: Toms748Options & { fullOutput: true }
): { root: number; results: RootResults };
export function toms748(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: Toms748Options = {}
): number | { root: number; results: RootResults } {
  assertKnownOptions('toms748', opts, TOMS748_ALLOWED);
  const k = opts.k ?? 2;
  if (k !== 1 && k !== 2) {
    throw new RangeError('toms748: k must be 1 or 2');
  }
  const res = toms748Core(
    f,
    a,
    b,
    opts.xtol ?? DEFAULT_XTOL,
    opts.rtol ?? DEFAULT_RTOL,
    opts.maxiter ?? 100,
    k
  );
  if (!res.converged && !opts.fullOutput) {
    throw convergenceError(
      'toms748',
      `toms748: failed to converge within ${res.iterations} iterations`
    );
  }
  return opts.fullOutput ? { root: res.root, results: res } : res.root;
}

/** Internal Ridder method returning `RootResults`. */
function ridderCore(
  f: (x: number) => number,
  aIn: number,
  bIn: number,
  xtol = DEFAULT_XTOL,
  rtol = DEFAULT_RTOL,
  maxiter = 100
): RootResults {
  let { a, b, fa, fb } = validateBracketEndpoints('ridder', f, aIn, bIn);
  let fcalls = 2;
  if (fa === 0)
    return new RootResults({
      root: a,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'ridder',
    });
  if (fb === 0)
    return new RootResults({
      root: b,
      iterations: 0,
      functionCalls: fcalls,
      converged: true,
      method: 'ridder',
    });

  let ans = NaN;
  for (let iter = 0; iter < maxiter; iter++) {
    const xm = 0.5 * (a + b);
    const fm = f(xm);
    fcalls++;
    const s = Math.sqrt(fm * fm - fa * fb);
    if (s === 0) {
      return new RootResults({
        root: xm,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'ridder',
      });
    }
    const xnew = xm + ((xm - a) * (Math.sign(fa - fb) * fm)) / s;
    if (iter > 0 && Math.abs(xnew - ans) <= xtol + rtol * Math.abs(xnew)) {
      return new RootResults({
        root: xnew,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'ridder',
      });
    }
    ans = xnew;
    const fnew = f(ans);
    fcalls++;
    if (fnew === 0) {
      return new RootResults({
        root: ans,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'ridder',
      });
    }
    if (Math.sign(fm) !== Math.sign(fnew)) {
      a = xm;
      fa = fm;
      b = ans;
      fb = fnew;
    } else if (Math.sign(fa) !== Math.sign(fnew)) {
      b = ans;
      fb = fnew;
    } else {
      a = ans;
      fa = fnew;
    }
    if (Math.abs(b - a) <= xtol + rtol * Math.max(Math.abs(a), Math.abs(b))) {
      return new RootResults({
        root: ans,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method: 'ridder',
      });
    }
  }
  return new RootResults({
    root: ans,
    iterations: maxiter,
    functionCalls: fcalls,
    converged: false,
    flag: 'convergence error',
    method: 'ridder',
  });
}

/** Internal open root finders returning `RootResults` for `rootScalar`. */
function openScalarCore(
  method: 'newton' | 'secant' | 'halley',
  f: (x: number) => number,
  x0: number,
  x1In: number | undefined,
  fprime: ((x: number) => number) | undefined,
  fprime2: ((x: number) => number) | undefined,
  xtol: number,
  rtol: number,
  maxiter: number
): RootResults {
  assertOptFiniteScalar('rootScalar', x0, 'x0');
  let fcalls = 0;
  const evalF = (x: number): number => {
    fcalls++;
    return f(x);
  };
  const numDeriv1 = (x: number): number => {
    const h = Math.max(1, Math.abs(x)) * CBRT_EPS;
    return (evalF(x + h) - evalF(x - h)) / (2 * h);
  };
  const numDeriv2 = (x: number): number => {
    const h = Math.max(1, Math.abs(x)) * CBRT_EPS;
    return (evalF(x + h) - 2 * evalF(x) + evalF(x - h)) / (h * h);
  };

  if (method === 'secant') {
    let p0 = x0;
    let p1 =
      x1In !== undefined
        ? assertOptFiniteScalar('rootScalar', x1In, 'x1')
        : x0 * (1 + 1e-4) + (x0 >= 0 ? 1e-4 : -1e-4);
    let q0 = evalF(p0);
    let q1 = evalF(p1);
    if (Math.abs(q1) < Math.abs(q0)) {
      [p0, p1] = [p1, p0];
      [q0, q1] = [q1, q0];
    }
    for (let iter = 0; iter < maxiter; iter++) {
      if (q1 === 0) {
        return new RootResults({
          root: p1,
          iterations: iter + 1,
          functionCalls: fcalls,
          converged: true,
          method,
        });
      }
      const denom = q1 - q0;
      if (denom === 0) {
        return new RootResults({
          root: p1,
          iterations: iter,
          functionCalls: fcalls,
          converged: Math.abs(q1) <= xtol,
          flag: Math.abs(q1) <= xtol ? 'converged' : 'zero denominator',
          method,
        });
      }
      const p = p1 - (q1 * (p1 - p0)) / denom;
      if (!Number.isFinite(p)) {
        return new RootResults({
          root: p1,
          iterations: iter + 1,
          functionCalls: fcalls,
          converged: false,
          flag: 'non-finite iterate',
          method,
        });
      }
      if (Math.abs(p - p1) <= xtol + rtol * Math.abs(p)) {
        return new RootResults({
          root: p,
          iterations: iter + 1,
          functionCalls: fcalls,
          converged: true,
          method,
        });
      }
      p0 = p1;
      q0 = q1;
      p1 = p;
      q1 = evalF(p1);
    }
    return new RootResults({
      root: p1,
      iterations: maxiter,
      functionCalls: fcalls,
      converged: false,
      flag: 'convergence error',
      method,
    });
  }

  let x = x0;
  for (let iter = 0; iter < maxiter; iter++) {
    const fx = evalF(x);
    if (fx === 0) {
      return new RootResults({
        root: x,
        iterations: iter,
        functionCalls: fcalls,
        converged: true,
        method,
      });
    }
    const dfx = fprime ? fprime(x) : numDeriv1(x);
    let step: number;
    if (method === 'newton') {
      if (Math.abs(dfx) < 1e-300) {
        return new RootResults({
          root: x,
          iterations: iter,
          functionCalls: fcalls,
          converged: false,
          flag: 'zero derivative',
          method,
        });
      }
      step = fx / dfx;
    } else {
      const d2fx = fprime2 ? fprime2(x) : numDeriv2(x);
      const denom = 2 * dfx * dfx - fx * d2fx;
      if (Math.abs(denom) < 1e-300) {
        return new RootResults({
          root: x,
          iterations: iter,
          functionCalls: fcalls,
          converged: false,
          flag: 'zero denominator',
          method,
        });
      }
      step = (2 * fx * dfx) / denom;
    }
    const xNext = x - step;
    if (!Number.isFinite(xNext)) {
      return new RootResults({
        root: x,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: false,
        flag: 'non-finite iterate',
        method,
      });
    }
    if (Math.abs(step) <= xtol + rtol * Math.abs(xNext)) {
      return new RootResults({
        root: xNext,
        iterations: iter + 1,
        functionCalls: fcalls,
        converged: true,
        method,
      });
    }
    x = xNext;
  }
  return new RootResults({
    root: x,
    iterations: maxiter,
    functionCalls: fcalls,
    converged: false,
    flag: 'convergence error',
    method,
  });
}

/** Supported methods for {@link rootScalar}. */
export type RootScalarMethod =
  'brentq' | 'brenth' | 'bisect' | 'ridder' | 'toms748' | 'secant' | 'newton' | 'halley';

/** Options for {@link rootScalar}, matching `scipy.optimize.root_scalar`. */
export interface RootScalarOptions {
  /** Scalar root-finding method (auto-selected from provided arguments if omitted). */
  method?: RootScalarMethod;
  /** Sign-change bracket `[a, b]` for bracketing methods (`brentq`, `brenth`, `bisect`, `ridder`, `toms748`). */
  bracket?: readonly [number, number];
  /** Initial guess for open methods (`newton`, `secant`, `halley`). */
  x0?: number;
  /** Second initial guess for `secant`. */
  x1?: number;
  /** Analytic first derivative `f'(x)` (for `newton` / `halley`). */
  fprime?: (x: number) => number;
  /** Analytic second derivative `f''(x)` (for `halley`). */
  fprime2?: (x: number) => number;
  /** Absolute tolerance (default `2e-12`). */
  xtol?: number;
  /** Relative tolerance (default `4 * Number.EPSILON`). */
  rtol?: number;
  /** Maximum iterations (default `100`). */
  maxiter?: number;
}

const ROOT_SCALAR_ALLOWED = new Set([
  'method',
  'bracket',
  'x0',
  'x1',
  'fprime',
  'fprime2',
  'xtol',
  'rtol',
  'maxiter',
]);

/**
 * Find a root of a scalar function using the selected method, returning a
 * {@link RootResults} object, matching `scipy.optimize.root_scalar`.
 *
 * When `method` is omitted, selects `'brentq'` if `bracket` is given, `'halley'` if
 * both `fprime` and `fprime2` are given, `'newton'` if `fprime` is given, else `'secant'`.
 *
 * @param f - Scalar function `f(x)`.
 * @param opts - Method, bracket or initial guess, derivatives, and tolerances.
 * @returns A {@link RootResults} containing `root`, `iterations`, `functionCalls`, `converged`, `flag`, `method`.
 */
export function rootScalar(f: (x: number) => number, opts: RootScalarOptions = {}): RootResults {
  assertOptCallable('rootScalar', f, 'f');
  assertKnownOptions('rootScalar', opts, ROOT_SCALAR_ALLOWED);

  const xtol = opts.xtol ?? DEFAULT_XTOL;
  const rtol = opts.rtol ?? DEFAULT_RTOL;
  const maxiter = opts.maxiter ?? 100;

  let method = opts.method;
  if (!method) {
    if (opts.bracket !== undefined) method = 'brentq';
    else if (opts.fprime && opts.fprime2) method = 'halley';
    else if (opts.fprime) method = 'newton';
    else if (opts.x0 !== undefined) method = 'secant';
    else {
      throw new TypeError('rootScalar: supply either bracket [a, b] or initial guess x0');
    }
  }

  switch (method) {
    case 'brentq':
    case 'brenth':
    case 'bisect':
    case 'ridder':
    case 'toms748': {
      if (!opts.bracket || opts.bracket.length !== 2) {
        throw new TypeError(`rootScalar: method "${method}" requires a 2-element bracket [a, b]`);
      }
      const [a, b] = opts.bracket;
      if (method === 'brentq') return brentqCore(f, a, b, xtol, rtol, maxiter);
      if (method === 'brenth') return brenthCore(f, a, b, xtol, rtol, maxiter);
      if (method === 'bisect') return bisectCore(f, a, b, xtol, rtol, maxiter);
      if (method === 'ridder') return ridderCore(f, a, b, xtol, rtol, maxiter);
      return toms748Core(f, a, b, xtol, rtol, maxiter, 2);
    }
    case 'newton':
    case 'secant':
    case 'halley': {
      if (opts.x0 === undefined) {
        throw new TypeError(`rootScalar: method "${method}" requires initial guess x0`);
      }
      return openScalarCore(
        method,
        f,
        opts.x0,
        opts.x1,
        opts.fprime,
        opts.fprime2,
        xtol,
        rtol,
        maxiter
      );
    }
    default:
      throw new TypeError(`rootScalar: unknown method "${String(method)}"`);
  }
}

/** Options for {@link fzero}. */
export interface FzeroOptions {
  /** Absolute/relative tolerance on the root (default `1e-12`). */
  tol?: number;
  /** Maximum iterations for Brent refinement (default `100`). */
  maxIter?: number;
  /** When `true`, return `{ x, fval, exitflag, iterations, funcCount }` (MATLAB-style). */
  fullOutput?: boolean;
}

/** Detailed output from {@link fzero} when `fullOutput: true`. */
export interface FzeroResult {
  /** Estimated root. */
  x: number;
  /** Residual `f(x)` at the root. */
  fval: number;
  /** Exit flag: `1` converged, `-1` max iterations, `-3` NaN/Inf, `-6` no sign change found. */
  exitflag: number;
  /** Number of Brent iterations performed. */
  iterations: number;
  /** Total function evaluations (bracket search + Brent). */
  funcCount: number;
}

const FZERO_ALLOWED = new Set(['tol', 'maxIter', 'fullOutput']);

/**
 * Find a root of a continuous scalar function `f(x) = 0`, matching MATLAB `fzero`.
 *
 * - Given a 2-element bracket `[a, b]`, checks sign change and runs Brent's method.
 * - Given a scalar initial guess `x0`, expands outward symmetrically (`dx *= sqrt(2)`)
 *   until a sign change is bracketed, then refines with Brent's method.
 *
 * @param f - Scalar function `f(x)`.
 * @param x0 - Scalar starting guess or 2-element bracket `[a, b]`.
 * @param opts - Tolerance, maxIter, and `fullOutput`.
 * @returns Approximate root (or {@link FzeroResult} when `fullOutput: true`).
 */
export function fzero(
  f: (x: number) => number,
  x0: number | readonly [number, number],
  opts?: FzeroOptions & { fullOutput?: false }
): number;
export function fzero(
  f: (x: number) => number,
  x0: number | readonly [number, number],
  opts: FzeroOptions & { fullOutput: true }
): FzeroResult;
export function fzero(
  f: (x: number) => number,
  x0: number | readonly [number, number],
  opts: FzeroOptions = {}
): number | FzeroResult {
  assertOptCallable('fzero', f, 'f');
  assertKnownOptions('fzero', opts, FZERO_ALLOWED);
  const tol = opts.tol ?? 1e-12;
  const maxIter = opts.maxIter ?? 100;

  let a: number;
  let b: number;
  let searchCalls = 0;

  if (Array.isArray(x0)) {
    if (x0.length !== 2) {
      throw new TypeError('fzero: bracket x0 must have length 2');
    }
    a = assertOptFiniteScalar('fzero', x0[0], 'x0[0]');
    b = assertOptFiniteScalar('fzero', x0[1], 'x0[1]');
  } else {
    const start = assertOptFiniteScalar('fzero', x0, 'x0');
    const fx = f(start);
    searchCalls++;
    if (!Number.isFinite(fx)) {
      throw new RangeError('fzero: f(x0) is not finite');
    }
    if (fx === 0) {
      return opts.fullOutput
        ? { x: start, fval: 0, exitflag: 1, iterations: 0, funcCount: searchCalls }
        : start;
    }
    let dx = start !== 0 ? Math.abs(start) / 50 : 1 / 50;
    const sqrt2 = Math.SQRT2;
    let found = false;
    a = start;
    b = start;
    for (let step = 0; step < 500; step++) {
      const lo = start - dx;
      const hi = start + dx;
      const flo = f(lo);
      searchCalls++;
      if (Number.isFinite(flo) && (flo === 0 || Math.sign(flo) !== Math.sign(fx))) {
        a = lo;
        b = start;
        found = true;
        break;
      }
      const fhi = f(hi);
      searchCalls++;
      if (Number.isFinite(fhi) && (fhi === 0 || Math.sign(fhi) !== Math.sign(fx))) {
        a = start;
        b = hi;
        found = true;
        break;
      }
      dx *= sqrt2;
      if (!Number.isFinite(dx) || dx > 1e150) break;
    }
    if (!found) {
      if (opts.fullOutput) {
        return { x: NaN, fval: NaN, exitflag: -6, iterations: 0, funcCount: searchCalls };
      }
      throw convergenceError('fzero', 'fzero: could not bracket a sign change from initial guess');
    }
  }

  const res = brentqCore(f, a, b, tol, DEFAULT_RTOL, maxIter);
  if (!res.converged && !opts.fullOutput) {
    throw convergenceError('fzero', `fzero: failed to converge within ${maxIter} iterations`);
  }
  if (opts.fullOutput) {
    return {
      x: res.root,
      fval: f(res.root),
      exitflag: res.converged ? 1 : -1,
      iterations: res.iterations,
      funcCount: searchCalls + res.functionCalls + 1,
    };
  }
  return res.root;
}

/** Options for {@link golden}. */
export interface GoldenOptions {
  /** Initial bracket `(xa, xb)` or `(xa, xb, xc)` (automatically bracketed if omitted or 2-element). */
  brack?: readonly [number, number] | readonly [number, number, number];
  /** Relative convergence tolerance (default `sqrt(Number.EPSILON)`). */
  tol?: number;
  /** Maximum iterations (default `5000`). */
  maxiter?: number;
  /** When `true`, return `{ x, fval, funcCalls }` instead of bare `x`. */
  fullOutput?: boolean;
}

const GOLDEN_ALLOWED = new Set(['brack', 'tol', 'maxiter', 'fullOutput']);

/**
 * Minimize a 1-D function using pure golden-section search,
 * matching `scipy.optimize.golden`.
 *
 * @param f - Scalar objective function.
 * @param opts - Optional bracket, tolerance, maxiter, and `fullOutput`.
 * @returns Approximate minimizer `x` (or `{ x, fval, funcCalls }` when `fullOutput: true`).
 */
export function golden(
  f: (x: number) => number,
  opts?: GoldenOptions & { fullOutput?: false }
): number;
export function golden(
  f: (x: number) => number,
  opts: GoldenOptions & { fullOutput: true }
): { x: number; fval: number; funcCalls: number };
export function golden(
  f: (x: number) => number,
  opts: GoldenOptions = {}
): number | { x: number; fval: number; funcCalls: number } {
  assertOptCallable('golden', f, 'f');
  assertKnownOptions('golden', opts, GOLDEN_ALLOWED);

  const tol = opts.tol ?? Math.sqrt(MACHINE_EPS);
  const maxiter = opts.maxiter ?? 5000;

  let xa: number;
  let xb: number;
  let xc: number;
  let funcCalls = 0;

  if (!opts.brack) {
    const br = bracket(f, 0, 1);
    xa = br.xa;
    xb = br.xb;
    xc = br.xc;
    funcCalls = br.funcCalls;
  } else if (opts.brack.length === 2) {
    const [b0, b1] = opts.brack;
    assertOptFiniteScalar('golden', b0, 'brack[0]');
    assertOptFiniteScalar('golden', b1, 'brack[1]');
    const br = bracket(f, b0, b1);
    xa = br.xa;
    xb = br.xb;
    xc = br.xc;
    funcCalls = br.funcCalls;
  } else if (opts.brack.length === 3) {
    xa = assertOptFiniteScalar('golden', opts.brack[0], 'brack[0]');
    xb = assertOptFiniteScalar('golden', opts.brack[1], 'brack[1]');
    xc = assertOptFiniteScalar('golden', opts.brack[2], 'brack[2]');
  } else {
    throw new TypeError('golden: brack must have length 2 or 3');
  }

  let x0 = xa;
  let x3 = xc;
  let x1: number;
  let x2: number;
  if (Math.abs(xc - xb) > Math.abs(xb - xa)) {
    x1 = xb;
    x2 = xb + GOLD_CONJ * (xc - xb);
  } else {
    x2 = xb;
    x1 = xb - GOLD_CONJ * (xb - xa);
  }
  let f1 = f(x1);
  let f2 = f(x2);
  funcCalls += 2;

  for (let iter = 0; iter < maxiter; iter++) {
    if (Math.abs(x3 - x0) <= tol * (Math.abs(x1) + Math.abs(x2))) break;
    if (f2 < f1) {
      x0 = x1;
      x1 = x2;
      x2 = GOLD_RATIO * x2 + GOLD_CONJ * x3;
      f1 = f2;
      f2 = f(x2);
      funcCalls++;
    } else {
      x3 = x2;
      x2 = x1;
      x1 = GOLD_RATIO * x1 + GOLD_CONJ * x0;
      f2 = f1;
      f1 = f(x1);
      funcCalls++;
    }
  }

  const xBest = f1 < f2 ? x1 : x2;
  const fBest = f1 < f2 ? f1 : f2;
  return opts.fullOutput ? { x: xBest, fval: fBest, funcCalls } : xBest;
}

/**
 * Pure bounded golden-section search strictly inside `[a, b]` (helper for `minimizeScalar(method='golden')`).
 *
 * @param f - Scalar objective.
 * @param a - Lower endpoint.
 * @param b - Upper endpoint.
 * @param tol - Convergence tolerance.
 * @param maxIter - Maximum iterations.
 * @returns `{ x, fval }` inside `[a, b]`.
 */
export function goldenBounded(
  f: (x: number) => number,
  a: number,
  b: number,
  tol = 1e-8,
  maxIter = 500
): { x: number; fval: number } {
  let lo = Math.min(a, b);
  let hi = Math.max(a, b);
  let x1 = hi - GOLD_RATIO * (hi - lo);
  let x2 = lo + GOLD_RATIO * (hi - lo);
  let f1 = f(x1);
  let f2 = f(x2);
  for (let iter = 0; iter < maxIter; iter++) {
    if (Math.abs(hi - lo) <= tol * (Math.abs(x1) + Math.abs(x2)) + MACHINE_EPS) break;
    if (f1 < f2) {
      hi = x2;
      x2 = x1;
      f2 = f1;
      x1 = hi - GOLD_RATIO * (hi - lo);
      f1 = f(x1);
    } else {
      lo = x1;
      x1 = x2;
      f1 = f2;
      x2 = lo + GOLD_RATIO * (hi - lo);
      f2 = f(x2);
    }
  }
  return f1 <= f2 ? { x: x1, fval: f1 } : { x: x2, fval: f2 };
}

/** Options for {@link fminbnd}. */
export interface FminbndOptions {
  /** Convergence tolerance (default `1e-8`). */
  tol?: number;
  /** Maximum iterations (default `500`). */
  maxIter?: number;
  /** When `true`, return `{ x, fval, exitflag, iterations, funcCount }`. */
  fullOutput?: boolean;
}

const FMINBND_ALLOWED = new Set(['tol', 'maxIter', 'fullOutput']);

/**
 * Minimize a single-variable function on a fixed interval `[x1, x2]` using
 * bounded Brent's method, matching MATLAB `fminbnd`.
 *
 * @param f - Scalar objective function.
 * @param x1 - Lower bound.
 * @param x2 - Upper bound.
 * @param opts - Tolerance, maxIter, and `fullOutput`.
 * @returns Minimizer `x` (or detailed object when `fullOutput: true`).
 */
export function fminbnd(
  f: (x: number) => number,
  x1: number,
  x2: number,
  opts?: FminbndOptions & { fullOutput?: false }
): number;
export function fminbnd(
  f: (x: number) => number,
  x1: number,
  x2: number,
  opts: FminbndOptions & { fullOutput: true }
): { x: number; fval: number; exitflag: number; iterations: number; funcCount: number };
export function fminbnd(
  f: (x: number) => number,
  x1: number,
  x2: number,
  opts: FminbndOptions = {}
): number | { x: number; fval: number; exitflag: number; iterations: number; funcCount: number } {
  assertOptCallable('fminbnd', f, 'f');
  assertOptFiniteScalar('fminbnd', x1, 'x1');
  assertOptFiniteScalar('fminbnd', x2, 'x2');
  assertKnownOptions('fminbnd', opts, FMINBND_ALLOWED);

  const tol = opts.tol ?? 1e-8;
  const maxIter = opts.maxIter ?? 500;
  let a = Math.min(x1, x2);
  let b = Math.max(x1, x2);
  let x = a + GOLD_CONJ * (b - a);
  let w = x;
  let v = x;
  let fx = f(x);
  let fw = fx;
  let fv = fx;
  let e = 0;
  let d = 0;
  let fcalls = 1;
  let iter = 0;
  let converged = false;

  for (; iter < maxIter; iter++) {
    const xm = 0.5 * (a + b);
    const tol1 = tol * Math.abs(x) + MACHINE_EPS;
    const tol2 = 2 * tol1;
    if (Math.abs(x - xm) <= tol2 - 0.5 * (b - a)) {
      converged = true;
      break;
    }
    let useGolden = true;
    if (Math.abs(e) > tol1) {
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      q = Math.abs(q);
      const eTemp = e;
      e = d;
      if (Math.abs(p) < Math.abs(0.5 * q * eTemp) && p > q * (a - x) && p < q * (b - x)) {
        d = p / q;
        const u = x + d;
        if (u - a < tol2 || b - u < tol2) d = xm - x >= 0 ? tol1 : -tol1;
        useGolden = false;
      }
    }
    if (useGolden) {
      e = x >= xm ? a - x : b - x;
      d = GOLD_CONJ * e;
    }
    const u = Math.abs(d) >= tol1 ? x + d : x + (d >= 0 ? tol1 : -tol1);
    const fu = f(u);
    fcalls++;
    if (fu <= fx) {
      if (u >= x) a = x;
      else b = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }

  return opts.fullOutput
    ? { x, fval: fx, exitflag: converged ? 1 : 0, iterations: iter, funcCount: fcalls }
    : x;
}

// =============================================================================
// Elementwise vectorized bracket & solve routines (scipy.optimize.elementwise)
// =============================================================================

/** Options for {@link bracketMinimum}. */
export interface BracketMinimumOptions {
  /** Middle initial point(s). */
  xm0?: number | readonly number[];
  /** Right initial point(s). */
  xr0?: number | readonly number[];
  /** Lower domain limit(s) (default `-Infinity`). */
  xmin?: number | readonly number[];
  /** Upper domain limit(s) (default `+Infinity`). */
  xmax?: number | readonly number[];
  /** Bracket expansion factor (default `2`). */
  factor?: number;
  /** Maximum iterations (default `100`). */
  maxiter?: number;
}

/** Result of {@link bracketMinimum}, matching `scipy.optimize.elementwise.bracket_minimum`. */
export interface BracketMinimumResult {
  success: boolean[];
  status: number[];
  bracket: [number[], number[], number[]];
  fBracket: [number[], number[], number[]];
  nfev: number[];
  nit: number[];
}

const BRACKET_MIN_ALLOWED = new Set(['xm0', 'xr0', 'xmin', 'xmax', 'factor', 'maxiter']);

function broadcastTo(
  val: number | readonly number[] | undefined,
  len: number,
  fallback: (i: number) => number
): number[] {
  if (val === undefined) return Array.from({ length: len }, (_, i) => fallback(i));
  if (typeof val === 'number') return new Array<number>(len).fill(val);
  if (val.length !== len) {
    throw new RangeError(
      `elementwise option length (${val.length}) must match batch length (${len})`
    );
  }
  return Array.from(val);
}

/**
 * Elementwise minimum bracketing over one or more starting points,
 * matching `scipy.optimize.elementwise.bracket_minimum`.
 *
 * @param f - Scalar function `f(x, idx)` evaluated per element (second argument is element index).
 * @param xm0Input - Initial point(s) `xm0` (number or array of numbers).
 * @param opts - Optional `xm0`/`xr0`/`xmin`/`xmax`/`factor`/`maxiter`.
 * @returns Vectorized bracket results `{ success, status, bracket: [xl, xm, xr], fBracket, nfev, nit }`.
 */
export function bracketMinimum(
  f: (x: number, index: number) => number,
  xm0Input: number | readonly number[],
  opts: BracketMinimumOptions = {}
): BracketMinimumResult {
  assertOptCallable('bracketMinimum', f, 'f');
  assertKnownOptions('bracketMinimum', opts, BRACKET_MIN_ALLOWED);

  const xm0Arr =
    typeof xm0Input === 'number'
      ? [assertOptFiniteScalar('bracketMinimum', xm0Input, 'xm0')]
      : Array.from(xm0Input);
  if (xm0Arr.length === 0) throw new TypeError('bracketMinimum: input must be non-empty');
  for (let i = 0; i < xm0Arr.length; i++)
    assertOptFiniteScalar('bracketMinimum', xm0Arr[i], `xm0[${i}]`);

  const n = xm0Arr.length;
  const factor = opts.factor ?? 2;
  const maxiter = opts.maxiter ?? 100;
  const xmins = broadcastTo(opts.xmin, n, () => -Infinity);
  const xmaxs = broadcastTo(opts.xmax, n, () => Infinity);
  const xl0s = xm0Arr;
  const xmInit = opts.xm0 !== undefined ? broadcastTo(opts.xm0, n, (i) => xl0s[i]) : xl0s;
  const xrInit = broadcastTo(opts.xr0, n, (i) => xmInit[i] + 1);

  const success = new Array<boolean>(n);
  const status = new Array<number>(n);
  const bL = new Array<number>(n);
  const bM = new Array<number>(n);
  const bR = new Array<number>(n);
  const fbL = new Array<number>(n);
  const fbM = new Array<number>(n);
  const fbR = new Array<number>(n);
  const nfev = new Array<number>(n);
  const nit = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const loLim = xmins[i];
    const hiLim = xmaxs[i];
    let xm = Math.min(hiLim, Math.max(loLim, xmInit[i]));
    let step = Math.max(1e-6, Math.abs(xrInit[i] - xm));
    let xl = Math.max(loLim, xm - step);
    let xr = Math.min(hiLim, xm + step);
    let fl = f(xl, i);
    let fm = f(xm, i);
    let fr = f(xr, i);
    let calls = 3;
    let it = 0;
    let ok = fl >= fm && fr >= fm && xl < xm && xm < xr;

    while (!ok && it < maxiter) {
      it++;
      step *= factor;
      if (fl < fm && fl <= fr) {
        xr = xm;
        fr = fm;
        xm = xl;
        fm = fl;
        xl = Math.max(loLim, xm - step);
        fl = f(xl, i);
        calls++;
      } else if (fr < fm) {
        xl = xm;
        fl = fm;
        xm = xr;
        fm = fr;
        xr = Math.min(hiLim, xm + step);
        fr = f(xr, i);
        calls++;
      } else {
        break;
      }
      if (!Number.isFinite(fl) || !Number.isFinite(fm) || !Number.isFinite(fr)) break;
      ok = fl >= fm && fr >= fm && xl < xm && xm < xr;
      if ((xl === loLim && fl < fm) || (xr === hiLim && fr < fm)) break;
    }

    success[i] = ok;
    status[i] = ok ? 0 : -2;
    bL[i] = xl;
    bM[i] = xm;
    bR[i] = xr;
    fbL[i] = fl;
    fbM[i] = fm;
    fbR[i] = fr;
    nfev[i] = calls;
    nit[i] = it;
  }

  return {
    success,
    status,
    bracket: [bL, bM, bR],
    fBracket: [fbL, fbM, fbR],
    nfev,
    nit,
  };
}

/** Options for {@link bracketRoot}. */
export interface BracketRootOptions {
  /** Second initial point(s) `xr0` (default `xl0 + 1`). */
  xr0?: number | readonly number[];
  /** Lower domain limit(s) (default `-Infinity`). */
  xmin?: number | readonly number[];
  /** Upper domain limit(s) (default `+Infinity`). */
  xmax?: number | readonly number[];
  /** Expansion factor per step (default `2`). */
  factor?: number;
  /** Maximum iterations (default `100`). */
  maxiter?: number;
}

/** Result of {@link bracketRoot}, matching `scipy.optimize.elementwise.bracket_root`. */
export interface BracketRootResult {
  success: boolean[];
  status: number[];
  bracket: [number[], number[]];
  fBracket: [number[], number[]];
  nfev: number[];
  nit: number[];
}

const BRACKET_ROOT_EL_ALLOWED = new Set(['xr0', 'xmin', 'xmax', 'factor', 'maxiter']);

/**
 * Elementwise root bracketing over one or more starting points,
 * matching `scipy.optimize.elementwise.bracket_root`.
 *
 * @param f - Scalar function `f(x, index)`.
 * @param xl0Input - Starting point(s) `xl0`.
 * @param opts - Optional `xr0`, `xmin`, `xmax`, `factor`, `maxiter`.
 * @returns Vectorized root bracket results.
 */
export function bracketRoot(
  f: (x: number, index: number) => number,
  xl0Input: number | readonly number[],
  opts: BracketRootOptions = {}
): BracketRootResult {
  assertOptCallable('bracketRoot', f, 'f');
  assertKnownOptions('bracketRoot', opts, BRACKET_ROOT_EL_ALLOWED);

  const xl0Arr =
    typeof xl0Input === 'number'
      ? [assertOptFiniteScalar('bracketRoot', xl0Input, 'xl0')]
      : Array.from(xl0Input);
  if (xl0Arr.length === 0) throw new TypeError('bracketRoot: xl0 must be non-empty');
  for (let i = 0; i < xl0Arr.length; i++)
    assertOptFiniteScalar('bracketRoot', xl0Arr[i], `xl0[${i}]`);

  const n = xl0Arr.length;
  const factor = opts.factor ?? 2;
  const maxiter = opts.maxiter ?? 100;
  const xmins = broadcastTo(opts.xmin, n, () => -Infinity);
  const xmaxs = broadcastTo(opts.xmax, n, () => Infinity);
  const xr0s = broadcastTo(opts.xr0, n, (i) => xl0Arr[i] + 1);

  const success = new Array<boolean>(n);
  const status = new Array<number>(n);
  const bL = new Array<number>(n);
  const bR = new Array<number>(n);
  const fbL = new Array<number>(n);
  const fbR = new Array<number>(n);
  const nfev = new Array<number>(n);
  const nit = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    let a = Math.max(xmins[i], Math.min(xmaxs[i], xl0Arr[i]));
    let b = Math.max(xmins[i], Math.min(xmaxs[i], xr0s[i]));
    if (a === b) b = Math.min(xmaxs[i], a + 1);
    let fa = f(a, i);
    let fb = f(b, i);
    let calls = 2;
    let it = 0;
    let ok = fa === 0 || fb === 0 || Math.sign(fa) !== Math.sign(fb);
    let step = Math.abs(b - a) || 1;
    const dir = b >= a ? 1 : -1;

    while (!ok && it < maxiter) {
      it++;
      step *= factor;
      // Expand in the direction where |f| decreases, alternating sides symmetrically if flat.
      if (Math.abs(fb) <= Math.abs(fa)) {
        const nextB = Math.max(xmins[i], Math.min(xmaxs[i], b + dir * step));
        if (nextB === b) {
          const nextA = Math.max(xmins[i], Math.min(xmaxs[i], a - dir * step));
          if (nextA === a) break;
          a = nextA;
          fa = f(a, i);
          calls++;
        } else {
          a = b;
          fa = fb;
          b = nextB;
          fb = f(b, i);
          calls++;
        }
      } else {
        const nextA = Math.max(xmins[i], Math.min(xmaxs[i], a - dir * step));
        if (nextA === a) {
          const nextB = Math.max(xmins[i], Math.min(xmaxs[i], b + dir * step));
          if (nextB === b) break;
          b = nextB;
          fb = f(b, i);
          calls++;
        } else {
          b = a;
          fb = fa;
          a = nextA;
          fa = f(a, i);
          calls++;
        }
      }
      if (!Number.isFinite(fa) || !Number.isFinite(fb)) break;
      ok = fa === 0 || fb === 0 || Math.sign(fa) !== Math.sign(fb);
    }

    if (a > b) {
      [a, b] = [b, a];
      [fa, fb] = [fb, fa];
    }
    success[i] = ok;
    status[i] = ok ? 0 : -2;
    bL[i] = a;
    bR[i] = b;
    fbL[i] = fa;
    fbR[i] = fb;
    nfev[i] = calls;
    nit[i] = it;
  }

  return { success, status, bracket: [bL, bR], fBracket: [fbL, fbR], nfev, nit };
}

/** Options for {@link findMinimum} and {@link findRootElementwise}. */
export interface ElementwiseSolveOptions {
  /** Absolute tolerance (default `1e-10`). */
  xatol?: number;
  /** Relative tolerance (default `1e-10`). */
  xrtol?: number;
  /** Maximum iterations per problem (default `200`). */
  maxiter?: number;
}

/** Result of {@link findMinimum} and {@link findRootElementwise}. */
export interface ElementwiseSolveResult {
  success: boolean[];
  status: number[];
  x: number[];
  fX: number[];
  nfev: number[];
  nit: number[];
}

const ELEMENTWISE_SOLVE_ALLOWED = new Set(['xatol', 'xrtol', 'maxiter']);

/**
 * Elementwise vectorized 1-D minimization across an array of brackets `[a_i, b_i]`
 * (or `[xl_i, xm_i, xr_i]`), matching `scipy.optimize.elementwise.find_minimum`.
 *
 * @param f - Scalar objective `f(x, index)`.
 * @param brackets - Pair `[a[], b[]]` (or triple `[xl[], xm[], xr[]]`) of bracket endpoint arrays,
 *   or an array of `[a, b]` pairs.
 * @param opts - Tolerances and maximum iterations.
 * @returns Vectorized minimizer result `{ success, status, x, fX, nfev, nit }`.
 */
export function findMinimum(
  f: (x: number, index: number) => number,
  brackets:
    | readonly [readonly number[], readonly number[]]
    | readonly [readonly number[], readonly number[], readonly number[]]
    | readonly (readonly [number, number])[],
  opts: ElementwiseSolveOptions = {}
): ElementwiseSolveResult {
  assertOptCallable('findMinimum', f, 'f');
  assertKnownOptions('findMinimum', opts, ELEMENTWISE_SOLVE_ALLOWED);
  const tol = opts.xatol ?? 1e-10;
  const maxiter = opts.maxiter ?? 200;

  let loArr: number[];
  let hiArr: number[];
  if (
    Array.isArray(brackets) &&
    brackets.length >= 2 &&
    Array.isArray(brackets[0]) &&
    (brackets.length === 2 || brackets.length === 3) &&
    brackets[0].length !== 2
  ) {
    loArr = Array.from(brackets[0]);
    hiArr = Array.from(brackets[brackets.length - 1]);
  } else if (
    Array.isArray(brackets) &&
    brackets.length === 2 &&
    Array.isArray(brackets[0]) &&
    Array.isArray(brackets[1]) &&
    typeof brackets[0][0] === 'number' &&
    typeof brackets[1][0] === 'number'
  ) {
    // Distinguish `[a[], b[]]` vs `[[a0, b0], [a1, b1]]`:
    // If brackets[0].length === 2 and brackets[1].length === 2, treat as `[a[], b[]]` when
    // each pair has brackets[0][k] < brackets[1][k], else pairs.
    const asCol = brackets[0][0] <= brackets[1][0] && brackets[0][1] <= brackets[1][1];
    if (asCol) {
      loArr = Array.from(brackets[0]);
      hiArr = Array.from(brackets[1]);
    } else {
      loArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[0]);
      hiArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[1]);
    }
  } else if (Array.isArray(brackets) && brackets.length > 0 && Array.isArray(brackets[0])) {
    loArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[0]);
    hiArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[1]);
  } else {
    throw new TypeError('findMinimum: brackets must be non-empty [a[], b[]] or [a, b][]');
  }

  const n = loArr.length;
  if (n === 0 || hiArr.length !== n) {
    throw new RangeError('findMinimum: bracket arrays must be non-empty and equal length');
  }

  const success = new Array<boolean>(n);
  const status = new Array<number>(n);
  const xs = new Array<number>(n);
  const fXs = new Array<number>(n);
  const nfev = new Array<number>(n);
  const nit = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const res = fminbnd((x) => f(x, i), loArr[i], hiArr[i], {
      tol,
      maxIter: maxiter,
      fullOutput: true,
    });
    success[i] = res.exitflag === 1;
    status[i] = res.exitflag === 1 ? 0 : -2;
    xs[i] = res.x;
    fXs[i] = res.fval;
    nfev[i] = res.funcCount;
    nit[i] = res.iterations;
  }
  return { success, status, x: xs, fX: fXs, nfev, nit };
}

/**
 * Elementwise vectorized 1-D root finding across an array of sign-change brackets,
 * matching `scipy.optimize.elementwise.find_root`.
 *
 * @param f - Scalar function `f(x, index)`.
 * @param brackets - Pair `[a[], b[]]` of lower/upper endpoint arrays or array of `[a, b]` pairs.
 * @param opts - Tolerances and maximum iterations.
 * @returns Vectorized root-finding results `{ success, status, x, fX, nfev, nit }`.
 */
export function findRootElementwise(
  f: (x: number, index: number) => number,
  brackets:
    readonly [readonly number[], readonly number[]] | readonly (readonly [number, number])[],
  opts: ElementwiseSolveOptions = {}
): ElementwiseSolveResult {
  assertOptCallable('findRootElementwise', f, 'f');
  assertKnownOptions('findRootElementwise', opts, ELEMENTWISE_SOLVE_ALLOWED);
  const xtol = opts.xatol ?? DEFAULT_XTOL;
  const rtol = opts.xrtol ?? DEFAULT_RTOL;
  const maxiter = opts.maxiter ?? 200;

  let loArr: number[];
  let hiArr: number[];
  if (
    Array.isArray(brackets) &&
    brackets.length === 2 &&
    Array.isArray(brackets[0]) &&
    Array.isArray(brackets[1]) &&
    brackets[0].length === brackets[1].length &&
    (brackets[0].length !== 2 ||
      (brackets[0][0] <= brackets[1][0] && brackets[0][1] <= brackets[1][1]))
  ) {
    loArr = Array.from(brackets[0]);
    hiArr = Array.from(brackets[1]);
  } else if (Array.isArray(brackets) && brackets.length > 0 && Array.isArray(brackets[0])) {
    loArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[0]);
    hiArr = (brackets as readonly (readonly [number, number])[]).map((p) => p[1]);
  } else {
    throw new TypeError('findRootElementwise: brackets must be non-empty [a[], b[]] or [a, b][]');
  }

  const n = loArr.length;
  if (n === 0 || hiArr.length !== n) {
    throw new RangeError('findRootElementwise: bracket arrays must be non-empty and equal length');
  }

  const success = new Array<boolean>(n);
  const status = new Array<number>(n);
  const xs = new Array<number>(n);
  const fXs = new Array<number>(n);
  const nfev = new Array<number>(n);
  const nit = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    try {
      const res = brentqCore((x) => f(x, i), loArr[i], hiArr[i], xtol, rtol, maxiter);
      success[i] = res.converged;
      status[i] = res.converged ? 0 : -2;
      xs[i] = res.root;
      fXs[i] = f(res.root, i);
      nfev[i] = res.functionCalls;
      nit[i] = res.iterations;
    } catch {
      success[i] = false;
      status[i] = -1;
      xs[i] = NaN;
      fXs[i] = NaN;
      nfev[i] = 2;
      nit[i] = 0;
    }
  }
  return { success, status, x: xs, fX: fXs, nfev, nit };
}

// =============================================================================
// Laguerre polynomial root finder (Mathcad `polyroots(..., "LaGuerre")`)
// =============================================================================

/** Options for {@link laguerreRoots}. */
export interface LaguerreRootsOptions {
  /**
   * Coefficient ordering: `'ascending'` (`c[0] + c[1] x + ... + c[n] x^n`, default,
   * matching Mathcad `polyroots` and MathTS `polyval`) or `'descending'` (`c[0] x^n + ... + c[n]`).
   */
  order?: 'ascending' | 'descending';
  /** Convergence tolerance (default `1e-13`). */
  tol?: number;
  /** Maximum Laguerre iterations per root (default `100`). */
  maxIter?: number;
  /** Polish deflated roots against the original polynomial (default `true`). */
  polish?: boolean;
}

const LAGUERRE_ALLOWED = new Set(['order', 'tol', 'maxIter', 'polish']);

type Cpx = { re: number; im: number };

const cAdd = (a: Cpx, b: Cpx): Cpx => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a: Cpx, b: Cpx): Cpx => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a: Cpx, b: Cpx): Cpx => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cScale = (a: Cpx, s: number): Cpx => ({ re: a.re * s, im: a.im * s });
const cAbs = (a: Cpx): number => Math.hypot(a.re, a.im);
const cDiv = (a: Cpx, b: Cpx): Cpx => {
  const denom = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / denom, im: (a.im * b.re - a.re * b.im) / denom };
};
const cSqrt = (a: Cpx): Cpx => {
  const r = cAbs(a);
  if (r === 0) return { re: 0, im: 0 };
  const re = Math.sqrt(0.5 * (r + Math.abs(a.re)));
  const im = a.im / (2 * re);
  return a.re >= 0 ? { re, im } : { re: Math.abs(im), im: a.im >= 0 ? re : -re };
};

/** Single-root Laguerre iteration on polynomial in ascending order `a[0] + ... + a[m] z^m`. */
function laguerreOneRoot(a: readonly Cpx[], start: Cpx, tol: number, maxIter: number): Cpx {
  const m = a.length - 1;
  const frac = [0, 0.5, 0.25, 0.75, 0.13, 0.38, 0.62, 0.88, 1.0];
  let x = { re: start.re, im: start.im };

  for (let iter = 1; iter <= maxIter; iter++) {
    let b = a[m];
    let err = cAbs(b);
    let d: Cpx = { re: 0, im: 0 };
    let f: Cpx = { re: 0, im: 0 };
    const abx = cAbs(x);
    for (let j = m - 1; j >= 0; j--) {
      f = cAdd(cMul(x, f), d);
      d = cAdd(cMul(x, d), b);
      b = cAdd(cMul(x, b), a[j]);
      err = cAbs(b) + abx * err;
    }
    err *= MACHINE_EPS;
    if (cAbs(b) <= Math.max(err, tol * 1e-2)) return x;

    const g = cDiv(d, b);
    const g2 = cMul(g, g);
    const h = cSub(g2, cScale(cDiv(f, b), 2));
    const sq = cSqrt(cScale(cSub(cScale(h, m), g2), m - 1));
    const gp = cAdd(g, sq);
    const gm = cSub(g, sq);
    const denom = cAbs(gp) >= cAbs(gm) ? gp : gm;
    const dx =
      cAbs(denom) > 0
        ? cDiv({ re: m, im: 0 }, denom)
        : {
            re: Math.max(1, abx) * Math.cos(iter),
            im: Math.max(1, abx) * Math.sin(iter),
          };
    const x1 = cSub(x, dx);
    if (cAbs(dx) <= tol * Math.max(1, cAbs(x1))) return x1;
    if (iter % 10 !== 0) {
      x = x1;
    } else {
      x = cSub(x, cScale(dx, frac[Math.floor(iter / 10) % frac.length]));
    }
  }
  return x;
}

/**
 * Find all complex roots of a polynomial via Laguerre's method with synthetic deflation
 * and root polishing, matching Mathcad `polyroots(v, "LaGuerre")`.
 *
 * By default coefficients are ordered in ascending powers `[c_0, c_1, ..., c_n]`
 * (`c_0 + c_1 x + ... + c_n x^n`), matching Mathcad and MathTS `polyval`. Pass
 * `{ order: 'descending' }` for NumPy `np.roots` ordering.
 *
 * @param coeffs - Polynomial coefficients (real numbers or `Complex` instances).
 * @param opts - Ordering, tolerance, maxIter, and polishing options.
 * @returns Array of `Complex` roots sorted by real then imaginary part.
 */
export function laguerreRoots(
  coeffs: readonly (number | Complex)[],
  opts: LaguerreRootsOptions = {}
): Complex[] {
  if (!Array.isArray(coeffs)) {
    throw new TypeError('laguerreRoots: coeffs must be an array of numbers or Complex values');
  }
  assertKnownOptions('laguerreRoots', opts, LAGUERRE_ALLOWED);
  const order = opts.order ?? 'ascending';
  if (order !== 'ascending' && order !== 'descending') {
    throw new TypeError(`laguerreRoots: order must be 'ascending' or 'descending'`);
  }
  const tol = opts.tol ?? 1e-13;
  const maxIter = opts.maxIter ?? 100;
  const polish = opts.polish ?? true;

  let poly: Cpx[] = coeffs.map((c, i) => {
    if (typeof c === 'number') {
      if (!Number.isFinite(c)) throw new TypeError(`laguerreRoots: coeffs[${i}] must be finite`);
      return { re: c, im: 0 };
    }
    if (c instanceof Complex) {
      if (!Number.isFinite(c.re) || !Number.isFinite(c.im)) {
        throw new TypeError(`laguerreRoots: coeffs[${i}] must be finite`);
      }
      return { re: c.re, im: c.im };
    }
    throw new TypeError(`laguerreRoots: coeffs[${i}] must be a number or Complex`);
  });

  if (order === 'descending') poly.reverse();

  // Strip trailing near-zero highest-degree terms.
  while (poly.length > 1 && cAbs(poly[poly.length - 1]) === 0) {
    poly.pop();
  }
  const degree = poly.length - 1;
  if (degree <= 0) return [];

  const orig = poly.slice();
  const deflated = poly.slice();
  const roots: Cpx[] = [];

  for (let j = degree; j >= 1; j--) {
    const start: Cpx = { re: 0.1 * Math.cos(j), im: 0.1 * Math.sin(j) };
    let r = laguerreOneRoot(deflated.slice(0, j + 1), start, tol, maxIter);
    if (Math.abs(r.im) <= 2 * tol * Math.max(1, Math.abs(r.re))) {
      r = { re: r.re, im: 0 };
    }
    roots.push(r);

    // Forward synthetic deflation: deflated(z) / (z - r)
    let b = deflated[j];
    for (let k = j - 1; k >= 0; k--) {
      const c = deflated[k];
      deflated[k] = b;
      b = cAdd(cMul(r, b), c);
    }
  }

  if (polish) {
    for (let i = 0; i < roots.length; i++) {
      let r = laguerreOneRoot(orig, roots[i], tol, maxIter);
      if (Math.abs(r.im) <= 2 * tol * Math.max(1, Math.abs(r.re))) {
        r = { re: r.re, im: 0 };
      }
      roots[i] = r;
    }
  }

  roots.sort((u, v) => (Math.abs(u.re - v.re) > 1e-9 ? u.re - v.re : u.im - v.im));
  return roots.map((r) => new Complex(r.re, r.im));
}

/** Mathcad-named alias for {@link laguerreRoots}. */
export const LaGuerre = laguerreRoots;
