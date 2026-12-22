/**
 * MATLAB & Mathcad symbolic core toolbox:
 * `SymExpr`, `SymFunction`, `sym`, `syms`, `vpa`, `floatDigits`, `argnames`,
 * `formula`, `has`, `findSymType`, `hasSymType`, `isSymType`, `mapSymType`,
 * and `fold`.
 *
 * Implements Issue #1624 rows 15, 16, 17, 19, 27, 50, 51, 53, 59, 60, 71, 83.
 *
 * @packageDocumentation
 */

import { BigNumber, Fraction, isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { isSymValue, type SymValue } from '../../shared/sym-brand.js';
import { evaluate, parse } from '../../support/evaluate.js';
import { expand, factor, variables } from '../../typed/algebra.js';
import { fold as wolframFold } from '../../typed/wolfram-lists/functional.js';
import { derivative as factoryDerivative } from '../../factories/index.js';
import { assume, getAssumptions, type AssumptionBounds } from '../symbolic-core/assumptions.js';
import { casSimplify } from '../symbolic-core/batch.js';
import { type AstNode, callName, operatorName, parseTree } from '../symbolic-core/syntax-tree.js';
import { floatToRat } from '../symbolic-polynomial/exact-mpoly.js';
import { SymbolicMatrix, symScalarSimplify } from '../symbolic-matrix/symbolic-matrix.js';

/** Euler-Mascheroni constant gamma to 105 decimal digits for arbitrary-precision `vpa`. */
const EULER_GAMMA_105 =
  '0.577215664901532860606512090082402431042159335939923598805767234884867726777664670936947063291746749514631';

/** Catalan's constant G to 105 decimal digits for arbitrary-precision `vpa`. */
const CATALAN_105 =
  '0.915965594177219015054603514932384110774149374281672134266498119621763019776254769479356512926115106248574';

/** Accepted symbolic input (expression string, `SymExpr`, or number). */
export type SymInput = string | number | bigint | Fraction | BigNumber | SymValue;

/** Normalize a symbolic input to its expression text. */
export function toExprString(input: SymInput): string {
  if (typeof input === 'string') return input.trim();
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return String(input);
    return Object.is(input, -0) ? '0' : String(input);
  }
  if (typeof input === 'bigint') return input.toString();
  if (isSymValue(input)) return input.expr;
  if (isFraction(input)) {
    return input.denominator === 1n
      ? input.numerator.toString()
      : `${input.numerator.toString()}/${input.denominator.toString()}`;
  }
  if (isBigNumber(input)) return input.toString();
  throw new TypeError(`Expected symbolic expression, number, or SymExpr`);
}

function wrapExpr(s: string): string {
  const t = s.trim();
  if (/^[A-Za-z0-9_.]+$/.test(t)) return t;
  return `(${t})`;
}

/**
 * First-class symbolic expression wrapper (MATLAB `sym` object).
 *
 * Carries the canonical expression string, exposes active assumptions for
 * single-symbol expressions, and provides fluent algebraic operations
 * (`add`, `sub`, `mul`, `div`, `pow`, `simplify`, `expand`, `factor`, `diff`,
 * `subs`, `vpa`).
 */
export class SymExpr implements SymValue {
  readonly __mathtsSym = true as const;
  readonly expr: string;

  constructor(expr: string) {
    if (typeof expr !== 'string' || expr.trim() === '') {
      throw new TypeError('SymExpr: expression must be a non-empty string');
    }
    this.expr = expr.trim();
  }

  /** Active assumptions if this `SymExpr` is a single variable symbol. */
  get assumptions(): Set<string> {
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(this.expr)) {
      return new Set(getAssumptions(this.expr));
    }
    return new Set();
  }

  /** Free variable names in this symbolic expression. */
  variables(): string[] {
    return variables(this.expr);
  }

  /** Return the expression string. */
  toString(): string {
    return this.expr;
  }

  /** Return numeric value when constant, else the expression string. */
  valueOf(): number | string {
    if (variables(this.expr).length === 0) {
      try {
        const val: unknown = evaluate(this.expr);
        if (typeof val === 'number') return val;
      } catch {
        // Return expression text
      }
    }
    return this.expr;
  }

  /** Symbolic addition `this + other`. */
  add(other: SymInput): SymExpr {
    return new SymExpr(symScalarSimplify(`(${this.expr}) + (${toExprString(other)})`));
  }

  /** Symbolic subtraction `this - other`. */
  sub(other: SymInput): SymExpr {
    return new SymExpr(symScalarSimplify(`(${this.expr}) - (${toExprString(other)})`));
  }

  /** Symbolic multiplication `this * other`. */
  mul(other: SymInput): SymExpr {
    return new SymExpr(
      symScalarSimplify(`${wrapExpr(this.expr)} * ${wrapExpr(toExprString(other))}`)
    );
  }

  /** Symbolic division `this / other`. */
  div(other: SymInput): SymExpr {
    return new SymExpr(
      symScalarSimplify(`${wrapExpr(this.expr)} / ${wrapExpr(toExprString(other))}`)
    );
  }

  /** Symbolic exponentiation `this ^ other`. */
  pow(other: SymInput): SymExpr {
    return new SymExpr(
      symScalarSimplify(`${wrapExpr(this.expr)}^${wrapExpr(toExprString(other))}`)
    );
  }

  /** Simplify this expression using active assumptions. */
  simplify(): SymExpr {
    return new SymExpr(casSimplify(this.expr));
  }

  /** Expand this expression. */
  expand(): SymExpr {
    return new SymExpr(expand(this.expr));
  }

  /** Factor this expression. */
  factor(): SymExpr {
    return new SymExpr(factor(this.expr));
  }

  /** Differentiate with respect to `varName`. */
  diff(varName?: string): SymExpr {
    const v = varName ?? variables(this.expr)[0] ?? 'x';
    return new SymExpr(String(factoryDerivative(this.expr, v)));
  }

  /** Substitute variable values or symbolic expressions into this expression. */
  subs(replacements: Record<string, SymInput>): SymExpr {
    let out = this.expr;
    for (const [k, val] of Object.entries(replacements)) {
      const rep = wrapExpr(toExprString(val));
      out = out.replace(new RegExp(`\\b${k}\\b`, 'g'), rep);
    }
    return new SymExpr(symScalarSimplify(out));
  }

  /** Evaluate to `digits` significant digits via arbitrary-precision `BigNumber`. */
  vpa(digits = 32): string {
    return vpa(this.expr, digits);
  }
}

