/**
 * Symbolic indefinite integration (Wave D / remaining). A recursive antiderivative
 * over a useful subset — polynomials, the power rule, linearity, constant multiples,
 * `1/x → ln`, and linear-substitution for `sin`/`cos`/`exp`/`ln`/`sinh`/`cosh`
 * (arguments `a·x+b`). Reuses the CAS `parse` for the AST and `evaluate` for the
 * linearity test. Complements the numerical `integrate`.
 *
 * Three extension methods run as fallbacks when the direct recursion can't
 * handle the integrand (see {@link symbolicIntegral}):
 *  - **Partial-fraction integration** of a single-variable rational function
 *    `P(x)/Q(x)`: composes the CAS `apart` decomposition with term-wise
 *    integration (each `A/(x−r)` → `A·ln|x−r|`). Handles distinct-rational-root
 *    denominators.
 *  - **Integration by parts** (tabular) for `p(x)·g(a·x+b)` where `p` is a
 *    polynomial and `g ∈ {exp, sin, cos}`: `∫ x·eˣ = (x−1)·eˣ`,
 *    `∫ x·sin x = sin x − x·cos x`, etc. Also `p(x)·log(a·x+b)`, by parts with
 *    the antiderivative of `p` that is zero at the root of the argument.
 *  - **Full rational-function integration** (Risch Layer 1,
 *    {@link integrateRationalFunction}) for any `P(x)/Q(x)` over ℚ whose
 *    denominator factors into linear + irreducible-quadratic factors —
 *    including **repeated** and **irreducible-quadratic** denominators the
 *    `apart` path can't split — producing the rational part + `log` + `arctan`.
 *    Degree-≥3 irreducible and repeated positive-discriminant-quadratic
 *    denominators are handled by Risch Layer 3 (Hermite + Rothstein–Trager /
 *    residue formula).
 *
 * NOTE: the package's CAS `simplify`/`derivative` throw on non-integer coefficients
 * (a separate bug — they BigInt-convert constants), so this builds clean output
 * directly and does not route results through `simplify`.
 *
 * Integrands outside these rules go to the search of `antiderivative-rules/` (#1619). What the
 * search cannot integrate either returns an unevaluated `integral(expr, v)` marker rather than a
 * wrong answer.
 */
import { parse as _parseRaw } from '../../../../functions/src/support/evaluate.js';
import { evaluate as _evaluateRaw } from '../../../../functions/src/support/evaluate.js';
import { apart, variables } from '../../../../functions/src/typed/algebra.js';
import { renderPolynomial } from '../../../../functions/src/typed/polynomial/render.js';
import {
  polyFromExpression,
  polyToDenseCoefficients,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { integrateRationalFunction } from './rational-integrate.js';
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import { exactDefiniteIntegral } from '../antiderivative-rules/definite-integral.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';

interface Node {
  type: string;
  value?: number;
  name?: string;
  op?: string;
  args?: Node[];
  content?: Node;
  fn?: { name: string };
  toString(): string;
}
const parse = _parseRaw as (s: string) => Node;
const evaluate = _evaluateRaw as (s: string, scope?: Record<string, number>) => number;

class NotIntegrable extends Error {}

/**
 * Evaluate a constant sub-expression to a finite number. A symbolic constant (a free
 * parameter like `a` or `n`) can't be reduced numerically — route that to NotIntegrable
 * so `symbolicIntegral` returns its `integral(...)` marker instead of leaking the
 * evaluator's "Undefined symbol" error, honoring the documented out-of-scope contract.
 */
function evalConst(s: string): number {
  let v: number;
  try {
    v = evaluate(s);
  } catch {
    throw new NotIntegrable(`non-numeric constant ${s}`);
  }
  if (!Number.isFinite(v)) throw new NotIntegrable(`non-finite constant ${s}`);
  return v;
}

/** Unwrap a ParenthesisNode to its content. */
const unwrap = (n: Node): Node =>
  n.type === 'ParenthesisNode' && n.content ? unwrap(n.content) : n;

/** True if `node` contains no occurrence of the integration variable `x`. */
function isConst(n: Node, x: string): boolean {
  const node = unwrap(n);
  if (node.type === 'SymbolNode') return node.name !== x;
  if (node.type === 'ConstantNode') return true;
  return [...(node.args ?? []), ...(node.content ? [node.content] : [])].every((a) =>
    isConst(a, x)
  );
}

/** Format a numeric coefficient as a compact string (integers bare, else short decimal). */
function num(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(15)));
}

