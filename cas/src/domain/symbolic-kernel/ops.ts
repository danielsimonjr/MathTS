/**
 * Operations on symbolic nodes: expansion, substitution, differentiation, polynomial
 * coefficients and numeric values (#1622).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { binomialBig } from './bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_MINUS_ONE as MINUS_ONE,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  containsSym,
  freeSymbols,
  intValue,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
} from './nodes.js';
import { toText } from './text.js';

/** The largest number of terms that {@link kxExpand} builds. */
const EXPAND_TERM_LIMIT = 5000;

/** Build a node again after a change of its children. */
export function mapChildren(x: Kx, f: (child: Kx) => Kx): Kx {
  switch (x.kind) {
    case 'num':
    case 'sym':
      return x;
    case 'add':
      return add(...x.args.map(f));
    case 'mul':
      return mul(...x.args.map(f));
    case 'pow':
      return pow(f(x.base), f(x.exp));
    case 'fn':
      return fn(x.name, ...x.args.map(f));
  }
}

/** Replace every node with the given key. */
export function replaceNode(x: Kx, key: string, by: Kx): Kx {
  return x.key === key ? by : mapChildren(x, (c) => replaceNode(c, key, by));
}

/** Replace the symbol `name` by `value`. */
export function kxSubstitute(x: Kx, name: string, value: Kx): Kx {
  if (x.kind === 'sym') return x.name === name ? value : x;
  if (!containsSym(x, name)) return x;
  return mapChildren(x, (c) => kxSubstitute(c, name, value));
}

function distribute(a: Kx, b: Kx): Kx {
  const left = a.kind === 'add' ? a.args : [a];
  const right = b.kind === 'add' ? b.args : [b];
  if (left.length * right.length > EXPAND_TERM_LIMIT) {
    throw new RangeError('the expression has too many terms to expand');
  }
  const out: Kx[] = [];
  for (const p of left) for (const q of right) out.push(mul(p, q));
  return add(...out);
}

/** Distribute products over sums, and expand positive integer powers of sums. */
export function kxExpand(x: Kx): Kx {
  if (x.kind === 'num' || x.kind === 'sym') return x;
  const y = mapChildren(x, kxExpand);
  if (y.kind === 'mul') {
    if (!y.args.some((a) => a.kind === 'add' || expandablePower(a) !== null)) return y;
    return y.args.map(expandPower).reduce(distribute, ONE);
  }
  if (y.kind === 'pow') return expandPower(y);
  return y;
}

function expandablePower(x: Kx): number | null {
  if (x.kind !== 'pow' || x.base.kind !== 'add') return null;
  const k = intValue(x.exp);
  return k !== null && k > 1 ? k : null;
}

function expandPower(x: Kx): Kx {
  const k = expandablePower(x);
  if (k === null || x.kind !== 'pow' || x.base.kind !== 'add') return x;
  if (x.base.args.length === 2) {
    const [a, b] = x.base.args;
    if (k > EXPAND_TERM_LIMIT) throw new RangeError('the expression has too many terms to expand');
    return add(
      ...Array.from({ length: k + 1 }, (_, j) =>
        mul(num(binomialBig(k, j)), powi(a, k - j), powi(b, j))
      )
    );
  }
  let total: Kx = ONE;
  for (let i = 0; i < k; i++) total = distribute(total, x.base);
  return total;
}

// ---------------------------------------------------------------------------
// Derivatives
// ---------------------------------------------------------------------------

/** Derivatives of the one-argument functions, as a function of the argument. */
const DERIVATIVES: Readonly<Record<string, (u: Kx) => Kx>> = {
  exp: (u) => exp(u),
  log: (u) => powi(u, -1),
  sin: (u) => fn('cos', u),
  cos: (u) => neg(fn('sin', u)),
  sinh: (u) => fn('cosh', u),
  cosh: (u) => fn('sinh', u),
  tanh: (u) => powi(fn('sech', u), 2),
  coth: (u) => neg(powi(fn('csch', u), 2)),
  sech: (u) => neg(mul(fn('sech', u), fn('tanh', u))),
  csch: (u) => neg(mul(fn('csch', u), fn('coth', u))),
  atan: (u) => powi(add(ONE, powi(u, 2)), -1),
  asin: (u) => pow(sub(ONE, powi(u, 2)), num(-1n, 2n)),
  acos: (u) => neg(pow(sub(ONE, powi(u, 2)), num(-1n, 2n))),
  asinh: (u) => pow(add(ONE, powi(u, 2)), num(-1n, 2n)),
  atanh: (u) => powi(sub(ONE, powi(u, 2)), -1),
  erf: (u) => mul(TWO, pow(PI, num(-1n, 2n)), exp(neg(powi(u, 2)))),
  erfc: (u) => mul(num(-2n), pow(PI, num(-1n, 2n)), exp(neg(powi(u, 2)))),
  erfi: (u) => mul(TWO, pow(PI, num(-1n, 2n)), exp(powi(u, 2))),
  heaviside: (u) => fn('dirac', u),
  unitStep: (u) => fn('dirac', u),
  sign: (u) => mul(TWO, fn('dirac', u)),
  abs: (u) => fn('sign', u),
  dirac: (u) => fn('dirac', ONE, u),
  gamma: (u) => mul(fn('gamma', u), fn('digamma', u)),
  digamma: (u) => fn('polygamma', ONE, u),
};

