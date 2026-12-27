/**
 * Differentiation, substitution, numeric evaluation, expansion and the zero test of the
 * calculus kernel (#1619).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { polylog } from '../../../../functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.js';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import {
  mpolyAdd,
  mpolyConst,
  mpolyConstValue,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsZero,
  mpolyMul,
  mpolyPow,
  mpolyVar,
  type MPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exBaseExp,
  exCoeff,
  exDiv,
  exExp,
  exExpandProduct,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSize,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  type Ex,
  type ExFn,
} from './ex.js';

/** Derivatives of the functions of one argument, at the argument `u`. */
const RULES: Record<string, (u: Ex) => Ex> = {
  exp: (u) => exExp(u),
  log: (u) => exPow(u, EX_NEG_ONE),
  sin: (u) => exFn('cos', u),
  cos: (u) => exNeg(exFn('sin', u)),
  tan: (u) => exPow(exFn('cos', u), exRat(-2)),
  sinh: (u) => exFn('cosh', u),
  cosh: (u) => exFn('sinh', u),
  tanh: (u) => exPow(exFn('cosh', u), exRat(-2)),
  asin: (u) => exPow(exSub(EX_ONE, exPow(u, EX_TWO)), exRat(-1, 2)),
  acos: (u) => exNeg(exPow(exSub(EX_ONE, exPow(u, EX_TWO)), exRat(-1, 2))),
  atan: (u) => exPow(exAdd(EX_ONE, exPow(u, EX_TWO)), EX_NEG_ONE),
  asinh: (u) => exPow(exAdd(EX_ONE, exPow(u, EX_TWO)), exRat(-1, 2)),
  acosh: (u) => exMul(exPow(exSub(u, EX_ONE), exRat(-1, 2)), exPow(exAdd(u, EX_ONE), exRat(-1, 2))),
  atanh: (u) => exPow(exSub(EX_ONE, exPow(u, EX_TWO)), EX_NEG_ONE),
  abs: (u) => exFn('sign', u),
  sign: () => EX_ZERO,
  floor: () => EX_ZERO,
  ceil: () => EX_ZERO,
  cbrt: (u) => exMul(exRat(1, 3), exPow(exFn('cbrt', u), exRat(-2))),
  erf: (u) => exMul(EX_TWO, exPow(EX_PI, exRat(-1, 2)), exExp(exNeg(exPow(u, EX_TWO)))),
  erfi: (u) => exMul(EX_TWO, exPow(EX_PI, exRat(-1, 2)), exExp(exPow(u, EX_TWO))),
  sinIntegral: (u) => exDiv(exFn('sin', u), u),
  cosIntegral: (u) => exDiv(exFn('cos', u), u),
  sinhIntegral: (u) => exDiv(exFn('sinh', u), u),
  coshIntegral: (u) => exDiv(exFn('cosh', u), u),
  expIntegralEi: (u) => exDiv(exExp(u), u),
  expIntegralE1: (u) => exNeg(exDiv(exExp(exNeg(u)), u)),
  logIntegral: (u) => exPow(exLog(u), EX_NEG_ONE),
  fresnelC: (u) => exFn('cos', exMul(EX_HALF, EX_PI, exPow(u, EX_TWO))),
  fresnelS: (u) => exFn('sin', exMul(EX_HALF, EX_PI, exPow(u, EX_TWO))),
  gamma: (u) => exMul(exFn('gamma', u), exFn('digamma', u)),
  lgamma: (u) => exFn('digamma', u),
  factorial: (u) => exMul(exFn('factorial', u), exFn('digamma', exAdd(u, EX_ONE))),
  lambertW: (u) => {
    const w = exFn('lambertW', u);
    return exDiv(w, exMul(u, exAdd(EX_ONE, w)));
  },
  airyAi: (u) => exFn('airyAiPrime', u),
  airyBi: (u) => exFn('airyBiPrime', u),
  airyAiPrime: (u) => exMul(u, exFn('airyAi', u)),
  airyBiPrime: (u) => exMul(u, exFn('airyBi', u)),
  ellipticK: (m) =>
    exDiv(
      exSub(exFn('ellipticE', m), exMul(exSub(EX_ONE, m), exFn('ellipticK', m))),
      exMul(EX_TWO, m, exSub(EX_ONE, m))
    ),
  ellipticE: (m) => exDiv(exSub(exFn('ellipticE', m), exFn('ellipticK', m)), exMul(EX_TWO, m)),
};