/** If `u` is linear in `x` (`a·x + b`), return slope `a` (constant), else null. */
function linearSlope(u: string, x: string): number | null {
  try {
    // a = u(x+1) − u(x); linear ⟺ this is independent of x (check two points)
    const a1 = evaluate(u, { [x]: 1 }) - evaluate(u, { [x]: 0 });
    const a2 = evaluate(u, { [x]: 5 }) - evaluate(u, { [x]: 4 });
    if (Math.abs(a1 - a2) < 1e-9 && Math.abs(a1) > 1e-12) return a1;
    return null;
  } catch (e) {
    // A free symbol (u carries a parameter other than x) can't be evaluated → treat as
    // "not linear" (→ out of scope → marker). A genuine evaluator error must NOT be
    // silently equated with non-linearity; re-throw anything that isn't a free symbol.
    if (e instanceof Error && /undefined symbol/i.test(e.message)) return null;
    throw e;
  }
}

/** True when `node` contains only arithmetic operators (`+`, `-`, `*`, `/`, `^`), constants, and symbols. */
function isAlgebraicExpr(raw: Node): boolean {
  const n = unwrap(raw);
  if (n.type === 'ConstantNode' || n.type === 'SymbolNode') return true;
  if (n.type === 'OperatorNode') {
    const op = n.op ?? '';
    if (op !== '+' && op !== '-' && op !== '*' && op !== '/' && op !== '^') return false;
    return (n.args ?? []).every(isAlgebraicExpr);
  }
  return false;
}

/**
 * If `u` is a pure quadratic `c * x^2` with nonzero numeric constant `c`,
 * return `c`, otherwise return `null`.
 */
function pureQuadraticCoeff(u: string, x: string): number | null {
  try {
    if (!isAlgebraicExpr(parse(u))) return null;
    const v0 = evaluate(u, { [x]: 0 });
    const v1 = evaluate(u, { [x]: 1 });
    const vm1 = evaluate(u, { [x]: -1 });
    const v2 = evaluate(u, { [x]: 2 });
    const vHalf = evaluate(u, { [x]: 0.5 });
    if (
      !Number.isFinite(v0) ||
      !Number.isFinite(v1) ||
      !Number.isFinite(vm1) ||
      !Number.isFinite(v2) ||
      !Number.isFinite(vHalf)
    ) {
      return null;
    }
    const c = v1;
    if (Math.abs(c) <= 1e-12) return null;
    const tol = 1e-10 * Math.max(1, Math.abs(c));
    if (
      Math.abs(v0) <= tol &&
      Math.abs(vm1 - c) <= tol &&
      Math.abs(v2 - 4 * c) <= tol &&
      Math.abs(vHalf - 0.25 * c) <= tol
    ) {
      return c;
    }
    return null;
  } catch (e) {
    if (e instanceof Error && /undefined symbol/i.test(e.message)) return null;
    throw e;
  }
}

/** `sin(u)` or `cos(u)` with `u = a·x + b`: the function, the argument text and the slope `a`. */
function trigOfLinear(raw: Node, x: string): { fn: 'sin' | 'cos'; u: string; a: number } | null {
  const node = unwrap(raw);
  if (node.type !== 'FunctionNode') return null;
  const fn = node.fn?.name ?? node.name ?? '';
  const arg = (node.args ?? [])[0];
  if ((fn !== 'sin' && fn !== 'cos') || !arg) return null;
  const u = arg.toString();
  const a = linearSlope(u, x);
  return a === null ? null : { fn, u, a };
}

/**
 * `∫ sin^n(u) dx` or `∫ cos^n(u) dx` for `u = a·x + b` (slope `a`) and an integer `n ≥ 2`, by the
 * reduction formula
 *   ∫cos^n u = cos^(n−1)(u)·sin(u)/(n·a) + (n−1)/n · ∫cos^(n−2) u,
 *   ∫sin^n u = −sin^(n−1)(u)·cos(u)/(n·a) + (n−1)/n · ∫sin^(n−2) u,
 * which ends in `x` (n = 0) or in `sin(u)/a` and `−cos(u)/a` (n = 1).
 */
