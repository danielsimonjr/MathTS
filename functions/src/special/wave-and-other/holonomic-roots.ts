/**
 * Mathematica-style algebraic, difference, and differential root objects:
 * - `Root(poly, index)` — canonical algebraic number root object (leaves numeric `root` solver intact)
 * - `DifferenceRoot(spec, n?)` — holonomic linear-recurrence sequence object + evaluator
 * - `DifferentialRoot(spec, x?)` — holonomic linear-ODE function object + adaptive Dormand-Prince RK5(4) evaluator
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';

// =============================================================================
// Root(poly, index) — Algebraic Number Object
// =============================================================================

/** Immutable representation of the `index`-th root of a real polynomial (Mathematica `Root`). */
export interface AlgebraicRoot {
  readonly kind: 'Root';
  /** Trimmed ascending polynomial coefficients `[c_0, c_1, ..., c_d]` for `sum c_k x^k = 0`. */
  readonly poly: readonly number[];
  /** 1-based canonical root index (`1 <= index <= degree`). */
  readonly index: number;
  /** Degree of the defining polynomial. */
  readonly degree: number;
  /** True when this root is real. */
  readonly isReal: boolean;
  /** High-precision numeric value (`number` if real, `Complex` otherwise). */
  readonly value: number | Complex;
  /** Return the numeric value if real, or `NaN` if non-real complex. */
  toNumber(): number;
  /** Return the numeric value as a `Complex` number. */
  toComplex(): Complex;
  /** String representation `Root([c_0, ...], index)`. */
  toString(): string;
}

/**
 * Parse a simple univariate polynomial string (e.g. `'x^5 - x - 1'`, `'2*x^2 - 3*x + 1'`)
 * into ascending coefficients `[c_0, c_1, ..., c_d]`.
 */
