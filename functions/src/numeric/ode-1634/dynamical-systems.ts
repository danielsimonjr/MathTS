/**
 * Discrete dynamical-systems and complex quadratic iteration helpers (#1634):
 *
 * - `dFixedPoints` (Mathematica `DFixedPoints`): fixed points `x* = f(x*)` of 1-D and d-D discrete maps.
 * - `dStabilityConditions` (Mathematica `DStabilityConditions`): Jacobian eigenvalues, spectral radius,
 *   hyperbolic stability classification, and Lyapunov exponents at fixed points.
 * - `fixedPointList` (Mathematica `FixedPointList`): iterative trace `[x0, f(x0), f(f(x0)), ...]`
 *   until convergence or step limit.
 * - `juliaSetIterationCount`, `juliaSetBoettcher`, `juliaSetPoints`: escape-time count, Bottcher
 *   uniformizing coordinate, and deterministic inverse-iteration boundary points for `z -> z^2 + c`.
 * - `mandelbrotSetMemberQ`, `mandelbrotSetIterationCount`, `mandelbrotSetDistance`,
 *   `mandelbrotSetBoettcher`: membership test (with analytic cardioid & period-2 bulb fast paths),
 *   escape-time count, Milnor/Douady-Hubbard distance estimate, and Bottcher coordinate for the
 *   Mandelbrot set.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix, eig } from '@danielsimonjr/mathts-matrix';
import { solveOdeLinearSystem } from './specs.js';
import type {
  OdeComplexInput,
  DiscreteStabilityClass,
  DiscreteStabilityResult,
  FixedPointListOptions,
  JuliaPointsOptions,
} from './types.js';

// =============================================================================
// Discrete dynamical systems: dFixedPoints, dStabilityConditions, fixedPointList
// =============================================================================

/** Options for {@link dFixedPoints}. */
export interface DFixedPointsOptions {
  /** Number of grid subintervals for 1-D domain scanning (default `200`). */
  samples?: number;
  /** Convergence tolerance for root refinement (default `1e-12`). */
  tol?: number;
  /** Maximum Newton/Brent iterations per candidate (default `100`). */
  maxIter?: number;
  /** Deduplication distance threshold between distinct fixed points (default `1e-7`). */
  dedupTol?: number;
}

