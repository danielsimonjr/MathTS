/**
 * Symbolic vector calculus (#1619): the Jacobian and Hessian matrices, divergence, curl and
 * Laplacian as expressions, the scalar and the vector potential, and the curvature of a curve.
 *
 * @packageDocumentation
 */
import { hessian as numericHessian } from '../../../../functions/src/typed/expression-adapters/numeric-derivatives.js';
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import { exDiff, exIsZero, exSubst } from '../calculus-kernel/ex-calculus.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import {
  expressionList,
  rootOfSquares,
  shortest,
  simpleText,
  variableName,
  variableNames,
} from './field-input.js';

/** `J[i][j] = d exprs[i] / d vars[j]` as expression texts. */
export function symbolicJacobian(
  exprs: readonly SymInput[],
  vars: readonly string[],
  caller = 'jacobian'
): string[][] {
  const names = variableNames(vars, caller);
  return expressionList(exprs, caller).map((f) => names.map((v) => simpleText(exDiff(f, v))));
}

/** The sum of the unmixed second derivatives as an expression text. */
export function symbolicLaplacian(expr: SymInput, vars: readonly string[]): string {
  const f = exParse(expr, 'laplacian');
  const names = variableNames(vars, 'laplacian');
  return simpleText(exAdd(...names.map((v) => exDiff(exDiff(f, v), v))));
}

/** `Σ d exprs[i] / d vars[i]` as an expression text. */
export function symbolicDivergence(exprs: readonly SymInput[], vars: readonly string[]): string {
  const names = variableNames(vars, 'divergence');
  const F = expressionList(exprs, 'divergence', names.length);
  return simpleText(exAdd(...F.map((f, i) => exDiff(f, names[i]))));
}

/** The curl of a field with three components as expression texts. */
export function symbolicCurl(
  exprs: readonly SymInput[],
  vars: readonly string[]
): [string, string, string] {
  const names = variableNames(vars, 'curl');
  if (names.length !== 3) throw new RangeError('curl: expected 3 variables');
  const [x, y, z] = curlOf(expressionList(exprs, 'curl', 3), names).map(simpleText);
  return [x, y, z];
}

function curlOf([f, g, h]: readonly Ex[], [x, y, z]: readonly string[]): Ex[] {
  return [
    exSub(exDiff(h, y), exDiff(g, z)),
    exSub(exDiff(f, z), exDiff(h, x)),
    exSub(exDiff(g, x), exDiff(f, y)),
  ];
}

/**
 * The Hessian matrix. With an expression and variable names the result is symbolic: the matrix of
 * the second partial derivatives as expression texts. With a function and a point the result is
 * the numeric matrix from central differences.
 *
 * @param f - Expression, or `f: (x: number[]) => number`
 * @param x - Variable names, or the point
 * @param h - Step of the central differences (numeric form only)
 * @returns `H[i][j]`, the second derivative by the variables `i` and `j`
 * @throws TypeError when `f` is an expression and `x` is not a list of names
 *
 * @example
 * hessian('x^2*y + y^3', ['x', 'y']) // [['2 * y', '2 * x'], ['2 * x', '6 * y']]
 * hessian(([x, y]) => x * x * y, [1, 2]) // [[4, 2], [2, 0]] up to rounding
 */
export function hessian(f: string, x: readonly string[]): string[][];
export function hessian(
  f: Parameters<typeof numericHessian>[0],
  x: readonly number[],
  h?: number
): number[][];
export function hessian(
  f: Parameters<typeof numericHessian>[0],
  x: Parameters<typeof numericHessian>[1],
  h?: number
): ReturnType<typeof numericHessian>;
export function hessian(f: unknown, x: unknown, h?: number): unknown {
  if (typeof f !== 'string') {
    const numeric = numericHessian as (f: unknown, x: unknown, h?: number) => unknown;
    return h === undefined ? numeric(f, x) : numeric(f, x, h);
  }
  const names = variableNames(x, 'hessian');
  const e = exParse(f, 'hessian');
  const rows = names.map((v) => exDiff(e, v));
  return rows.map((d, i) =>
    names.map((w, j) => simpleText(j >= i ? exDiff(d, w) : exDiff(rows[j], names[i])))
  );
}

/**
 * A scalar potential of a vector field: a function whose gradient is the field (MATLAB
 * `potential`).
 *
 * @param field - The components of the field
 * @param vars - The variables, one for each component
 * @param base - A point where the potential is 0; without it the constant is left out
 * @returns The potential, or `null` when the field is no gradient or has no closed form here
 * @throws RangeError when the numbers of components, variables and coordinates differ
 *
 * @example
 * potential(['x', 'y', 'z*exp(z)'], ['x', 'y', 'z']) // 'x^2 / 2 + y^2 / 2 + (z - 1) * exp(z)'
 * potential(['y', '-x'], ['x', 'y']) // null
 */