function parseSimplePolynomial(expr: string): number[] {
  const cleaned = expr.replace(/\s+/g, '');
  if (cleaned.length === 0) {
    throw new TypeError('Root: polynomial expression cannot be empty');
  }
  // Split into signed terms at '+' or '-' not preceded by '^' or 'e'/'E'
  const terms: string[] = [];
  let start = 0;
  for (let i = 1; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const prev = cleaned[i - 1];
    if ((ch === '+' || ch === '-') && prev !== '^' && prev !== 'e' && prev !== 'E') {
      terms.push(cleaned.slice(start, i));
      start = i;
    }
  }
  terms.push(cleaned.slice(start));

  const coeffMap = new Map<number, number>();
  let varName: string | null = null;
  let maxDeg = 0;

  for (const term of terms) {
    // Match optional coeff, optional variable with optional ^power
    const m =
      /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)?\*?([a-zA-Z#]\w*)?(?:\^(\d+))?$/.exec(term);
    const signOnlyVar = /^([+-])([a-zA-Z#]\w*)(?:\^(\d+))?$/.exec(term);
    let coeff: number;
    let variable: string | undefined;
    let deg: number;

    if (signOnlyVar) {
      coeff = signOnlyVar[1] === '-' ? -1 : 1;
      variable = signOnlyVar[2];
      deg = signOnlyVar[3] !== undefined ? Number(signOnlyVar[3]) : 1;
    } else if (m && (m[1] !== undefined || m[2] !== undefined)) {
      coeff = m[1] !== undefined ? Number(m[1]) : 1;
      variable = m[2];
      deg = variable !== undefined ? (m[3] !== undefined ? Number(m[3]) : 1) : 0;
    } else {
      throw new TypeError(`Root: cannot parse polynomial term "${term}" in "${expr}"`);
    }

    if (!Number.isFinite(coeff)) {
      throw new TypeError(`Root: invalid coefficient in term "${term}"`);
    }
    if (variable !== undefined) {
      if (varName === null) varName = variable;
      else if (varName !== variable) {
        throw new TypeError(
          `Root: polynomial must be univariate (found "${varName}" and "${variable}")`
        );
      }
    }
    if (deg > 200) {
      throw new RangeError(`Root: polynomial degree ${deg} exceeds supported maximum of 200`);
    }
    maxDeg = Math.max(maxDeg, deg);
    coeffMap.set(deg, (coeffMap.get(deg) ?? 0) + coeff);
  }

  const coeffs = new Array<number>(maxDeg + 1).fill(0);
  for (const [d, c] of coeffMap) {
    coeffs[d] = c;
  }
  return coeffs;
}

/** Evaluate real polynomial and derivative in ascending form at real `x` (Horner). */
function evalPolyReal(coeffs: readonly number[], x: number): [number, number] {
  const n = coeffs.length - 1;
  let p = coeffs[n];
  let dp = 0;
  for (let i = n - 1; i >= 0; i--) {
    dp = dp * x + p;
    p = p * x + coeffs[i];
  }
  return [p, dp];
}

/** Evaluate real polynomial and derivative in ascending form at complex `z` (Horner). */
function evalPolyComplex(
  coeffs: readonly number[],
  zr: number,
  zi: number
): [number, number, number, number] {
  const n = coeffs.length - 1;
  let pr = coeffs[n];
  let pi = 0;
  let dpr = 0;
  let dpi = 0;
  for (let i = n - 1; i >= 0; i--) {
    const nextDpr = dpr * zr - dpi * zi + pr;
    const nextDpi = dpr * zi + dpi * zr + pi;
    dpr = nextDpr;
    dpi = nextDpi;
    const nextPr = pr * zr - pi * zi + coeffs[i];
    const nextPi = pr * zi + pi * zr;
    pr = nextPr;
    pi = nextPi;
  }
  return [pr, pi, dpr, dpi];
}

/** Find all roots of a trimmed polynomial of degree `d >= 1` via Aberth-Ehrlich + Newton polishing. */
function findAllPolynomialRoots(coeffs: readonly number[]): Complex[] {
  const d = coeffs.length - 1;
  const lead = coeffs[d];
  // Normalize to monic
  const a = coeffs.map((c) => c / lead);

  if (d === 1) {
    return [new Complex(-a[0], 0)];
  }
  if (d === 2) {
    const b = a[1];
    const c = a[0];
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      // Citardauq stable form
      const r1 = b >= 0 ? (-b - s) / 2 : (-b + s) / 2;
      const r2 = r1 !== 0 ? c / r1 : -b;
      return [new Complex(r1, 0), new Complex(r2, 0)];
    }
    const im = Math.sqrt(-disc) / 2;
    return [new Complex(-b / 2, -im), new Complex(-b / 2, im)];
  }

  // Strip zero roots at the origin first (reduces multiplicity issues at z = 0)
  let zeroCount = 0;
  while (zeroCount < d && a[zeroCount] === 0) zeroCount++;
  const roots: Complex[] = [];
  for (let i = 0; i < zeroCount; i++) {
    roots.push(new Complex(0, 0));
  }
  if (zeroCount === d) return roots;
  const reduced = a.slice(zeroCount);
  const m = reduced.length - 1;
  if (m === 1) {
    roots.push(new Complex(-reduced[0], 0));
    return roots;
  }

  // Cauchy upper bound on root moduli
  let maxCoeff = 0;
  for (let i = 0; i < m; i++) {
    maxCoeff = Math.max(maxCoeff, Math.abs(reduced[i]));
  }
  const radius = 1 + maxCoeff;
  // Center shift -a_{m-1}/m + asymmetric angular placement to break symmetries
  const center = -reduced[m - 1] / m;
  const zr = new Float64Array(m);
  const zi = new Float64Array(m);
  for (let k = 0; k < m; k++) {
    const angle = (2 * Math.PI * k) / m + 0.1234567;
    zr[k] = center + radius * Math.cos(angle);
    zi[k] = radius * Math.sin(angle);
  }

  // Aberth-Ehrlich iteration (cubic convergence for simple roots)
  for (let iter = 0; iter < 500; iter++) {
    let maxStep = 0;
    for (let k = 0; k < m; k++) {
      const [pr, pi, dpr, dpi] = evalPolyComplex(reduced, zr[k], zi[k]);
      const pMag = Math.hypot(pr, pi);
      if (pMag < 1e-16) continue;
      const dpMag2 = dpr * dpr + dpi * dpi;
      if (dpMag2 === 0) continue;
      // w = p / p'
      const wr = (pr * dpr + pi * dpi) / dpMag2;
      const wi = (pi * dpr - pr * dpi) / dpMag2;

      // sum_{j != k} 1 / (z_k - z_j)
      let sumR = 0;
      let sumI = 0;
      for (let j = 0; j < m; j++) {
        if (j === k) continue;
        const dr = zr[k] - zr[j];
        const di = zi[k] - zi[j];
        const d2 = dr * dr + di * di;
        if (d2 > 0) {
          sumR += dr / d2;
          sumI -= di / d2;
        }
      }
      // denom = 1 - w * sum
      const denR = 1 - (wr * sumR - wi * sumI);
      const denI = -(wr * sumI + wi * sumR);
      const den2 = denR * denR + denI * denI;
      if (den2 === 0) continue;
      const stepR = (wr * denR + wi * denI) / den2;
      const stepI = (wi * denR - wr * denI) / den2;
      zr[k] -= stepR;
      zi[k] -= stepI;
      const stepMag = Math.hypot(stepR, stepI) / Math.max(1, Math.hypot(zr[k], zi[k]));
      if (stepMag > maxStep) maxStep = stepMag;
    }
    if (maxStep < 1e-15) break;
  }

  // Polish each root against the original reduced polynomial
  for (let k = 0; k < m; k++) {
    let r = zr[k];
    let im = zi[k];
    if (Math.abs(im) <= 1e-10 * Math.max(1, Math.abs(r))) {
      // Check if polishing on the real axis converges to a real root
      let rx = r;
      for (let it = 0; it < 12; it++) {
        const [p, dp] = evalPolyReal(reduced, rx);
        if (dp === 0) break;
        const dx = p / dp;
        rx -= dx;
        if (Math.abs(dx) <= 1e-16 * Math.max(1, Math.abs(rx))) break;
      }
      const [pCheck] = evalPolyReal(reduced, rx);
      if (Math.abs(pCheck) <= 1e-10 * Math.max(1, Math.pow(Math.abs(rx), m))) {
        roots.push(new Complex(rx, 0));
        continue;
      }
    }
    // Complex Newton polish
    for (let it = 0; it < 10; it++) {
      const [pr, pi, dpr, dpi] = evalPolyComplex(reduced, r, im);
      const dp2 = dpr * dpr + dpi * dpi;
      if (dp2 === 0) break;
      const dr = (pr * dpr + pi * dpi) / dp2;
      const di = (pi * dpr - pr * dpi) / dp2;
      r -= dr;
      im -= di;
      if (Math.hypot(dr, di) <= 1e-16 * Math.max(1, Math.hypot(r, im))) break;
    }
    roots.push(new Complex(r, im));
  }

  return roots;
}

/**
 * Canonical Mathematica `Root` ordering:
 * 1. All real roots first, sorted ascending.
 * 2. All non-real complex roots sorted by ascending `Re`, then ascending `|Im|`,
 *    with negative imaginary part before positive imaginary part.
 */
function sortRootsCanonical(roots: Complex[]): Array<number | Complex> {
  const reals: number[] = [];
  const complexes: Complex[] = [];
  for (const r of roots) {
    if (Math.abs(r.im) <= 1e-12 * Math.max(1, Math.abs(r.re))) {
      reals.push(r.re === 0 ? 0 : r.re);
    } else {
      complexes.push(r);
    }
  }
  reals.sort((a, b) => a - b);
  complexes.sort((a, b) => {
    if (Math.abs(a.re - b.re) > 1e-9 * Math.max(1, Math.abs(a.re), Math.abs(b.re))) {
      return a.re - b.re;
    }
    const absDiff = Math.abs(a.im) - Math.abs(b.im);
    if (Math.abs(absDiff) > 1e-9 * Math.max(1, Math.abs(a.im), Math.abs(b.im))) {
      return absDiff;
    }
    return a.im - b.im; // -i before +i
  });
  return [...reals, ...complexes];
}

/**
 * Algebraic number root object `Root(poly, index)` (Mathematica `Root`).
 *
 * Represents the `index`-th root (1-based, canonical Mathematica ordering: real roots ascending first,
 * then complex roots ordered by `(Re, |Im|, Im)`) of the polynomial `poly(x) = 0`.
 * Accepts either ascending coefficients `[c_0, c_1, ..., c_d]` (matching `polyval` and `realRoots`)
 * or a univariate polynomial string (e.g. `'x^5 - x - 1'`).
 *
 * Does not conflict with the numeric solver `root`.
 *
 * @param poly - Ascending coefficient array `[c_0, c_1, ..., c_d]` or polynomial expression string
 * @param index - 1-based canonical root index (`1 <= index <= degree`)
 * @returns Frozen `AlgebraicRoot` object with numeric `value` accurate to ~1e-15
 * @throws TypeError if `poly` or `index` has an invalid type
 * @throws RangeError if `poly` is constant/zero or `index` is out of range `[1, degree]`
 *
 * @example
 * Root([-2, 0, 1], 2).value      // 1.4142135623730951 (sqrt(2))
 * Root('x^5 - x - 1', 1).value   // 1.1673039782614187 (Bring radical)
 */
export function Root(poly: readonly number[] | string, index: number): AlgebraicRoot {
  if (typeof index !== 'number') {
    throw new TypeError('Root: index must be an integer');
  }
  let rawCoeffs: number[];
  if (typeof poly === 'string') {
    rawCoeffs = parseSimplePolynomial(poly);
  } else if (Array.isArray(poly)) {
    if (poly.length === 0) {
      throw new TypeError('Root: polynomial coefficient array cannot be empty');
    }
    rawCoeffs = [];
    for (let i = 0; i < poly.length; i++) {
      const c = poly[i];
      if (typeof c !== 'number' || !Number.isFinite(c)) {
        throw new TypeError(`Root: coefficient at index ${i} must be a finite number`);
      }
      rawCoeffs.push(c);
    }
  } else {
    throw new TypeError(
      'Root: poly must be an array of ascending coefficients or a polynomial string'
    );
  }

  // Trim trailing zero leading coefficients
  while (rawCoeffs.length > 0 && rawCoeffs[rawCoeffs.length - 1] === 0) {
    rawCoeffs.pop();
  }
  const degree = rawCoeffs.length - 1;
  if (degree < 1) {
    throw new RangeError('Root: polynomial must have degree >= 1');
  }
  if (!Number.isInteger(index) || index < 1 || index > degree) {
    throw new RangeError(`Root: index must be an integer in [1, ${degree}], got ${index}`);
  }

  const allRoots = findAllPolynomialRoots(rawCoeffs);
  const ordered = sortRootsCanonical(allRoots);
  const value = ordered[index - 1];
  const isReal = typeof value === 'number';
  const frozenPoly = Object.freeze([...rawCoeffs]);

  return Object.freeze({
    kind: 'Root' as const,
    poly: frozenPoly,
    index,
    degree,
    isReal,
    value,
    toNumber(): number {
      return typeof value === 'number' ? value : NaN;
    },
    toComplex(): Complex {
      return typeof value === 'number' ? new Complex(value, 0) : value;
    },
    toString(): string {
      return `Root([${frozenPoly.join(', ')}], ${index})`;
    },
  });
}

// =============================================================================
// Shared Coefficient Function Coercion (for DifferenceRoot & DifferentialRoot)
// =============================================================================

/** A scalar coefficient: constant number, ascending polynomial coefficients, or callback `(t) => number`. */
export type HolonomicCoeff = number | readonly number[] | ((t: number) => number);

function toCoeffFn(c: HolonomicCoeff, fnName: string, label: string): (t: number) => number {
  if (typeof c === 'number') {
    if (!Number.isFinite(c)) {
      throw new RangeError(`${fnName}: ${label} must be finite`);
    }
    return () => c;
  }
  if (typeof c === 'function') {
    return c;
  }
  if (Array.isArray(c)) {
    const arr = [...c];
    for (let i = 0; i < arr.length; i++) {
      if (typeof arr[i] !== 'number' || !Number.isFinite(arr[i])) {
        throw new TypeError(`${fnName}: ${label}[${i}] must be a finite number`);
      }
    }
    return (t: number): number => {
      let acc = 0;
      for (let i = arr.length - 1; i >= 0; i--) {
        acc = acc * t + arr[i];
      }
      return acc;
    };
  }
  throw new TypeError(`${fnName}: ${label} must be a number, number[], or function`);
}

// =============================================================================
// DifferenceRoot(spec, n?) — Holonomic Sequence Object
// =============================================================================

/** Specification of a linear recurrence `sum_{j=0}^r coeffs[j](n) * y(n + j) = rhs(n)`. */
export interface DifferenceRootSpec {
  /** Coefficients `[c_0, c_1, ..., c_r]` multiplying `y(n), y(n + 1), ..., y(n + r)` (`r >= 1`). */
  readonly coeffs: readonly HolonomicCoeff[];
  /** Optional inhomogeneous forcing term `g(n)` (default `0`). */
  readonly rhs?: HolonomicCoeff;
  /** Initial values `[y(startIndex), ..., y(startIndex + r - 1)]` (length `r`). */
  readonly initial: readonly number[];
  /** Starting integer index `n_0` (default `0`). */
  readonly startIndex?: number;
}

/** Immutable holonomic difference-root object with numeric evaluation. */
export interface DifferenceRootObject {
  readonly kind: 'DifferenceRoot';
  readonly order: number;
  readonly startIndex: number;
  readonly initial: readonly number[];
  /** Evaluate the sequence `y(n)` at integer `n` (forward or backward from `startIndex`). */
  evaluate(n: number): number;
  /** Return `[y(from), y(from + 1), ..., y(from + count - 1)]`. */
  sequence(count: number, from?: number): number[];
}

const MAX_DIFF_STEPS = 1_000_000;

/**
 * Holonomic linear recurrence sequence `DifferenceRoot(spec)` (Mathematica `DifferenceRoot`).
 *
 * Represents the sequence `y(n)` satisfying
 * `sum_{j=0}^r coeffs[j](n) * y(n + j) = rhs(n)` with initial values `y(startIndex + j) = initial[j]`.
 * When passed an optional integer `n`, evaluates and returns `y(n)` directly; otherwise returns
 * an immutable `DifferenceRootObject` with `.evaluate(n)` and `.sequence(count, from?)`.
 *
 * @param spec - Recurrence specification `{ coeffs, rhs?, initial, startIndex? }`
 * @param n - Optional integer index at which to evaluate immediately
 * @returns A `DifferenceRootObject`, or numeric value `y(n)` when `n` is supplied
 * @throws TypeError if `spec` or `n` has invalid types
 * @throws RangeError if order `< 1`, initial length mismatches order, or a leading/trailing coefficient vanishes
 *
 * @example
 * // Fibonacci: y(n + 2) - y(n + 1) - y(n) = 0, y(0) = 0, y(1) = 1
 * const fib = DifferenceRoot({ coeffs: [-1, -1, 1], initial: [0, 1] });
 * fib.evaluate(10) // 55
 */
export function DifferenceRoot(spec: DifferenceRootSpec): DifferenceRootObject;
export function DifferenceRoot(spec: DifferenceRootSpec, n: number): number;
export function DifferenceRoot(
  spec: DifferenceRootSpec,
  n?: number
): DifferenceRootObject | number {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('DifferenceRoot: spec must be an object');
  }
  if (!Array.isArray(spec.coeffs) || spec.coeffs.length < 2) {
    throw new RangeError('DifferenceRoot: coeffs must contain at least 2 entries (order >= 1)');
  }
  const order = spec.coeffs.length - 1;
  if (!Array.isArray(spec.initial) || spec.initial.length !== order) {
    throw new RangeError(`DifferenceRoot: initial must be an array of length ${order}`);
  }
  for (let i = 0; i < order; i++) {
    if (typeof spec.initial[i] !== 'number' || Number.isNaN(spec.initial[i])) {
      throw new TypeError(`DifferenceRoot: initial[${i}] must be a number`);
    }
  }
  const startIndex = spec.startIndex ?? 0;
  if (typeof startIndex !== 'number' || !Number.isInteger(startIndex)) {
    throw new TypeError('DifferenceRoot: startIndex must be an integer');
  }

  const coeffFns = spec.coeffs.map((c, j) => toCoeffFn(c, 'DifferenceRoot', `coeffs[${j}]`));
  const rhsFn = spec.rhs !== undefined ? toCoeffFn(spec.rhs, 'DifferenceRoot', 'rhs') : () => 0;
  const frozenInit = Object.freeze([...spec.initial]);

  const evalAt = (target: number): number => {
    if (typeof target !== 'number') {
      throw new TypeError('DifferenceRoot.evaluate: n must be a number');
    }
    if (Number.isNaN(target)) return NaN;
    if (!Number.isInteger(target)) {
      throw new RangeError('DifferenceRoot.evaluate: n must be an integer');
    }
    if (target >= startIndex && target < startIndex + order) {
      return frozenInit[target - startIndex];
    }
    if (Math.abs(target - startIndex) > MAX_DIFF_STEPS) {
      throw new RangeError(
        `DifferenceRoot.evaluate: |n - startIndex| exceeds supported maximum of ${MAX_DIFF_STEPS}`
      );
    }

    // Sliding window of length `order`
    const window = [...frozenInit];
    if (target >= startIndex + order) {
      for (let k = startIndex; k <= target - order; k++) {
        const lead = coeffFns[order](k);
        if (lead === 0 || !Number.isFinite(lead)) {
          throw new RangeError(`DifferenceRoot.evaluate: singular leading coefficient at n = ${k}`);
        }
        let sum = rhsFn(k);
        for (let j = 0; j < order; j++) {
          sum -= coeffFns[j](k) * window[j];
        }
        const next = sum / lead;
        for (let j = 0; j < order - 1; j++) window[j] = window[j + 1];
        window[order - 1] = next;
      }
      return window[order - 1];
    }

    // Backward stepping: solve c_0(k) * y(k) = rhs(k) - sum_{j=1}^r c_j(k) * y(k + j)
    for (let k = startIndex - 1; k >= target; k--) {
      const trail = coeffFns[0](k);
      if (trail === 0 || !Number.isFinite(trail)) {
        throw new RangeError(
          `DifferenceRoot.evaluate: singular trailing coefficient at n = ${k} (cannot step backward)`
        );
      }
      let sum = rhsFn(k);
      for (let j = 1; j <= order; j++) {
        sum -= coeffFns[j](k) * window[j - 1];
      }
      const prev = sum / trail;
      for (let j = order - 1; j >= 1; j--) window[j] = window[j - 1];
      window[0] = prev;
    }
    return window[0];
  };

  const obj: DifferenceRootObject = Object.freeze({
    kind: 'DifferenceRoot' as const,
    order,
    startIndex,
    initial: frozenInit,
    evaluate: evalAt,
    sequence(count: number, from: number = startIndex): number[] {
      if (!Number.isInteger(count) || count < 0) {
        throw new RangeError('DifferenceRoot.sequence: count must be a non-negative integer');
      }
      if (!Number.isInteger(from)) {
        throw new RangeError('DifferenceRoot.sequence: from must be an integer');
      }
      const out = new Array<number>(count);
      for (let i = 0; i < count; i++) {
        out[i] = evalAt(from + i);
      }
      return out;
    },
  });

  if (n !== undefined) {
    return obj.evaluate(n);
  }
  return obj;
}

// =============================================================================
// DifferentialRoot(spec, x?) — Holonomic ODE Function Object
// =============================================================================

/** Specification of a linear ODE `sum_{j=0}^r coeffs[j](x) * y^(j)(x) = rhs(x)`. */
export interface DifferentialRootSpec {
  /** Coefficients `[c_0, c_1, ..., c_r]` multiplying `y, y', ..., y^(r)` (`r >= 1`). */
  readonly coeffs: readonly HolonomicCoeff[];
  /** Optional inhomogeneous forcing term `g(x)` (default `0`). */
  readonly rhs?: HolonomicCoeff;
  /** Initial condition vector `[y(x0), y'(x0), ..., y^(r-1)(x0)]` (length `r`). */
  readonly initial: readonly number[];
  /** Initial point `x0` (default `0`). */
  readonly x0?: number;
}

/** Immutable holonomic differential-root object with high-accuracy numeric evaluation. */
export interface DifferentialRootObject {
  readonly kind: 'DifferentialRoot';
  readonly order: number;
  readonly x0: number;
  readonly initial: readonly number[];
  /** Evaluate `y(x)` via adaptive Dormand–Prince RK5(4) integration from `x0` to `x`. */
  evaluate(x: number): number;
  /** Evaluate `[y(x), y'(x), ..., y^(r-1)(x)]` at `x`. */
  evaluateWithDerivatives(x: number): number[];
}

/** Adaptive Dormand–Prince RK5(4) integrator for first-order system `dy/dx = f(x, y)`. */
function integrateDormandPrince(
  f: (x: number, y: readonly number[]) => number[],
  x0: number,
  y0: readonly number[],
  xEnd: number
): number[] {
  const dim = y0.length;
  if (xEnd === x0) return [...y0];
  const dir = xEnd > x0 ? 1 : -1;
  const rtol = 1e-12;
  const atol = 1e-14;
  const maxSteps = 50_000;

  let x = x0;
  let y = [...y0];
  let h = dir * Math.min(Math.abs(xEnd - x0), Math.max(1e-4, Math.abs(xEnd - x0) / 32));
  let k1 = f(x, y);

  const addScaled = (
    base: readonly number[],
    terms: Array<[number, readonly number[]]>
  ): number[] => {
    const out = new Array<number>(dim);
    for (let i = 0; i < dim; i++) {
      let s = base[i];
      for (const [w, v] of terms) s += w * v[i];
      out[i] = s;
    }
    return out;
  };

  for (let step = 0; step < maxSteps; step++) {
    const rem = xEnd - x;
    if (Math.abs(rem) <= 1e-15 * Math.max(1, Math.abs(xEnd))) break;
    if (dir * (x + h - xEnd) > 0) h = rem;

    const k2 = f(x + (1 / 5) * h, addScaled(y, [[(1 / 5) * h, k1]]));
    const k3 = f(
      x + (3 / 10) * h,
      addScaled(y, [
        [(3 / 40) * h, k1],
        [(9 / 40) * h, k2],
      ])
    );
    const k4 = f(
      x + (4 / 5) * h,
      addScaled(y, [
        [(44 / 45) * h, k1],
        [(-56 / 15) * h, k2],
        [(32 / 9) * h, k3],
      ])
    );
    const k5 = f(
      x + (8 / 9) * h,
      addScaled(y, [
        [(19372 / 6561) * h, k1],
        [(-25360 / 2187) * h, k2],
        [(64448 / 6561) * h, k3],
        [(-212 / 729) * h, k4],
      ])
    );
    const k6 = f(
      x + h,
      addScaled(y, [
        [(9017 / 3168) * h, k1],
        [(-355 / 33) * h, k2],
        [(46732 / 5247) * h, k3],
        [(49 / 176) * h, k4],
        [(-5103 / 18656) * h, k5],
      ])
    );

    const y5 = addScaled(y, [
      [(35 / 384) * h, k1],
      [(500 / 1113) * h, k3],
      [(125 / 192) * h, k4],
      [(-2187 / 6784) * h, k5],
      [(11 / 84) * h, k6],
    ]);
    const k7 = f(x + h, y5);

    // 5th vs 4th order error estimate
    let errNorm = 0;
    for (let i = 0; i < dim; i++) {
      const err =
        h *
        ((71 / 57600) * k1[i] -
          (71 / 16695) * k3[i] +
          (71 / 1920) * k4[i] -
          (17253 / 339200) * k5[i] +
          (22 / 525) * k6[i] -
          (1 / 40) * k7[i]);
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(y5[i]));
      const ratio = err / sc;
      errNorm += ratio * ratio;
    }
    errNorm = Math.sqrt(errNorm / dim);

    if (errNorm <= 1 || Math.abs(h) <= 1e-14 * Math.max(1, Math.abs(x))) {
      x += h;
      y = y5;
      k1 = k7;
      const factor = errNorm === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * Math.pow(errNorm, -0.2)));
      h *= factor;
    } else {
      const factor = Math.max(0.1, Math.min(0.5, 0.9 * Math.pow(errNorm, -0.25)));
      h *= factor;
    }
  }
  return y;
}

