/**
 * Cubic spline interpolation with general boundary conditions:
 * `CubicSpline` (SciPy), `spline` / `csapi` / `csape` (MATLAB),
 * and `lspline` / `pspline` (Mathcad).
 *
 * All cubic spline builders funnel through {@link buildCubicSplinePPoly}.
 * The pure natural boundary condition dispatches its interior tridiagonal
 * solve through `tridiagSolveDispatch` to preserve existing WASM dispatch
 * behavior and bit-identical backward compatibility for `cubicSpline` / `cspline`.
 *
 * @packageDocumentation
 */

import { tridiagSolveDispatch } from '../../wasm/interpolation/wasm-bridge.js';
import {
  assertFiniteArray,
  assertStrictIncreasing,
  isNumericSequence,
  solveCyclicTridiag,
  solveTridiagPivoted,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import {
  PPoly,
  evalPPForm2DScalar,
  type ExtrapolateMode,
  type PPForm,
  type PPForm2D,
} from './ppoly.js';
import {
  evaluateUnitQueries,
  readUnitSamples,
  unitInterpolant,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from './unit-samples.js';

/** Single-endpoint boundary condition specification (SciPy convention). */
export type CubicSplineSideBC =
  'not-a-knot' | 'natural' | 'clamped' | 'parabolic' | 'cubic' | readonly [1 | 2, number];

/**
 * Boundary condition specification for cubic splines.
 *
 * Supports:
 * - `'not-a-knot'` (SciPy `CubicSpline`, MATLAB `spline`/`csapi` default)
 * - `'natural'` (second derivative = 0 at both ends; existing MathTS `cubicSpline`/`cspline` default; Mathcad `lspline`)
 * - `'clamped'` (first derivative = 0 at both ends)
 * - `'periodic'` (periodic function, 1st and 2nd derivatives; requires `y[0] === y[n-1]`)
 * - `'parabolic'` (Mathcad `pspline`: zero 3rd derivative on first and last intervals)
 * - `'cubic'` (Mathcad cubic end condition; alias for `'not-a-knot'`)
 * - `[leftBC, rightBC]` pair (SciPy `((order, val), (order, val))` or side keywords)
 */
export type CubicSplineBC =
  | 'not-a-knot'
  | 'natural'
  | 'clamped'
  | 'periodic'
  | 'parabolic'
  | 'cubic'
  | readonly [CubicSplineSideBC, CubicSplineSideBC];

/** Options for {@link CubicSpline}. */
export interface CubicSplineOptions {
  /** Boundary condition (SciPy snake_case name; default `'not-a-knot'`). */
  bc_type?: CubicSplineBC;
  /** Boundary condition (camelCase alias of `bc_type`). */
  bcType?: CubicSplineBC;
  /** Extrapolation behavior (defaults to `'periodic'` for periodic BC, otherwise `true`). */
  extrapolate?: ExtrapolateMode;
}

/**
 * Callable spline evaluator returned by Mathcad-style spline builders
 * (`lspline`, `pspline`, `cspline`). Carries its underlying {@link PPoly}
 * and {@link PPForm} so it can also be passed to `interp` / `ppval` / `fnval`.
 */
export interface MathcadSplineEvaluator {
  (x: number): number;
  /** Underlying SciPy-compatible piecewise polynomial. */
  readonly ppoly: PPoly;
  /** Underlying MATLAB-compatible pp-form. */
  readonly pp: PPForm;
  /** Breakpoints. */
  readonly x: number[];
  /** Node values. */
  readonly y: number[];
  /** Boundary condition used. */
  readonly bcType: CubicSplineBC;
}

/** Callable cubic spline of Unit samples, returned by {@link lspline} and {@link pspline}. */
export interface UnitSplineEvaluator {
  (x: NumericOrUnit): NumericOrUnit;
}

/** {@link lspline} or {@link pspline} of Unit samples, or `null` when no sample is a Unit. */
function unitMathcadSpline(
  x: unknown,
  y: unknown,
  xq: unknown,
  bcType: CubicSplineBC,
  fnName: string
): UnitSplineEvaluator | NumericOrUnit | NumericOrUnit[] | null {
  const samples = readUnitSamples(fnName, x, y);
  if (samples === null) return null;
  const pp = buildCubicSplinePPoly(samples.xs, samples.ys, bcType, true, fnName);
  const at = (q: number): number => pp.evaluate(q);
  return xq === undefined
    ? unitInterpolant(fnName, samples, at)
    : evaluateUnitQueries(fnName, samples, xq, at);
}

/** Normalized single-side boundary condition. */
type NormalizedSide =
  { kind: 'not-a-knot' } | { kind: 'parabolic' } | { kind: 'deriv'; order: 1 | 2; value: number };

function normalizeSide(side: CubicSplineSideBC, fnName: string): NormalizedSide {
  if (typeof side === 'string') {
    switch (side) {
      case 'not-a-knot':
      case 'cubic':
        return { kind: 'not-a-knot' };
      case 'natural':
        return { kind: 'deriv', order: 2, value: 0 };
      case 'clamped':
        return { kind: 'deriv', order: 1, value: 0 };
      case 'parabolic':
        return { kind: 'parabolic' };
      default:
        throw new RangeError(`${fnName}: unsupported boundary condition '${String(side)}'`);
    }
  }
  if (Array.isArray(side) && side.length === 2) {
    const order = side[0];
    const value = side[1];
    if (order !== 1 && order !== 2) {
      throw new RangeError(`${fnName}: derivative order in bc_type must be 1 or 2`);
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new RangeError(`${fnName}: derivative value in bc_type must be finite`);
    }
    return { kind: 'deriv', order, value };
  }
  throw new TypeError(`${fnName}: invalid bc_type side specification`);
}

/** Convert knot slopes `s` on intervals `h` to a power-basis `PPoly`. */
function slopesToPPoly(
  xs: readonly number[],
  ys: readonly number[],
  h: readonly number[],
  delta: readonly number[],
  s: readonly number[],
  extrapolate: ExtrapolateMode
): PPoly {
  const m = xs.length - 1;
  const c0 = new Array<number>(m);
  const c1 = new Array<number>(m);
  const c2 = new Array<number>(m);
  const c3 = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const hi = h[i];
    c3[i] = ys[i];
    c2[i] = s[i];
    c1[i] = (3 * delta[i] - 2 * s[i] - s[i + 1]) / hi;
    c0[i] = (s[i] + s[i + 1] - 2 * delta[i]) / (hi * hi);
  }
  return new PPoly([c0, c1, c2, c3], xs, extrapolate);
}

/**
 * Core cubic spline builder returning a {@link PPoly} for any supported boundary condition.
 *
 * Uses `tridiagSolveDispatch` when `bcType === 'natural'` and `xs.length >= 3`, preserving
 * exact numerical identity with MathTS's original natural cubic spline and WASM dispatch tests.
 *
 * @param xInput - Strictly increasing x-coordinates
 * @param yInput - Corresponding y-values
 * @param bcType - Boundary condition (default `'natural'`)
 * @param extrapolate - Optional extrapolation override
 * @param fnName - Caller name for diagnostics
 * @returns Fitted {@link PPoly}
 */
export function buildCubicSplinePPoly(
  xInput: SplineVectorInput,
  yInput: SplineVectorInput,
  bcType: CubicSplineBC = 'natural',
  extrapolate?: ExtrapolateMode,
  fnName = 'CubicSpline'
): PPoly {
  const xs = toNumericArray(fnName, xInput, 'x');
  const ys = toNumericArray(fnName, yInput, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError(`${fnName}: x and y must have the same length`);
  }
  assertStrictIncreasing(fnName, xs, 2, 'x');
  assertFiniteArray(fnName, ys, 'y');

  const n = xs.length;
  const m = n - 1;
  const h = new Array<number>(m);
  const delta = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }

  // Periodic spline
  if (bcType === 'periodic') {
    const extrap: ExtrapolateMode = extrapolate ?? 'periodic';
    const scale = Math.max(1, Math.abs(ys[0]), Math.abs(ys[n - 1]));
    if (Math.abs(ys[0] - ys[n - 1]) > 1e-12 * scale) {
      throw new RangeError(`${fnName}: periodic spline requires y[0] === y[n - 1]`);
    }
    if (n === 2) {
      return new PPoly([[0], [0], [0], [ys[0]]], xs, extrap);
    }
    if (n === 3) {
      // Unique periodic cubic with 2 intervals: S'(x0)=S'(x2), S''(x0)=S''(x2)
      // At i=0: h0*s1 + 2*(h1+h0)*s0 + h1*s1 = 3*(h0*d1 + h1*d0)
      // At i=1: h1*s0 + 2*(h0+h1)*s1 + h0*s0 = 3*(h1*d0 + h0*d1)
      const a00 = 2 * (h[1] + h[0]);
      const a01 = h[0] + h[1];
      const r0 = 3 * (h[0] * delta[1] + h[1] * delta[0]);
      const det = a00 * a00 - a01 * a01;
      const s0 = ((a00 - a01) * r0) / det;
      return slopesToPPoly(xs, ys, h, delta, [s0, s0, s0], extrap);
    }
    const lower = new Array<number>(m - 1);
    const diag = new Array<number>(m);
    const upper = new Array<number>(m - 1);
    const rhs = new Array<number>(m);
    for (let i = 0; i < m; i++) {
      const hPrev = h[(i - 1 + m) % m];
      const hCurr = h[i];
      const dPrev = delta[(i - 1 + m) % m];
      const dCurr = delta[i];
      diag[i] = 2 * (hPrev + hCurr);
      rhs[i] = 3 * (hCurr * dPrev + hPrev * dCurr);
      if (i > 0) lower[i - 1] = hCurr;
      if (i < m - 1) upper[i] = hPrev;
    }
    const cornerTR = h[0]; // row 0, col m-1
    const cornerBL = h[m - 2]; // Wait: row m-1 has h_{m-1} * s_{m-2} + 2(h_{m-2}+h_{m-1}) s_{m-1} + h_{m-2} s_0
    const sReduced = solveCyclicTridiag(lower, diag, upper, cornerBL, cornerTR, rhs, fnName);
    const s = [...sReduced, sReduced[0]];
    return slopesToPPoly(xs, ys, h, delta, s, extrap);
  }

  const extrap: ExtrapolateMode = extrapolate ?? true;

  // Fast natural-spline path via tridiagSolveDispatch (preserves WASM dispatch & exact numbers)
  if (bcType === 'natural' && n >= 3) {
    const numInterior = m - 1;
    const rhsArr = new Float64Array(numInterior);
    const diagArr = new Float64Array(numInterior);
    const lowerArr = new Float64Array(Math.max(0, numInterior - 1));
    const upperArr = new Float64Array(Math.max(0, numInterior - 1));
    for (let i = 0; i < numInterior; i++) {
      const row = i + 1;
      rhsArr[i] =
        (3 / h[row]) * (ys[row + 1] - ys[row]) - (3 / h[row - 1]) * (ys[row] - ys[row - 1]);
      diagArr[i] = 2 * (h[i] + h[i + 1]);
    }
    for (let i = 0; i < numInterior - 1; i++) {
      lowerArr[i] = h[i + 1];
      upperArr[i] = h[i + 1];
    }
    const cInterior = tridiagSolveDispatch(diagArr, lowerArr, upperArr, rhsArr);
    const cArr = new Array<number>(n).fill(0);
    for (let i = 0; i < numInterior; i++) cArr[i + 1] = cInterior[i];

    const c0 = new Array<number>(m);
    const c1 = new Array<number>(m);
    const c2 = new Array<number>(m);
    const c3 = new Array<number>(m);
    for (let j = 0; j < m; j++) {
      c3[j] = ys[j];
      c2[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (cArr[j + 1] + 2 * cArr[j])) / 3;
      c1[j] = cArr[j];
      c0[j] = (cArr[j + 1] - cArr[j]) / (3 * h[j]);
    }
    return new PPoly([c0, c1, c2, c3], xs, extrap);
  }

  let leftSide: NormalizedSide;
  let rightSide: NormalizedSide;
  if (typeof bcType === 'string') {
    leftSide = normalizeSide(bcType, fnName);
    rightSide = normalizeSide(bcType, fnName);
  } else if (Array.isArray(bcType) && bcType.length === 2) {
    leftSide = normalizeSide(bcType[0], fnName);
    rightSide = normalizeSide(bcType[1], fnName);
  } else {
    throw new TypeError(`${fnName}: invalid bc_type`);
  }

  // Special case n === 2 (1 interval)
  if (n === 2) {
    const h0 = h[0];
    const d0 = delta[0];
    // Handle boundary combinations on single interval
    if (leftSide.kind === 'not-a-knot' || leftSide.kind === 'parabolic') {
      if (rightSide.kind === 'not-a-knot' || rightSide.kind === 'parabolic') {
        return new PPoly([[0], [0], [d0], [ys[0]]], xs, extrap);
      }
      // Single quadratic matching right derivative condition
      if (rightSide.order === 1) {
        // S(x) = a2 dx^2 + a1 dx + y0; S(h0)=y1 -> a2 h0 + a1 = d0; S'(h0)=2 a2 h0 + a1 = v
        const a2 = (rightSide.value - d0) / h0;
        const a1 = d0 - a2 * h0;
        return new PPoly([[0], [a2], [a1], [ys[0]]], xs, extrap);
      }
      const a2 = rightSide.value / 2;
      const a1 = d0 - a2 * h0;
      return new PPoly([[0], [a2], [a1], [ys[0]]], xs, extrap);
    }
    if (rightSide.kind === 'not-a-knot' || rightSide.kind === 'parabolic') {
      if (leftSide.order === 1) {
        const a1 = leftSide.value;
        const a2 = (d0 - a1) / h0;
        return new PPoly([[0], [a2], [a1], [ys[0]]], xs, extrap);
      }
      const a2 = leftSide.value / 2;
      const a1 = d0 - a2 * h0;
      return new PPoly([[0], [a2], [a1], [ys[0]]], xs, extrap);
    }
    // Both sides have explicit derivative orders 1 or 2 -> 2x2 system for [s0, s1]
    const row0 =
      leftSide.order === 1 ? [1, 0, leftSide.value] : [2, 1, 3 * d0 - 0.5 * h0 * leftSide.value];
    const row1 =
      rightSide.order === 1 ? [0, 1, rightSide.value] : [1, 2, 3 * d0 + 0.5 * h0 * rightSide.value];
    const det = row0[0] * row1[1] - row0[1] * row1[0];
    const s0 = (row0[2] * row1[1] - row0[1] * row1[2]) / det;
    const s1 = (row0[0] * row1[2] - row0[2] * row1[0]) / det;
    return slopesToPPoly(xs, ys, h, delta, [s0, s1], extrap);
  }

  // Special case n === 3 with both sides not-a-knot -> unique quadratic through all 3 points
  if (n === 3 && leftSide.kind === 'not-a-knot' && rightSide.kind === 'not-a-knot') {
    const h0 = h[0];
    const h1 = h[1];
    const a2 = (delta[1] - delta[0]) / (h0 + h1);
    const a1_0 = delta[0] - a2 * h0;
    const a1_1 = a1_0 + 2 * a2 * h0;
    return new PPoly(
      [
        [0, 0],
        [a2, a2],
        [a1_0, a1_1],
        [ys[0], ys[1]],
      ],
      xs,
      extrap
    );
  }

  // General tridiagonal slope system of size n x n
  const lower = new Array<number>(n - 1).fill(0);
  const diag = new Array<number>(n).fill(0);
  const upper = new Array<number>(n - 1).fill(0);
  const rhs = new Array<number>(n).fill(0);

  // Interior rows 1 .. n - 2
  for (let i = 1; i < n - 1; i++) {
    lower[i - 1] = h[i];
    diag[i] = 2 * (h[i - 1] + h[i]);
    upper[i] = h[i - 1];
    rhs[i] = 3 * (h[i] * delta[i - 1] + h[i - 1] * delta[i]);
  }

  // Left boundary row 0
  if (leftSide.kind === 'not-a-knot') {
    diag[0] = h[1];
    upper[0] = h[0] + h[1];
    rhs[0] = ((3 * h[0] + 2 * h[1]) * h[1] * delta[0] + h[0] * h[0] * delta[1]) / (h[0] + h[1]);
  } else if (leftSide.kind === 'parabolic') {
    diag[0] = 1;
    upper[0] = 1;
    rhs[0] = 2 * delta[0];
  } else if (leftSide.order === 1) {
    diag[0] = 1;
    upper[0] = 0;
    rhs[0] = leftSide.value;
  } else {
    diag[0] = 2;
    upper[0] = 1;
    rhs[0] = 3 * delta[0] - 0.5 * h[0] * leftSide.value;
  }

  // Right boundary row n - 1
  if (rightSide.kind === 'not-a-knot') {
    const hm1 = h[m - 1];
    const hm2 = h[m - 2];
    lower[n - 2] = hm2 + hm1;
    diag[n - 1] = hm2;
    rhs[n - 1] =
      (hm1 * hm1 * delta[m - 2] + (2 * hm2 + 3 * hm1) * hm2 * delta[m - 1]) / (hm2 + hm1);
  } else if (rightSide.kind === 'parabolic') {
    lower[n - 2] = 1;
    diag[n - 1] = 1;
    rhs[n - 1] = 2 * delta[m - 1];
  } else if (rightSide.order === 1) {
    lower[n - 2] = 0;
    diag[n - 1] = 1;
    rhs[n - 1] = rightSide.value;
  } else {
    lower[n - 2] = 1;
    diag[n - 1] = 2;
    rhs[n - 1] = 3 * delta[m - 1] + 0.5 * h[m - 1] * rightSide.value;
  }

  const s = solveTridiagPivoted(lower, diag, upper, rhs, fnName);
  return slopesToPPoly(xs, ys, h, delta, s, extrap);
}

