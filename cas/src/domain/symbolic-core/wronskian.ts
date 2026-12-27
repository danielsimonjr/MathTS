/**
 * Symbolic and numeric Wronskian determinant (Wolfram Language `Wronskian` parity).
 *
 * For functions `f_1, ..., f_n` of `x`, computes:
 *
 *   W(f_1, ..., f_n)(x) = det [ d^k f_j / dx^k ]_{0 <= k < n, 1 <= j <= n}
 *
 * Supports:
 * - Symbolic expression strings (or AST nodes) via MathTS's exact `derivative` and `simplify`
 *   pipeline plus algebraic/Pythagorean simplification (`sin(x)^2 + cos(x)^2 → 1`,
 *   `cosh(x)^2 - sinh(x)^2 → 1`), optionally evaluated at a numeric point `x0`.
 * - Callable JavaScript functions `Array<(x: number) => number>` evaluated numerically at `x0`
 *   using Richardson-extrapolated central finite differences and pivoted Gaussian elimination.
 *
 * @packageDocumentation
 */

import {
  derivative as factoryDerivative,
  simplify as factorySimplify,
} from '../../../../functions/src/factories/index.js';
import { simplifyPolynomialText } from '../../../../functions/src/typed/polynomial/canonical-form.js';
import { compileAt, _evalNumeric, type ParsedNode } from './helpers.js';

/** Options for {@link Wronskian}. */
export interface WronskianOptions {
  /** Optional point `x0` at which to numerically evaluate the Wronskian determinant. */
  at?: number;
  /** Base finite-difference step for callable numeric functions (default `1e-3`). */
  step?: number;
  /** Simplify the resulting symbolic determinant string (default `true`). */
  simplify?: boolean;
}

function nodeToString(expr: string | ParsedNode): string {
  if (typeof expr === 'string') {
    const trimmed = expr.trim();
    if (trimmed === '') throw new RangeError('Wronskian: expression strings must be non-empty');
    return trimmed;
  }
  if (expr !== null && typeof expr === 'object' && typeof expr.toString === 'function') {
    return expr.toString();
  }
  throw new TypeError('Wronskian: expressions must be strings, AST nodes, or functions');
}

function symbolicDerivative(expr: string, variable: string): string {
  const d: unknown = factoryDerivative(expr, variable);
  const raw = typeof d === 'string' ? d : String(d);
  const simp: unknown = factorySimplify(raw);
  return typeof simp === 'string' ? simp : String(simp);
}

/** Multiply two symbolic expressions, short-circuiting 0 and ±1. */
function symMul(a: string, b: string): string {
  if (a === '0' || b === '0') return '0';
  if (a === '1') return b;
  if (b === '1') return a;
  if (a === '-1') return `-(${b})`;
  if (b === '-1') return `-(${a})`;
  return `(${a}) * (${b})`;
}

/** Combine signed symbolic terms into a sum expression. */
function symSum(terms: Array<{ sign: 1 | -1; expr: string }>): string {
  const nonZero = terms.filter((t) => t.expr !== '0');
  if (nonZero.length === 0) return '0';
  let acc = nonZero[0].sign === 1 ? nonZero[0].expr : `-(${nonZero[0].expr})`;
  for (let i = 1; i < nonZero.length; i++) {
    acc += nonZero[i].sign === 1 ? ` + (${nonZero[i].expr})` : ` - (${nonZero[i].expr})`;
  }
  return acc;
}

/** Exact symbolic determinant via Laplace cofactor expansion (fast for small/medium Wronskians). */
function symbolicDet(M: readonly (readonly string[])[]): string {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) {
    return symSum([
      { sign: 1, expr: symMul(M[0][0], M[1][1]) },
      { sign: -1, expr: symMul(M[0][1], M[1][0]) },
    ]);
  }
  const terms: Array<{ sign: 1 | -1; expr: string }> = [];
  for (let j = 0; j < n; j++) {
    if (M[0][j] === '0') continue;
    const minor: string[][] = [];
    for (let r = 1; r < n; r++) {
      const row: string[] = [];
      for (let c = 0; c < n; c++) {
        if (c !== j) row.push(M[r][c]);
      }
      minor.push(row);
    }
    const sub = symbolicDet(minor);
    if (sub !== '0') {
      terms.push({ sign: j % 2 === 0 ? 1 : -1, expr: symMul(M[0][j], sub) });
    }
  }
  return symSum(terms);
}

