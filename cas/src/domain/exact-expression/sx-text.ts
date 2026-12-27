/**
 * Read, print, evaluate and differentiate the canonical expressions of `sx.ts`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import {
  type BigRat,
  type Expr,
  bigRat,
  bigRatToNumber,
  tryParseExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { type AstNode, callName, operatorName, parseTree } from '../symbolic-core/syntax-tree.js';
import {
  SX_HALF,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_TWO,
  SX_ZERO,
  type Sx,
  displayCompare,
  sxAdd,
  sxCall,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsOneNum,
  sxIsPositive,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceSymbol,
  sxSplitCoefficient,
  sxSqrt,
  sxSub,
  sxSym,
} from './sx.js';

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

/** The exact value of a decimal literal: `0.1` is 1/10. */
export function decimalToRational(text: string): BigRat {
  const m = /^([+-]?)(\d*)\.?(\d*)(?:[eE]([+-]?\d+))?$/.exec(text.trim());
  if (!m || (m[2] === '' && m[3] === '')) throw new SyntaxError(`not a number: "${text}"`);
  const digits = BigInt(m[2] + m[3]);
  const exponent = Number(m[4] ?? 0) - m[3].length;
  if (Math.abs(exponent) > 5000) throw new RangeError(`the number ${text} is out of range`);
  const scale = 10n ** BigInt(Math.abs(exponent));
  const signed = m[1] === '-' ? -digits : digits;
  return exponent >= 0 ? bigRat(signed * scale) : bigRat(signed, scale);
}

/** A finite double as the exact value of its shortest decimal text. */
export function numberToSx(value: number): Sx {
  if (!Number.isFinite(value)) throw new RangeError(`expected a finite number, got ${value}`);
  return sxRat(decimalToRational(String(value)));
}

function symbolToSx(name: string): Sx {
  switch (name) {
    case 'pi':
    case 'PI':
      return SX_PI;
    case 'e':
    case 'E':
      return sxCall('exp', SX_ONE);
    case 'Infinity':
    case 'NaN':
      throw new RangeError(`${name} is not an exact value`);
    default:
      return sxSym(name);
  }
}

function fromExpr(node: Expr): Sx {
  switch (node.kind) {
    case 'num':
      return node.exact !== undefined
        ? sxRat(node.exact)
        : sxRat(decimalToRational(node.raw ?? String(node.value)));
    case 'sym':
      return symbolToSx(node.name);
    case 'neg':
      return sxNeg(fromExpr(node.arg));
    case 'add':
      return sxAdd(...node.terms.map(fromExpr));
    case 'mul':
      return sxMul(...node.factors.map(fromExpr));
    case 'div':
      return sxDiv(fromExpr(node.num), fromExpr(node.den));
    case 'pow':
      return sxPow(fromExpr(node.base), fromExpr(node.exp));
    case 'call':
      return sxCall(node.fn, ...node.args.map(fromExpr));
  }
}

function fromTree(node: AstNode, text: string): Sx {
  if (node.type === 'ParenthesisNode' && node.content) return fromTree(node.content, text);
  if (node.type === 'ConstantNode' && typeof node.value === 'number') {
    return numberToSx(node.value);
  }
  if (node.type === 'SymbolNode' && node.name !== undefined) return symbolToSx(node.name);
  const args = (node.args ?? []).map((a) => fromTree(a, text));
  switch (operatorName(node)) {
    case 'add':
      return sxAdd(...args);
    case 'subtract':
      return sxSub(args[0], args[1]);
    case 'multiply':
      return sxMul(...args);
    case 'divide':
      return sxDiv(args[0], args[1]);
    case 'pow':
      return sxPow(args[0], args[1]);
    case 'unaryMinus':
      return sxNeg(args[0]);
    case 'unaryPlus':
      return args[0];
    case 'factorial':
      return sxCall('factorial', args[0]);
    case null: {
      const name = callName(node);
      if (name !== null) return sxCall(name, ...args);
      break;
    }
    default:
      break;
  }
  throw new SyntaxError(`cannot read "${text}" as a symbolic expression`);
}

/**
 * Read a MathTS expression as a canonical expression. A decimal literal is its exact value.
 *
 * @throws SyntaxError when the text is not an expression of numbers, symbols, `+ - * / ^ !` and
 *   function calls
 */
