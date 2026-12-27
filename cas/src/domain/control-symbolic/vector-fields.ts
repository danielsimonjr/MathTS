/**
 * Symbolic vector-field kernels for nonlinear control: Jacobians, Lie derivatives and
 * brackets, symbolic inverses, and a numerical zero test.
 *
 * @packageDocumentation
 */

import {
  type Expr,
  addExpr,
  callExpr,
  divExpr,
  evalExprReal,
  exprVars,
  isOneExpr,
  isZeroExpr,
  mulExpr,
  negExpr,
  numExpr,
  parseExpr,
  renderExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { casSimplify } from '../symbolic-core/batch.js';
import { _casDerivativeOne } from '../symbolic-core/helpers.js';

/** The zero expression. */
export const ZERO: Expr = /* @__PURE__ */ numExpr(0, { num: 0n, den: 1n });
/** The unit expression. */
export const ONE: Expr = /* @__PURE__ */ numExpr(1, { num: 1n, den: 1n });

/** Numeric literal as an expression; integers stay exact. */
export function literal(value: number): Expr {
  if (value < 0) return negExpr(literal(-value));
  if (Number.isSafeInteger(value)) return numExpr(value, { num: BigInt(value), den: 1n });
  return numExpr(value, undefined, String(value));
}

/** Sum without zero terms. */
export function sum(terms: readonly Expr[]): Expr {
  const kept = terms.filter((t) => !isZeroExpr(t));
  return kept.length === 0 ? ZERO : kept.length === 1 ? kept[0] : addExpr(kept);
}

/** Product without unit factors; zero when a factor is zero. */
export function productExpr(factors: readonly Expr[]): Expr {
  if (factors.some(isZeroExpr)) return ZERO;
  const kept = factors.filter((f) => !isOneExpr(f));
  return kept.length === 0 ? ONE : kept.length === 1 ? kept[0] : mulExpr(kept);
}

/** Difference `a - b` without zero terms. */
export function minus(a: Expr, b: Expr): Expr {
  return isZeroExpr(b) ? a : sum([a, negExpr(b)]);
}

/** Quotient, with a unit denominator removed and `a / exp(b)` written as `a exp(-b)`. */
export function quotientExpr(a: Expr, b: Expr): Expr {
  if (isZeroExpr(a)) return ZERO;
  if (b.kind === 'call' && b.fn === 'exp') {
    return productExpr([a, callExpr('exp', [tidy(negExpr(b.args[0]))])]);
  }
  return isOneExpr(b) ? a : divExpr(a, b);
}

/** Deterministic sample points for numerical identity tests. */
function samplePoints(names: readonly string[], count: number): Record<string, number>[] {
  const rng = createRng('control-symbolic');
  return Array.from({ length: count }, () =>
    Object.fromEntries(names.map((n) => [n, 0.1 + 1.3 * rng()]))
  );
}

/** Size of the largest top-level term, the scale of cancellation in a sum. */
function termScale(e: Expr, scope: Record<string, number>): number {
  if (e.kind === 'neg') return termScale(e.arg, scope);
  if (e.kind === 'add') return Math.max(...e.terms.map((t) => termScale(t, scope)));
  if (e.kind === 'div') return termScale(e.num, scope) / Math.abs(evalExprReal(e.den, scope));
  if (e.kind === 'mul') return e.factors.reduce((p, f) => p * termScale(f, scope), 1);
  return Math.abs(evalExprReal(e, scope));
}

/**
 * Whether an expression vanishes identically: exactly zero, or zero to rounding at eight
 * sample points (the Schwartz-Zippel test). Points outside the real domain are skipped.
 */
export function vanishes(e: Expr): boolean {
  if (isZeroExpr(e)) return true;
  const names = exprVars(e);
  let seen = 0;
  for (const scope of samplePoints(names, 24)) {
    const v = evalExprReal(e, scope);
    if (!Number.isFinite(v)) continue;
    if (Math.abs(v) > 1e-9 * Math.max(termScale(e, scope), 1e-300)) return false;
    if (++seen === 8) return true;
  }
  return seen > 0;
}

/** Simplified expression; the input is kept when the result does not match it at sample points. */
export function tidy(e: Expr): Expr {
  if (e.kind === 'num' || e.kind === 'sym') return e;
  if (vanishes(e)) return ZERO;
  let out: Expr;
  try {
    out = parseExpr(casSimplify(renderExpr(e)));
  } catch {
    return e;
  }
  const names = [...new Set([...exprVars(e), ...exprVars(out)])];
  let seen = 0;
  for (const scope of samplePoints(names, 12)) {
    const a = evalExprReal(e, scope);
    const b = evalExprReal(out, scope);
    if (!Number.isFinite(a)) continue;
    if (!(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), termScale(e, scope)))) return e;
    seen++;
  }
  return seen > 0 ? out : e;
}