/**
 * Cubic spline data interpolator (SciPy `scipy.interpolate.CubicSpline` parity).
 *
 * Extends {@link PPoly}, inheriting `evaluate`, `derivative`, `antiderivative`,
 * `integrate`, `roots`, `extend`, and `toPPForm`.
 *
 * Defaults to `bc_type = 'not-a-knot'` (matching SciPy).
 *
 * @example
 * const cs = new CubicSpline([0, 1, 2, 3], [0, 1, 4, 9], { bc_type: 'not-a-knot' });
 * cs.evaluate(1.5); // 2.25
 * cs.derivative().evaluate(1.5); // 3
 */
export class CubicSpline extends PPoly {
  /** Boundary condition applied to build this spline. */
  public readonly bcType: CubicSplineBC;

  /**
   * Construct an interpolating cubic spline.
   *
   * @param x - Strictly increasing x-coordinates (length >= 2)
   * @param y - Corresponding y-values
   * @param options - Boundary condition (`bc_type` / `bcType`, default `'not-a-knot'`) and `extrapolate`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    options: CubicSplineOptions | CubicSplineBC = {}
  ) {
    let bc: CubicSplineBC = 'not-a-knot';
    let extrap: ExtrapolateMode | undefined;
    if (typeof options === 'string' || Array.isArray(options)) {
      bc = options as CubicSplineBC;
    } else {
      const opts = options as CubicSplineOptions;
      bc = opts.bc_type ?? opts.bcType ?? 'not-a-knot';
      extrap = opts.extrapolate;
    }
    const built = buildCubicSplinePPoly(x, y, bc, extrap, 'CubicSpline');
    super(built.c, built.x, built.extrapolate);
    this.bcType = bc;
  }
}

/**
 * MATLAB-compatible cubic spline interpolation (`spline`).
 *
 * Uses not-a-knot end conditions by default. Following MATLAB's convention,
 * if `y.length === x.length + 2`, `y[0]` and `y[y.length - 1]` are used as
 * clamped endpoint slopes (complete cubic spline).
 *
 * - When `xq` is omitted, returns a MATLAB {@link PPForm}.
 * - When `xq` is a number, returns a number.
 * - When `xq` is a vector, returns `number[]`.
 *
 * @param x - Strictly increasing x-coordinates
 * @param y - Corresponding y-values (length `x.length` or `x.length + 2` for end slopes)
 * @param xq - Optional query point(s)
 * @returns A {@link PPForm} when `xq` omitted, or interpolated value(s)
 */
export function spline(x: SplineVectorInput, y: SplineVectorInput): PPForm;
export function spline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number;
export function spline(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[];
export function spline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  xq?: number | SplineVectorInput
): PPForm | number | number[] {
  const xs = toNumericArray('spline', x, 'x');
  const ys = toNumericArray('spline', y, 'y');
  let pp: PPoly;
  if (ys.length === xs.length + 2) {
    const leftSlope = ys[0];
    const rightSlope = ys[ys.length - 1];
    pp = buildCubicSplinePPoly(
      xs,
      ys.slice(1, -1),
      [
        [1, leftSlope],
        [1, rightSlope],
      ],
      true,
      'spline'
    );
  } else {
    pp = buildCubicSplinePPoly(xs, ys, 'not-a-knot', true, 'spline');
  }
  if (xq === undefined) return pp.toPPForm();
  return typeof xq === 'number' ? pp.evaluate(xq) : pp.evaluate(xq);
}

/** Build a 2-D tensor-product not-a-knot cubic spline `PPForm2D` from grid `(xs, ys, Z)`. */
function buildTensorCubicPP2D(
  xs: readonly number[],
  ys: readonly number[],
  Z: readonly (readonly number[])[],
  fnName: string
): PPForm2D {
  assertStrictIncreasing(fnName, xs, 2, 'x');
  assertStrictIncreasing(fnName, ys, 2, 'y');
  if (Z.length !== xs.length || Z.some((row) => row.length !== ys.length)) {
    throw new RangeError(`${fnName}: 2-D value matrix must have shape [x.length, y.length]`);
  }
  const nx = xs.length;
  const ny = ys.length;
  const px = nx - 1;
  const py = ny - 1;

  // Step 1: Fit cubic splines along y for each x_i -> gives [nx][py][4]
  const yCoeffs: number[][][] = new Array(nx);
  for (let i = 0; i < nx; i++) {
    const ppY = buildCubicSplinePPoly(ys, Z[i], 'not-a-knot', true, fnName);
    const piecesY: number[][] = new Array(py);
    for (let jy = 0; jy < py; jy++) {
      piecesY[jy] = [ppY.c[0][jy], ppY.c[1][jy], ppY.c[2][jy], ppY.c[3][jy]];
    }
    yCoeffs[i] = piecesY;
  }

  // Step 2: For each y-piece jy and y-power oy, fit cubic spline along x
  const coefs: number[][][][] = Array.from({ length: px }, () =>
    Array.from({ length: py }, () => Array.from({ length: 4 }, () => new Array<number>(4).fill(0)))
  );
  for (let jy = 0; jy < py; jy++) {
    for (let oy = 0; oy < 4; oy++) {
      const col = new Array<number>(nx);
      for (let i = 0; i < nx; i++) col[i] = yCoeffs[i][jy][oy];
      const ppX = buildCubicSplinePPoly(xs, col, 'not-a-knot', true, fnName);
      for (let ix = 0; ix < px; ix++) {
        for (let ox = 0; ox < 4; ox++) {
          coefs[ix][jy][ox][oy] = ppX.c[ox][ix];
        }
      }
    }
  }

  return {
    form: 'pp2d',
    breaks: [[...xs], [...ys]],
    coefs,
    pieces: [px, py],
    order: [4, 4],
    dim: 1,
  };
}

/**
 * MATLAB Curve Fitting Toolbox cubic spline interpolant (`csapi`) with not-a-knot
 * end conditions.
 *
 * Supports both 1-D `(x, y, xq?)` and 2-D gridded `([x, y], z, [xq, yq]?)` interpolation.
 *
 * @param x - 1-D breakpoints or 2-D grid pair `[xs, ys]`
 * @param y - 1-D values or 2-D value matrix `z[i][j] = f(xs[i], ys[j])`
 * @param xq - Optional query point(s)
 * @returns A {@link PPForm} / {@link PPForm2D} when `xq` omitted, or evaluated values
 */
export function csapi(x: SplineVectorInput, y: SplineVectorInput): PPForm;
export function csapi(x: SplineVectorInput, y: SplineVectorInput, xq: number): number;
export function csapi(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[];
export function csapi(
  x: readonly [SplineVectorInput, SplineVectorInput],
  y: readonly (readonly number[])[]
): PPForm2D;
export function csapi(
  x: readonly [SplineVectorInput, SplineVectorInput],
  y: readonly (readonly number[])[],
  xq: readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput]
): number | number[][];
export function csapi(
  x: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput],
  y: SplineVectorInput | readonly (readonly number[])[],
  xq?:
    | number
    | SplineVectorInput
    | readonly [number, number]
    | readonly [SplineVectorInput, SplineVectorInput]
): PPForm | PPForm2D | number | number[] | number[][] {
  if (Array.isArray(x) && x.length === 2 && isNumericSequence(x[0])) {
    const xs = toNumericArray('csapi', x[0], 'x[0]');
    const ys = toNumericArray('csapi', x[1], 'x[1]');
    const Z = toNumericMatrix('csapi', y, 'z');
    const pp2 = buildTensorCubicPP2D(xs, ys, Z, 'csapi');
    if (xq === undefined) return pp2;
    if (!Array.isArray(xq) || xq.length !== 2) {
      throw new TypeError('csapi: 2-D query must be [x, y] or [xs, ys]');
    }
    if (typeof xq[0] === 'number' && typeof xq[1] === 'number') {
      return evalPPForm2DScalar(pp2, xq[0], xq[1]);
    }
    const qx = toNumericArray('csapi', xq[0], 'xq[0]');
    const qy = toNumericArray('csapi', xq[1], 'xq[1]');
    return qx.map((xv) => qy.map((yv) => evalPPForm2DScalar(pp2, xv, yv)));
  }
  const x1 = x as SplineVectorInput;
  const y1 = y as SplineVectorInput;
  if (xq === undefined) return spline(x1, y1);
  if (typeof xq === 'number') return spline(x1, y1, xq);
  return spline(x1, y1, xq as SplineVectorInput);
}