export function potential(
  field: readonly SymInput[],
  vars: readonly string[],
  base?: readonly SymInput[]
): string | null {
  const names = variableNames(vars, 'potential');
  const F = expressionList(field, 'potential', names.length);
  const at = base === undefined ? null : expressionList(base, 'potential', names.length);
  const f = potentialOf(F, names);
  if (f === null) return null;
  if (at === null) return simpleText(f);
  const point = Object.fromEntries(names.map((v, i) => [v, at[i]]));
  return simpleText(exSub(f, exSubst(f, point)));
}

/** The potential of `F`, or null. */
export function potentialOf(F: readonly Ex[], names: readonly string[]): Ex | null {
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      if (!exIsZero(exSub(exDiff(F[i], names[j]), exDiff(F[j], names[i])))) return null;
    }
  }
  let f: Ex = EX_ZERO;
  for (const [i, v] of names.entries()) {
    // The rest of the component does not depend on the earlier variables.
    const rest = shortest(exSub(F[i], exDiff(f, v)));
    const G = exIsZero(rest) ? EX_ZERO : antiderivative(rest, v);
    if (G === null) return null;
    f = exAdd(f, G);
  }
  return names.every((v, i) => exIsZero(exSub(exDiff(f, v), F[i]))) ? f : null;
}

/**
 * A vector potential of a field with three components: a field `A` with `curl(A)` equal to the
 * given field, and `A[2] = 0` (MATLAB `vectorPotential`).
 *
 * @param field - The three components of the field
 * @param vars - The three variables
 * @returns The components of the vector potential, or `null` when the divergence of the field is
 *   not 0 or an integral has no closed form here
 * @throws RangeError when the field or the variables do not have length 3
 *
 * @example
 * vectorPotential(['x^2*y', '-1/2*y^2*x', '-x*y*z'], ['x', 'y', 'z'])
 * // ['-y^2 * x * z / 2', '-x^2 * y * z', '0']
 */
export function vectorPotential(
  field: readonly SymInput[],
  vars: readonly string[]
): [string, string, string] | null {
  const names = variableNames(vars, 'vectorPotential');
  if (names.length !== 3) throw new RangeError('vectorPotential: expected 3 variables');
  const F = expressionList(field, 'vectorPotential', 3);
  const div = exAdd(...F.map((f, i) => exDiff(f, names[i])));
  if (!exIsZero(div)) return null;
  const [, y, z] = names;
  const from0 = (g: Ex, v: string): Ex | null => {
    const G = exIsZero(g) ? EX_ZERO : antiderivative(g, v);
    if (G === null) return null;
    try {
      return exSub(G, exSubst(G, { [v]: EX_ZERO }));
    } catch {
      // A pole at 0: the antiderivative itself also works for the components along z.
      return null;
    }
  };
  const gz = from0(F[1], z) ?? antiderivative(F[1], z);
  const fz = from0(F[0], z) ?? antiderivative(F[0], z);
  if (gz === null || fz === null) return null;
  const A1 = fz;
  // What is left of the third component does not depend on z.
  const left = shortest(exSub(F[2], exSub(exNeg(exDiff(A1, names[0])), exDiff(gz, y))));
  const H = exIsZero(left) ? EX_ZERO : (from0(left, y) ?? antiderivative(left, y));
  if (H === null) return null;
  const A = [exSub(gz, H), exNeg(A1), EX_ZERO];
  if (!curlOf(A, names).every((c, i) => exIsZero(exSub(c, F[i])))) return null;
  const [p, q] = A.map(simpleText);
  return [p, q, '0'];
}

/** Charts of the curve functions, with the Cartesian coordinates of a point. */
const CURVE_CHARTS: Record<string, (p: readonly Ex[]) => Ex[]> = {
  Cartesian: (p) => [...p],
  Polar: ([r, t]) => [exMul(r, cos(t)), exMul(r, sin(t))],
  Cylindrical: ([r, t, z]) => [exMul(r, cos(t)), exMul(r, sin(t)), z],
  Spherical: ([r, t, p]) => [exMul(r, sin(t), cos(p)), exMul(r, sin(t), sin(p)), exMul(r, cos(t))],
};

const sin = (u: Ex): Ex => exParse(`sin(${exText(u)})`, 'ArcCurvature');
const cos = (u: Ex): Ex => exParse(`cos(${exText(u)})`, 'ArcCurvature');