/** Derivatives with respect to the last argument of functions with a constant first argument. */
const LAST_ARGUMENT_RULES: Record<string, (p: Ex, u: Ex) => Ex> = {
  polylog: (s, u) =>
    exIs(s, 2)
      ? exNeg(exDiv(exLog(exSub(EX_ONE, u)), u))
      : exDiv(exFn('polylog', exSub(s, EX_ONE), u), u),
  besselJ: (n, u) => besselRule('besselJ', n, u, 1),
  besselY: (n, u) => besselRule('besselY', n, u, 1),
  besselI: (n, u) =>
    exMul(EX_HALF, exAdd(lowerOrder('besselI', n, u), exFn('besselI', exAdd(n, EX_ONE), u))),
  besselK: (n, u) =>
    exMul(
      exRat(-1, 2),
      exAdd(exFn('besselK', absOrder(exSub(n, EX_ONE)), u), exFn('besselK', exAdd(n, EX_ONE), u))
    ),
};

function besselRule(name: string, n: Ex, u: Ex, _sign: 1): Ex {
  if (exIs(n, 0)) return exNeg(exFn(name, EX_ONE, u));
  return exMul(EX_HALF, exSub(exFn(name, exSub(n, EX_ONE), u), exFn(name, exAdd(n, EX_ONE), u)));
}

function lowerOrder(name: string, n: Ex, u: Ex): Ex {
  return exFn(name, absOrder(exSub(n, EX_ONE)), u);
}

function absOrder(n: Ex): Ex {
  return n.k === 'num' && n.n < 0n && n.d === 1n ? exNeg(n) : n;
}

/** True when the kernel has a derivative rule for the function `name`. */
export function exKnowsFunction(name: string): boolean {
  return Object.hasOwn(RULES, name) || Object.hasOwn(LAST_ARGUMENT_RULES, name) || name === 'atan2';
}

/** The partial derivative of `e` with respect to the symbol `x`. */
export function exDiff(e: Ex, x: string): Ex {
  if (!exHas(e, x)) return EX_ZERO;
  switch (e.k) {
    case 'num':
      return EX_ZERO;
    case 'sym':
      return EX_ONE;
    case 'add':
      return exAdd(...e.args.map((a) => exDiff(a, x)));
    case 'mul':
      return exAdd(
        ...e.args.map((a, i) =>
          exHas(a, x) ? exMul(exDiff(a, x), ...e.args.filter((_, j) => j !== i)) : EX_ZERO
        )
      );
    case 'pow': {
      const parts: Ex[] = [];
      if (exHas(e.base, x)) {
        parts.push(exMul(e.exp, exPow(e.base, exSub(e.exp, EX_ONE)), exDiff(e.base, x)));
      }
      if (exHas(e.exp, x)) parts.push(exMul(e, exLog(e.base), exDiff(e.exp, x)));
      return exAdd(...parts);
    }
    case 'fn':
      return diffCall(e, x);
  }
}

function diffCall(e: ExFn, x: string): Ex {
  if (e.name === 'diff') return diffOfDerivative(e, x);
  const u = e.args[0];
  if (e.name === 'log' && e.args.length === 1) return diffLog(u, x);
  if (e.args.length === 1 && Object.hasOwn(RULES, e.name)) {
    return exMul(RULES[e.name](u), exDiff(u, x));
  }
  if (e.args.length === 2 && Object.hasOwn(LAST_ARGUMENT_RULES, e.name) && !exHas(u, x)) {
    const v = e.args[1];
    return exMul(LAST_ARGUMENT_RULES[e.name](u, v), exDiff(v, x));
  }
  if (e.name === 'atan2' && e.args.length === 2) {
    const v = e.args[1];
    const top = exSub(exMul(v, exDiff(u, x)), exMul(u, exDiff(v, x)));
    return exDiv(top, exAdd(exPow(u, EX_TWO), exPow(v, EX_TWO)));
  }
  // An unknown function: the chain rule over the arguments.
  return exAdd(
    ...e.args.map((a) => {
      const da = exDiff(a, x);
      return exIs(da, 0) ? EX_ZERO : exMul(da, exFn('diff', e, a, EX_ONE));
    })
  );
}