/** Partial derivative as a tidy expression. */
export function partial(e: Expr, name: string): Expr {
  if (!exprVars(e).includes(name)) return ZERO;
  return tidy(parseExpr(_casDerivativeOne(renderExpr(e), name)));
}

/** Jacobian `d f_i / d x_j`. */
export function jacobianOf(f: readonly Expr[], x: readonly string[]): Expr[][] {
  return f.map((e) => x.map((v) => partial(e, v)));
}

/** Matrix-vector product of expressions. */
export function applyMatrix(M: readonly (readonly Expr[])[], v: readonly Expr[]): Expr[] {
  return M.map((r) => tidy(sum(r.map((e, j) => productExpr([e, v[j]])))));
}

/** Matrix product of expressions. */
export function multiplyMatrix(
  M: readonly (readonly Expr[])[],
  N: readonly (readonly Expr[])[]
): Expr[][] {
  const cols = N[0]?.length ?? 0;
  return M.map((r) =>
    Array.from({ length: cols }, (_, j) => tidy(sum(r.map((e, k) => productExpr([e, N[k][j]])))))
  );
}

/** Lie derivative `L_f h = (dh/dx) f`. */
export function lieDerivative(h: Expr, f: readonly Expr[], x: readonly string[]): Expr {
  return tidy(sum(x.map((v, i) => productExpr([partial(h, v), f[i]]))));
}

/** Lie bracket `[f, g] = (dg/dx) f - (df/dx) g`. */
export function lieBracket(f: readonly Expr[], g: readonly Expr[], x: readonly string[]): Expr[] {
  const a = applyMatrix(jacobianOf(g, x), f);
  const b = applyMatrix(jacobianOf(f, x), g);
  return a.map((e, i) => tidy(minus(e, b[i])));
}

function determinant(M: readonly (readonly Expr[])[]): Expr {
  if (M.length === 0) return ONE;
  if (M.length === 1) return M[0][0];
  const terms: Expr[] = [];
  M[0].forEach((e, j) => {
    if (isZeroExpr(e)) return;
    const t = productExpr([e, determinant(M.slice(1).map((r) => r.filter((_, k) => k !== j)))]);
    if (!isZeroExpr(t)) terms.push(j % 2 === 0 ? t : negExpr(t));
  });
  return tidy(sum(terms));
}

/** Inverse by cofactors; `undefined` when the determinant vanishes identically. */
export function inverseMatrix(M: readonly (readonly Expr[])[]): Expr[][] | undefined {
  const det = determinant(M);
  if (vanishes(det)) return undefined;
  const n = M.length;
  return M.map((_, i) =>
    Array.from({ length: n }, (_2, j) => {
      const minor = determinant(
        M.filter((_3, r) => r !== j).map((row) => row.filter((_4, c) => c !== i))
      );
      return tidy(quotientExpr((i + j) % 2 === 0 ? minor : negExpr(minor), det));
    })
  );
}

/** Values of a list of expressions. */
export function evaluateAll(es: readonly Expr[], scope: Record<string, number>): number[] {
  return es.map((e) => evalExprReal(e, scope));
}