/** MATLAB `csape` end-condition keyword. */
export type CsapeCondition =
  | 'complete'
  | 'clamped'
  | 'not-a-knot'
  | 'periodic'
  | 'second'
  | 'variational'
  | 'natural'
  | 'parabolic'
  | readonly [1 | 2, 1 | 2];

/**
 * MATLAB Curve Fitting Toolbox cubic spline interpolation with end conditions (`csape`).
 *
 * Supported conditions:
 * - `'complete'` / `'clamped'`: specified first derivatives at endpoints (default `[0, 0]`, or from `y` of length `x.length + 2`, or `valconds`)
 * - `'not-a-knot'`: continuous third derivative at `x[1]` and `x[n - 2]`
 * - `'periodic'`: periodic spline
 * - `'second'`: specified second derivatives at endpoints (default `[0, 0]`, or `valconds`)
 * - `'variational'` / `'natural'`: zero second derivatives at endpoints
 * - `'parabolic'`: zero third derivative on end pieces
 * - `[orderLeft, orderRight]` with `valconds: [valLeft, valRight]`
 *
 * @param x - Strictly increasing x-coordinates
 * @param y - Corresponding y-values (or length `x.length + 2` encoding endpoint values)
 * @param conds - End condition name or `[leftOrder, rightOrder]` pair (default `'complete'` / `'not-a-knot'` when no end values)
 * @param valconds - Optional `[leftVal, rightVal]` derivative values
 * @returns MATLAB {@link PPForm}
 */