function integrateTrigPower(fn: 'sin' | 'cos', u: string, a: number, n: number, x: string): string {
  const other = fn === 'sin' ? 'cos' : 'sin';
  const sign = fn === 'sin' ? -1 : 1;
  const terms: string[] = [];
  let factor = 1;
  let m = n;
  for (; m >= 2; m -= 2) {
    const power = m === 2 ? `${fn}(${u})` : `${fn}(${u})^${m - 1}`;
    terms.push(`${num((sign * factor) / (m * a))} * ${power} * ${other}(${u})`);
    factor *= (m - 1) / m;
  }
  if (m === 1) terms.push(`${num((sign * factor) / a)} * ${other}(${u})`);
  else terms.push(`${num(factor)} * ${x}`);
  return terms.join(' + ').replace(/\+ -/g, '- ');
}

/** The highest power of `sin` or `cos` that {@link integrateTrigPower} reads. */
const MAX_TRIG_POWER = 64;

/** Recursively integrate `node` w.r.t. `x`, returning an expression string. */
function integrateNode(raw: Node, x: string): string {
  const node = unwrap(raw);
  if (isConst(node, x)) return `${node.toString()} * ${x}`;

  switch (node.type) {
    case 'SymbolNode':
      return `${x}^2 / 2`; // node is x

    case 'OperatorNode': {
      const args = (node.args ?? []).map(unwrap);
      if (node.op === '+') return args.map((a) => integrateNode(a, x)).join(' + ');
      if (node.op === '-' && args.length === 2)
        return `${integrateNode(args[0], x)} - (${integrateNode(args[1], x)})`;
      if (node.op === '-' && args.length === 1) return `-(${integrateNode(args[0], x)})`;

      if (node.op === '*') {
        const consts = args.filter((a) => isConst(a, x));
        const varying = args.filter((a) => !isConst(a, x));
        if (varying.length === 1) {
          const c = consts.map((a) => `(${a.toString()})`).join(' * ');
          const inner = integrateNode(varying[0], x);
          return c ? `${c} * (${inner})` : inner;
        }
        throw new NotIntegrable('product of x-dependent factors');
      }

      if (node.op === '/') {
        if (isConst(args[1], x)) return `(${integrateNode(args[0], x)}) / (${args[1].toString()})`;
        if (isConst(args[0], x)) {
          const a = linearSlope(args[1].toString(), x);
          if (a !== null) {
            const k = evalConst(args[0].toString()) / a;
            return `${num(k)} * log(abs(${args[1].toString()}))`;
          }
          // 1 / (x * log(x)) → log(log(x))
          const den = unwrap(args[1]);
          if (den.type === 'OperatorNode' && den.op === '*') {
            const df = (den.args ?? []).map(unwrap);
            const hasX = df.some((f) => f.type === 'SymbolNode' && f.name === x);
            const logF = df.find(
              (f) =>
                f.type === 'FunctionNode' &&
                (f.fn?.name === 'log' || f.fn?.name === 'ln') &&
                unwrap((f.args ?? [])[0] ?? f).type === 'SymbolNode' &&
                unwrap((f.args ?? [])[0] ?? f).name === x
            );
            if (hasX && logF && df.length === 2) {
              const k = evalConst(args[0].toString());
              return k === 1 ? `log(log(${x}))` : `${num(k)} * log(log(${x}))`;
            }
          }
          // 1 / log(x) → logIntegral(x)
          if (
            den.type === 'FunctionNode' &&
            (den.fn?.name === 'log' || den.fn?.name === 'ln') &&
            (den.args ?? []).length === 1 &&
            unwrap((den.args ?? [])[0] ?? den).type === 'SymbolNode' &&
            unwrap((den.args ?? [])[0] ?? den).name === x
          ) {
            const k = evalConst(args[0].toString());
            return k === 1 ? `logIntegral(${x})` : `${num(k)} * logIntegral(${x})`;
          }
        }
        // sin(a*x)/x → sinIntegral(a*x), cos(a*x)/x → cosIntegral(a*x), exp(a*x)/x → expIntegralEi(a*x)
        if (
          args[1].type === 'SymbolNode' &&
          args[1].name === x &&
          args[0].type === 'FunctionNode'
        ) {
          const fn = args[0].fn?.name ?? args[0].name ?? '';
          const inner = (args[0].args ?? [])[0];
          if (
            inner &&
            (args[0].args ?? []).length === 1 &&
            (fn === 'sin' || fn === 'cos' || fn === 'exp')
          ) {
            const us = inner.toString();
            const a = linearSlope(us, x);
            if (a !== null && Math.abs(evaluate(us, { [x]: 0 })) < 1e-12) {
              const target =
                fn === 'sin' ? 'sinIntegral' : fn === 'cos' ? 'cosIntegral' : 'expIntegralEi';
              return `${target}(${us})`;
            }
          }
        }
        throw new NotIntegrable('general quotient');
      }

      if (node.op === '^') {
        const base = args[0];
        const exp = args[1];
        if (!isConst(exp, x)) throw new NotIntegrable('variable exponent');
        const n = evalConst(exp.toString());
        const trig = trigOfLinear(base, x);
        if (trig !== null && Number.isInteger(n) && n >= 2 && n <= MAX_TRIG_POWER) {
          return integrateTrigPower(trig.fn, trig.u, trig.a, n, x);
        }
        const a = linearSlope(base.toString(), x);
        if (a === null) throw new NotIntegrable('non-linear base');
        const b = `(${base.toString()})`;
        if (n === -1) return `${num(1 / a)} * log(abs(${b}))`;
        const denom = a * (n + 1);
        return denom === 1 ? `${b}^${num(n + 1)}` : `${b}^${num(n + 1)} / ${num(denom)}`;
      }
      throw new NotIntegrable(`operator ${node.op}`);
    }

    case 'FunctionNode': {
      const fn = node.fn?.name ?? node.name ?? '';
      const u = (node.args ?? [])[0];
      if (!u) throw new NotIntegrable(fn);
      const us = u.toString();
      if (fn === 'log' || fn === 'ln') {
        // `log(x, 10)` is a base-10 logarithm: only the one-argument form is natural.
        if ((node.args ?? []).length !== 1) throw new NotIntegrable('log with a base');
        if (us === x) return `${x} * log(${x}) - ${x}`; // ∫ln x = x·ln x − x
        throw new NotIntegrable('ln of non-trivial argument');
      }
      if (fn === 'sqrt') return integrateNode(parse(`(${us})^(0.5)`), x); // √u = u^½
      // Special-function antiderivatives for pure quadratic arguments `c * x^2`
      if (fn === 'exp' || fn === 'cos' || fn === 'sin') {
        const q = pureQuadraticCoeff(us, x);
        if (q !== null) {
          if (fn === 'exp') {
            if (q < 0) {
              const a = -q;
              if (Math.abs(a - 1) < 1e-12) return `sqrt(pi) / 2 * erf(${x})`;
              const s = num(Math.sqrt(a));
              return `sqrt(pi) / (2 * ${s}) * erf(${s} * ${x})`;
            }
            const a = q;
            if (Math.abs(a - 1) < 1e-12) return `sqrt(pi) / 2 * erfi(${x})`;
            const s = num(Math.sqrt(a));
            return `sqrt(pi) / (2 * ${s}) * erfi(${s} * ${x})`;
          }
          if (Math.abs(q - Math.PI / 2) < 1e-12) {
            return fn === 'cos' ? `fresnelC(${x})` : `fresnelS(${x})`;
          }
        }
      }
      const a = linearSlope(us, x);
      if (a === null) throw new NotIntegrable(`non-linear argument of ${fn}`);
      const inv = a === 1 ? '' : ` / ${num(a)}`;
      switch (fn) {
        case 'sin':
          return `-cos(${us})${inv}`;
        case 'cos':
          return `sin(${us})${inv}`;
        case 'exp':
          return `exp(${us})${inv}`;
        case 'sinh':
          return `cosh(${us})${inv}`;
        case 'cosh':
          return `sinh(${us})${inv}`;
        case 'erf': {
          const core = `(${us}) * erf(${us}) + exp(-(${us})^2) / sqrt(pi)`;
          return a === 1 ? core : `(${core}) / ${num(a)}`;
        }
        case 'erfc': {
          const core = `(${us}) * erfc(${us}) - exp(-(${us})^2) / sqrt(pi)`;
          return a === 1 ? core : `(${core}) / ${num(a)}`;
        }
        case 'erfi': {
          const core = `(${us}) * erfi(${us}) - exp((${us})^2) / sqrt(pi)`;
          return a === 1 ? core : `(${core}) / ${num(a)}`;
        }
        default:
          throw new NotIntegrable(`function ${fn}`);
      }
    }

    default:
      throw new NotIntegrable(node.type);
  }
}