export function parseSx(text: string): Sx {
  const direct = tryParseExpr(text);
  if (direct !== null) return fromExpr(direct);
  const tree = parseTree(text);
  if (tree === null) throw new SyntaxError(`cannot read "${text}" as an expression`);
  return fromTree(tree, text);
}

/** Read an expression, an expression string or a finite number. */
export function toSx(value: unknown, caller: string, name = 'expression'): Sx {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${caller}: ${name} must be finite, got ${String(value)}`);
    }
    return numberToSx(value);
  }
  if (typeof value === 'bigint') return sxNum(value);
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${caller}: ${name} must be a non-empty expression string or a number`);
  }
  return parseSx(value);
}

/** Check a variable name. */
export function requireVariable(value: unknown, caller: string, name = 'variable'): string {
  if (typeof value !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) {
    throw new TypeError(`${caller}: ${name} must be a variable name, got ${String(value)}`);
  }
  return value;
}

/**
 * Split an equation at its `=` or `==` sign: `[left, right]`, or `[text, null]` when the text
 * holds no equality sign.
 */
export function splitEquationText(text: string, caller: string): [string, string | null] {
  const parts = text.split(/(?<![<>!=])={1,2}(?!=)/);
  if (parts.length === 1) return [text, null];
  if (parts.length !== 2 || parts.some((p) => p.trim() === '')) {
    throw new SyntaxError(`${caller}: "${text}" must hold one equality sign with two sides`);
  }
  return [parts[0], parts[1]];
}

/** Read `lhs = rhs` as `lhs - rhs`, or a plain expression as itself. */
export function parseEquationSx(value: unknown, caller: string): Sx {
  if (typeof value !== 'string') return toSx(value, caller, 'equation');
  const [left, right] = splitEquationText(value, caller);
  const l = toSx(left, caller, 'equation');
  return right === null ? l : sxSub(l, toSx(right, caller, 'equation'));
}

// ---------------------------------------------------------------------------
// Printing
// ---------------------------------------------------------------------------

const P_ADD = 1;
const P_MUL = 2;
const P_UNARY = 3;
const P_POW = 4;
const P_ATOM = 5;

/** Print a canonical expression as MathTS expression text that `evaluate` can read. */
export function printSx(e: Sx): string {
  return printAt(e, 0);
}

const wrap = (text: string, own: number, outer: number): string =>
  own < outer ? `(${text})` : text;

function printAt(e: Sx, outer: number): string {
  switch (e.kind) {
    case 'num': {
      const { num, den } = e.value;
      const text = den === 1n ? String(num) : `${num}/${den}`;
      return wrap(
        text,
        num < 0n ? P_UNARY - (den === 1n ? 0 : 1) : den === 1n ? P_ATOM : P_MUL,
        outer
      );
    }
    case 'sym':
      return e.name;
    case 'call':
      if (e.fn === 'exp' && sxIsOneNum(e.args[0])) return 'e';
      return `${e.fn}(${e.args.map((a) => printAt(a, 0)).join(', ')})`;
    case 'add': {
      const terms = [...e.terms].sort(displayCompare);
      // Start with a positive term when there is one: `1 - x`, not `-x + 1`.
      const first = terms.findIndex((t) => sxSplitCoefficient(t).c.num > 0n);
      if (first > 0 && terms.length === 2) terms.unshift(...terms.splice(first, 1));
      const text = terms
        .map((t, i) => {
          const negative = sxSplitCoefficient(t).c.num < 0n;
          const body = printAt(negative ? sxNeg(t) : t, P_ADD);
          if (i === 0) return negative ? `-${printAt(sxNeg(t), P_MUL)}` : body;
          return `${negative ? '-' : '+'} ${body}`;
        })
        .join(' ');
      return wrap(text, P_ADD, outer);
    }
    case 'pow':
    case 'mul':
      return printProduct(e, outer);
  }
}