/** Brent's method for 1-D root finding of `g(x) = 0` on bracket `[a, b]` with `g(a)*g(b) <= 0`. */
function brent1D(
  g: (x: number) => number,
  aIn: number,
  bIn: number,
  tol: number,
  maxIter: number
): number {
  let a = aIn;
  let b = bIn;
  let fa = g(a);
  let fb = g(b);
  if (Math.abs(fa) <= tol) return a;
  if (Math.abs(fb) <= tol) return b;
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;

  for (let iter = 0; iter < maxIter; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol1 = 2 * Number.EPSILON * Math.abs(b) + 0.5 * tol;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol1 || fb === 0) return b;

    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const q0 = fa / fc;
        const r = fb / fc;
        p = s * (2 * xm * q0 * (q0 - r) - (b - a) * (r - 1));
        q = (q0 - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      if (2 * p < Math.min(3 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }
    a = b;
    fa = fb;
    if (Math.abs(d) > tol1) b += d;
    else b += xm >= 0 ? tol1 : -tol1;
    fb = g(b);
  }
  return b;
}

/** Damped Newton root finder for `F(x) - x = 0` in `R^d` starting from `x0`. */
function newtonFixedPointND(
  f: (x: number[]) => number[],
  x0: readonly number[],
  tol: number,
  maxIter: number
): number[] | null {
  const d = x0.length;
  const x = x0.slice();
  const eps = Math.sqrt(Number.EPSILON);

  const evalG = (v: readonly number[]): number[] => {
    const fv = f(v.slice());
    return fv.map((fi, i) => fi - v[i]);
  };

  let g = evalG(x);
  if (!g.every(Number.isFinite)) return null;
  let normG = Math.max(...g.map(Math.abs));
  if (normG <= tol) return x;

  for (let iter = 0; iter < maxIter; iter++) {
    const J: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const xP = x.slice();
    for (let j = 0; j < d; j++) {
      const h = eps * Math.max(1, Math.abs(x[j]));
      xP[j] = x[j] + h;
      const step = xP[j] - x[j];
      const gp = evalG(xP);
      for (let i = 0; i < d; i++) J[i][j] = (gp[i] - g[i]) / step;
      xP[j] = x[j];
    }

    const dx = solveOdeLinearSystem(
      J,
      g.map((v) => -v)
    );
    if (!dx || !dx.every(Number.isFinite)) return null;

    let alpha = 1.0;
    let accepted = false;
    for (let ls = 0; ls < 10; ls++) {
      const xT = x.map((xi, i) => xi + alpha * dx[i]);
      const gT = evalG(xT);
      const normT = Math.max(...gT.map(Math.abs));
      if (Number.isFinite(normT) && normT < normG) {
        for (let i = 0; i < d; i++) x[i] = xT[i];
        g = gT;
        normG = normT;
        accepted = true;
        break;
      }
      alpha *= 0.5;
    }
    if (!accepted) {
      for (let i = 0; i < d; i++) x[i] += alpha * dx[i];
      g = evalG(x);
      normG = Math.max(...g.map(Math.abs));
      if (!Number.isFinite(normG)) return null;
    }
    if (normG <= tol) return x;
  }
  return normG <= tol * 100 ? x : null;
}

/**
 * Find fixed points `x* = f(x*)` of a 1-D scalar or d-D vector discrete map
 * (Mathematica `DFixedPoints` parity).
 *
 * - For a 1-D map `f: (x: number) => number` and a domain bracket `[a, b]`: scans the
 *   domain with `samples` grid intervals, refines all sign-change and near-zero minima
 *   via Brent / Newton, and returns sorted deduplicated fixed points `number[]`.
 * - For a d-D map `f: (x: number[]) => number[]` and initial guess(es) `number[] | number[][]`:
 *   refines each guess via damped Newton and returns deduplicated fixed points `number[][]`.
 *
 * @param f - Discrete map `x_{n+1} = f(x_n)`.
 * @param domainOrGuesses - 1-D search interval `[a, b]` or d-D initial guess(es).
 * @param options - {@link DFixedPointsOptions}.
 * @returns Deduplicated array of fixed points (`number[]` for 1-D, `number[][]` for d-D).
 */
export function dFixedPoints(
  f: ((x: number) => number) | ((x: number[]) => number[]),
  domainOrGuesses: readonly [number, number] | readonly number[] | readonly (readonly number[])[],
  options: DFixedPointsOptions = {}
): number[] | number[][] {
  if (typeof f !== 'function') {
    throw new TypeError('dFixedPoints: f must be a function');
  }
  if (!Array.isArray(domainOrGuesses) || domainOrGuesses.length === 0) {
    throw new TypeError('dFixedPoints: domainOrGuesses must be a non-empty domain or guess array');
  }

  const tol = options.tol ?? 1e-12;
  const maxIter = options.maxIter ?? 100;
  const dedupTol = options.dedupTol ?? 1e-7;

  // Multi-dimensional mode: array of guess vectors (number[][])
  if (Array.isArray(domainOrGuesses[0])) {
    const guesses = domainOrGuesses as readonly (readonly number[])[];
    const vecF = f as (x: number[]) => number[];
    const found: number[][] = [];
    for (const guess of guesses) {
      if (!guess.every((v) => typeof v === 'number' && Number.isFinite(v))) {
        throw new RangeError('dFixedPoints: initial guesses must contain finite numbers');
      }
      const pt = newtonFixedPointND(vecF, guess, tol, maxIter);
      if (pt !== null) {
        const dup = found.some((prev) => {
          let maxDiff = 0;
          for (let i = 0; i < pt.length; i++) {
            maxDiff = Math.max(maxDiff, Math.abs(prev[i] - pt[i]));
          }
          return maxDiff <= dedupTol;
        });
        if (!dup) found.push(pt);
      }
    }
    return found;
  }

  // Check whether f expects a vector or a scalar by testing probe at first element
  const arr = domainOrGuesses as readonly number[];
  if (!arr.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    throw new RangeError('dFixedPoints: domain bounds must be finite numbers');
  }

  if (arr.length === 2) {
    // Check if scalar map on [a, b]; a 2-D map that destructures x will throw on a scalar probe.
    let probe: unknown;
    try {
      probe = (f as (x: number) => unknown)(arr[0]);
    } catch {
      probe = undefined;
    }
    if (typeof probe === 'number') {
      const scalarF = f as (x: number) => number;
      const a = Math.min(arr[0], arr[1]);
      const b = Math.max(arr[0], arr[1]);
      const samples = options.samples ?? 200;
      const g = (x: number): number => scalarF(x) - x;
      const roots: number[] = [];

      const addRoot = (r: number): void => {
        if (!Number.isFinite(r) || r < a - dedupTol || r > b + dedupTol) return;
        const clamped = Math.min(b, Math.max(a, r));
        if (Math.abs(g(clamped)) > Math.max(tol * 1e4, 1e-7)) return;
        if (!roots.some((prev) => Math.abs(prev - clamped) <= dedupTol)) {
          roots.push(clamped);
        }
      };

      const xs = new Array<number>(samples + 1);
      const gs = new Array<number>(samples + 1);
      const h = (b - a) / samples;
      for (let i = 0; i <= samples; i++) {
        xs[i] = i === samples ? b : a + i * h;
        gs[i] = g(xs[i]);
      }

      for (let i = 0; i <= samples; i++) {
        if (Math.abs(gs[i]) <= tol) {
          addRoot(xs[i]);
        }
        if (i < samples) {
          const g0 = gs[i];
          const g1 = gs[i + 1];
          if (Number.isFinite(g0) && Number.isFinite(g1) && g0 * g1 < 0) {
            addRoot(brent1D(g, xs[i], xs[i + 1], tol, maxIter));
          }
          // Detect tangential (even-multiplicity) fixed points via local |g| minimum
          if (
            i > 0 &&
            Number.isFinite(gs[i - 1]) &&
            Number.isFinite(g0) &&
            Number.isFinite(g1) &&
            Math.abs(g0) <= Math.abs(gs[i - 1]) &&
            Math.abs(g0) <= Math.abs(g1) &&
            Math.abs(g0) < 0.05 * Math.max(1, b - a)
          ) {
            const pt = newtonFixedPointND((v) => [scalarF(v[0])], [xs[i]], tol, maxIter);
            if (pt) addRoot(pt[0]);
          }
        }
      }
      roots.sort((p, q) => p - q);
      return roots;
    }
  }

  // Fallback: single d-D initial guess vector
  const vecF = f as (x: number[]) => number[];
  const pt = newtonFixedPointND(vecF, arr, tol, maxIter);
  return pt ? [pt] : [];
}

/** Compute `f'(x)` via Ridders' polynomial Richardson extrapolation of central differences. */
function riddersDerivative1D(f: (x: number) => number, x: number): number {
  const con = 1.4;
  const con2 = con * con;
  const ntab = 10;
  const safe = 2.0;
  let hh = Math.max(1e-4, 1e-4 * Math.abs(x));
  const a: number[][] = Array.from({ length: ntab }, () => new Array<number>(ntab).fill(0));
  a[0][0] = (f(x + hh) - f(x - hh)) / (2 * hh);
  let err = Infinity;
  let ans = a[0][0];

  for (let i = 1; i < ntab; i++) {
    hh /= con;
    a[0][i] = (f(x + hh) - f(x - hh)) / (2 * hh);
    let fac = con2;
    for (let j = 1; j <= i; j++) {
      a[j][i] = (a[j - 1][i] * fac - a[j - 1][i - 1]) / (fac - 1);
      fac *= con2;
      const errt = Math.max(Math.abs(a[j][i] - a[j - 1][i]), Math.abs(a[j][i] - a[j - 1][i - 1]));
      if (errt <= err) {
        err = errt;
        ans = a[j][i];
      }
    }
    if (Math.abs(a[i][i] - a[i - 1][i - 1]) >= safe * err) break;
  }
  return ans;
}

/**
 * Analyze linear stability of fixed point(s) `x*` of a discrete dynamical system
 * `x_{n+1} = f(x_n)` (Mathematica `DStabilityConditions` parity).
 *
 * Computes the Jacobian `J = Df(x*)` (via Ridders' differentiation in 1-D or central finite
 * differences in d-D), its eigenvalues `lambda_i`, spectral radius `rho = max |lambda_i|`,
 * classification (`'asymptotically-stable'` when `rho < 1`, `'unstable'` when `rho > 1`,
 * `'non-hyperbolic'` when `|rho - 1| <= tol`), and largest Lyapunov exponent `log(rho)`.
 *
 * @param f - Discrete map `x_{n+1} = f(x_n)` (scalar or vector).
 * @param fixedPoint - Fixed point `x*` (`number` for 1-D or `number[]` for d-D).
 * @param options - Optional `{ tol?: number; jacobian?: (x: number[]) => number[][] }`.
 * @returns The {@link DiscreteStabilityResult}.
 */
export function dStabilityConditions(
  f: ((x: number) => number) | ((x: number[]) => number[]),
  fixedPoint: number | readonly number[],
  options: { tol?: number; jacobian?: (x: number[]) => number[][] } = {}
): DiscreteStabilityResult {
  if (typeof f !== 'function') {
    throw new TypeError('dStabilityConditions: f must be a function');
  }
  const tol = options.tol ?? 1e-8;

  if (typeof fixedPoint === 'number') {
    if (!Number.isFinite(fixedPoint)) {
      throw new RangeError('dStabilityConditions: fixedPoint must be finite');
    }
    const sf = f as (x: number) => number;
    const residualNorm = Math.abs(sf(fixedPoint) - fixedPoint);
    const deriv = options.jacobian
      ? options.jacobian([fixedPoint])[0][0]
      : riddersDerivative1D(sf, fixedPoint);
    const spectralRadius = Math.abs(deriv);
    const classification: DiscreteStabilityClass =
      spectralRadius < 1 - tol
        ? 'asymptotically-stable'
        : spectralRadius > 1 + tol
          ? 'unstable'
          : 'non-hyperbolic';
    return {
      point: fixedPoint,
      residualNorm,
      jacobian: [[deriv]],
      eigenvalues: [{ re: deriv, im: 0 }],
      spectralRadius,
      stable: classification === 'asymptotically-stable',
      classification,
      maxLyapunovExponent: spectralRadius > 0 ? Math.log(spectralRadius) : -Infinity,
    };
  }

  if (!Array.isArray(fixedPoint) || fixedPoint.length === 0) {
    throw new TypeError(
      'dStabilityConditions: fixedPoint must be a number or non-empty numeric array'
    );
  }
  if (!fixedPoint.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    throw new RangeError('dStabilityConditions: fixedPoint must contain finite numbers');
  }

  const vf = f as (x: number[]) => number[];
  const pt = fixedPoint.slice();
  const d = pt.length;
  const fVal = vf(pt.slice());
  let residualNorm = 0;
  for (let i = 0; i < d; i++) residualNorm = Math.max(residualNorm, Math.abs(fVal[i] - pt[i]));

  let J: number[][];
  if (options.jacobian) {
    J = options.jacobian(pt.slice());
  } else {
    const hBase = 1e-6;
    J = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const xP = pt.slice();
    const xM = pt.slice();
    for (let j = 0; j < d; j++) {
      const h = hBase * Math.max(1, Math.abs(pt[j]));
      xP[j] = pt[j] + h;
      xM[j] = pt[j] - h;
      const denom = xP[j] - xM[j];
      const fp = vf(xP);
      const fm = vf(xM);
      for (let i = 0; i < d; i++) J[i][j] = (fp[i] - fm[i]) / denom;
      xP[j] = pt[j];
      xM[j] = pt[j];
    }
  }

  let eigenvalues: Array<{ re: number; im: number }>;
  if (d === 1) {
    eigenvalues = [{ re: J[0][0], im: 0 }];
  } else if (d === 2) {
    // Exact 2x2 eigenvalues from trace & determinant
    const tr = J[0][0] + J[1][1];
    const det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
    const disc = tr * tr - 4 * det;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      eigenvalues = [
        { re: 0.5 * (tr + s), im: 0 },
        { re: 0.5 * (tr - s), im: 0 },
      ];
    } else {
      const s = Math.sqrt(-disc);
      eigenvalues = [
        { re: 0.5 * tr, im: 0.5 * s },
        { re: 0.5 * tr, im: -0.5 * s },
      ];
    }
  } else {
    eigenvalues = eig(DenseMatrix.fromArray(J)).values;
  }

  let spectralRadius = 0;
  for (const ev of eigenvalues) {
    const mag = Math.hypot(ev.re, ev.im);
    if (mag > spectralRadius) spectralRadius = mag;
  }

  const classification: DiscreteStabilityClass =
    spectralRadius < 1 - tol
      ? 'asymptotically-stable'
      : spectralRadius > 1 + tol
        ? 'unstable'
        : 'non-hyperbolic';

  return {
    point: pt,
    residualNorm,
    jacobian: J,
    eigenvalues,
    spectralRadius,
    stable: classification === 'asymptotically-stable',
    classification,
    maxLyapunovExponent: spectralRadius > 0 ? Math.log(spectralRadius) : -Infinity,
  };
}