export function csape(
  x: SplineVectorInput,
  y: SplineVectorInput,
  conds: CsapeCondition = 'complete',
  valconds?: readonly [number, number]
): PPForm {
  const xs = toNumericArray('csape', x, 'x');
  let ys = toNumericArray('csape', y, 'y');
  let endVals: readonly [number, number] | undefined = valconds;
  if (ys.length === xs.length + 2) {
    endVals = [ys[0], ys[ys.length - 1]];
    ys = ys.slice(1, -1);
  }

  let bc: CubicSplineBC;
  if (Array.isArray(conds)) {
    const vals = endVals ?? [0, 0];
    bc = [
      [conds[0], vals[0]],
      [conds[1], vals[1]],
    ];
  } else {
    switch (conds) {
      case 'complete':
      case 'clamped': {
        const vals = endVals ?? [0, 0];
        bc = [
          [1, vals[0]],
          [1, vals[1]],
        ];
        break;
      }
      case 'second': {
        const vals = endVals ?? [0, 0];
        bc = [
          [2, vals[0]],
          [2, vals[1]],
        ];
        break;
      }
      case 'variational':
      case 'natural':
        bc = 'natural';
        break;
      case 'not-a-knot':
        bc = 'not-a-knot';
        break;
      case 'periodic':
        bc = 'periodic';
        break;
      case 'parabolic':
        bc = 'parabolic';
        break;
      default:
        throw new RangeError(`csape: unknown end condition '${String(conds)}'`);
    }
  }

  return buildCubicSplinePPoly(xs, ys, bc, undefined, 'csape').toPPForm();
}