/** Simplify a symbolic Wronskian expression, including Pythagorean trig/hyperbolic identities. */
function simplifyWronskianExpr(expr: string, variable: string): string {
  const trigRules: Array<{ l: string; r: string }> = [
    { l: 'sin(n)^2 + cos(n)^2', r: '1' },
    { l: 'cos(n)^2 + sin(n)^2', r: '1' },
    { l: '-sin(n)^2 - cos(n)^2', r: '-1' },
    { l: '-cos(n)^2 - sin(n)^2', r: '-1' },
    { l: '-(sin(n)^2) - cos(n)^2', r: '-1' },
    { l: '-(cos(n)^2) - sin(n)^2', r: '-1' },
    { l: 'cosh(n)^2 - sinh(n)^2', r: '1' },
    { l: 'sinh(n)^2 - cosh(n)^2', r: '-1' },
    { l: 'exp(a) * exp(b)', r: 'exp(a + b)' },
  ];

  let cur = String(factorySimplify(expr));
  if (/(sin|cos|sinh|cosh|exp)\s*\(/.test(cur)) {
    try {
      const withIdent = String(factorySimplify(cur, trigRules));
      cur = String(factorySimplify(withIdent));
    } catch {
      // Keep base simplified form if rule pass encounters an exotic AST node
    }
  }

  // Canonicalize pure polynomials & collapse constant numeric expressions
  const poly = simplifyPolynomialText(cur);
  if (poly !== null) cur = poly;
  if (/^[\d\s+\-*/().^]+$/.test(cur)) {
    const num = _evalNumeric(cur);
    if (num !== undefined) cur = num;
  }

  // Probe constant-ness on safe interior points when trig/hyperbolic identities didn't fully collapse
  const vEsc = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasTrigOrHyp = new RegExp(`\\b(sin|cos|sinh|cosh)\\s*\\(\\s*[^)]*${vEsc}`).test(cur);
  if (hasTrigOrHyp) {
    try {
      const fn = compileAt(cur, variable);
      const probes = [0.23, 0.71, 1.37, 2.11, -0.49];
      const vals = probes.map((p) => fn(p));
      if (vals.every(Number.isFinite)) {
        const ref = vals[0];
        const tol = 1e-11 * Math.max(1, Math.abs(ref));
        if (vals.every((v) => Math.abs(v - ref) <= tol)) {
          const nearestInt = Math.round(ref);
          if (Math.abs(ref - nearestInt) <= 1e-11) {
            return String(nearestInt);
          }
        }
      }
    } catch {
      // Expression contains free symbolic parameters (e.g. a, b): keep symbolic form
    }
  }
  return cur;
}

/** Numeric determinant via partial-pivoted Gaussian elimination. */
function numericDet(matrix: readonly (readonly number[])[]): number {
  const n = matrix.length;
  const A = matrix.map((r) => r.slice());
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let piv = k;
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(A[i][k]) > Math.abs(A[piv][k])) piv = i;
    }
    if (Math.abs(A[piv][k]) === 0) return 0;
    if (piv !== k) {
      [A[k], A[piv]] = [A[piv], A[k]];
      sign = -sign;
    }
    const akk = A[k][k];
    for (let i = k + 1; i < n; i++) {
      const factor = A[i][k] / akk;
      for (let j = k + 1; j < n; j++) A[i][j] -= factor * A[k][j];
    }
  }
  let prod = sign;
  for (let i = 0; i < n; i++) prod *= A[i][i];
  return prod;
}

/**
 * Compute the `k`-th derivative of a smooth scalar function `f` at `x0` using central finite
 * differences with one step of `h²` Richardson extrapolation (4th-order accurate for every `k`).
 */
function numericKthDerivative(
  f: (x: number) => number,
  x0: number,
  k: number,
  baseStep: number
): number {
  if (k === 0) return f(x0);
  // Choose step scaling h ~ baseStep * (k-dependent) to balance truncation vs roundoff
  const h = Math.max(baseStep, Math.pow(Number.EPSILON, 1 / (k + 4)) * Math.max(1, Math.abs(x0)));
  const centralDiff = (step: number): number => {
    // Central difference of order k: (1 / step^k) * sum_{j=0}^k (-1)^j C(k, j) f(x0 + (k/2 - j)*step)
    let acc = 0;
    let binom = 1;
    for (let j = 0; j <= k; j++) {
      if (j > 0) binom = (binom * (k - j + 1)) / j;
      const sign = j % 2 === 0 ? 1 : -1;
      acc += sign * binom * f(x0 + (0.5 * k - j) * step);
    }
    return acc / Math.pow(step, k);
  };
  const dH = centralDiff(h);
  const dHalf = centralDiff(h * 0.5);
  return (4 * dHalf - dH) / 3;
}

/**
 * Compute the Wronskian determinant of functions `f_1, ..., f_n` (Wolfram Language `Wronskian`).
 *
 * - **Symbolic mode:** `Wronskian(['sin(x)', 'cos(x)'], 'x')` → `'-1'`;
 *   `Wronskian(['1', 'x', 'x^2'], 'x')` → `'2'`; `Wronskian(['exp(x)', 'exp(2*x)'], 'x')` → `'exp(3 * x)'`.
 * - **Symbolic evaluated at a point:** `Wronskian(['exp(x)', 'exp(2*x)'], 'x', 0.5)` (or
 *   `{ at: 0.5 }`) evaluates the exact symbolic derivative matrix at `x = 0.5` and returns a `number`.
 * - **Numeric callable mode:** `Wronskian([(x) => Math.sin(x), (x) => Math.cos(x)], 0.5)` returns
 *   the numeric Wronskian determinant at `x = 0.5`.
 *
 * @param funcs - Non-empty array of symbolic expression strings/nodes or numeric scalar functions
 * @param variableOrX0 - Differentiation variable name (symbolic mode) or evaluation point `x0` (callable mode)
 * @param atOrOptions - Evaluation point `x0` or {@link WronskianOptions}
 * @returns The symbolic Wronskian expression `string`, or numeric determinant `number` when evaluated at `x0`
 */