/** Default structural/numeric equality test for {@link fixedPointList}. */
function defaultSameTest<T>(a: T, b: T, tol: number): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!defaultSameTest(a[i], b[i], tol)) return false;
    }
    return true;
  }
  return false;
}

/**
 * Mathematica-compatible `FixedPointList[f, expr, n?, opts?]`: repeatedly applies `f`
 * starting from `x0` until two successive values agree (according to `sameTest` or numeric
 * tolerance `tol`) or `maxIter` applications have been performed, returning the full trace
 * `[x0, f(x0), f(f(x0)), ...]`.
 *
 * @param f - Iteration function `x => f(x)`.
 * @param x0 - Starting value.
 * @param maxIter - Maximum number of iterations (default `1000`).
 * @param options - Optional `{ sameTest, tol }`.
 * @returns Array of all iterates starting at `x0` up to and including the first repeated value.
 */
export function fixedPointList<T>(
  f: (x: T) => T,
  x0: T,
  maxIter = 1000,
  options: FixedPointListOptions<T> = {}
): T[] {
  if (typeof f !== 'function') {
    throw new TypeError('fixedPointList: f must be a function');
  }
  if (!Number.isInteger(maxIter) || maxIter < 0) {
    throw new RangeError('fixedPointList: maxIter must be a non-negative integer');
  }
  const tol = options.tol ?? 1e-12;
  const same = options.sameTest ?? ((a: T, b: T) => defaultSameTest(a, b, tol));

  const trace: T[] = [x0];
  let curr = x0;
  for (let i = 0; i < maxIter; i++) {
    const next = f(curr);
    trace.push(next);
    if (same(curr, next)) break;
    curr = next;
  }
  return trace;
}