/**
 * Symbolic function object `f(x_1, ..., x_k) = body` (MATLAB `symfun`).
 */
export class SymFunction extends SymExpr {
  readonly fnName: string;
  readonly params: readonly string[];
  readonly body: string;

  constructor(fnName: string, params: readonly string[], body?: string) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(fnName)) {
      throw new TypeError(`SymFunction: invalid function name '${fnName}'`);
    }
    if (params.length === 0 || params.some((p) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(p))) {
      throw new TypeError('SymFunction: params must be a non-empty array of valid identifiers');
    }
    const resolvedBody =
      body !== undefined && body.trim() !== '' ? body.trim() : `${fnName}(${params.join(', ')})`;
    super(resolvedBody);
    this.fnName = fnName;
    this.params = Object.freeze([...params]);
    this.body = resolvedBody;
  }

  /** Apply this symbolic function to arguments, substituting into `body`. */
  call(...args: SymInput[]): SymExpr {
    if (args.length !== this.params.length) {
      throw new RangeError(
        `${this.fnName}: expected ${this.params.length} argument(s), got ${args.length}`
      );
    }
    if (this.body === `${this.fnName}(${this.params.join(', ')})`) {
      return new SymExpr(`${this.fnName}(${args.map(toExprString).join(', ')})`);
    }
    const map: Record<string, SymInput> = {};
    for (let i = 0; i < this.params.length; i++) map[this.params[i]] = args[i];
    return this.subs(map);
  }
}

/** Options / flags accepted as the 2nd argument of {@link sym}. */
export type SymFlag =
  | 'r'
  | 'd'
  | 'f'
  | 'e'
  | 'real'
  | 'positive'
  | 'negative'
  | 'integer'
  | 'nonzero'
  | 'nonnegative'
  | 'nonpositive'
  | 'rational'
  | 'even'
  | 'odd';

function isReadonly2DArray<T>(x: unknown): x is readonly (readonly T[])[] {
  return Array.isArray(x);
}

function isDimTuple(x: unknown): x is readonly [number, number] {
  return Array.isArray(x) && x.length === 2;
}

/**
 * Create a symbolic variable, symbolic number, symbolic function, or symbolic
 * matrix (MATLAB `sym`).
 *
 * - `sym('x')` → `SymExpr('x')`
 * - `sym('x', 'positive')` → registers `assume('x', 'positive')` and returns `SymExpr('x')`
 * - `sym('f(x, y) = x^2 + y')` → `SymFunction('f', ['x', 'y'], 'x^2 + y')`
 * - `sym('a', [2, 3])` → `SymbolicMatrix` `[['a1_1', 'a1_2', 'a1_3'], ['a2_1', 'a2_2', 'a2_3']]`
 * - `sym(1/3)` / `sym(1/3, 'r')` → exact rational `SymExpr('1/3')`
 * - `sym(1/3, 'd')` → decimal `SymExpr`
 * - `sym([['a', 'b'], ['c', 'd']])` → `SymbolicMatrix`
 *
 * @param input - Variable/expression string, number, Fraction, BigNumber, or 2D array
 * @param flagOrDims - Optional assumption, number-format flag (`'r' | 'd' | 'f'`), dimensions `[m, n]`, or `RealRange`
 * @returns `SymExpr`, `SymFunction`, or `SymbolicMatrix`
 */
export function sym(input: string, dims: readonly [number, number]): SymbolicMatrix;
export function sym(
  input: readonly (readonly (string | number | SymValue)[])[] | SymbolicMatrix
): SymbolicMatrix;
export function sym(input: SymInput, flagOrRange?: SymFlag | Partial<AssumptionBounds>): SymExpr;
export function sym(
  input: SymInput | readonly (readonly (string | number | SymValue)[])[] | SymbolicMatrix,
  flagOrDims?: SymFlag | readonly [number, number] | Partial<AssumptionBounds>
): SymExpr | SymbolicMatrix {
  if (input instanceof SymbolicMatrix) return input;
  if (isReadonly2DArray<string | number | SymValue>(input)) {
    return new SymbolicMatrix(input);
  }

  // Symbolic array/matrix generator: sym('a', [rows, cols])
  if (typeof input === 'string' && isDimTuple(flagOrDims)) {
    const [rows, cols] = flagOrDims;
    if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 0 || cols < 0) {
      throw new RangeError(`sym: matrix dimensions must be non-negative integers`);
    }
    const base = input.trim();
    const entries: string[][] = Array.from({ length: rows }, (_, i) =>
      Array.from({ length: cols }, (_, j) => `${base}${i + 1}_${j + 1}`)
    );
    return new SymbolicMatrix(entries);
  }

  // Function definition syntax: 'f(x, y) = x^2 + y'
  if (typeof input === 'string') {
    const defMatch = input
      .trim()
      .match(/^([A-Za-z_]\w*)\s*\(\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*\)\s*=\s*(.+)$/);
    if (defMatch) {
      const fnName = defMatch[1];
      const params = defMatch[2].split(',').map((p) => p.trim());
      const body = defMatch[3].trim();
      return new SymFunction(fnName, params, body);
    }
    const expr = new SymExpr(input);
    if (flagOrDims !== undefined && !isDimTuple(flagOrDims)) {
      if (typeof flagOrDims === 'object') {
        assume(expr.expr, flagOrDims);
      } else if (
        flagOrDims !== 'r' &&
        flagOrDims !== 'd' &&
        flagOrDims !== 'f' &&
        flagOrDims !== 'e'
      ) {
        assume(expr.expr, flagOrDims);
      }
    }
    return expr;
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return new SymExpr(String(input));
    const flag = typeof flagOrDims === 'string' ? flagOrDims : 'r';
    if (flag === 'd' || flag === 'f') {
      return new SymExpr(String(input));
    }
    const r = floatToRat(input);
    return new SymExpr(r.d === 1n ? r.n.toString() : `${r.n.toString()}/${r.d.toString()}`);
  }

  if (input instanceof SymExpr) return input;
  return new SymExpr(toExprString(input));
}