/** `d log(u)`: `log(abs(v))` gives `v'/v`, and a product gives the sum over its factors. */
function diffLog(u: Ex, x: string): Ex {
  return exAdd(
    ...exFactors(u).map((f) => {
      if (!exHas(f, x)) return EX_ZERO;
      const [base, p] = exBaseExp(f);
      if (exHas(p, x)) return exDiv(exDiff(f, x), f);
      const v = base.k === 'fn' && base.name === 'abs' ? base.args[0] : base;
      return exMul(p, exDiff(v, x), exPow(v, EX_NEG_ONE));
    })
  );
}

/** Derivative of `diff(f(...), v1, n1, v2, n2, ...)`. */
function diffOfDerivative(e: ExFn, x: string): Ex {
  const call = e.args[0];
  if (call.k !== 'fn') return EX_ZERO;
  return exAdd(
    ...call.args.map((a) => {
      const da = exDiff(a, x);
      if (exIs(da, 0)) return EX_ZERO;
      const orders = new Map<string, { v: Ex; n: number }>();
      for (let i = 1; i + 1 < e.args.length; i += 2) {
        orders.set(e.args[i].key, { v: e.args[i], n: exInt(e.args[i + 1]) ?? 1 });
      }
      const seen = orders.get(a.key);
      if (seen) seen.n++;
      else orders.set(a.key, { v: a, n: 1 });
      const list = [...orders.values()].sort((p, q) => (p.v.key < q.v.key ? -1 : 1));
      return exMul(da, exFn('diff', call, ...list.flatMap((o) => [o.v, exRat(o.n)])));
    })
  );
}

/** Rebuild `e` with `f` applied to each direct operand. */
export function exMapOperands(e: Ex, f: (child: Ex) => Ex): Ex {
  switch (e.k) {
    case 'num':
    case 'sym':
      return e;
    case 'add':
      return exAdd(...e.args.map(f));
    case 'mul':
      return exMul(...e.args.map(f));
    case 'pow':
      return exPow(f(e.base), f(e.exp));
    case 'fn':
      return exFn(e.name, ...e.args.map(f));
  }
}

/** Replace symbols by expressions, all at the same time. */
export function exSubst(e: Ex, values: Readonly<Record<string, Ex>>): Ex {
  if (e.k === 'sym') return Object.hasOwn(values, e.name) ? values[e.name] : e;
  if (e.k === 'num') return e;
  const names = Object.keys(values);
  if (!names.some((n) => exHas(e, n))) return e;
  if (e.k === 'fn' && e.name === 'diff') return substDerivative(e, values);
  return exMapOperands(e, (c) => exSubst(c, values));
}

/** Substitute into `diff(y(x), x, n)`: `y` evaluated at a point stays a derivative there. */
function substDerivative(e: ExFn, values: Readonly<Record<string, Ex>>): Ex {
  return exFn('diff', ...e.args.map((a) => exSubst(a, values)));
}

/** Replace each subexpression that is equal to a key of `table` by its value. */
export function exReplace(e: Ex, table: ReadonlyMap<string, Ex>): Ex {
  const hit = table.get(e.key);
  if (hit) return hit;
  return exMapOperands(e, (c) => exReplace(c, table));
}

/** Rebuild `e` bottom-up and apply `f` to each rebuilt node. */
export function exTransform(e: Ex, f: (node: Ex) => Ex): Ex {
  return f(exMapOperands(e, (c) => exTransform(c, f)));
}

/** Replace the unknown function `name` (`y(x)` and its derivatives) by the expression `value`. */
export function exReplaceFunction(e: Ex, name: string, x: string, value: Ex): Ex {
  if (e.k === 'fn' && e.name === name && e.args.length === 1) {
    return exSubst(value, { [x]: e.args[0] });
  }
  if (e.k === 'fn' && e.name === 'diff') {
    const call = e.args[0];
    if (call.k === 'fn' && call.name === name) {
      let out = value;
      let at: Ex = exSym(x);
      for (let i = 1; i + 1 < e.args.length; i += 2) {
        at = call.args[0];
        for (let m = exInt(e.args[i + 1]) ?? 1; m > 0; m--) out = exDiff(out, x);
      }
      return exSubst(out, { [x]: at });
    }
  }
  return exMapOperands(e, (c) => exReplaceFunction(c, name, x, value));
}

// ---------------------------------------------------------------------------
// Numeric evaluation
// ---------------------------------------------------------------------------

type NumericFn = (v: readonly number[]) => number;

const MATH: Record<string, (x: number) => number> = {
  exp: Math.exp,
  log: Math.log,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  abs: Math.abs,
  sign: Math.sign,
  floor: Math.floor,
  ceil: Math.ceil,
  cbrt: Math.cbrt,
};