// =============================================================================
// Julia Set & Mandelbrot Set helpers (Mathematica dynamical-systems set)
// =============================================================================

/** Parse a `OdeComplexInput` (`number | Complex | { re, im }`) into `{ re, im }`. */
function parseComplexInput(v: OdeComplexInput, caller: string): { re: number; im: number } {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (v && typeof v === 'object' && typeof v.re === 'number' && typeof v.im === 'number') {
    return { re: v.re, im: v.im };
  }
  throw new TypeError(`${caller}: expected a number or Complex object { re, im }`);
}

/**
 * Escape-time iteration count for the quadratic Julia set `z_{n+1} = z_n^2 + c`
 * starting from `z_0 = z` (Mathematica `JuliaSetIterationCount` parity).
 *
 * Returns the first integer `n in [0, maxIter]` where `|z_n| > escapeRadius`
 * (default `max(2, |c|)`), or `maxIter` if `z` does not escape. Returns `NaN`
 * when either `c` or `z` contains `NaN`.
 *
 * @param c - Complex parameter `c` (number or `Complex`).
 * @param z - Initial point `z` (number or `Complex`).
 * @param maxIter - Maximum iteration count (default `1000`).
 * @returns Escape iteration count (or `NaN` for `NaN` inputs).
 */
export function juliaSetIterationCount(
  c: OdeComplexInput,
  z: OdeComplexInput,
  maxIter = 1000
): number {
  const cp = parseComplexInput(c, 'juliaSetIterationCount');
  const zp = parseComplexInput(z, 'juliaSetIterationCount');
  if (Number.isNaN(cp.re) || Number.isNaN(cp.im) || Number.isNaN(zp.re) || Number.isNaN(zp.im)) {
    return NaN;
  }
  if (!Number.isInteger(maxIter) || maxIter < 0) {
    if (Number.isNaN(maxIter)) return NaN;
    throw new RangeError('juliaSetIterationCount: maxIter must be a non-negative integer');
  }
  const cAbs = Math.hypot(cp.re, cp.im);
  const zAbs = Math.hypot(zp.re, zp.im);
  if (!Number.isFinite(zAbs)) return 0;
  if (!Number.isFinite(cAbs)) return maxIter > 0 ? 1 : 0;

  const escapeR = Math.max(2, cAbs);
  const escapeR2 = escapeR * escapeR;
  let zr = zp.re;
  let zi = zp.im;
  for (let n = 0; n < maxIter; n++) {
    if (zr * zr + zi * zi > escapeR2) return n;
    const nextR = zr * zr - zi * zi + cp.re;
    const nextI = 2 * zr * zi + cp.im;
    zr = nextR;
    zi = nextI;
  }
  return maxIter;
}