/** The derivative of `x` with respect to the symbol `name`. */
export function kxDerivative(x: Kx, name: string): Kx {
  if (!containsSym(x, name)) return ZERO;
  switch (x.kind) {
    case 'num':
      return ZERO;
    case 'sym':
      return ONE;
    case 'add':
      return add(...x.args.map((a) => kxDerivative(a, name)));
    case 'mul':
      return add(
        ...x.args.map((a, i) => {
          const d = kxDerivative(a, name);
          return isZeroNode(d) ? ZERO : mul(d, ...x.args.filter((_, j) => j !== i));
        })
      );
    case 'pow':
      return add(
        mul(x.exp, pow(x.base, sub(x.exp, ONE)), kxDerivative(x.base, name)),
        containsSym(x.exp, name) ? mul(x, fn('log', x.base), kxDerivative(x.exp, name)) : ZERO
      );
    case 'fn':
      return functionDerivative(x.name, x.args, name);
  }
}

function functionDerivative(name: string, args: readonly Kx[], variable: string): Kx {
  const last = args[args.length - 1];
  const inner = kxDerivative(last, variable);
  if (args.length === 1 && Object.hasOwn(DERIVATIVES, name)) {
    return mul(DERIVATIVES[name](last), inner);
  }
  if (args.length === 2 && !containsSym(args[0], variable)) {
    const [nu, u] = args;
    switch (name) {
      case 'dirac':
      case 'polygamma':
        return mul(fn(name, add(nu, ONE), u), inner);
      case 'besselJ':
        return mul(HALF, sub(fn(name, sub(nu, ONE), u), fn(name, add(nu, ONE), u)), inner);
      case 'besselI':
        return mul(HALF, add(fn(name, sub(nu, ONE), u), fn(name, add(nu, ONE), u)), inner);
      case 'besselK':
        return mul(num(-1n, 2n), add(fn(name, sub(nu, ONE), u), fn(name, add(nu, ONE), u)), inner);
      default:
    }
  }
  throw new NoClosedFormError(`no derivative rule for ${name}`);
}

// ---------------------------------------------------------------------------
// Polynomials in one symbol
// ---------------------------------------------------------------------------

/** The highest degree that {@link kxPolynomial} reads. */
const SX_MAX_DEGREE = 400;

/**
 * The coefficients of `x` as a polynomial in `name`, lowest degree first, or null when `x` is
 * no polynomial. The coefficients are nodes without `name`.
 */
export function kxPolynomial(x: Kx, name: string): Kx[] | null {
  if (!containsSym(x, name)) return [x];
  const expanded = kxExpand(x);
  const groups: Kx[][] = [];
  for (const term of expanded.kind === 'add' ? expanded.args : [expanded]) {
    const split = powerOf(term, name);
    if (split === null) return null;
    const k = intValue(split.e);
    if (k === null || k < 0 || k > SX_MAX_DEGREE) return null;
    while (groups.length <= k) groups.push([]);
    groups[k].push(split.rest);
  }
  const out = groups.map((g) => add(...g));
  while (out.length > 1 && isZeroNode(out[out.length - 1])) out.pop();
  return out;
}

/** Write a product as `rest * name^e` with `rest` and `e` free of `name`, or null. */
export function powerOf(x: Kx, name: string): { rest: Kx; e: Kx } | null {
  if (!containsSym(x, name)) return { rest: x, e: ZERO };
  const rest: Kx[] = [];
  const exps: Kx[] = [];
  for (const f of x.kind === 'mul' ? x.args : [x]) {
    if (!containsSym(f, name)) rest.push(f);
    else if (f.kind === 'sym') exps.push(ONE);
    else if (f.kind === 'pow' && f.base.key === name && !containsSym(f.exp, name)) exps.push(f.exp);
    else return null;
  }
  return { rest: mul(...rest), e: add(...exps) };
}