/** A real double, or NaN for a complex or undefined value. */
function realOrNaN(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v instanceof Complex) return Math.abs(v.im) <= 1e-14 * Math.abs(v.re) ? v.re : NaN;
  return NaN;
}

const EXTERNAL = new Map<string, (args: number[]) => number>();

/** The numeric value of a function that is not in `Math`, from the expression evaluator. */
function external(name: string, arity: number): (args: number[]) => number {
  if (name === 'polylog') return ([s, z]) => realOrNaN(polylog(s, z));
  const id = `${name}/${arity}`;
  let f = EXTERNAL.get(id);
  if (!f) {
    const params = Array.from({ length: arity }, (_, i) => `a${i}`);
    const compiled = compileExpr(`${name}(${params.join(', ')})`);
    f = (args) => {
      const scope: Record<string, number> = {};
      args.forEach((v, i) => (scope[`a${i}`] = v));
      return realOrNaN(compiled.evaluate(scope));
    };
    EXTERNAL.set(id, f);
  }
  return f;
}

/** The nearest double of the rational `n / d`, also when `n` and `d` overflow a double. */
export function ratToNumber(n: bigint, d: bigint): number {
  const a = Number(n);
  const b = Number(d);
  if (Number.isFinite(a) && Number.isFinite(b)) return a / b;
  const shift = BigInt(Math.max(n.toString(2).length, d.toString(2).length) - 1000);
  return Number(n >> shift) / Number(d >> shift);
}

/**
 * Compile `e` to a function of the values of `vars`.
 *
 * @throws Error for a symbol that is not in `vars`
 */
export function exCompile(e: Ex, vars: readonly string[]): NumericFn {
  switch (e.k) {
    case 'num': {
      const v = ratToNumber(e.n, e.d);
      return () => v;
    }
    case 'sym': {
      if (e.name === 'pi') return () => Math.PI;
      const i = vars.indexOf(e.name);
      if (i >= 0) return (v) => v[i];
      if (e.name === 'Infinity') return () => Infinity;
      if (e.name === 'i') return () => NaN;
      throw new Error(`Undefined symbol ${e.name}`);
    }
    case 'add': {
      const fs = e.args.map((a) => exCompile(a, vars));
      return (v) => fs.reduce((s, f) => s + f(v), 0);
    }
    case 'mul': {
      const fs = e.args.map((a) => exCompile(a, vars));
      return (v) => fs.reduce((s, f) => s * f(v), 1);
    }
    case 'pow': {
      const b = exCompile(e.base, vars);
      if (exIs(e.exp, 1, 2)) return (v) => Math.sqrt(b(v));
      if (exIs(e.exp, -1)) return (v) => 1 / b(v);
      if (exIs(e.exp, -1, 2)) return (v) => 1 / Math.sqrt(b(v));
      const p = exCompile(e.exp, vars);
      return (v) => Math.pow(b(v), p(v));
    }
    case 'fn': {
      const fs = e.args.map((a) => exCompile(a, vars));
      const math = Object.hasOwn(MATH, e.name) && fs.length === 1 ? MATH[e.name] : undefined;
      if (math) return (v) => math(fs[0](v));
      const f = external(e.name, fs.length);
      // The evaluator is slow, and a function of parameters only repeats its arguments.
      let last: number[] = [];
      let value = NaN;
      return (v) => {
        const args = fs.map((g) => g(v));
        if (args.some(Number.isNaN)) return NaN;
        if (args.length === last.length && args.every((a, i) => a === last[i])) return value;
        last = args;
        try {
          value = f(args);
        } catch {
          value = NaN;
        }
        return value;
      };
    }
  }
}

/** The double value of a constant expression, or null when it has symbols or is not real. */
export function exValue(e: Ex): number | null {
  if (e.k === 'num') return ratToNumber(e.n, e.d);
  if (exSymbols(e).length > 0) return null;
  try {
    const v = exCompile(e, [])([]);
    return Number.isNaN(v) ? null : v;
  } catch {
    return null;
  }
}

/** The value of `e` at `scope`, NaN when it is not a real number there. */
export function exEval(e: Ex, scope: Readonly<Record<string, number>>): number {
  const names = Object.keys(scope);
  return exCompile(e, names)(names.map((n) => scope[n]));
}

// ---------------------------------------------------------------------------
// Expansion and cancellation
// ---------------------------------------------------------------------------