/**
 * Compute the Bottcher coordinate `Phi_c(z)` in the basin of infinity of `f_c(z) = z^2 + c`
 * (Mathematica `JuliaSetBoettcher` parity).
 *
 * Satisfies the Bottcher functional equation `Phi_c(z^2 + c) = Phi_c(z)^2` with
 * `Phi_c(z) ~ z` as `|z| -> Infinity`, computed via the rapidly converging infinite product:
 *
 *     Phi_c(z) = z * prod_{n=0}^{Inf} (1 + c / z_n^2)^{1 / 2^{n+1}}.
 *
 * Returns `Complex(NaN, NaN)` when `z` lies in the filled Julia set (does not escape)
 * or when inputs are non-finite.
 *
 * @param c - Complex parameter `c`.
 * @param z - Complex point `z` in the basin of infinity.
 * @param maxIter - Maximum product iterations (default `200`).
 * @returns Bottcher coordinate as a `Complex`.
 */
export function juliaSetBoettcher(c: OdeComplexInput, z: OdeComplexInput, maxIter = 200): Complex {
  const cp = parseComplexInput(c, 'juliaSetBoettcher');
  const zp = parseComplexInput(z, 'juliaSetBoettcher');
  if (
    !Number.isFinite(cp.re) ||
    !Number.isFinite(cp.im) ||
    !Number.isFinite(zp.re) ||
    !Number.isFinite(zp.im)
  ) {
    return new Complex(NaN, NaN);
  }
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('juliaSetBoettcher: maxIter must be a positive integer');
  }

  // Exact identity for c = 0: Phi_0(z) = z outside the unit disk
  if (cp.re === 0 && cp.im === 0) {
    return Math.hypot(zp.re, zp.im) > 1 ? new Complex(zp.re, zp.im) : new Complex(NaN, NaN);
  }

  // Handle z = 0 using Phi_c(0)^2 = Phi_c(c)
  if (zp.re === 0 && zp.im === 0) {
    const pc = juliaSetBoettcher(c, c, maxIter - 1);
    if (!Number.isFinite(pc.re) || !Number.isFinite(pc.im)) return new Complex(NaN, NaN);
    const r = Math.hypot(pc.re, pc.im);
    const th = Math.atan2(pc.im, pc.re);
    return new Complex(Math.sqrt(r) * Math.cos(0.5 * th), Math.sqrt(r) * Math.sin(0.5 * th));
  }

  const bailout = 1e12;
  const escapeR = Math.max(2, Math.hypot(cp.re, cp.im));
  let zr = zp.re;
  let zi = zp.im;
  let logRe = 0;
  let logIm = 0;
  let weight = 0.5;
  let escaped = false;

  for (let n = 0; n < maxIter; n++) {
    const z2r = zr * zr - zi * zi;
    const z2i = 2 * zr * zi;
    const denom = z2r * z2r + z2i * z2i;
    if (denom === 0) return new Complex(NaN, NaN);
    // term = 1 + c / z^2
    const tr = 1 + (cp.re * z2r + cp.im * z2i) / denom;
    const ti = (cp.im * z2r - cp.re * z2i) / denom;
    const tAbs = Math.hypot(tr, ti);
    if (tAbs === 0) return new Complex(NaN, NaN);
    logRe += weight * Math.log(tAbs);
    logIm += weight * Math.atan2(ti, tr);

    zr = z2r + cp.re;
    zi = z2i + cp.im;
    weight *= 0.5;
    if (Math.hypot(zr, zi) > bailout) {
      escaped = true;
      break;
    }
  }

  if (!escaped && Math.hypot(zr, zi) <= escapeR) {
    return new Complex(NaN, NaN);
  }

  const expMag = Math.exp(logRe);
  const pr = expMag * Math.cos(logIm);
  const pi = expMag * Math.sin(logIm);
  return new Complex(zp.re * pr - zp.im * pi, zp.re * pi + zp.im * pr);
}