export function Wronskian(
  funcs: ReadonlyArray<string | ParsedNode>,
  variable: string,
  options?: WronskianOptions & { at?: undefined }
): string;
export function Wronskian(
  funcs: ReadonlyArray<string | ParsedNode>,
  variable: string,
  atOrOptions: number | (WronskianOptions & { at: number })
): number;
export function Wronskian(
  funcs: ReadonlyArray<(x: number) => number>,
  x0: number,
  options?: WronskianOptions
): number;
export function Wronskian(
  funcs: ReadonlyArray<string | ParsedNode | ((x: number) => number)>,
  variableOrX0: string | number,
  atOrOptions?: number | WronskianOptions
): string | number {
  if (!Array.isArray(funcs)) {
    throw new TypeError('Wronskian: first argument must be an array of expressions or functions');
  }
  if (funcs.length === 0) {
    throw new RangeError('Wronskian: function list must be non-empty');
  }
  const n = funcs.length;

  // Callable numeric mode: Wronskian([f1, f2, ...], x0, options?)
  if (typeof funcs[0] === 'function') {
    if (!funcs.every((fn) => typeof fn === 'function')) {
      throw new TypeError('Wronskian: cannot mix functions and symbolic expressions');
    }
    if (typeof variableOrX0 !== 'number') {
      throw new TypeError(
        'Wronskian: numeric evaluation point x0 must be a number for callable functions'
      );
    }
    if (!Number.isFinite(variableOrX0)) {
      throw new RangeError('Wronskian: evaluation point x0 must be finite');
    }
    const opts = typeof atOrOptions === 'object' && atOrOptions !== null ? atOrOptions : {};
    const step = opts.step ?? 1e-3;
    if (typeof step !== 'number' || !Number.isFinite(step) || step <= 0) {
      throw new RangeError('Wronskian: step must be finite and positive');
    }
    const callables = funcs as ReadonlyArray<(x: number) => number>;
    const M: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        const val = numericKthDerivative(callables[j], variableOrX0, k, step);
        if (!Number.isFinite(val)) {
          throw new RangeError(
            `Wronskian: derivative order ${k} of function ${j} is not finite at x=${variableOrX0}`
          );
        }
        M[k][j] = val;
      }
    }
    return numericDet(M);
  }

  // Symbolic mode: Wronskian([expr1, expr2, ...], variable, x0 | options?)
  if (typeof variableOrX0 !== 'string' || variableOrX0.trim() === '') {
    throw new TypeError('Wronskian: variable must be a non-empty string for symbolic expressions');
  }
  const variable = variableOrX0.trim();
  let atPoint: number | undefined;
  let shouldSimplify = true;
  if (typeof atOrOptions === 'number') {
    if (!Number.isFinite(atOrOptions)) {
      throw new RangeError('Wronskian: evaluation point must be finite');
    }
    atPoint = atOrOptions;
  } else if (atOrOptions !== undefined) {
    if (typeof atOrOptions !== 'object' || atOrOptions === null) {
      throw new TypeError('Wronskian: third argument must be a number or options object');
    }
    if (atOrOptions.at !== undefined) {
      if (typeof atOrOptions.at !== 'number' || !Number.isFinite(atOrOptions.at)) {
        throw new RangeError('Wronskian: options.at must be a finite number');
      }
      atPoint = atOrOptions.at;
    }
    if (atOrOptions.simplify !== undefined) {
      shouldSimplify = atOrOptions.simplify;
    }
  }

  const exprs = funcs.map((e) => {
    if (typeof e === 'function') {
      throw new TypeError('Wronskian: cannot mix symbolic expressions and functions');
    }
    return nodeToString(e);
  });

  // Build n x n symbolic derivative matrix M[k][j] = d^k/dx^k exprs[j]
  const M: string[][] = Array.from({ length: n }, () => new Array<string>(n));
  for (let j = 0; j < n; j++) {
    M[0][j] = exprs[j];
    for (let k = 1; k < n; k++) {
      M[k][j] = symbolicDerivative(M[k - 1][j], variable);
    }
  }

  // Numeric evaluation at x0 directly from exact symbolic derivatives (avoids expression blowup)
  if (atPoint !== undefined) {
    const numM: number[][] = Array.from({ length: n }, (_, k) =>
      Array.from({ length: n }, (_, j) => {
        const val = compileAt(M[k][j], variable)(atPoint);
        if (!Number.isFinite(val)) {
          throw new RangeError(
            `Wronskian: entry (${k}, ${j}) evaluated to non-finite value at ${variable}=${atPoint}`
          );
        }
        return val;
      })
    );
    return numericDet(numM);
  }

  const rawDet = symbolicDet(M);
  return shouldSimplify ? simplifyWronskianExpr(rawDet, variable) : rawDet;
}