/** `exExpand` leaves a power of a sum alone when its expansion has more terms than this. */
const MAX_EXPANSION_TERMS = 4000;

/** Multiply out products and positive integer powers of sums, also inside function arguments. */
export function exExpand(e: Ex): Ex {
  switch (e.k) {
    case 'num':
    case 'sym':
      return e;
    case 'add':
      return exAdd(...e.args.map(exExpand));
    case 'fn':
      return exFn(e.name, ...e.args.map(exExpand));
    case 'pow': {
      const base = exExpand(e.base);
      const n = exInt(e.exp);
      if (base.k !== 'add' || n === null || n < 2)
        return expandIfChanged(exPow(base, exExpand(e.exp)), e);
      if (base.args.length ** Math.min(n, 12) > MAX_EXPANSION_TERMS * 50 || n > 64) {
        return exPow(base, e.exp);
      }
      let acc: Ex = base;
      for (let i = 1; i < n; i++) {
        acc = expandMul(acc, base);
        if (exTerms(acc).length > MAX_EXPANSION_TERMS) return exPow(base, e.exp);
      }
      return acc;
    }
    case 'mul': {
      let acc: Ex = EX_ONE;
      for (const f of e.args) {
        const g = exExpand(f);
        if (exTerms(acc).length * exTerms(g).length > MAX_EXPANSION_TERMS) {
          return exMul(...e.args.map(exExpand));
        }
        acc = expandMul(acc, g);
      }
      return acc;
    }
  }
}

function expandIfChanged(next: Ex, before: Ex): Ex {
  return next.key !== before.key && (next.k === 'mul' || next.k === 'add') ? exExpand(next) : next;
}

function expandMul(a: Ex, b: Ex): Ex {
  if (a.k !== 'add' && b.k !== 'add') {
    const p = exMul(a, b);
    return p.k === 'mul' && p.args.some((f) => f.k === 'add') ? exExpandProduct(p) : p;
  }
  const out: Ex[] = [];
  for (const s of exTerms(a)) for (const t of exTerms(b)) out.push(exMul(s, t));
  return exAdd(...out);
}

/** A quotient of two polynomials in shared generators. */
interface Fraction {
  num: MPoly;
  den: MPoly;
}

/** The generators (symbols, calls, roots) of a rational form, by the key of the generator. */
class Generators {
  readonly names: string[] = [];
  readonly values: Ex[] = [];
  private readonly index = new Map<string, number>();
  indexOf(g: Ex): number {
    let i = this.index.get(g.key);
    if (i === undefined) {
      i = this.names.length;
      this.index.set(g.key, i);
      this.names.push(`g${i}`);
      this.values.push(g);
    }
    return i;
  }
}

/** The generator of a factor `base^exp` and its integer power. */
function generatorOf(f: Ex, rootOrder: ReadonlyMap<string, bigint>): { g: Ex; n: number } | null {
  if (f.k === 'fn' && f.name === 'exp') {
    // exp(3x/2) = exp(x/2)^3: the generator is exp of the primitive argument
    const [c, rest] = exCoeff(f.args[0]);
    const q = rootOrder.get(`exp ${rest.key}`) ?? c.d;
    const n = (c.n * q) / c.d;
    return { g: exExp(exMul(exRat(1n, q), rest)), n: Number(n) };
  }
  const [base, exp] = exBaseExp(f);
  if (exp.k === 'num') {
    const q = rootOrder.get(base.key) ?? exp.d;
    return { g: exPow(base, exRat(1n, q)), n: Number((exp.n * q) / exp.d) };
  }
  const [c, rest] = exCoeff(exp);
  if (c.d === 1n) return { g: exPow(base, rest), n: Number(c.n) };
  return { g: f, n: 1 };
}

/** Collect the least common root order of each base, so that x^(1/2) and x^(1/3) share x^(1/6). */
function rootOrders(e: Ex, out = new Map<string, bigint>()): Map<string, bigint> {
  const note = (key: string, d: bigint): void => {
    const old = out.get(key) ?? 1n;
    let a = old;
    let b = d;
    while (b !== 0n) [a, b] = [b, a % b];
    out.set(key, (old * d) / a);
  };
  if (e.k === 'fn' && e.name === 'exp') {
    const [c, rest] = exCoeff(e.args[0]);
    note(`exp ${rest.key}`, c.d);
    return out;
  }
  if (e.k === 'pow') {
    if (e.exp.k === 'num') note(e.base.key, e.exp.d);
    if (e.exp.k === 'num') rootOrders(e.base, out);
    return out;
  }
  if (e.k === 'add' || e.k === 'mul') for (const a of e.args) rootOrders(a, out);
  return out;
}