// ---------------------------------------------------------------------------
// Extension method 1: partial-fraction integration of rational functions
// ---------------------------------------------------------------------------

/** Strip whitespace for a form-insensitive equality check. */
const stripWs = (s: string): string => s.replace(/\s+/g, '');

/**
 * Integrate a single-variable rational function `P(x)/Q(x)` by first running the
 * CAS `apart` partial-fraction decomposition, then integrating the resulting
 * sum term-by-term (each `A/(x−r)` → `A·ln|x−r|`, plus any polynomial quotient).
 * Returns null when the input isn't a single-variable rational, when `apart`
 * can't decompose it (repeated / irreducible-quadratic denominator), or when a
 * decomposed term still isn't integrable by {@link integrateNode}.
 */
function tryPartialFractions(expr: string, x: string): string | null {
  const vars = variables(expr);
  if (vars.length !== 1 || vars[0] !== x) return null;
  let decomposed: string;
  try {
    decomposed = apart(expr);
  } catch {
    return null;
  }
  // apart returns the input unchanged when it can't decompose — nothing gained.
  if (stripWs(decomposed) === stripWs(expr)) return null;
  try {
    // integrateNode already handles the +/- sum recursion and each A/(linear)
    // → log term and polynomial-quotient prefix that apart emits.
    return integrateNode(parse(decomposed), x);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Extension method 2: tabular integration by parts for p(x)·g(a·x+b)
// ---------------------------------------------------------------------------

/** Flatten a top-level `*` product into its multiplicative factors. */
function flattenMul(raw: Node): Node[] {
  const n = unwrap(raw);
  if (n.type === 'OperatorNode' && n.op === '*') {
    return (n.args ?? []).flatMap(flattenMul);
  }
  return [n];
}

/** Parse a single-variable polynomial string to dense ascending coefficients. */
function polyDenseFromStr(s: string, x: string): number[] {
  return polyToDenseCoefficients(polyFromExpression(s, [x])); // throws if not a polynomial in x
}

/** Derivative of a dense ascending-coefficient polynomial. */
function derivDense(c: number[]): number[] {
  if (c.length <= 1) return [0];
  return c.slice(1).map((v, i) => v * (i + 1));
}

/** Format a dense ascending-coefficient polynomial in the canonical polynomial form. */
function densePolyToStr(coeffs: number[], x: string): string {
  return renderPolynomial(
    coeffs.flatMap((c, i) => (Math.abs(c) < 1e-12 ? [] : [{ exps: [i], coeff: num(c) }])),
    [x]
  );
}

/** True when a dense polynomial is identically zero. */
const isZeroDense = (c: number[]): boolean => c.every((v) => Math.abs(v) < 1e-12);

/**
 * The m-th repeated antiderivative (m ≥ 1) of `g(u) ∈ {exp,sin,cos}` at unit
 * slope, as `{ str, sign }` (the `1/aᵐ` scale is applied by the caller).
 */
function repeatedAntideriv(fn: string, u: string, m: number): { str: string; sign: number } {
  if (fn === 'exp') return { str: `exp(${u})`, sign: 1 };
  const rem = (((m - 1) % 4) + 4) % 4;
  if (fn === 'sin') {
    // ∫sin = −cos, ∫∫ = −sin, ∫∫∫ = cos, ∫∫∫∫ = sin (period 4)
    return [
      { str: `cos(${u})`, sign: -1 },
      { str: `sin(${u})`, sign: -1 },
      { str: `cos(${u})`, sign: 1 },
      { str: `sin(${u})`, sign: 1 },
    ][rem];
  }
  // cos: ∫cos = sin, ∫∫ = −cos, ∫∫∫ = −sin, ∫∫∫∫ = cos
  return [
    { str: `sin(${u})`, sign: 1 },
    { str: `cos(${u})`, sign: -1 },
    { str: `sin(${u})`, sign: -1 },
    { str: `cos(${u})`, sign: 1 },
  ][rem];
}

/**
 * `∫ p(x)·log(a·x+b) dx` for a polynomial `p`, by parts with the antiderivative `P` of `p` that is
 * zero at the root `x0 = −b/a` of the argument `u`:
 *   ∫ p·log u dx = P·log u − ∫ P·a/u dx = P·log u − ∫ P/(x − x0) dx.
 * `P(x0) = 0`, so `P/(x − x0)` is a polynomial (synthetic division), and no log term remains.
 */
function integrateLogByParts(p: number[], u: string, a: number, x: string): string {
  const x0 = -evaluate(u, { [x]: 0 }) / a;
  const P = [0, ...p.map((c, i) => c / (i + 1))];
  let atRoot = 0;
  for (let i = P.length - 1; i >= 0; i--) atRoot = atRoot * x0 + P[i];
  P[0] = -atRoot;
  // S = P / (x − x0): Horner's rule from the top coefficient.
  const S: number[] = new Array(P.length - 1);
  let carry = 0;
  for (let i = P.length - 1; i >= 1; i--) {
    carry = P[i] + carry * x0;
    S[i - 1] = carry;
  }
  const integralOfS = [0, ...S.map((c, i) => c / (i + 1))];
  const head = `(${densePolyToStr(P, x)}) * log(${u})`;
  const tail = densePolyToStr(integralOfS, x);
  return tail === '0' ? head : `${head} - (${tail})`;
}

/**
 * Integrate `p(x)·g(a·x+b)` (`g ∈ {exp, sin, cos}`, `p` a polynomial in `x`) via
 * tabular integration by parts:
 *   ∫ p·g dx = Σ_{k≥0} (−1)ᵏ · p⁽ᵏ⁾(x) · G_{k+1}(x),
 * where `G_m` is the m-th repeated antiderivative of `g` (`= sign·trig(u)/aᵐ`
 * for trig, `exp(u)/aᵐ` for exp). The sum terminates because `p⁽ᵏ⁾ = 0` past
 * `deg p`. Returns null when the integrand isn't this shape.
 */
function tryByParts(expr: string, x: string): string | null {
  let root: Node;
  try {
    root = unwrap(parse(expr));
  } catch {
    return null;
  }
  if (root.type !== 'FunctionNode' && (root.type !== 'OperatorNode' || root.op !== '*'))
    return null;

  const factors = flattenMul(root);
  const gFactors = factors.filter((f) => f.type === 'FunctionNode');
  if (gFactors.length !== 1) return null;
  const g = gFactors[0];
  const fn = g.fn?.name ?? g.name ?? '';
  if (fn !== 'exp' && fn !== 'sin' && fn !== 'cos' && fn !== 'log' && fn !== 'ln') return null;
  // `log(x, 2)` is a base-2 logarithm: only the one-argument form is natural.
  if ((g.args ?? []).length !== 1) return null;
  const arg = (g.args ?? [])[0];
  if (!arg) return null;
  const u = arg.toString();
  const a = linearSlope(u, x);
  if (a === null) return null;

  // Everything except g must form a polynomial in x (constants included).
  const rest = factors.filter((f) => f !== g);
  const pStr = rest.length ? rest.map((f) => `(${f.toString()})`).join('*') : '1';
  let pk: number[];
  try {
    pk = polyDenseFromStr(pStr, x);
  } catch {
    return null; // rest isn't a pure polynomial in x
  }
  if (fn === 'log' || fn === 'ln') return integrateLogByParts(pk, u, a, x);

  const terms: string[] = [];
  for (let k = 0; !isZeroDense(pk); k++) {
    const m = k + 1;
    const { str: gStr, sign } = repeatedAntideriv(fn, u, m);
    const coeff = (k % 2 === 0 ? 1 : -1) * sign * Math.pow(1 / a, m);
    const polyStr = densePolyToStr(pk, x);
    if (polyStr !== '0') {
      const polyFactor = polyStr === '1' ? '' : `(${polyStr}) * `;
      terms.push(`${num(coeff)} * ${polyFactor}${gStr}`);
    }
    pk = derivDense(pk);
    if (k > 64) break; // guard (unreachable for real polynomials)
  }

  if (terms.length === 0) return null;
  return terms.join(' + ').replace(/\+ -/g, '- ');
}

/**
 * Symbolic indefinite integral of `expr` with respect to `variable` (default `'x'`),
 * returned as an expression string (without the constant of integration). If the
 * integrand is outside the supported subset, returns `integral(expr, variable)`.
 *
 * The direct recursion is tried first; on failure, partial-fraction integration
 * (for distinct-rational-root integrands), tabular integration by parts (for
 * polynomial·{exp,sin,cos}), and full rational-function integration (Risch
 * Layer 1) are attempted before giving up with the marker. Integer powers of
 * `sin(a·x+b)` and `cos(a·x+b)` (2 to 64) use the reduction formula, and a polynomial times
 * `log(a·x+b)` goes by parts. Rational functions
 * with irreducible-quadratic, repeated, and degree-≥3 irreducible factors
 * are integrated (Layers 1–3: rational part + `log` + `arctan` / residues).
 *
 * When these rules give nothing, a search over substitutions, integration by parts, radicals,
 * trigonometric and exponential forms runs with exact coefficients and with free parameters. It
 * uses `erf`, `erfi`, `fresnelC`, `fresnelS`, `sinIntegral`, `cosIntegral`, `expIntegralEi`,
 * `logIntegral` and `polylog(2, u)` where no elementary form exists, and it checks each result by
 * differentiation. A parameter with an undecided sign counts as positive where the form depends
 * on it (see `assume`), and `x^n` gives `x^(n + 1) / (n + 1)`. An integrand without a closed form
 * here still returns the marker.
 *
 * With `lower` and `upper` the result is the definite integral: a closed form (`'1 / 3'`,
 * `'sqrt(pi)'`), with poles and jumps inside the interval taken into account. Without a closed
 * form the result is the decimal text of adaptive quadrature, or `integral(expr, variable, lower,
 * upper)` when a parameter leaves no number. An integral that grows without bound gives
 * `'Infinity'` or `'-Infinity'`.
 *
 * @example symbolicIntegral('x^3')          // 'x^4 / 4'
 * @example symbolicIntegral('cos(3*x + 1)') // 'sin(3 * x + 1) / 3'
 * @example symbolicIntegral('1/(x^2 - 1)')  // partial fractions → sum of logs
 * @example symbolicIntegral('1/(x^2 + 1)')  // Risch Layer 1 → 'atan(...)'
 * @example symbolicIntegral('x * sin(x)')   // by parts → 'sin(x) - x*cos(x)'
 * @example symbolicIntegral('cos(x)^2')     // reduction → '0.5 * cos(x) * sin(x) + 0.5 * x'
 * @example symbolicIntegral('x * log(x)')   // by parts → '(0.5*x^2) * log(x) - (0.25*x^2)'
 * @example symbolicIntegral('exp(-x)*cos(x)') // '(sin(x) - cos(x)) * exp(-x) / 2'
 * @example symbolicIntegral('x^2', 'x', 0, 1) // '1 / 3'
 * @example symbolicIntegral('exp(-x^2)', 'x', '-Infinity', 'Infinity') // 'sqrt(pi)'
 */
export function symbolicIntegral(
  expr: string,
  variable = 'x',
  lower?: SymInput,
  upper?: SymInput
): string {
  if (lower !== undefined || upper !== undefined) {
    if (lower === undefined || upper === undefined) {
      throw new TypeError('symbolicIntegral: a definite integral needs both bounds');
    }
    return definiteText(expr, variable, lower, upper);
  }
  try {
    return integrateNode(parse(expr), variable);
  } catch (e) {
    if (!(e instanceof NotIntegrable)) throw e;
    return (
      tryPartialFractions(expr, variable) ??
      tryByParts(expr, variable) ??
      integrateRationalFunction(expr, variable) ??
      searchText(expr, variable) ??
      `integral(${expr}, ${variable})`
    );
  }
}

/** The text of the antiderivative from the search, or null. */
function searchText(expr: string, variable: string): string | null {
  let f;
  try {
    f = exParse(expr, 'symbolicIntegral');
  } catch {
    // Syntax outside of scalar expressions: the marker says that no rule applies.
    return null;
  }
  const F = antiderivative(f, variable);
  return F === null ? null : exText(F);
}

function definiteText(expr: string, variable: string, lower: SymInput, upper: SymInput): string {
  const f = exParse(expr, 'symbolicIntegral');
  const [a, b] = [lower, upper].map((v) => exParse(v, 'symbolicIntegral'));
  const r = exactDefiniteIntegral(f, variable, a, b);
  switch (r.kind) {
    case 'exact':
      return exText(r.value);
    case 'numeric':
      return String(r.value);
    case 'divergent':
      throw new RangeError(
        `symbolicIntegral: the integral of ${expr} from ${exText(a)} to ${exText(b)} does not converge`
      );
    case 'unknown':
      return `integral(${expr}, ${variable}, ${exText(a)}, ${exText(b)})`;
  }
}