/**
 * The curvature of a parametric curve in any dimension (Wolfram `ArcCurvature`). A single
 * expression `f` means the plane curve `(x, f(x))`, or `r = f(t)` with `'Polar'`; the curvature is
 * not negative.
 *
 * @param curve - The coordinates of the curve, or one expression for a graph
 * @param variable - The parameter of the curve
 * @param chart - Coordinate system of the curve: `'Cartesian'` (default), `'Polar'`,
 *   `'Cylindrical'` or `'Spherical'` (radius, polar angle, azimuth)
 * @returns The curvature as an expression
 * @throws RangeError for an unknown chart, a wrong number of coordinates or a curve that is a point
 *
 * @example
 * ArcCurvature(['a*cos(t)', 'a*sin(t)', 'b*t'], 't') // 'abs(a) / (a^2 + b^2)'
 * ArcCurvature('x^2', 'x') // '2 / (4 * x^2 + 1)^(3 / 2)'
 */
export function ArcCurvature(
  curve: SymInput | readonly SymInput[],
  variable: string,
  chart = 'Cartesian'
): string {
  const t = variableName(variable, 'ArcCurvature');
  const p: Ex[] = Array.isArray(curve)
    ? expressionList(curve, 'ArcCurvature')
    : [exSym(t), exParse(curve as SymInput, 'ArcCurvature')];
  // The graph of a polar function is r = f(t)
  if (chart === 'Polar' && !Array.isArray(curve)) p.reverse();
  if (p.length < 2) throw new RangeError('ArcCurvature: a curve needs at least 2 coordinates');
  if (!Object.hasOwn(CURVE_CHARTS, chart)) {
    throw new RangeError(`ArcCurvature: unknown coordinate system '${chart}'`);
  }
  const need = chart === 'Polar' ? 2 : chart === 'Cartesian' ? p.length : 3;
  if (p.length !== need) throw new RangeError(`ArcCurvature: ${chart} needs ${need} coordinates`);
  const r = CURVE_CHARTS[chart](p);
  const d1 = r.map((c) => exDiff(c, t));
  const d2 = d1.map((c) => exDiff(c, t));
  if (d1.every(exIsZero)) throw new RangeError('ArcCurvature: the curve is a point');
  // |r' ∧ r''| / |r'|^3, the norm over the minors
  const minors: Ex[] = [];
  for (let i = 0; i < r.length; i++) {
    for (let j = i + 1; j < r.length; j++) {
      minors.push(shortest(exSub(exMul(d1[i], d2[j]), exMul(d1[j], d2[i]))));
    }
  }
  const speed = rootOfSquares(d1);
  return simpleText(exDiv(rootOfSquares(minors), exPow(speed, exRat(3))));
}

/**
 * A vector divided by its norm (Wolfram `Normalize`). Numbers give numbers; a vector with
 * expressions gives expressions. The zero vector comes back unchanged.
 *
 * @param v - The vector, or one number
 * @param norm - Another norm: a function of the vector
 * @returns The vector divided by its Euclidean norm or by `norm(v)`
 * @throws TypeError when an entry is neither a number nor an expression, or `norm` gives no number
 *
 * @example
 * Normalize([3, 4]) // [0.6, 0.8]
 * Normalize(['a', 'b']) // ['a / sqrt(a^2 + b^2)', 'b / sqrt(a^2 + b^2)']
 * Normalize([1, -4], (v) => Math.max(...v.map(Math.abs))) // [0.25, -1]
 */
export function Normalize(v: number): number;
export function Normalize(v: readonly number[], norm?: (v: number[]) => number): number[];
export function Normalize(v: readonly SymInput[]): string[];
export function Normalize(
  v: number | readonly SymInput[],
  norm?: (v: number[]) => number
): number | number[] | string[] {
  if (norm !== undefined && typeof norm !== 'function') {
    throw new TypeError('Normalize: the norm must be a function');
  }
  if (typeof v === 'number') return v === 0 ? 0 : v / Math.abs(v);
  if (!Array.isArray(v)) throw new TypeError('Normalize: expected a number or an array');
  if (v.every((c): c is number => typeof c === 'number')) {
    const size = norm ? norm([...v]) : euclidean(v);
    if (typeof size !== 'number') throw new TypeError('Normalize: the norm must give a number');
    if (size === 0) return [...v];
    // 1/size overflows for a subnormal size: scale first.
    return v.map((c) => c / size);
  }
  if (norm) throw new TypeError('Normalize: a norm function needs a vector of numbers');
  const e = expressionList(v, 'Normalize');
  const size = exSqrt(shortest(exAdd(...e.map((c) => exPow(c, EX_TWO)))));
  if (exIsZero(size)) return e.map(exText);
  return e.map((c) => simpleText(exMul(EX_ONE, exDiv(c, size))));
}

/** The Euclidean norm without overflow or underflow. */
function euclidean(v: readonly number[]): number {
  const top = v.reduce((m, c) => Math.max(m, Math.abs(c)), 0);
  if (top === 0 || !Number.isFinite(top)) return top;
  return top * Math.sqrt(v.reduce((s, c) => s + (c / top) ** 2, 0));
}