const ASSUMPTION_KEYWORDS = new Set([
  'real',
  'positive',
  'negative',
  'integer',
  'nonzero',
  'nonnegative',
  'nonpositive',
  'rational',
  'even',
  'odd',
]);

/**
 * Declare one or more symbolic variables (or symbolic functions) with optional
 * trailing assumption keywords, matching MATLAB `syms x y z positive` and
 * `syms f(x, y)`.
 *
 * Returns a record mapping each declared name to its `SymExpr` or `SymFunction`.
 *
 * @param specs - Variable names, function specs (`'f(x, y)'`), and optional trailing assumption keywords
 * @returns Record mapping declared names to `SymExpr` / `SymFunction` instances
 */
export function syms(...specs: string[]): Record<string, SymExpr> {
  if (specs.length === 0) {
    throw new TypeError('syms: expected at least one variable or function specification');
  }
  // Split trailing assumption keywords from variable declarations
  const decls: string[] = [];
  const props: string[] = [];
  let inProps = false;
  for (let i = specs.length - 1; i >= 0; i--) {
    const token = specs[i];
    if (typeof token !== 'string' || token.trim() === '') {
      throw new TypeError('syms: all specifications must be non-empty strings');
    }
    const t = token.trim();
    if (!inProps && i > 0 && ASSUMPTION_KEYWORDS.has(t)) {
      props.unshift(t);
    } else {
      inProps = true;
      decls.unshift(t);
    }
  }

  const out: Record<string, SymExpr> = {};
  for (const decl of decls) {
    const fnMatch = decl.match(
      /^([A-Za-z_]\w*)\s*\(\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*\)$/
    );
    if (fnMatch) {
      const fnName = fnMatch[1];
      const params = fnMatch[2].split(',').map((p) => p.trim());
      out[fnName] = new SymFunction(fnName, params);
      continue;
    }
    if (!/^[A-Za-z_]\w*$/.test(decl)) {
      throw new TypeError(`syms: invalid symbol declaration '${decl}'`);
    }
    for (const prop of props) assume(decl, prop);
    out[decl] = new SymExpr(decl);
  }
  return out;
}

// =============================================================================
// Arbitrary-Precision Evaluation: vpa & floatDigits
// =============================================================================

interface BigComplex {
  readonly re: BigNumber;
  readonly im: BigNumber;
}

function bcReal(re: BigNumber): BigComplex {
  return { re, im: BigNumber.fromNumber(0) };
}

function bcIsReal(z: BigComplex): boolean {
  return z.im.isZero();
}

function bcAdd(a: BigComplex, b: BigComplex): BigComplex {
  return { re: a.re.add(b.re), im: a.im.add(b.im) };
}

function bcSub(a: BigComplex, b: BigComplex): BigComplex {
  return { re: a.re.sub(b.re), im: a.im.sub(b.im) };
}

function bcMul(a: BigComplex, b: BigComplex): BigComplex {
  return {
    re: a.re.mul(b.re).sub(a.im.mul(b.im)),
    im: a.re.mul(b.im).add(a.im.mul(b.re)),
  };
}

function bcDiv(a: BigComplex, b: BigComplex): BigComplex {
  if (bcIsReal(b)) {
    return { re: a.re.div(b.re), im: a.im.div(b.re) };
  }
  const denom = b.re.mul(b.re).add(b.im.mul(b.im));
  return {
    re: a.re.mul(b.re).add(a.im.mul(b.im)).div(denom),
    im: a.im.mul(b.re).sub(a.re.mul(b.im)).div(denom),
  };
}

function bcSqrt(z: BigComplex): BigComplex {
  if (bcIsReal(z)) {
    if (!z.re.isNegative()) return bcReal(z.re.sqrt());
    return { re: BigNumber.fromNumber(0), im: z.re.negate().sqrt() };
  }
  const r = z.re.mul(z.re).add(z.im.mul(z.im)).sqrt();
  const half = BigNumber.fromNumber(2);
  const re = r.add(z.re).div(half).sqrt();
  const imMag = r.sub(z.re).div(half).sqrt();
  const im = z.im.isNegative() ? imMag.negate() : imMag;
  return { re, im };
}

function bcExp(z: BigComplex): BigComplex {
  const eRe = z.re.exp();
  if (bcIsReal(z)) return bcReal(eRe);
  return { re: eRe.mul(z.im.cos()), im: eRe.mul(z.im.sin()) };
}