/** Build a Mathcad-style callable spline evaluator with attached metadata. */
function makeMathcadSpline(
  xs: SplineVectorInput,
  ys: SplineVectorInput,
  bcType: CubicSplineBC,
  fnName: string
): MathcadSplineEvaluator {
  const xArr = toNumericArray(fnName, xs, 'x');
  const yArr = toNumericArray(fnName, ys, 'y');
  const ppoly = buildCubicSplinePPoly(xArr, yArr, bcType, true, fnName);
  const pp = ppoly.toPPForm();
  const fn = ((q: number): number => ppoly.evaluate(q)) as MathcadSplineEvaluator;
  Object.defineProperties(fn, {
    ppoly: { value: ppoly, enumerable: true },
    pp: { value: pp, enumerable: true },
    x: { value: xArr, enumerable: true },
    y: { value: yArr, enumerable: true },
    bcType: { value: bcType, enumerable: true },
  });
  return fn;
}

/**
 * Mathcad linear-endpoint (natural) cubic spline (`lspline`).
 *
 * Sets the second derivative to zero at both endpoints (`S''(x_0) = S''(x_{n-1}) = 0`).
 * The samples may be Units: the queries then have the dimension of `x` and the values the unit of `y`.
 *
 * @param x - Strictly increasing x-coordinates
 * @param y - Corresponding y-values
 * @param xq - Optional evaluation point(s); omit to obtain a callable evaluator
 * @returns Callable {@link MathcadSplineEvaluator} or evaluated value(s)
 */