/**
 * Generate sample points on the boundary of the Julia set `J_c` of `z -> z^2 + c`
 * via the Inverse Iteration Method (Mathematica `JuliaSetPoints` parity).
 *
 * Deterministic (seeded xorshift32 PRNG) so repeated calls produce identical point clouds.
 *
 * @param c - Complex parameter `c`.
 * @param options - {@link JuliaPointsOptions} (`numPoints`, `burnIn`, `seed`, `format`).
 * @returns Array of `[re, im]` pairs (default) or `Complex[]` when `format: 'complex'`.
 */
export function juliaSetPoints(
  c: OdeComplexInput,
  options: JuliaPointsOptions = {}
): Array<[number, number]> | Complex[] {
  const cp = parseComplexInput(c, 'juliaSetPoints');
  if (!Number.isFinite(cp.re) || !Number.isFinite(cp.im)) {
    throw new RangeError('juliaSetPoints: c must be a finite complex number');
  }
  const numPoints = options.numPoints ?? 1000;
  const burnIn = options.burnIn ?? 50;
  if (!Number.isInteger(numPoints) || numPoints < 0) {
    throw new RangeError('juliaSetPoints: numPoints must be a non-negative integer');
  }
  if (!Number.isInteger(burnIn) || burnIn < 0) {
    throw new RangeError('juliaSetPoints: burnIn must be a non-negative integer');
  }
  const format = options.format ?? 'pairs';

  // Deterministic xorshift32 PRNG
  let state = (options.seed ?? 123456789) >>> 0;
  if (state === 0) state = 2463534242;
  const nextBit = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) & 1;
  };

  // Start at a repelling fixed point z* = (1 + sqrt(1 - 4c)) / 2 (lies on J_c)
  const dr = 1 - 4 * cp.re;
  const di = -4 * cp.im;
  const dMag = Math.hypot(dr, di);
  const sqR = Math.sqrt(0.5 * (dMag + dr));
  const sqI = (di >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, 0.5 * (dMag - dr)));
  let zr = 0.5 * (1 + sqR);
  let zi = 0.5 * sqI;

  const inverseStep = (): void => {
    const wr = zr - cp.re;
    const wi = zi - cp.im;
    const r = Math.hypot(wr, wi);
    let sr = Math.sqrt(0.5 * (r + wr));
    let si = (wi >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, 0.5 * (r - wr)));
    if (nextBit() === 1) {
      sr = -sr;
      si = -si;
    }
    zr = sr;
    zi = si;
  };

  for (let i = 0; i < burnIn; i++) inverseStep();

  if (format === 'complex') {
    const pts: Complex[] = new Array<Complex>(numPoints);
    for (let i = 0; i < numPoints; i++) {
      inverseStep();
      pts[i] = new Complex(zr, zi);
    }
    return pts;
  }

  const pts: Array<[number, number]> = new Array<[number, number]>(numPoints);
  for (let i = 0; i < numPoints; i++) {
    inverseStep();
    pts[i] = [zr, zi];
  }
  return pts;
}