/**
 * Holonomic linear ODE function `DifferentialRoot(spec)` (Mathematica `DifferentialRoot`).
 *
 * Represents `y(x)` satisfying `sum_{j=0}^r coeffs[j](x) * y^(j)(x) = rhs(x)` with initial
 * conditions `y^(j)(x0) = initial[j]`. Evaluates numerically via adaptive Dormand–Prince RK5(4).
 * When called with an optional `x`, evaluates and returns `y(x)` directly; otherwise returns
 * an immutable `DifferentialRootObject`.
 *
 * @param spec - Linear ODE specification `{ coeffs, rhs?, initial, x0? }`
 * @param x - Optional real evaluation point
 * @returns A `DifferentialRootObject`, or numeric value `y(x)` when `x` is supplied
 * @throws TypeError if `spec` or `x` has invalid types
 * @throws RangeError if order `< 1`, initial length mismatches order, or leading coefficient vanishes
 *
 * @example
 * // Airy ODE y'' - x*y = 0
 * const ai = DifferentialRoot({ coeffs: [(x) => -x, 0, 1], initial: [0.3550280538878172, -0.2588194037928068] });
 * ai.evaluate(1) // ~0.1352924163128814
 */
export function DifferentialRoot(spec: DifferentialRootSpec): DifferentialRootObject;
export function DifferentialRoot(spec: DifferentialRootSpec, x: number): number;
export function DifferentialRoot(
  spec: DifferentialRootSpec,
  x?: number
): DifferentialRootObject | number {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('DifferentialRoot: spec must be an object');
  }
  if (!Array.isArray(spec.coeffs) || spec.coeffs.length < 2) {
    throw new RangeError('DifferentialRoot: coeffs must contain at least 2 entries (order >= 1)');
  }
  const order = spec.coeffs.length - 1;
  if (!Array.isArray(spec.initial) || spec.initial.length !== order) {
    throw new RangeError(`DifferentialRoot: initial must be an array of length ${order}`);
  }
  for (let i = 0; i < order; i++) {
    if (typeof spec.initial[i] !== 'number' || !Number.isFinite(spec.initial[i])) {
      throw new TypeError(`DifferentialRoot: initial[${i}] must be a finite number`);
    }
  }
  const x0 = spec.x0 ?? 0;
  if (typeof x0 !== 'number' || !Number.isFinite(x0)) {
    throw new TypeError('DifferentialRoot: x0 must be a finite number');
  }

  const coeffFns = spec.coeffs.map((c, j) => toCoeffFn(c, 'DifferentialRoot', `coeffs[${j}]`));
  const rhsFn = spec.rhs !== undefined ? toCoeffFn(spec.rhs, 'DifferentialRoot', 'rhs') : () => 0;
  const frozenInit = Object.freeze([...spec.initial]);

  const odeSystem = (t: number, state: readonly number[]): number[] => {
    const lead = coeffFns[order](t);
    if (Math.abs(lead) < 1e-300 || !Number.isFinite(lead)) {
      throw new RangeError(`DifferentialRoot: singular leading coefficient at x = ${t}`);
    }
    const deriv = new Array<number>(order);
    for (let j = 0; j < order - 1; j++) {
      deriv[j] = state[j + 1];
    }
    let top = rhsFn(t);
    for (let j = 0; j < order; j++) {
      top -= coeffFns[j](t) * state[j];
    }
    deriv[order - 1] = top / lead;
    return deriv;
  };

  const evaluateWithDerivatives = (targetX: number): number[] => {
    if (typeof targetX !== 'number') {
      throw new TypeError('DifferentialRoot.evaluate: x must be a number');
    }
    if (Number.isNaN(targetX)) return new Array<number>(order).fill(NaN);
    if (!Number.isFinite(targetX)) {
      throw new RangeError('DifferentialRoot.evaluate: x must be finite');
    }
    return integrateDormandPrince(odeSystem, x0, frozenInit, targetX);
  };

  const obj: DifferentialRootObject = Object.freeze({
    kind: 'DifferentialRoot' as const,
    order,
    x0,
    initial: frozenInit,
    evaluate(targetX: number): number {
      return evaluateWithDerivatives(targetX)[0];
    },
    evaluateWithDerivatives,
  });

  if (x !== undefined) {
    return obj.evaluate(x);
  }
  return obj;
}