export function lspline(x: SplineVectorInput, y: SplineVectorInput): MathcadSplineEvaluator;
export function lspline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number;
export function lspline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  xq: SplineVectorInput
): number[];
export function lspline(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitSplineEvaluator;
export function lspline(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  xq: NumericOrUnit
): NumericOrUnit;
export function lspline(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  xq: NumericOrUnitVector
): NumericOrUnit[];
export function lspline(
  x: SplineVectorInput | NumericOrUnitVector,
  y: SplineVectorInput | NumericOrUnitVector,
  xq?: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector
):
  | MathcadSplineEvaluator
  | number
  | number[]
  | UnitSplineEvaluator
  | NumericOrUnit
  | NumericOrUnit[] {
  const withUnits = unitMathcadSpline(x, y, xq, 'natural', 'lspline');
  if (withUnits !== null) return withUnits;
  const [xs, ys, q] = [x, y, xq] as [
    SplineVectorInput,
    SplineVectorInput,
    number | SplineVectorInput | undefined,
  ];
  const ev = makeMathcadSpline(xs, ys, 'natural', 'lspline');
  if (q === undefined) return ev;
  return typeof q === 'number' ? ev.ppoly.evaluate(q) : ev.ppoly.evaluate(q);
}

/**
 * Mathcad parabolic-endpoint cubic spline (`pspline`).
 *
 * Constrains the first and last pieces to be quadratic (`S''' = 0` on the boundary
 * intervals, equivalently `S''(x_0) = S''(x_1)` and `S''(x_{n-1}) = S''(x_{n-2})`).
 * The samples may be Units: the queries then have the dimension of `x` and the values the unit of `y`.
 *
 * @param x - Strictly increasing x-coordinates
 * @param y - Corresponding y-values
 * @param xq - Optional evaluation point(s); omit to obtain a callable evaluator
 * @returns Callable {@link MathcadSplineEvaluator} or evaluated value(s)
 */
export function pspline(x: SplineVectorInput, y: SplineVectorInput): MathcadSplineEvaluator;
export function pspline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number;
export function pspline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  xq: SplineVectorInput
): number[];
export function pspline(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitSplineEvaluator;
export function pspline(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  xq: NumericOrUnit
): NumericOrUnit;
export function pspline(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  xq: NumericOrUnitVector
): NumericOrUnit[];
export function pspline(
  x: SplineVectorInput | NumericOrUnitVector,
  y: SplineVectorInput | NumericOrUnitVector,
  xq?: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector
):
  | MathcadSplineEvaluator
  | number
  | number[]
  | UnitSplineEvaluator
  | NumericOrUnit
  | NumericOrUnit[] {
  const withUnits = unitMathcadSpline(x, y, xq, 'parabolic', 'pspline');
  if (withUnits !== null) return withUnits;
  const [xs, ys, q] = [x, y, xq] as [
    SplineVectorInput,
    SplineVectorInput,
    number | SplineVectorInput | undefined,
  ];
  const ev = makeMathcadSpline(xs, ys, 'parabolic', 'pspline');
  if (q === undefined) return ev;
  return typeof q === 'number' ? ev.ppoly.evaluate(q) : ev.ppoly.evaluate(q);
}