/** `x` as `a*name + b`, or null when it is not linear in `name`. */
export function linearParts(x: Kx, name: string): { a: Kx; b: Kx } | null {
  const c = kxPolynomial(x, name);
  if (c === null || c.length > 2) return null;
  return { a: c[1] ?? ZERO, b: c[0] };
}

/** The node of a polynomial with the given coefficients, lowest degree first. */
export function fromPolynomial(c: readonly Kx[], at: Kx): Kx {
  return add(...c.map((a, k) => mul(a, powi(at, k))));
}

/** The value of a polynomial at a node, by Horner's rule on expanded nodes. */
export function polynomialAt(c: readonly Kx[], at: Kx): Kx {
  let total: Kx = ZERO;
  for (let k = c.length - 1; k >= 0; k--) total = kxExpand(add(mul(total, at), c[k]));
  return total;
}

// ---------------------------------------------------------------------------
// Numeric values
// ---------------------------------------------------------------------------

/** The numeric value of a node, or null when it has a free symbol or no finite value. */
export function numericValue(
  x: Kx,
  scope: Readonly<Record<string, number>> = {}
): { re: number; im: number } | null {
  if (x.kind === 'num') return { re: Number(x.q.n) / Number(x.q.d), im: 0 };
  if (x.key === 'Infinity') return { re: Infinity, im: 0 };
  if (x.key === '(* -1 Infinity)') return { re: -Infinity, im: 0 };
  for (const name of freeSymbols(x)) if (!Object.hasOwn(scope, name)) return null;
  let value: unknown;
  try {
    value = evaluate(toText(x), { ...scope });
  } catch {
    return null;
  }
  if (typeof value === 'number') return Number.isNaN(value) ? null : { re: value, im: 0 };
  if (value instanceof Complex) return { re: value.re, im: value.im };
  return null;
}

/** The real numeric value of a constant node, or null. */
export function realValue(x: Kx): number | null {
  const v = numericValue(x);
  return v !== null && Math.abs(v.im) <= 1e-14 * Math.max(1, Math.abs(v.re)) ? v.re : null;
}

/** Split a node into its real and imaginary parts, with every symbol and function real. */
export function complexParts(x: Kx): { re: Kx; im: Kx } | null {
  if (!containsSym(x, 'i')) return { re: x, im: ZERO };
  const e = kxExpand(x);
  const re: Kx[] = [];
  const im: Kx[] = [];
  for (const term of e.kind === 'add' ? e.args : [e]) {
    if (!containsSym(term, 'i')) {
      re.push(term);
      continue;
    }
    const factors = term.kind === 'mul' ? term.args : [term];
    let value: { re: Kx; im: Kx } = { re: ONE, im: ZERO };
    for (const f of factors) {
      const part = factorParts(f);
      if (part === null) return null;
      value = {
        re: sub(mul(value.re, part.re), mul(value.im, part.im)),
        im: add(mul(value.re, part.im), mul(value.im, part.re)),
      };
    }
    re.push(value.re);
    im.push(value.im);
  }
  return { re: add(...re), im: add(...im) };
}

function factorParts(f: Kx): { re: Kx; im: Kx } | null {
  if (!containsSym(f, 'i')) return { re: f, im: ZERO };
  if (f.key === 'i') return { re: ZERO, im: ONE };
  if (f.kind === 'fn' && f.name === 'exp') {
    const p = complexParts(f.args[0]);
    if (p === null) return null;
    const size = exp(p.re);
    return { re: mul(size, fn('cos', p.im)), im: mul(size, fn('sin', p.im)) };
  }
  if (f.kind === 'pow') {
    const k = intValue(f.exp);
    const p = complexParts(f.base);
    if (k === null || p === null) return null;
    let value: { re: Kx; im: Kx } = { re: ONE, im: ZERO };
    const size = add(powi(p.re, 2), powi(p.im, 2));
    const step = k < 0 ? { re: div(p.re, size), im: neg(div(p.im, size)) } : p;
    for (let j = 0; j < Math.abs(k); j++) {
      value = {
        re: kxExpand(sub(mul(value.re, step.re), mul(value.im, step.im))),
        im: kxExpand(add(mul(value.re, step.im), mul(value.im, step.re))),
      };
    }
    return value;
  }
  if (f.kind === 'add') return complexParts(f);
  return null;
}

/** `(-1)^k` as a node. */
export function signPower(k: number): Kx {
  return k % 2 === 0 ? ONE : MINUS_ONE;
}