/** Exact analytical check for the main cardioid and period-2 bulb of the Mandelbrot set. */
function inMandelbrotInteriorFast(x: number, y: number): boolean {
  const y2 = y * y;
  // Main cardioid: q * (q + (x - 1/4)) <= y^2 / 4
  const xm = x - 0.25;
  const q = xm * xm + y2;
  if (q * (q + xm) <= 0.25 * y2) return true;
  // Period-2 bulb: (x + 1)^2 + y^2 <= 1/16
  const xp1 = x + 1;
  if (xp1 * xp1 + y2 <= 0.0625) return true;
  return false;
}

/**
 * Test membership of a complex point `c` in the Mandelbrot set `M`
 * (Mathematica `MandelbrotSetMemberQ` parity).
 *
 * Uses exact analytic main-cardioid and period-2 bulb checks plus Brent cycle detection
 * during `z_{n+1} = z_n^2 + c` iteration. Returns `false` for non-finite inputs.
 *
 * @param c - Complex point `c` (number or `Complex`).
 * @param maxIter - Maximum iteration count (default `1000`).
 * @returns `true` if `c` remains bounded up to `maxIter`, `false` if it escapes or is non-finite.
 */
export function mandelbrotSetMemberQ(c: OdeComplexInput, maxIter = 1000): boolean {
  const cp = parseComplexInput(c, 'mandelbrotSetMemberQ');
  if (!Number.isFinite(cp.re) || !Number.isFinite(cp.im)) return false;
  if (!Number.isInteger(maxIter) || maxIter < 0) {
    throw new RangeError('mandelbrotSetMemberQ: maxIter must be a non-negative integer');
  }
  if (cp.re * cp.re + cp.im * cp.im > 4) return false;
  if (inMandelbrotInteriorFast(cp.re, cp.im)) return true;

  let zr = 0;
  let zi = 0;
  // Brent periodicity check catches attracting cycles immediately
  let refR = 0;
  let refI = 0;
  let period = 1;
  let steps = 0;

  for (let n = 0; n < maxIter; n++) {
    const nextR = zr * zr - zi * zi + cp.re;
    const nextI = 2 * zr * zi + cp.im;
    zr = nextR;
    zi = nextI;
    if (zr * zr + zi * zi > 4) return false;
    if (Math.abs(zr - refR) <= 1e-14 && Math.abs(zi - refI) <= 1e-14) return true;
    steps++;
    if (steps === period) {
      refR = zr;
      refI = zi;
      period *= 2;
      steps = 0;
    }
  }
  return true;
}

/**
 * Escape-time iteration count for `z_{n+1} = z_n^2 + c` starting from `z_0 = 0`
 * (Mathematica `MandelbrotSetIterationCount` parity).
 *
 * Returns the first integer `n in [0, maxIter]` where `|z_n| > 2`, or `maxIter`
 * when `c` does not escape. Returns `NaN` for `NaN` inputs.
 *
 * @param c - Complex point `c`.
 * @param maxIter - Maximum iteration count (default `1000`).
 * @returns Escape iteration count (or `NaN` when `c` or `maxIter` is `NaN`).
 */
export function mandelbrotSetIterationCount(c: OdeComplexInput, maxIter = 1000): number {
  const cp = parseComplexInput(c, 'mandelbrotSetIterationCount');
  if (Number.isNaN(cp.re) || Number.isNaN(cp.im) || Number.isNaN(maxIter)) {
    return NaN;
  }
  if (!Number.isInteger(maxIter) || maxIter < 0) {
    throw new RangeError('mandelbrotSetIterationCount: maxIter must be a non-negative integer');
  }
  if (!Number.isFinite(cp.re) || !Number.isFinite(cp.im)) {
    return maxIter > 0 ? 1 : 0;
  }
  if (inMandelbrotInteriorFast(cp.re, cp.im)) return maxIter;

  let zr = 0;
  let zi = 0;
  for (let n = 0; n < maxIter; n++) {
    if (zr * zr + zi * zi > 4) return n;
    const nextR = zr * zr - zi * zi + cp.re;
    const nextI = 2 * zr * zi + cp.im;
    zr = nextR;
    zi = nextI;
  }
  return maxIter;
}

/**
 * Douady-Hubbard / Milnor distance estimate `d(c, M)` from complex point `c` to the
 * Mandelbrot set `M` (Mathematica `MandelbrotSetDistance` parity).
 *
 * Returns `0` for points inside `M`, `|z_n| * ln(|z_n|) / |dz_n|` for escaping exterior
 * points (satisfying the Koebe 1/4 theorem bounds near `dM`), `Infinity` for `±Infinity`,
 * and `NaN` for `NaN` inputs.
 *
 * @param c - Complex point `c`.
 * @param maxIter - Maximum iteration count (default `1000`).
 * @returns Non-negative distance estimate to the Mandelbrot set (or `NaN` / `Infinity`).
 */