const extend = (p: MPoly, vars: readonly string[]): MPoly =>
  p.vars.length === vars.length
    ? p
    : {
        vars,
        terms: p.terms.map((t) => ({
          coeff: t.coeff,
          powers: [...t.powers, ...new Array<number>(vars.length - t.powers.length).fill(0)],
        })),
      };

/** Write `e` as a quotient of polynomials in its generators. */
function toFraction(e: Ex, gens: Generators, roots: ReadonlyMap<string, bigint>): Fraction {
  const constant = (n: bigint): MPoly => mpolyConst(gens.names.slice(), { n, d: 1n });
  switch (e.k) {
    case 'num':
      return { num: constant(e.n), den: constant(e.d) };
    case 'add': {
      const parts = e.args.map((a) => toFraction(a, gens, roots));
      const vars = gens.names.slice();
      return parts
        .map((p) => ({ num: extend(p.num, vars), den: extend(p.den, vars) }))
        .reduce((a, b) => addFractions(a, b));
    }
    case 'mul': {
      const parts = e.args.map((a) => toFraction(a, gens, roots));
      const vars = gens.names.slice();
      return parts
        .map((p) => ({ num: extend(p.num, vars), den: extend(p.den, vars) }))
        .reduce((a, b) => ({ num: mpolyMul(a.num, b.num), den: mpolyMul(a.den, b.den) }));
    }
    case 'pow': {
      const n = exInt(e.exp);
      if (n !== null && e.base.k === 'add' && Math.abs(n) <= 60) {
        const p = toFraction(e.base, gens, roots);
        const m = Math.abs(n);
        const num = mpolyPow(p.num, m);
        const den = mpolyPow(p.den, m);
        if (n < 0 && mpolyIsZero(num)) throw new ExUndefinedError('division by zero');
        return n < 0 ? { num: den, den: num } : { num, den };
      }
    }
  }
  const gen = generatorOf(e, roots);
  const { g, n } = gen ?? { g: e, n: 1 };
  if (g.k === 'num') return toFraction(g, gens, roots);
  const i = gens.indexOf(g);
  const vars = gens.names.slice();
  const p = mpolyPow(mpolyVar(vars, i), Math.abs(n));
  const one = mpolyConst(vars, { n: 1n, d: 1n });
  return n < 0 ? { num: one, den: p } : { num: p, den: one };
}

function addFractions(a: Fraction, b: Fraction): Fraction {
  const g = mpolyGcd(a.den, b.den);
  const bd = mpolyExactDiv(b.den, g) ?? b.den;
  const ad = mpolyExactDiv(a.den, g) ?? a.den;
  return {
    num: mpolyAdd(mpolyMul(a.num, bd), mpolyMul(b.num, ad)),
    den: mpolyMul(a.den, bd),
  };
}

function fromMPoly(p: MPoly, gens: Generators): Ex {
  return exAdd(
    ...p.terms.map((t) =>
      exMul(
        exRat(t.coeff.n, t.coeff.d),
        ...t.powers.map((n, i) => (n === 0 ? EX_ONE : exPow(gens.values[i], exRat(n))))
      )
    )
  );
}

/** Rational forms above this node count are left alone. */
const MAX_CANCEL_SIZE = 900;

/** `e` as `[numerator, denominator]` with their common factors cancelled. */
export function exNumDen(e: Ex): [Ex, Ex] {
  if (exSize(e) > MAX_CANCEL_SIZE) return [e, EX_ONE];
  const inner = exMapCalls(e, exCancel);
  const gens = new Generators();
  const f = toFraction(inner, gens, rootOrders(inner));
  const vars = gens.names.slice();
  let num = extend(f.num, vars);
  let den = extend(f.den, vars);
  if (mpolyIsZero(num)) return [EX_ZERO, EX_ONE];
  if (mpolyConstValue(den) === null) {
    const g = mpolyGcd(num, den);
    num = mpolyExactDiv(num, g) ?? num;
    den = mpolyExactDiv(den, g) ?? den;
  }
  return [fromMPoly(num, gens), fromMPoly(den, gens)];
}