function bcLn(z: BigComplex): BigComplex {
  if (bcIsReal(z) && z.re.isPositive()) return bcReal(z.re.ln());
  const r = z.re.mul(z.re).add(z.im.mul(z.im)).sqrt();
  const theta = BigNumber.atan2(z.im, z.re);
  return { re: r.ln(), im: theta };
}

function bcPow(a: BigComplex, b: BigComplex): BigComplex {
  if (bcIsReal(a) && bcIsReal(b)) {
    if (b.re.isInt()) return bcReal(a.re.pow(b.re));
    if (!a.re.isNegative()) return bcReal(a.re.pow(b.re));
    // Negative base to non-integer power: exp(b * ln(a))
    return bcExp(bcMul(b, bcLn(a)));
  }
  if (bcIsReal(b) && b.re.isInt()) {
    const n = Number(b.re.toString());
    if (Number.isSafeInteger(n) && Math.abs(n) <= 1000) {
      let acc = bcReal(BigNumber.fromNumber(1));
      let base = n < 0 ? bcDiv(acc, a) : a;
      let k = Math.abs(n);
      while (k > 0) {
        if ((k & 1) === 1) acc = bcMul(acc, base);
        k >>= 1;
        if (k > 0) base = bcMul(base, base);
      }
      return acc;
    }
  }
  return bcExp(bcMul(b, bcLn(a)));
}

/** Evaluate an `AstNode` at arbitrary BigNumber precision `workDigits`. */
function evalBigAst(node: AstNode, workDigits: number): BigComplex {
  if (node.type === 'ParenthesisNode' && node.content) {
    return evalBigAst(node.content, workDigits);
  }
  if (node.type === 'ConstantNode') {
    return bcReal(new BigNumber(String(node.value)));
  }
  if (node.type === 'SymbolNode' && node.name) {
    const name = node.name;
    if (name === 'pi' || name === 'PI') return bcReal(BigNumber.piAt(workDigits));
    if (name === 'e' || name === 'E') return bcReal(BigNumber.eAt(workDigits));
    if (name === 'i' || name === 'I')
      return { re: BigNumber.fromNumber(0), im: BigNumber.fromNumber(1) };
    if (name === 'phi') {
      return bcReal(BigNumber.fromNumber(1).add(BigNumber.fromNumber(5).sqrt()).div(2));
    }
    if (name === 'EulerGamma' || name === 'eulergamma') {
      return bcReal(
        new BigNumber(EULER_GAMMA_105.slice(0, Math.min(EULER_GAMMA_105.length, workDigits + 4)))
      );
    }
    if (name === 'Catalan') {
      return bcReal(
        new BigNumber(CATALAN_105.slice(0, Math.min(CATALAN_105.length, workDigits + 4)))
      );
    }
    if (name === 'LN2') return bcReal(BigNumber.ln2At(workDigits));
    if (name === 'LN10') return bcReal(BigNumber.ln10At(workDigits));
    if (name === 'SQRT2') return bcReal(BigNumber.fromNumber(2).sqrt());
    throw new Error(`vpa: unresolved symbol '${name}'`);
  }
  if (node.type === 'OperatorNode') {
    const fn = operatorName(node);
    const args = node.args ?? [];
    if (fn === 'unaryMinus' && args.length === 1) {
      const a = evalBigAst(args[0], workDigits);
      return { re: a.re.negate(), im: a.im.negate() };
    }
    if (fn === 'unaryPlus' && args.length === 1) {
      return evalBigAst(args[0], workDigits);
    }
    if (fn === 'add' && args.length === 2) {
      return bcAdd(evalBigAst(args[0], workDigits), evalBigAst(args[1], workDigits));
    }
    if (fn === 'subtract' && args.length === 2) {
      return bcSub(evalBigAst(args[0], workDigits), evalBigAst(args[1], workDigits));
    }
    if (fn === 'multiply' && args.length === 2) {
      return bcMul(evalBigAst(args[0], workDigits), evalBigAst(args[1], workDigits));
    }
    if (fn === 'divide' && args.length === 2) {
      return bcDiv(evalBigAst(args[0], workDigits), evalBigAst(args[1], workDigits));
    }
    if (fn === 'pow' && args.length === 2) {
      return bcPow(evalBigAst(args[0], workDigits), evalBigAst(args[1], workDigits));
    }
    if (fn === 'factorial' && args.length === 1) {
      const a = evalBigAst(args[0], workDigits);
      if (!bcIsReal(a) || !a.re.isInt() || a.re.isNegative()) {
        throw new RangeError('vpa: factorial requires a non-negative integer');
      }
      const n = Number(a.re.toString());
      if (n > 1000) throw new RangeError('vpa: factorial argument exceeds 1000');
      let acc = 1n;
      for (let k = 2n; k <= BigInt(n); k++) acc *= k;
      return bcReal(BigNumber.fromBigInt(acc));
    }
    throw new Error(`vpa: unsupported operator '${String(fn)}'`);
  }
  if (node.type === 'FunctionNode') {
    const fn = callName(node);
    const args = (node.args ?? []).map((a) => evalBigAst(a, workDigits));
    if (args.length === 1) {
      const z = args[0];
      if (fn === 'sqrt') return bcSqrt(z);
      if (fn === 'exp') return bcExp(z);
      if (fn === 'log' || fn === 'ln') return bcLn(z);
      if (fn === 'abs') {
        return bcIsReal(z) ? bcReal(z.re.abs()) : bcReal(z.re.mul(z.re).add(z.im.mul(z.im)).sqrt());
      }
      if (!bcIsReal(z)) {
        // Complex trig/hyperbolic via Euler identities
        const iz: BigComplex = { re: z.im.negate(), im: z.re };
        const negIz: BigComplex = { re: z.im, im: z.re.negate() };
        const twoI: BigComplex = { re: BigNumber.fromNumber(0), im: BigNumber.fromNumber(2) };
        const two = bcReal(BigNumber.fromNumber(2));
        if (fn === 'sin') return bcDiv(bcSub(bcExp(iz), bcExp(negIz)), twoI);
        if (fn === 'cos') return bcDiv(bcAdd(bcExp(iz), bcExp(negIz)), two);
        if (fn === 'tan') {
          const s = bcDiv(bcSub(bcExp(iz), bcExp(negIz)), twoI);
          const c = bcDiv(bcAdd(bcExp(iz), bcExp(negIz)), two);
          return bcDiv(s, c);
        }
        if (fn === 'sinh')
          return bcDiv(bcSub(bcExp(z), bcExp({ re: z.re.negate(), im: z.im.negate() })), two);
        if (fn === 'cosh')
          return bcDiv(bcAdd(bcExp(z), bcExp({ re: z.re.negate(), im: z.im.negate() })), two);
      }
      const x = z.re;
      if (fn === 'cbrt') return bcReal(x.cbrt());
      if (fn === 'log10') return bcReal(x.log10());
      if (fn === 'log2') return bcReal(x.log2());
      if (fn === 'sin') return bcReal(x.sin());
      if (fn === 'cos') return bcReal(x.cos());
      if (fn === 'tan') return bcReal(x.tan());
      if (fn === 'cot') return bcReal(BigNumber.fromNumber(1).div(x.tan()));
      if (fn === 'sec') return bcReal(BigNumber.fromNumber(1).div(x.cos()));
      if (fn === 'csc') return bcReal(BigNumber.fromNumber(1).div(x.sin()));
      if (fn === 'asin') return bcReal(x.asin());
      if (fn === 'acos') return bcReal(x.acos());
      if (fn === 'atan') return bcReal(x.atan());
      if (fn === 'sinh') return bcReal(x.sinh());
      if (fn === 'cosh') return bcReal(x.cosh());
      if (fn === 'tanh') return bcReal(x.tanh());
      if (fn === 'asinh') return bcReal(x.asinh());
      if (fn === 'acosh') return bcReal(x.acosh());
      if (fn === 'atanh') return bcReal(x.atanh());
      if (fn === 'floor') return bcReal(x.floor());
      if (fn === 'ceil') return bcReal(x.ceil());
      if (fn === 'round') return bcReal(x.round());
    } else if (args.length === 2) {
      if (fn === 'atan2' && bcIsReal(args[0]) && bcIsReal(args[1])) {
        return bcReal(BigNumber.atan2(args[0].re, args[1].re));
      }
      if (fn === 'log' && bcIsReal(args[0]) && bcIsReal(args[1])) {
        return bcReal(args[0].re.ln().div(args[1].re.ln()));
      }
      if (fn === 'pow') return bcPow(args[0], args[1]);
    }
    throw new Error(`vpa: unsupported function '${String(fn)}'`);
  }
  throw new Error(`vpa: unsupported expression node '${node.type}'`);
}