function printProduct(e: Sx, outer: number): string {
  const { c, rest } = sxSplitCoefficient(e);
  const factors = rest === null ? [] : rest.kind === 'mul' ? rest.factors : [rest];
  const top: string[] = [];
  const bottom: string[] = [];
  const radicals = new Map<string, { n: bigint; exp: BigRat; top: boolean }>();
  const power = (base: Sx, exp: Sx, list: string[]): void => {
    if (sxIsOneNum(exp)) list.push(printAt(base, P_UNARY));
    else if (exp.key === SX_HALF.key) list.push(`sqrt(${printAt(base, 0)})`);
    else list.push(`${printAt(base, P_ATOM)}^${printAt(exp, P_ATOM)}`);
  };
  const constants: Sx[] = [];
  const others: Sx[] = [];
  for (const f of factors) {
    const r = f.kind === 'pow' ? sxRational(f.exp) : null;
    if (f.kind === 'pow' && f.base.kind === 'num' && f.base.value.num > 0n && r !== null) {
      const key = `${r.num}/${r.den}`;
      const old = radicals.get(key);
      radicals.set(key, { n: (old?.n ?? 1n) * f.base.value.num, exp: r, top: true });
    } else (sxFreeSymbols(f).size === 0 ? constants : others).push(f);
  }
  for (const { n, exp } of radicals.values()) {
    if (exp.num > 0n) power(sxNum(n), sxRat(exp), top);
    else power(sxNum(n), sxRat({ num: -exp.num, den: exp.den }), bottom);
  }
  const rank = (f: Sx): number => {
    const b = f.kind === 'pow' ? f.base : f;
    return b.kind === 'sym' ? 0 : b.kind === 'call' ? 1 : 2;
  };
  others.sort((a, b) => rank(a) - rank(b) || (a.key < b.key ? -1 : 1));
  for (const f of [...constants, ...others]) {
    const base = f.kind === 'pow' ? f.base : f;
    const exp = f.kind === 'pow' ? f.exp : SX_ONE;
    const negative = f.kind === 'pow' && sxSplitCoefficient(exp).c.num < 0n;
    if (negative && exp.kind !== 'add') power(base, sxNeg(exp), bottom);
    else power(base, exp, top);
  }
  const num = c.num < 0n ? -c.num : c.num;
  if (num !== 1n || top.length === 0) top.unshift(String(num));
  if (c.den !== 1n) bottom.unshift(String(c.den));
  let text = top.join('*');
  let precedence = top.length > 1 ? P_MUL : /\^/.test(text) ? P_POW : P_ATOM;
  if (bottom.length > 0) {
    text += '/' + (bottom.length === 1 ? bottom[0] : `(${bottom.join('*')})`);
    precedence = P_MUL;
  } else if (top.length === 1 && precedence === P_POW && /^[a-zA-Z]\w*\([^^]*$/.test(text)) {
    precedence = P_ATOM;
  }
  if (c.num < 0n) {
    text = `-${text}`;
    precedence = Math.min(precedence, P_MUL);
  }
  return wrap(text, precedence, outer);
}

// ---------------------------------------------------------------------------
// Numeric evaluation
// ---------------------------------------------------------------------------

/** A complex value with the size `m` of the terms that were summed into it. */
export interface SxValue {
  re: number;
  im: number;
  m: number;
}

const real = (re: number, m = Math.abs(re)): SxValue => ({ re, im: 0, m });

const compiledCalls = new Map<string, ReturnType<typeof compileExpr>>();

function callByEvaluator(fn: string, args: readonly SxValue[]): SxValue {
  const names = args.map((_, i) => `a${i}`);
  const id = `${fn}/${args.length}`;
  let compiled = compiledCalls.get(id);
  if (compiled === undefined) {
    compiled = compileExpr(`${fn}(${names.join(',')})`);
    compiledCalls.set(id, compiled);
  }
  const scope: Record<string, unknown> = {};
  args.forEach((a, i) => {
    scope[names[i]] = a.im === 0 ? a.re : new Complex(a.re, a.im);
  });
  const value: unknown = compiled.evaluate(scope);
  if (typeof value === 'number') return real(value);
  if (value instanceof Complex) {
    return { re: value.re, im: value.im, m: Math.hypot(value.re, value.im) };
  }
  throw new TypeError(`${fn} has no numeric value`);
}

const REAL_CALLS: Readonly<Record<string, (x: number) => number>> = {
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  abs: Math.abs,
  sign: Math.sign,
  floor: Math.floor,
  ceil: Math.ceil,
};

function complexPower(b: SxValue, e: SxValue): SxValue {
  if (b.im === 0 && e.im === 0 && (b.re >= 0 || Number.isInteger(e.re))) {
    const v = Math.pow(b.re, e.re);
    return real(v, Math.abs(v) * Math.max(1, b.m / Math.max(Math.abs(b.re), 1e-300)));
  }
  const r = Math.hypot(b.re, b.im);
  if (r === 0) return real(e.re > 0 ? 0 : Infinity);
  const t = Math.atan2(b.im, b.re);
  const size = Math.exp(e.re * Math.log(r) - e.im * t);
  const angle = e.im * Math.log(r) + e.re * t;
  const grow = Math.max(1, b.m / r);
  return { re: size * Math.cos(angle), im: size * Math.sin(angle), m: size * grow };
}

/** Evaluate `e` at real or complex values of its symbols. */
export function evaluateSx(
  e: Sx,
  scope: Readonly<Record<string, number | { re: number; im: number }>> = {}
): SxValue {
  switch (e.kind) {
    case 'num':
      return real(bigRatToNumber(e.value));
    case 'sym': {
      if (e.name === 'pi') return real(Math.PI);
      if (e.name === 'i') return { re: 0, im: 1, m: 1 };
      const v = Object.hasOwn(scope, e.name) ? scope[e.name] : undefined;
      if (v === undefined) throw new ReferenceError(`the symbol ${e.name} has no value`);
      return typeof v === 'number' ? real(v) : { re: v.re, im: v.im, m: Math.hypot(v.re, v.im) };
    }
    case 'add': {
      const sum: SxValue = { re: 0, im: 0, m: 0 };
      for (const t of e.terms) {
        const v = evaluateSx(t, scope);
        sum.re += v.re;
        sum.im += v.im;
        sum.m += v.m;
      }
      return sum;
    }
    case 'mul': {
      let out = real(1);
      for (const f of e.factors) {
        const v = evaluateSx(f, scope);
        out = {
          re: out.re * v.re - out.im * v.im,
          im: out.re * v.im + out.im * v.re,
          m: out.m * v.m,
        };
        if (v.im === 0 && out.im === 0) out.im = 0;
      }
      return out;
    }
    case 'pow':
      return complexPower(evaluateSx(e.base, scope), evaluateSx(e.exp, scope));
    case 'call': {
      const args = e.args.map((a) => evaluateSx(a, scope));
      const [a] = args;
      if (args.length === 1 && a.im === 0) {
        const f = Object.hasOwn(REAL_CALLS, e.fn) ? REAL_CALLS[e.fn] : undefined;
        if (f !== undefined) {
          const v = f(a.re);
          // An argument of size m has a rounding error of about m*eps, and sin moves by as much.
          return real(v, Math.max(Math.abs(v), e.fn === 'exp' ? v * a.m : Math.min(a.m, 1e6)));
        }
        if (e.fn === 'log' && a.re !== 0) {
          const v = Math.log(Math.abs(a.re));
          return { re: v, im: a.re < 0 ? Math.PI : 0, m: Math.max(1, Math.abs(v)) };
        }
      }
      if (e.fn === 'exp') {
        const r = Math.exp(a.re);
        return { re: r * Math.cos(a.im), im: r * Math.sin(a.im), m: r * Math.max(1, a.m) };
      }
      return callByEvaluator(e.fn, args);
    }
  }
}

/** The real value of a constant expression, or null when it is not a finite real number. */
export function sxToNumber(e: Sx): number | null {
  try {
    const v = evaluateSx(e);
    if (!Number.isFinite(v.re) || Math.abs(v.im) > 1e-13 * Math.max(v.m, Math.abs(v.re))) {
      return null;
    }
    return v.re;
  } catch {
    return null;
  }
}

/** Sample values for the numeric zero test: irrational-looking numbers of size about 1. */
const ZERO_SAMPLES = [0.7390851332, 1.3247179572, 0.5671432904, 1.8391378, 0.3183098861];
/** A value at or below this fraction of its magnitude counts as rounding noise. */
const ZERO_RATIO = 1e-11;

/**
 * True when `e` is zero for every value of its symbols. A rational number is tested exactly. Any
 * other expression is evaluated at up to three points: a value above rounding noise proves that
 * `e` is not zero, and noise at every point counts as zero.
 */
export function sxIsZero(e: Sx): boolean {
  if (e.kind === 'num') return e.value.num === 0n;
  if (e.kind === 'sym') return false;
  if (e.kind === 'mul') return e.factors.some(sxIsZero);
  if (e.kind === 'pow') return sxIsZero(e.base);
  if (e.kind === 'call' && e.fn === 'exp') return false;
  const names = [...sxFreeSymbols(e)].sort();
  let zeros = 0;
  for (let k = 0; k < 12 && zeros < 3; k++) {
    const scope: Record<string, number> = {};
    names.forEach((name, i) => {
      scope[name] = ZERO_SAMPLES[(k + i) % ZERO_SAMPLES.length] * (1 + 0.137 * k + 0.291 * i);
    });
    try {
      const v = evaluateSx(e, scope);
      if (!Number.isFinite(v.re) || !Number.isFinite(v.im) || !Number.isFinite(v.m)) continue;
      if (Math.hypot(v.re, v.im) > ZERO_RATIO * v.m) return false;
      zeros++;
      if (names.length === 0) return true;
    } catch {
      return false;
    }
  }
  return zeros >= 2;
}

/**
 * The sign of a real value (-1, 0 or 1), or null when it is not known. A symbol that is marked as
 * positive has the sign 1; a product takes the signs of its factors, and a sum of terms with one
 * sign has that sign.
 */
export function sxConstantSign(e: Sx): -1 | 0 | 1 | null {
  if (e.kind === 'num') return e.value.num > 0n ? 1 : e.value.num < 0n ? -1 : 0;
  if (sxIsPositive(e)) return 1;
  const names = sxFreeSymbols(e);
  names.delete('pi');
  names.delete('i');
  if (names.size > 0) {
    if (e.kind === 'mul') {
      let sign = 1;
      for (const f of e.factors) {
        const s = sxConstantSign(f);
        if (s === null) return null;
        sign *= s;
      }
      return sign > 0 ? 1 : sign < 0 ? -1 : 0;
    }
    if (e.kind === 'add') {
      const signs = new Set(e.terms.map(sxConstantSign));
      signs.delete(0);
      const [only] = signs;
      return signs.size === 1 ? only : null;
    }
    return null;
  }
  if (sxIsZero(e)) return 0;
  const v = sxToNumber(e);
  return v === null ? null : v > 0 ? 1 : v < 0 ? -1 : 0;
}

// ---------------------------------------------------------------------------
// Derivatives
// ---------------------------------------------------------------------------

const twoOverRootPi = (): Sx => sxMul(SX_TWO, sxPow(SX_PI, sxNum(-1, 2)));

/** The derivative of a one-argument call with respect to its argument, or null. */
function outerDerivative(fn: string, u: Sx): Sx | null {
  const call = (name: string): Sx => sxCall(name, u);
  const square = sxPow(u, SX_TWO);
  switch (fn) {
    case 'exp':
      return call('exp');
    case 'log':
      return sxPow(u, SX_NEG_ONE);
    case 'sin':
      return call('cos');
    case 'cos':
      return sxNeg(call('sin'));
    case 'tan':
      return sxAdd(SX_ONE, sxPow(call('tan'), SX_TWO));
    case 'cot':
      return sxNeg(sxAdd(SX_ONE, sxPow(call('cot'), SX_TWO)));
    case 'sec':
      return sxMul(call('sec'), call('tan'));
    case 'csc':
      return sxNeg(sxMul(call('csc'), call('cot')));
    case 'asin':
      return sxPow(sxSub(SX_ONE, square), sxNum(-1, 2));
    case 'acos':
      return sxNeg(sxPow(sxSub(SX_ONE, square), sxNum(-1, 2)));
    case 'atan':
      return sxPow(sxAdd(SX_ONE, square), SX_NEG_ONE);
    case 'acot':
      return sxNeg(sxPow(sxAdd(SX_ONE, square), SX_NEG_ONE));
    case 'sinh':
      return call('cosh');
    case 'cosh':
      return call('sinh');
    case 'tanh':
      return sxSub(SX_ONE, sxPow(call('tanh'), SX_TWO));
    case 'coth':
      return sxSub(SX_ONE, sxPow(call('coth'), SX_TWO));
    case 'sech':
      return sxNeg(sxMul(call('sech'), call('tanh')));
    case 'csch':
      return sxNeg(sxMul(call('csch'), call('coth')));
    case 'asinh':
      return sxPow(sxAdd(SX_ONE, square), sxNum(-1, 2));
    case 'acosh':
      return sxPow(sxSub(square, SX_ONE), sxNum(-1, 2));
    case 'atanh':
    case 'acoth':
      return sxPow(sxSub(SX_ONE, square), SX_NEG_ONE);
    case 'abs':
      return call('sign');
    case 'sign':
    case 'floor':
    case 'ceil':
    case 'round':
      return SX_ZERO;
    case 'erf':
      return sxMul(twoOverRootPi(), sxCall('exp', sxNeg(square)));
    case 'erfc':
      return sxNeg(sxMul(twoOverRootPi(), sxCall('exp', sxNeg(square))));
    case 'erfi':
      return sxMul(twoOverRootPi(), sxCall('exp', square));
    case 'gamma':
      return sxMul(call('gamma'), call('digamma'));
    case 'factorial':
      return sxMul(call('factorial'), sxCall('digamma', sxAdd(u, SX_ONE)));
    case 'lgamma':
      return call('digamma');
    case 'digamma':
      return sxCall('polygamma', SX_ONE, u);
    case 'trigamma':
      return sxCall('polygamma', SX_TWO, u);
    case 'lambertW':
      return sxDiv(call('lambertW'), sxMul(u, sxAdd(SX_ONE, call('lambertW'))));
    case 'cbrt':
      return sxMul(sxNum(1, 3), sxPow(call('cbrt'), sxNum(-2)));
    case 'airyAi':
      return call('airyAiPrime');
    case 'airyBi':
      return call('airyBiPrime');
    case 'airyAiPrime':
      return sxMul(u, call('airyAi'));
    case 'airyBiPrime':
      return sxMul(u, call('airyBi'));
    case 'expIntegralEi':
      return sxDiv(call('exp'), u);
    case 'sinIntegral':
      return sxDiv(call('sin'), u);
    case 'cosIntegral':
      return sxDiv(call('cos'), u);
    default:
      return null;
  }
}

/** The derivative of a function with an order and one argument (Bessel, polygamma), or null. */
function orderDerivative(fn: string, n: Sx, u: Sx): Sx | null {
  const at = (k: Sx): Sx => sxCall(fn, k, u);
  const down = sxSub(n, SX_ONE);
  const up = sxAdd(n, SX_ONE);
  switch (fn) {
    case 'polygamma':
      return at(up);
    case 'besselJ':
    case 'besselY':
      if (sxIsZeroNum(n)) return sxNeg(at(SX_ONE));
      return sxMul(SX_HALF, sxSub(at(down), at(up)));
    case 'besselI':
      if (sxIsZeroNum(n)) return at(SX_ONE);
      return sxMul(SX_HALF, sxAdd(at(down), at(up)));
    case 'besselK':
      if (sxIsZeroNum(n)) return sxNeg(at(SX_ONE));
      return sxMul(sxNum(-1, 2), sxAdd(at(down), at(up)));
    default:
      return null;
  }
}

/**
 * The derivative of `e` with respect to the symbol `name`.
 *
 * @throws RangeError for a call that has no derivative rule
 */
export function differentiateSx(e: Sx, name: string): Sx {
  if (!sxHas(e, name)) return SX_ZERO;
  switch (e.kind) {
    case 'num':
      return SX_ZERO;
    case 'sym':
      return e.name === name ? SX_ONE : SX_ZERO;
    case 'add':
      return sxAdd(...e.terms.map((t) => differentiateSx(t, name)));
    case 'mul':
      return sxAdd(
        ...e.factors.map((f, i) =>
          sxHas(f, name)
            ? sxMul(differentiateSx(f, name), ...e.factors.filter((_, j) => j !== i))
            : SX_ZERO
        )
      );
    case 'pow': {
      const { base, exp } = e;
      if (!sxHas(exp, name)) {
        return sxMul(exp, sxPow(base, sxSub(exp, SX_ONE)), differentiateSx(base, name));
      }
      const viaExponent = sxMul(differentiateSx(exp, name), sxCall('log', base));
      const viaBase = sxHas(base, name)
        ? sxMul(exp, sxPow(base, SX_NEG_ONE), differentiateSx(base, name))
        : SX_ZERO;
      return sxMul(e, sxAdd(viaExponent, viaBase));
    }
    case 'call': {
      if (e.args.length === 1) {
        const outer = outerDerivative(e.fn, e.args[0]);
        if (outer !== null) return sxMul(outer, differentiateSx(e.args[0], name));
      }
      if (e.args.length === 2 && !sxHas(e.args[0], name)) {
        const outer = orderDerivative(e.fn, e.args[0], e.args[1]);
        if (outer !== null) return sxMul(outer, differentiateSx(e.args[1], name));
      }
      throw new RangeError(`no derivative rule for ${e.fn} with ${e.args.length} argument(s)`);
    }
  }
}

/** The value of `e` with the symbol `name` replaced by `value`, or null when it is undefined. */
export function sxValueAt(e: Sx, name: string, value: Sx): Sx | null {
  try {
    return sxReplaceSymbol(e, name, value);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

export { sxInteger, sxSqrt };