/** Apply `f` to the arguments of the function calls of `e` (not to the calls themselves). */
function exMapCalls(e: Ex, f: (arg: Ex) => Ex): Ex {
  if (e.k === 'fn') return e.name === 'diff' ? e : exFn(e.name, ...e.args.map(f));
  return exMapOperands(e, (c) => exMapCalls(c, f));
}

/** `e` over one denominator, with common factors cancelled. */
export function exCancel(e: Ex): Ex {
  if (e.k === 'num' || e.k === 'sym') return e;
  try {
    const [n, d] = exNumDen(e);
    return exDiv(n, d);
  } catch (err) {
    if (err instanceof RangeError || err instanceof ExUndefinedError) return e;
    throw err;
  }
}

/** The shortest of `e`, its expansion and its cancelled form. */
export function exSimplify(e: Ex): Ex {
  const forms = [e, exExpand(e), exCancel(e)].map(mergeSigns);
  forms.push(exCancel(trigReduce(forms[2])));
  return forms.reduce((a, b) => (exSize(b) < exSize(a) ? b : a));
}

/** `sqrt(1 - u)*(u - 1)^-1 = -(1 - u)^(-1/2)`: one base for a root and an integer power. */
function mergeSigns(e: Ex): Ex {
  return exTransform(e, (n) => {
    if (n.k !== 'mul') return n;
    const args = [...n.args];
    for (let i = 0; i < args.length; i++) {
      const [b, p] = exBaseExp(args[i]);
      if (b.k !== 'add' || exInt(p) !== null) continue;
      const opposite = exExpand(exNeg(b)).key;
      for (let j = 0; j < args.length; j++) {
        const [c, q] = exBaseExp(args[j]);
        const m = exInt(q);
        if (m === null || c.key !== opposite) continue;
        // The product of the two powers in one step: an integer power alone takes its sign back
        args[i] = exPow(b, exAdd(p, q));
        args[j] = exRat(m % 2 === 0 ? 1 : -1);
        break;
      }
    }
    return exMul(...args);
  });
}

/** Pull the factors that every term has, to the lowest power, out of a sum. */
export function exCommonFactor(e: Ex): Ex {
  if (e.k !== 'add') return e;
  const shared = new Map<string, { base: Ex; exp: Ex }>();
  for (const g of exFactors(e.args[0])) {
    if (g.k === 'num') continue;
    const [base, exp] = exBaseExp(g);
    shared.set(base.key, { base, exp });
  }
  for (const t of e.args.slice(1)) {
    const own = new Map(
      exFactors(t)
        .map((g) => exBaseExp(g))
        .map(([b, p]) => [b.key, p])
    );
    for (const [key, { base, exp }] of shared) {
      const p = own.get(key);
      const lowest = p && lowerExponent(exp, p);
      if (lowest) shared.set(key, { base, exp: lowest });
      else shared.delete(key);
    }
  }
  if (shared.size === 0) return e;
  const common = [...shared.values()].map(({ base, exp }) => exPow(base, exp));
  const inverse = common.map((g) => exPow(g, EX_NEG_ONE));
  return exMul(...common, exAdd(...e.args.map((t) => exMul(t, ...inverse))));
}

function lowerExponent(p: Ex, q: Ex): Ex | null {
  if (p.key === q.key) return p;
  if (p.k !== 'num' || q.k !== 'num' || p.n > 0n !== q.n > 0n) return null;
  return p.n * q.d < q.n * p.d ? p : q;
}

/** Replace `cos(u)^2` by `1 - sin(u)^2` in a sum, which makes trigonometric cancellations visible. */
function trigReduce(e: Ex): Ex {
  return exExpand(
    exTransform(e, (n) =>
      n.k === 'pow' && n.base.k === 'fn' && n.base.name === 'cos' && (exInt(n.exp) ?? 0) >= 2
        ? exMul(
            exPow(
              exSub(EX_ONE, exPow(exFn('sin', n.base.args[0]), EX_TWO)),
              exRat(Math.floor((exInt(n.exp) ?? 0) / 2))
            ),
            exPow(n.base, exRat((exInt(n.exp) ?? 0) % 2))
          )
        : n
    )
  );
}

/** Sample values of the zero test: fixed, without a common structure. */
const SAMPLES = [
  0.7314159, 1.3178291, 2.2360921, 0.4193751, 1.9071328, 0.8861417, 1.6180512, 0.2718387, 2.7071935,
  1.1234711,
];