function formatBigDigits(x: BigNumber, digits: number): string {
  if (x.isZero()) return '0';
  // Snap tiny rounding artifacts relative to precision
  const rounded = x.toSignificantDigits(digits);
  if (rounded.isZero()) return '0';
  return rounded.toString();
}

function formatBigComplex(z: BigComplex, digits: number): string {
  // Snap tiny imaginary/real part (e.g. Im(exp(i*pi)) ~ 1e-(digits+12)) to 0
  const eps = new BigNumber(`1e-${digits + 4}`);
  const reZero = z.re.abs().lessThan(eps) && !z.im.isZero() && z.im.abs().greaterThan(eps);
  const imZero = z.im.abs().lessThan(eps);
  if (imZero) {
    return formatBigDigits(z.re, digits);
  }
  const imText = formatBigDigits(z.im.abs(), digits);
  if (reZero || z.re.isZero()) {
    return z.im.isNegative() ? `-${imText}*i` : `${imText}*i`;
  }
  const reText = formatBigDigits(z.re, digits);
  return z.im.isNegative() ? `${reText} - ${imText}*i` : `${reText} + ${imText}*i`;
}

/**
 * Variable-precision arithmetic evaluation of a symbolic expression, number, or
 * symbolic matrix to `digits` significant digits (default `32`, matching MATLAB
 * `vpa(expr, d)`).
 *
 * Uses MathTS's native arbitrary-precision `BigNumber` engine with guard digits
 * and restores global `BigNumber.config` on exit.
 *
 * @param expr - Symbolic expression string, `SymExpr`, number, Fraction, BigNumber, or matrix
 * @param digits - Number of significant digits (integer `>= 1`, default `32`)
 * @returns Arbitrary-precision decimal string (or `string[][]` for matrix input)
 */