export function mandelbrotSetDistance(c: OdeComplexInput, maxIter = 1000): number {
  const cp = parseComplexInput(c, 'mandelbrotSetDistance');
  if (Number.isNaN(cp.re) || Number.isNaN(cp.im) || Number.isNaN(maxIter)) {
    return NaN;
  }
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('mandelbrotSetDistance: maxIter must be a positive integer');
  }
  if (!Number.isFinite(cp.re) || !Number.isFinite(cp.im)) {
    return Infinity;
  }
  if (inMandelbrotInteriorFast(cp.re, cp.im)) return 0;

  const bailout = 1e6;
  let zr = 0;
  let zi = 0;
  let dzr = 0;
  let dzi = 0;

  for (let n = 0; n < maxIter; n++) {
    // dz_{n+1} = 2 * z_n * dz_n + 1
    const nextDzR = 2 * (zr * dzr - zi * dzi) + 1;
    const nextDzI = 2 * (zr * dzi + zi * dzr);
    const nextZR = zr * zr - zi * zi + cp.re;
    const nextZI = 2 * zr * zi + cp.im;
    zr = nextZR;
    zi = nextZI;
    dzr = nextDzR;
    dzi = nextDzI;
    const r = Math.hypot(zr, zi);
    if (r > bailout) {
      const dr = Math.hypot(dzr, dzi);
      return dr === 0 ? Infinity : (r * Math.log(r)) / dr;
    }
  }
  return 0;
}

/**
 * Bottcher uniformizing coordinate `Phi_M(c) = Phi_c(c)` of the exterior of the
 * Mandelbrot set `C \ M -> C \ D` (Mathematica `MandelbrotSetBoettcher` parity).
 *
 * Returns `Complex(NaN, NaN)` when `c` lies inside the Mandelbrot set or is non-finite.
 *
 * @param c - Complex point `c` outside the Mandelbrot set.
 * @param maxIter - Maximum product iterations (default `200`).
 * @returns Bottcher coordinate as a `Complex`.
 */
export function mandelbrotSetBoettcher(c: OdeComplexInput, maxIter = 200): Complex {
  const cp = parseComplexInput(c, 'mandelbrotSetBoettcher');
  if (!Number.isFinite(cp.re) || !Number.isFinite(cp.im)) {
    return new Complex(NaN, NaN);
  }
  if (inMandelbrotInteriorFast(cp.re, cp.im)) {
    return new Complex(NaN, NaN);
  }
  return juliaSetBoettcher(c, c, maxIter);
}

/**
 * Estimate the mean logarithmic stretching per iterate of a differentiable real scalar map.
 * Samples start at f^burnIn(initial) and include exactly steps consecutive states. A zero
 * derivative gives negative infinity. The finite-time result need not predict the limit.
 *
 * @param map - Scalar recurrence.
 * @param derivative - Derivative of map at a scalar state.
 * @param initial - Finite initial state.
 * @param steps - Positive sample count. At most ten million iterations including burn-in.
 * @param burnIn - Nonnegative number of initial map applications to discard.
 * @returns Mean natural logarithm of the absolute slope at the sampled states.
 * @example
 * finiteTimeLyapunovExponent(x => 2 * x, () => 2, 0, 10) // Math.log(2)
 */
export function finiteTimeLyapunovExponent(
  map: (x: number) => number,
  derivative: (x: number) => number,
  initial: number,
  steps: number,
  burnIn = 0
): number {
  if (typeof map !== 'function' || typeof derivative !== 'function') {
    throw new TypeError('finiteTimeLyapunovExponent: map and derivative must be functions');
  }
  if (
    !Number.isInteger(steps) ||
    steps < 1 ||
    !Number.isInteger(burnIn) ||
    burnIn < 0 ||
    steps + burnIn > 10_000_000
  ) {
    throw new RangeError(
      'finiteTimeLyapunovExponent: expected positive steps, nonnegative burnIn and at most 10000000 iterations'
    );
  }
  let x = initial;
  let sum = 0;
  let correction = 0;
  let critical = false;
  for (let i = 0; i < burnIn + steps; i++) {
    if (i > 0) x = map(x);
    if (!Number.isFinite(x)) throw new RangeError('finiteTimeLyapunovExponent: nonfinite state');
    if (i < burnIn) continue;
    const slope = derivative(x);
    if (!Number.isFinite(slope))
      throw new RangeError('finiteTimeLyapunovExponent: nonfinite derivative');
    if (slope === 0) {
      critical = true;
      continue;
    }
    // Compensate the sum when expansions and contractions nearly cancel.
    const increment = Math.log(Math.abs(slope)) - correction;
    const next = sum + increment;
    correction = next - sum - increment;
    sum = next;
  }
  return critical ? -Infinity : sum / steps;
}