/**
 * True when `e` is zero: by its canonical or expanded form, or because it vanishes at sample
 * points to rounding relative to the size of its terms.
 */
export function exIsZero(e: Ex): boolean {
  if (e.k === 'num') return e.n === 0n;
  if (e.k === 'sym' || (e.k === 'fn' && e.name === 'exp')) return false;
  if (e.k === 'mul') return e.args.some(exIsZero);
  let f: Ex;
  try {
    f = exSize(e) < 400 ? exExpand(e) : e;
  } catch {
    return false;
  }
  if (f.k === 'num') return f.n === 0n;
  if (f.k !== 'add') return false;
  const vars = exSymbols(f);
  let fns: NumericFn[];
  try {
    fns = f.args.map((t) => exCompile(t, vars));
  } catch {
    return false;
  }
  let valid = 0;
  const rounds = vars.length === 0 ? 1 : 12;
  for (let r = 0; r < rounds && valid < 4; r++) {
    const at = vars.map((_, i) => {
      const s = SAMPLES[(r * 3 + i * 7 + ((r * i) % 5)) % SAMPLES.length] + 0.0137 * r;
      return r % 4 === 3 ? -s : r > 7 ? s / 3 : s;
    });
    const values = fns.map((g) => g(at));
    const sum = values.reduce((a, b) => a + b, 0);
    if (!Number.isFinite(sum)) continue;
    const scale = values.reduce((a, b) => a + Math.abs(b), 0);
    if (Math.abs(sum) > 1e-10 * scale) return false;
    valid++;
  }
  return valid >= (vars.length === 0 ? 1 : 2);
}

/** True when `a` and `b` are equal under {@link exIsZero}. */
export function exEqual(a: Ex, b: Ex): boolean {
  return a.key === b.key || exIsZero(exSub(a, b));
}

/**
 * The coefficients of `e` as a polynomial in `x`, lowest degree first, or null when `e` is not a
 * polynomial in `x`. Coefficients can hold other symbols.
 */
export function exPolyCoeffs(e: Ex, x: string, maxDegree = 64): Ex[] | null {
  if (!exHas(e, x)) return [e];
  const f = exExpand(e);
  const out: Ex[][] = [];
  for (const t of exTerms(f)) {
    let n = 0;
    const rest: Ex[] = [];
    for (const g of exFactors(t)) {
      if (!exHas(g, x)) {
        rest.push(g);
        continue;
      }
      const [b, p] = exBaseExp(g);
      const m = exInt(p);
      if (b.k !== 'sym' || m === null || m < 0) return null;
      n += m;
    }
    if (n > maxDegree) return null;
    (out[n] ??= []).push(exMul(...rest));
  }
  const coeffs = Array.from({ length: out.length }, (_, i) => exAdd(...(out[i] ?? [])));
  while (coeffs.length > 1 && exIsZero(coeffs[coeffs.length - 1])) coeffs.pop();
  return coeffs;
}

/** `Σ c[i]*x^i`. */
export function exFromCoeffs(c: readonly Ex[], x: string): Ex {
  return exAdd(...c.map((v, i) => exMul(v, exPow(exSym(x), exRat(i)))));
}

/** `[a, b]` when `e = a*x + b` with `a` not zero, else null. */
export function exLinear(e: Ex, x: string): [Ex, Ex] | null {
  const c = exPolyCoeffs(e, x, 1);
  return c !== null && c.length === 2 ? [c[1], c[0]] : null;
}

/** Complete the square: `a*x^2 + b*x + c = a*(x + h)^2 + k`. */
export function exCompleteSquare(a: Ex, b: Ex, c: Ex): { h: Ex; k: Ex } {
  const h = exDiv(b, exMul(EX_TWO, a));
  return { h, k: exCancel(exSub(c, exMul(a, exPow(h, EX_TWO)))) };
}

/** The sign of a constant expression (-1, 0, 1), or null when it has undecided symbols. */
export function exSign(e: Ex): number | null {
  if (exIsZero(e)) return 0;
  const v = exValue(e);
  if (v !== null) return Math.sign(v);
  return signByAssumptions(e);
}

function signByAssumptions(e: Ex): number | null {
  const pos = exPositive(e);
  if (pos) return 1;
  return exPositive(exNeg(e)) ? -1 : null;
}

function exPositive(e: Ex): boolean {
  return exFactors(e).every((f) => {
    if (f.k === 'num') return f.n > 0n;
    return exFn('sign', f).key === EX_ONE.key;
  });
}