export function vpa(
  expr: SymbolicMatrix | readonly (readonly SymInput[])[],
  digits?: number
): string[][];
export function vpa(expr: SymInput, digits?: number): string;
export function vpa(
  expr: SymInput | SymbolicMatrix | readonly (readonly SymInput[])[],
  digits = 32
): string | string[][] {
  if (!Number.isInteger(digits) || digits < 1 || digits > 1000) {
    throw new RangeError(`vpa: digits must be an integer between 1 and 1000, got ${digits}`);
  }
  if (expr instanceof SymbolicMatrix) {
    return expr.entries.map((r) => r.map((cell) => vpa(cell, digits)));
  }
  if (isReadonly2DArray<SymInput>(expr)) {
    return expr.map((r) => r.map((cell) => vpa(cell, digits)));
  }
  const src = toExprString(expr);
  if (src === 'NaN' || src === 'Infinity' || src === '-Infinity') return src;
  const tree = parseTree(src);
  if (tree === null) {
    throw new SyntaxError(`vpa: cannot parse expression '${src}'`);
  }
  const workDigits = digits + 16;
  const prevCfg = BigNumber.config();
  try {
    BigNumber.config({ precision: workDigits });
    const val = evalBigAst(tree, workDigits);
    return formatBigComplex(val, digits);
  } finally {
    BigNumber.config(prevCfg);
  }
}

const SYMBOLIC_CONSTANTS = new Set([
  'pi',
  'PI',
  'e',
  'E',
  'i',
  'I',
  'phi',
  'EulerGamma',
  'Catalan',
  'LN2',
  'LN10',
  'SQRT2',
]);

function hasFreeNonConstantSymbol(node: AstNode): boolean {
  if (node.type === 'SymbolNode' && node.name) {
    return !SYMBOLIC_CONSTANTS.has(node.name);
  }
  if (node.content !== undefined && hasFreeNonConstantSymbol(node.content)) return true;
  return (node.args ?? []).some(hasFreeNonConstantSymbol);
}

/**
 * Mathcad `float, n`: evaluate numeric subexpressions and symbolic constants
 * inside an expression to `digits` significant digits (default `20`), keeping
 * free symbolic variables intact.
 *
 * - `floatDigits('1/3', 10)` → `'0.3333333333'`
 * - `floatDigits('pi*x + sqrt(2)', 6)` → `'3.14159*x + 1.41421'`
 *
 * @param expr - Symbolic expression string, `SymExpr`, or number
 * @param digits - Number of significant digits (default `20`)
 * @returns Expression string with constant subexpressions evaluated to `digits` significant digits
 */
export function floatDigits(expr: SymInput, digits = 20): string {
  if (!Number.isInteger(digits) || digits < 1 || digits > 1000) {
    throw new RangeError(
      `floatDigits: digits must be an integer between 1 and 1000, got ${digits}`
    );
  }
  const src = toExprString(expr);
  const tree = parseTree(src);
  if (tree === null) {
    throw new SyntaxError(`floatDigits: cannot parse expression '${src}'`);
  }
  if (!hasFreeNonConstantSymbol(tree)) {
    return vpa(src, digits);
  }

  function rewriteNode(node: AstNode): string {
    if (!hasFreeNonConstantSymbol(node)) {
      try {
        const res = vpa(node.toString(), digits);
        return res.includes(' ') ? `(${res})` : res;
      } catch {
        return node.toString();
      }
    }
    if (node.type === 'ParenthesisNode' && node.content) {
      return `(${rewriteNode(node.content)})`;
    }
    if (node.type === 'SymbolNode') return node.name ?? node.toString();
    if (node.type === 'ConstantNode') return String(node.value);
    if (node.type === 'OperatorNode') {
      const fn = operatorName(node);
      const args = (node.args ?? []).map(rewriteNode);
      if (fn === 'unaryMinus' && args.length === 1) return `-${args[0]}`;
      if (fn === 'unaryPlus' && args.length === 1) return args[0];
      const op = node.op ?? '+';
      if (args.length === 2) {
        if (op === '+' || op === '-') return `${args[0]} ${op} ${args[1]}`;
        return `${args[0]}${op}${args[1]}`;
      }
    }
    if (node.type === 'FunctionNode') {
      const fn = callName(node) ?? '';
      const args = (node.args ?? []).map(rewriteNode);
      return `${fn}(${args.join(', ')})`;
    }
    return node.toString();
  }

  return rewriteNode(tree);
}

// =============================================================================
// Symbolic Introspection: argnames, formula, has, *SymType, fold
// =============================================================================

/**
 * Return the formal argument names of a symbolic function (`SymFunction` or
 * `'f(x, y) = ...'` definition string), or the sorted free variables of a
 * symbolic expression (MATLAB `argnames`).
 *
 * @param fn - `SymFunction`, `SymExpr`, or expression/definition string
 * @returns Ordered array of argument names
 */
export function argnames(fn: SymFunction | SymExpr | string): string[] {
  if (fn instanceof SymFunction) return [...fn.params];
  const src = typeof fn === 'string' ? fn.trim() : fn.expr;
  const defMatch = src.match(
    /^([A-Za-z_]\w*)\s*\(\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*\)\s*=/
  );
  if (defMatch) {
    return defMatch[2].split(',').map((p) => p.trim());
  }
  return variables(src);
}

/**
 * Return the body expression string of a symbolic function (`SymFunction` or
 * `'f(x, y) = expr'`), or the expression string itself for a `SymExpr` / string
 * (MATLAB `formula`).
 *
 * @param fn - `SymFunction`, `SymExpr`, or definition/expression string
 * @returns Body expression string
 */
export function formula(fn: SymFunction | SymExpr | string): string {
  if (fn instanceof SymFunction) return fn.body;
  const src = typeof fn === 'string' ? fn.trim() : fn.expr;
  const defMatch = src.match(
    /^[A-Za-z_]\w*\s*\(\s*[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*\s*\)\s*=\s*(.+)$/
  );
  if (defMatch) return defMatch[1].trim();
  return src;
}

/** Canonical structural signature of an AST node (ignores redundant whitespace & parens). */
function canonicalNodeKey(node: AstNode): string {
  if (node.type === 'ParenthesisNode' && node.content) return canonicalNodeKey(node.content);
  if (node.type === 'SymbolNode') return `S:${node.name ?? ''}`;
  if (node.type === 'ConstantNode') return `C:${String(node.value)}`;
  if (node.type === 'OperatorNode') {
    const fn = operatorName(node) ?? node.op ?? '';
    const args = (node.args ?? []).map(canonicalNodeKey);
    return `O:${fn}(${args.join(',')})`;
  }
  if (node.type === 'FunctionNode') {
    const fn = callName(node) ?? '';
    const args = (node.args ?? []).map(canonicalNodeKey);
    return `F:${fn}(${args.join(',')})`;
  }
  return node.toString().replace(/\s+/g, '');
}

function walkAst(node: AstNode, visit: (n: AstNode) => void): void {
  if (node.type === 'ParenthesisNode' && node.content) {
    walkAst(node.content, visit);
    return;
  }
  visit(node);
  for (const child of node.args ?? []) {
    walkAst(child, visit);
  }
}

/**
 * Test whether symbolic expression `expr` structurally contains `subexpr` (or
 * any element of an array of subexpressions), matching MATLAB `has(expr, sub)`.
 *
 * @param expr - Expression string or `SymExpr`
 * @param subexpr - Subexpression (or array of subexpressions) to search for
 * @returns `true` if `expr` contains `subexpr` as an AST subexpression
 */
export function has(expr: SymInput, subexpr: SymInput | readonly SymInput[]): boolean {
  const src = toExprString(expr);
  const root = parseTree(src);
  if (root === null) {
    throw new SyntaxError(`has: cannot parse expression '${src}'`);
  }
  const targets = (Array.isArray(subexpr) ? subexpr : [subexpr]).map((t) => {
    const ts = toExprString(t);
    const parsed = parseTree(ts);
    if (parsed === null) throw new SyntaxError(`has: cannot parse subexpression '${ts}'`);
    return canonicalNodeKey(parsed);
  });
  const targetSet = new Set(targets);
  let found = false;
  walkAst(root, (n) => {
    if (!found && targetSet.has(canonicalNodeKey(n))) found = true;
  });
  return found;
}

const TRIG_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'csc',
  'sec',
  'cot',
  'asin',
  'acos',
  'atan',
  'acsc',
  'asec',
  'acot',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
]);

const RELATIONAL_OPS = new Set(['==', '!=', '<', '<=', '>', '>=']);

function matchesSymType(node: AstNode, rawType: string): boolean {
  const n = node.type === 'ParenthesisNode' && node.content ? node.content : node;
  const type = rawType.trim().toLowerCase();
  if (type === 'variable' || type === 'symbol') {
    return n.type === 'SymbolNode' && typeof n.name === 'string' && !SYMBOLIC_CONSTANTS.has(n.name);
  }
  if (type === 'constant') {
    return (
      n.type === 'ConstantNode' ||
      (n.type === 'SymbolNode' && typeof n.name === 'string' && SYMBOLIC_CONSTANTS.has(n.name))
    );
  }
  if (type === 'number') {
    return n.type === 'ConstantNode' && typeof n.value === 'number';
  }
  if (type === 'integer') {
    return n.type === 'ConstantNode' && typeof n.value === 'number' && Number.isInteger(n.value);
  }
  if (type === 'rational') {
    if (n.type === 'ConstantNode' && typeof n.value === 'number' && Number.isInteger(n.value)) {
      return true;
    }
    if (n.type === 'OperatorNode' && operatorName(n) === 'divide' && n.args?.length === 2) {
      return matchesSymType(n.args[0], 'integer') && matchesSymType(n.args[1], 'integer');
    }
    return false;
  }
  if (type === 'plus' || type === 'add')
    return n.type === 'OperatorNode' && operatorName(n) === 'add';
  if (type === 'minus' || type === 'subtract')
    return (
      n.type === 'OperatorNode' &&
      (operatorName(n) === 'subtract' || operatorName(n) === 'unaryMinus')
    );
  if (type === 'times' || type === 'multiply')
    return n.type === 'OperatorNode' && operatorName(n) === 'multiply';
  if (type === 'divide') return n.type === 'OperatorNode' && operatorName(n) === 'divide';
  if (type === 'power' || type === 'pow')
    return n.type === 'OperatorNode' && operatorName(n) === 'pow';
  if (type === 'operator') return n.type === 'OperatorNode';
  if (type === 'function' || type === 'symfun') return n.type === 'FunctionNode';
  if (type === 'trig') {
    const fn = callName(n);
    return fn !== null && TRIG_FUNCTIONS.has(fn.toLowerCase());
  }
  if (type === 'equation' || type === 'eq') {
    return (
      (n.type === 'OperatorNode' && (n.op === '==' || n.op === '=')) || n.type === 'AssignmentNode'
    );
  }
  if (type === 'ne') return n.type === 'OperatorNode' && n.op === '!=';
  if (type === 'lt') return n.type === 'OperatorNode' && n.op === '<';
  if (type === 'le') return n.type === 'OperatorNode' && n.op === '<=';
  if (type === 'gt') return n.type === 'OperatorNode' && n.op === '>';
  if (type === 'ge') return n.type === 'OperatorNode' && n.op === '>=';
  if (type === 'inequality') {
    return (
      n.type === 'OperatorNode' &&
      typeof n.op === 'string' &&
      RELATIONAL_OPS.has(n.op) &&
      n.op !== '=='
    );
  }
  if (type === 'and')
    return n.type === 'OperatorNode' && (operatorName(n) === 'and' || n.op === '&&');
  if (type === 'or')
    return n.type === 'OperatorNode' && (operatorName(n) === 'or' || n.op === '||');
  if (type === 'not')
    return n.type === 'OperatorNode' && (operatorName(n) === 'not' || n.op === '!');
  // Specific function name match (e.g. 'sin', 'cos', 'exp', 'log', 'sqrt', 'abs')
  if (n.type === 'FunctionNode') {
    const fn = callName(n);
    return fn !== null && fn.toLowerCase() === type;
  }
  return false;
}

/**
 * Find all unique subexpressions in `expr` matching a MATLAB symbolic node
 * type (`'variable'`, `'number'`, `'integer'`, `'rational'`, `'plus'`,
 * `'times'`, `'power'`, `'sin'`, `'cos'`, `'trig'`, `'exp'`, `'log'`, `'sqrt'`,
 * `'function'`, `'equation'`, `'inequality'`, `'and'`, `'or'`, `'not'`, etc.).
 *
 * @param expr - Symbolic expression string or `SymExpr`
 * @param type - Symbolic type selector string
 * @returns Array of matching subexpression strings in traversal order
 */
export function findSymType(expr: SymInput, type: string): string[] {
  if (typeof type !== 'string' || type.trim() === '') {
    throw new TypeError('findSymType: type must be a non-empty string');
  }
  const src = toExprString(expr);
  const root = parseTree(src);
  if (root === null) {
    throw new SyntaxError(`findSymType: cannot parse expression '${src}'`);
  }
  const seen = new Set<string>();
  const out: string[] = [];
  walkAst(root, (n) => {
    if (matchesSymType(n, type)) {
      const key = canonicalNodeKey(n);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(n.toString());
      }
    }
  });
  return out;
}

/**
 * Return `true` if `expr` contains at least one subexpression of symbolic type
 * `type` (MATLAB `hasSymType`).
 *
 * @param expr - Symbolic expression string or `SymExpr`
 * @param type - Symbolic type selector string
 * @returns Boolean indicating presence
 */
export function hasSymType(expr: SymInput, type: string): boolean {
  return findSymType(expr, type).length > 0;
}

/**
 * Return `true` if the top-level expression `expr` itself has symbolic type
 * `type` (MATLAB `isSymType`).
 *
 * @param expr - Symbolic expression string or `SymExpr`
 * @param type - Symbolic type selector string
 * @returns Boolean indicating top-level match
 */
export function isSymType(expr: SymInput, type: string): boolean {
  if (typeof type !== 'string' || type.trim() === '') {
    throw new TypeError('isSymType: type must be a non-empty string');
  }
  const src = toExprString(expr);
  const root = parseTree(src);
  if (root === null) {
    throw new SyntaxError(`isSymType: cannot parse expression '${src}'`);
  }
  return matchesSymType(root, type);
}

/**
 * Replace every subexpression of `expr` matching symbolic type `type` by
 * applying `fn` (bottom-up), returning the transformed expression string
 * (MATLAB `mapSymType`).
 *
 * @param expr - Symbolic expression string or `SymExpr`
 * @param type - Symbolic type selector string
 * @param fn - Transformation callback receiving each matched subexpression string
 * @returns Transformed expression string
 */
export function mapSymType(
  expr: SymInput,
  type: string,
  fn: (subexpr: string) => SymInput
): string {
  if (typeof type !== 'string' || type.trim() === '') {
    throw new TypeError('mapSymType: type must be a non-empty string');
  }
  if (typeof fn !== 'function') {
    throw new TypeError('mapSymType: fn must be a callback function');
  }
  const src = toExprString(expr);
  const root = parse(src);
  const transformed = root.transform((node) => {
    const ast = node as AstNode;
    if (matchesSymType(ast, type)) {
      const replacement = toExprString(fn(ast.toString()));
      return parse(replacement);
    }
    return node;
  });
  return transformed.toString();
}

/**
 * Symbolic left fold over an array of expressions or values (MATLAB `fold`).
 *
 * - `fold('f', ['a', 'b', 'c'])` → `'f(f(a, b), c)'`
 * - `fold((acc, x) => `(${acc} + ${x})`, ['a', 'b', 'c'])` → `'((a + b) + c)'`
 *
 * @param fn - Binary callback `(acc, item) => next` or symbolic binary function name string
 * @param list - Non-empty array of values or expressions to fold
 * @returns Folded result
 * @throws RangeError when `list` is empty
 */
export function unifiedFold(fn: string, list: readonly SymInput[]): string;
export function unifiedFold<T, A>(
  fn: (acc: A, value: T, index: number) => A,
  init: A,
  list: readonly T[]
): A;
export function unifiedFold<T>(fn: (acc: T, value: T, index: number) => T, list: readonly T[]): T;
export function unifiedFold(
  fn: string | ((acc: never, value: never, index: number) => unknown),
  initOrList: unknown,
  list?: unknown
): unknown {
  if (typeof fn === 'string' && arguments.length === 2) {
    if (!Array.isArray(initOrList) || initOrList.length === 0) {
      throw new RangeError('fold: input list must be a non-empty array');
    }
    const fnName = fn.trim();
    if (fnName === '') throw new TypeError('fold: function name must be a non-empty string');
    let acc = toExprString(initOrList[0] as SymInput);
    for (let i = 1; i < initOrList.length; i++) {
      acc = `${fnName}(${acc}, ${toExprString(initOrList[i] as SymInput)})`;
    }
    return acc;
  }
  return arguments.length >= 3
    ? wolframFold(fn as never, initOrList as never, list as never)
    : wolframFold(fn as never, initOrList as never);
}
