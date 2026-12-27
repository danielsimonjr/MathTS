/**
 * Exact generalized power series in one small positive symbol.
 *
 * A {@link Puiseux} value is a finite sum of `c * t^e` with exact coefficients `c` and rational
 * exponents `e`, plus an error term `O(t^order)` (`order` is null for an exact sum). The symbol
 * `t` tends to 0 through positive values. A coefficient can hold `log(t)`, so `x*log(x)` has a
 * series too. The arithmetic keeps the error term exact, and {@link expandAt} repeats the work
 * with more terms when a cancellation used them up.
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatSub,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  SX_HALF,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceKeys,
  sxReplaceSymbol,
  sxSub,
  sxSym,
  SxDomainError,
} from './sx.js';
import { differentiateSx, sxConstantSign, sxIsZero } from './sx-text.js';
import { sxCancel, sxCoefficients } from './sx-rational.js';

/** One term `c * t^e`. */
export interface PuiseuxTerm {
  readonly e: BigRat;
  readonly c: Sx;
}

/** A finite sum of terms in ascending order plus `O(t^order)`; `order` is null when exact. */
export interface Puiseux {
  readonly terms: readonly PuiseuxTerm[];
  readonly order: BigRat | null;
}

/** The expression has no expansion in powers of the symbol (an essential singularity). */
export class NoSeriesError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'NoSeriesError';
  }
}

const R0: BigRat = { num: 0n, den: 1n };
const R1: BigRat = { num: 1n, den: 1n };

/** Compare two rationals. */
export function compareRat(a: BigRat, b: BigRat): number {
  const d = a.num * b.den - b.num * a.den;
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}
const minOrder = (a: BigRat | null, b: BigRat | null): BigRat | null =>
  a === null ? b : b === null ? a : compareRat(a, b) <= 0 ? a : b;

/** The logarithm of the expansion symbol, as a symbol of its own inside the coefficients. */
const LOG_T = 'log_t_';
const LOG_SYMBOL = /* @__PURE__ */ sxSym(LOG_T);

/** Settings of one expansion. */
interface Context {
  /** The expansion symbol. */
  t: string;
  /** How far above the lowest exponent the terms go. */
  width: BigRat;
  /** The value of `log(t)` when the caller knows it as an expression in other symbols. */
  log?: Sx;
}

function make(raw: readonly PuiseuxTerm[], order: BigRat | null, ctx: Context): Puiseux {
  const collected = new Map<string, { e: BigRat; c: Sx[] }>();
  for (const { e, c } of raw) {
    if (order !== null && compareRat(e, order) >= 0) continue;
    const key = `${e.num}/${e.den}`;
    const old = collected.get(key);
    if (old) old.c.push(c);
    else collected.set(key, { e, c: [c] });
  }
  const terms: PuiseuxTerm[] = [];
  for (const { e, c } of collected.values()) {
    const sum = tidy(sxAdd(...c));
    if (!sxIsZero(sum)) terms.push({ e, c: sum });
  }
  terms.sort((a, b) => compareRat(a.e, b.e));
  if (terms.length === 0) return { terms, order };
  const cut = bigRatAdd(terms[0].e, ctx.width);
  const kept = terms.filter((x) => compareRat(x.e, cut) < 0);
  if (kept.length < terms.length) order = minOrder(order, terms[kept.length].e);
  return { terms: kept, order };
}

/** Keep a coefficient short: expand it, and cancel it when it is a quotient. */
function tidy(c: Sx): Sx {
  if (c.kind === 'num' || c.kind === 'sym') return c;
  const e = sxExpand(c);
  return e;
}

const constant = (c: Sx): Puiseux => ({
  terms: sxIsZeroNum(c) ? [] : [{ e: R0, c }],
  order: null,
});

function add(a: Puiseux, b: Puiseux, ctx: Context): Puiseux {
  return make([...a.terms, ...b.terms], minOrder(a.order, b.order), ctx);
}

function scale(a: Puiseux, c: Sx, shift: BigRat, ctx: Context): Puiseux {
  return make(
    a.terms.map((x) => ({ e: bigRatAdd(x.e, shift), c: sxMul(c, x.c) })),
    a.order === null ? null : bigRatAdd(a.order, shift),
    ctx
  );
}

/** The lowest exponent, or the order when every known term is zero. */
function valuation(a: Puiseux): BigRat | null {
  return a.terms.length > 0 ? a.terms[0].e : a.order;
}

function multiply(a: Puiseux, b: Puiseux, ctx: Context): Puiseux {
  const va = valuation(a);
  const vb = valuation(b);
  if (va === null || vb === null) return { terms: [], order: null };
  const order = minOrder(
    a.order === null ? null : bigRatAdd(a.order, vb),
    b.order === null ? null : bigRatAdd(b.order, va)
  );
  const cut = minOrder(order, bigRatAdd(bigRatAdd(va, vb), ctx.width));
  const raw: PuiseuxTerm[] = [];
  let dropped: BigRat | null = null;
  for (const x of a.terms) {
    for (const y of b.terms) {
      const e = bigRatAdd(x.e, y.e);
      if (cut !== null && compareRat(e, cut) >= 0) {
        dropped = minOrder(dropped, e);
        break;
      }
      raw.push({ e, c: sxMul(x.c, y.c) });
    }
  }
  return make(raw, minOrder(order, dropped), ctx);
}

/** Split a series with a known leading term into `c*t^v*(1 + r)`. */
function factorLeading(a: Puiseux, ctx: Context): { c: Sx; v: BigRat; r: Puiseux } {
  if (a.terms.length === 0) {
    if (a.order === null) throw new SxDomainError('division by zero');
    throw new PrecisionError();
  }
  const [{ e: v, c }] = a.terms;
  const inverse = sxPow(c, SX_NEG_ONE);
  const shift = bigRatNeg(v);
  const r = make(
    a.terms.slice(1).map((x) => ({
      e: bigRatAdd(x.e, shift),
      c: sxCancelIfQuotient(sxMul(x.c, inverse)),
    })),
    a.order === null ? null : bigRatAdd(a.order, shift),
    ctx
  );
  return { c, v, r };
}

function sxCancelIfQuotient(c: Sx): Sx {
  return c.kind === 'num'
    ? c
    : c.kind === 'mul' && c.factors.some((f) => f.kind === 'pow')
      ? sxCancel(c)
      : c;
}

/** Not enough terms were kept; {@link expandAt} tries again with more. */
class PrecisionError extends Error {}

/** The largest number of terms of a composed series. */
const COMPOSE_LIMIT = 400;
/** The same for a series from symbolic derivatives, which grow with their order. */
const DERIVATIVE_LIMIT = 40;

/** `sum f(k)*r^k` for a series `r` with a positive lowest exponent. */
function compose(
  r: Puiseux,
  coefficient: (k: number) => Sx,
  ctx: Context,
  limit = COMPOSE_LIMIT
): Puiseux {
  let out = constant(coefficient(0));
  const v = valuation(r);
  if (v === null) return out;
  if (r.terms.length > 0 && v.num <= 0n) throw new NoSeriesError('the argument does not tend to 0');
  if (compareRat(bigRatMul(v, { num: BigInt(limit), den: 1n }), ctx.width) < 0) {
    throw new NoSeriesError('the series needs too many terms');
  }
  let power: Puiseux = constant(SX_ONE);
  for (let k = 1; k <= limit; k++) {
    const low = bigRatMul(v, { num: BigInt(k), den: 1n });
    if (compareRat(low, ctx.width) >= 0) {
      return make(out.terms, minOrder(out.order, low), ctx);
    }
    power = multiply(power, r, ctx);
    const c = coefficient(k);
    if (!sxIsZeroNum(c)) out = add(out, scale(power, c, R0, ctx), ctx);
    if (power.terms.length === 0 && power.order === null) return out;
  }
  throw new NoSeriesError('the series needs too many terms');
}

const factorials: bigint[] = [1n];
function factorial(k: number): bigint {
  while (factorials.length <= k)
    factorials.push(factorials[factorials.length - 1] * BigInt(factorials.length));
  return factorials[k];
}

/** `(1 + r)^p` for an exponent `p` that does not depend on the expansion symbol. */
function onePlusPower(r: Puiseux, p: Sx, ctx: Context): Puiseux {
  const binomial: Sx[] = [SX_ONE];
  return compose(
    r,
    (k) => {
      while (binomial.length <= k) {
        const j = binomial.length;
        binomial.push(sxExpand(sxMul(binomial[j - 1], sxSub(p, sxNum(j - 1)), sxNum(1, j))));
      }
      return binomial[k];
    },
    ctx
  );
}

function powerSeries(a: Puiseux, p: Sx, ctx: Context): Puiseux {
  const n = sxInteger(p);
  if (n !== null && n >= 0 && a.order === null && a.terms.length <= 3 && n <= 3) {
    let out = constant(SX_ONE);
    for (let k = 0; k < n; k++) out = multiply(out, a, ctx);
    return out;
  }
  if (a.terms.length === 0 && a.order === null) {
    return constant(sxPow(SX_ZERO, p));
  }
  const { c, v, r } = factorLeading(a, ctx);
  const q = sxRational(p);
  if (q === null && v.num !== 0n) {
    throw new NoSeriesError('a power with a symbolic exponent has no expansion here');
  }
  const shift = q === null ? R0 : bigRatMul(v, q);
  if (n === null) checkLogFree(c);
  return scale(onePlusPower(r, p, ctx), powerOfLeading(c, p), shift, ctx);
}

/** `c^p`, with the principal value for a constant `c` that is known to be negative. */
function powerOfLeading(c: Sx, p: Sx): Sx {
  if (c.kind !== 'num' && sxInteger(p) === null && sxFreeSymbols(c).size === 0) {
    if (sxConstantSign(c) === -1) return sxMul(sxPow(SX_NEG_ONE, p), sxPow(sxNeg(c), p));
  }
  return sxPow(c, p);
}

function checkLogFree(c: Sx): void {
  if (sxHas(c, LOG_T)) throw new NoSeriesError('a root of a logarithm has no expansion here');
}

/** `log(a)`. */
function logSeries(a: Puiseux, ctx: Context): Puiseux {
  const { c, v, r } = factorLeading(a, ctx);
  checkLogFree(c);
  const tail = compose(r, (k) => (k === 0 ? SX_ZERO : sxNum(k % 2 === 1 ? 1 : -1, k)), ctx);
  return add(tail, constant(sxAdd(sxCall('log', c), sxMul(sxRat(v), ctx.log ?? LOG_SYMBOL))), ctx);
}

/** Split `a` into its constant term and a part that tends to 0. */
function splitConstant(a: Puiseux, what: string): { c0: Sx; r: Puiseux } {
  const v = valuation(a);
  if (a.terms.length > 0 && v !== null && v.num < 0n) {
    throw new NoSeriesError(`${what} has an essential singularity`);
  }
  if (a.terms.length === 0 && v !== null && v.num <= 0n) throw new PrecisionError();
  const first = a.terms.length > 0 && a.terms[0].e.num === 0n ? a.terms[0].c : SX_ZERO;
  return { c0: first, r: { terms: a.terms.filter((x) => x.e.num !== 0n), order: a.order } };
}

function expSeries(a: Puiseux, ctx: Context): Puiseux {
  const { c0, r } = splitConstant(a, 'exp');
  const tail = compose(r, (k) => sxNum(1n, factorial(k)), ctx);
  if (!sxHas(c0, LOG_T)) return scale(tail, sxCall('exp', c0), R0, ctx);
  // exp(c + q*log(t)) is exp(c)*t^q.
  const parts = sxCoefficients(c0, LOG_T);
  const q = parts !== null && parts.length === 2 ? sxRational(parts[1]) : null;
  if (parts === null || q === null) {
    throw new NoSeriesError('an exponential of a logarithm has no expansion here');
  }
  return scale(tail, sxCall('exp', parts[0]), q, ctx);
}

function sinCosSeries(a: Puiseux, ctx: Context, hyperbolic: boolean): [Puiseux, Puiseux] {
  const { c0, r } = splitConstant(a, hyperbolic ? 'sinh' : 'sin');
  checkLogFree(c0);
  const sign = (j: number): bigint => (hyperbolic || j % 2 === 0 ? 1n : -1n);
  const s = compose(r, (k) => (k % 2 ? sxNum(sign((k - 1) / 2), factorial(k)) : SX_ZERO), ctx);
  const c = compose(r, (k) => (k % 2 ? SX_ZERO : sxNum(sign(k / 2), factorial(k))), ctx);
  if (sxIsZeroNum(c0)) return [s, c];
  const s0 = sxCall(hyperbolic ? 'sinh' : 'sin', c0);
  const k0 = sxCall(hyperbolic ? 'cosh' : 'cos', c0);
  return [
    add(scale(c, s0, R0, ctx), scale(s, k0, R0, ctx), ctx),
    add(scale(c, k0, R0, ctx), scale(s, hyperbolic ? s0 : sxNeg(s0), R0, ctx), ctx),
  ];
}

/** The derivative with respect to `t`, where `log(t)` has the derivative `1/t`. */
function derivative(a: Puiseux, ctx: Context): Puiseux {
  return make(
    a.terms.map((x) => ({
      e: bigRatSub(x.e, R1),
      c: sxAdd(sxMul(sxRat(x.e), x.c), differentiateSx(x.c, LOG_T)),
    })),
    a.order === null ? null : bigRatSub(a.order, R1),
    ctx
  );
}

/** The antiderivative with respect to `t` that has the constant term `c0`. */
function integral(a: Puiseux, c0: Sx, ctx: Context): Puiseux {
  const raw: PuiseuxTerm[] = [{ e: R0, c: c0 }];
  for (const { e, c } of a.terms) {
    const poly = sxCoefficients(c, LOG_T);
    if (poly === null)
      throw new NoSeriesError('a coefficient is not a polynomial in the logarithm');
    const next = bigRatAdd(e, R1);
    if (next.num === 0n) {
      poly.forEach((b, k) => {
        raw.push({ e: R0, c: sxMul(b, sxNum(1, k + 1), sxPow(LOG_SYMBOL, sxNum(k + 1))) });
      });
      continue;
    }
    // Repeated integration by parts: t^n*L^k gives t^(n+1)*(L^k/(n+1) - k*L^(k-1)/(n+1)^2 + ...).
    let part = c;
    let divisor = next;
    for (let sign = 1; !sxIsZeroNum(part); sign = -sign) {
      raw.push({ e: next, c: sxMul(sxNum(sign), part, sxRat(bigRatDiv(R1, divisor))) });
      part = differentiateSx(part, LOG_T);
      divisor = bigRatMul(divisor, next);
    }
  }
  return make(raw, a.order === null ? null : bigRatAdd(a.order, R1), ctx);
}

const one = (): Puiseux => constant(SX_ONE);
const reciprocal = (a: Puiseux, ctx: Context): Puiseux => powerSeries(a, SX_NEG_ONE, ctx);

/** The sign of the leading coefficient of `a` near `t = 0`. */
function leadingSign(a: Puiseux, what: string): -1 | 0 | 1 {
  if (a.terms.length === 0) {
    if (a.order === null) return 0;
    throw new PrecisionError();
  }
  const s = sxConstantSign(a.terms[0].c);
  if (s === null) throw new NoSeriesError(`${what}: the sign of the argument is not known`);
  return s;
}

/** Functions with an algebraic (or exponential) derivative: `f(a)` is the integral of `f'(a)*a'`. */
function byDerivative(fn: string, a: Puiseux, ctx: Context): Puiseux | null {
  if (ctx.log !== undefined) {
    // The coefficients can hide log(t) here, and the derivative below would miss it.
    const names = sxFreeSymbols(ctx.log);
    if (a.terms.some((x) => [...names].some((name) => sxHas(x.c, name)))) {
      const v = valuation(a);
      if (a.terms.length > 0 && v !== null && v.num >= 0n) return taylorCall(fn, null, a, ctx);
    }
  }
  const wide: Context = { ...ctx, width: bigRatAdd(ctx.width, R1) };
  const square = multiply(a, a, wide);
  const minusHalf = sxNum(-1, 2);
  const slope = (): Puiseux | null => {
    switch (fn) {
      case 'atan':
        return reciprocal(add(one(), square, wide), wide);
      case 'atanh':
        return reciprocal(add(one(), scale(square, SX_NEG_ONE, R0, wide), wide), wide);
      case 'asin':
        return powerSeries(add(one(), scale(square, SX_NEG_ONE, R0, wide), wide), minusHalf, wide);
      case 'acos':
        return scale(
          powerSeries(add(one(), scale(square, SX_NEG_ONE, R0, wide), wide), minusHalf, wide),
          SX_NEG_ONE,
          R0,
          wide
        );
      case 'asinh':
        return powerSeries(add(one(), square, wide), minusHalf, wide);
      case 'acosh':
        return powerSeries(add(square, constant(SX_NEG_ONE), wide), minusHalf, wide);
      case 'erf':
      case 'erfc':
      case 'erfi': {
        const c = sxMul(sxNum(fn === 'erfc' ? -2 : 2), sxPow(SX_PI, minusHalf));
        const inner = fn === 'erfi' ? square : scale(square, SX_NEG_ONE, R0, wide);
        return scale(expSeries(inner, wide), c, R0, wide);
      }
      case 'sinIntegral':
        return multiply(sinCosSeries(a, wide, false)[0], reciprocal(a, wide), wide);
      default:
        return null;
    }
  };
  const v = valuation(a);
  if (a.terms.length > 0 && v !== null && v.num < 0n) {
    // At infinity, atan and acot turn into atan of the reciprocal.
    if (fn === 'atan') {
      const sign = leadingSign(a, fn);
      const inner = byDerivative('atan', reciprocal(a, ctx), ctx);
      if (inner === null) return null;
      return add(constant(sxMul(sxNum(sign, 2), SX_PI)), scale(inner, SX_NEG_ONE, R0, ctx), ctx);
    }
    if (fn === 'asinh' || fn === 'acosh') {
      const sign = leadingSign(a, fn);
      if (fn === 'acosh' && sign < 0) return null;
      const u = scale(a, sxNum(sign), R0, wide);
      const inside = add(multiply(u, u, wide), constant(sxNum(fn === 'asinh' ? 1 : -1)), wide);
      const l = logSeries(add(u, powerSeries(inside, SX_HALF, wide), wide), wide);
      return make(scale(l, sxNum(sign), R0, wide).terms, l.order, ctx);
    }
    throw new NoSeriesError(`${fn} has an essential singularity`);
  }
  const { c0, r } = splitConstant(a, fn);
  checkLogFree(c0);
  if (r.terms.length === 0 && r.order === null) return constant(sxCall(fn, c0));
  const s = slope();
  if (s === null) return null;
  const product = multiply(s, derivative(a, wide), wide);
  if (product.order !== null && compareRat(product.order, bigRatNeg(R1)) <= 0) {
    throw new PrecisionError();
  }
  if (fn === 'atanh' && s.terms.length > 0 && s.terms[0].e.num < 0n) {
    // atanh(u) = (log(1 + u) - log(1 - u))/2 at the logarithmic end points.
    const up = logSeries(add(one(), a, ctx), ctx);
    const down = logSeries(add(one(), scale(a, SX_NEG_ONE, R0, ctx), ctx), ctx);
    return scale(add(up, scale(down, SX_NEG_ONE, R0, ctx), ctx), SX_HALF, R0, ctx);
  }
  const full = integral(product, sxCall(fn, c0), wide);
  return make(full.terms, full.order, ctx);
}

/** gamma, digamma and polygamma at a pole: step the argument above 0 with the recurrence. */
function gammaFamily(fn: string, order: Sx | null, a: Puiseux, ctx: Context): Puiseux | null {
  const { c0, r } = splitConstant(a, fn);
  const n = sxInteger(c0);
  if (n === null || n > 0) return null;
  if (r.terms.length === 0 && r.order === null) {
    throw new SxDomainError(`${fn} has a pole at ${n}`);
  }
  const steps = 1 - n;
  const lifted = add(a, constant(sxNum(steps)), ctx);
  if (fn === 'gamma') {
    let out = taylorCall('gamma', null, lifted, ctx);
    for (let k = 0; k < steps; k++) {
      out = multiply(out, reciprocal(add(a, constant(sxNum(k)), ctx), ctx), ctx);
    }
    return out;
  }
  // psi^(m)(z) = psi^(m)(z + 1) - (-1)^m*m!/z^(m + 1).
  const m = order === null ? 0 : sxInteger(order);
  if (m === null) return null;
  let out = taylorCall(fn, order, lifted, ctx);
  const c = sxNum(m % 2 === 0 ? -factorial(m) : factorial(m));
  for (let k = 0; k < steps; k++) {
    const z = add(a, constant(sxNum(k)), ctx);
    out = add(out, scale(powerSeries(z, sxNum(-m - 1), ctx), c, R0, ctx), ctx);
  }
  return out;
}

/** The Taylor expansion of any call with derivative rules, around the constant term. */
function taylorCall(fn: string, order: Sx | null, a: Puiseux, ctx: Context): Puiseux {
  const { c0, r } = splitConstant(a, fn);
  checkLogFree(c0);
  const u = sxSym('taylor_u_');
  const derivatives: Sx[] = [order === null ? sxCall(fn, u) : sxCall(fn, order, u)];
  const at = (e: Sx): Sx => {
    try {
      return sxReplaceSymbol(e, 'taylor_u_', c0);
    } catch (error) {
      if (error instanceof SxDomainError) {
        throw new NoSeriesError(`${fn} has no Taylor expansion at this point`);
      }
      throw error;
    }
  };
  return compose(
    r,
    (k) => {
      while (derivatives.length <= k) {
        derivatives.push(
          sxExpand(differentiateSx(derivatives[derivatives.length - 1], 'taylor_u_'))
        );
      }
      return sxMul(at(derivatives[k]), sxNum(1n, factorial(k)));
    },
    ctx,
    DERIVATIVE_LIMIT
  );
}

/** The power series of J or I of a constant order at 0. */
function besselAtZero(fn: string, order: Sx, a: Puiseux, ctx: Context): Puiseux | null {
  const nu = sxRational(order);
  if (nu === null || valuation(a) === null) return null;
  const v = valuation(a);
  if (a.terms.length === 0 || v === null || v.num <= 0n) return null;
  if (nu.den === 1n && nu.num < 0n) return null;
  const half = scale(a, SX_HALF, R0, ctx);
  const square = multiply(half, half, ctx);
  const tail = compose(
    square,
    (k) =>
      sxDiv(
        sxNum(fn === 'besselJ' && k % 2 === 1 ? -1 : 1),
        sxMul(sxNum(factorial(k)), sxCall('gamma', sxAdd(order, sxNum(k + 1))))
      ),
    ctx
  );
  return multiply(powerSeries(half, order, ctx), tail, ctx);
}

function callSeries(e: Extract<Sx, { kind: 'call' }>, ctx: Context): Puiseux {
  const { fn, args } = e;
  if (args.length === 2) {
    const [order, u] = args;
    if (sxHas(order, ctx.t)) throw new NoSeriesError(`${fn} depends on the variable in its order`);
    const a = expand(u, ctx);
    if (fn === 'besselJ' || fn === 'besselI') {
      const direct = besselAtZero(fn, order, a, ctx);
      if (direct !== null) return direct;
    }
    if (fn === 'polygamma') {
      const pole = gammaFamily(fn, order, a, ctx);
      if (pole !== null) return pole;
    }
    return taylorCall(fn, order, a, ctx);
  }
  if (args.length !== 1) throw new NoSeriesError(`${fn} has no series rule`);
  const a = expand(args[0], ctx);
  switch (fn) {
    case 'exp':
      return expSeries(a, ctx);
    case 'log':
      return logSeries(a, ctx);
    case 'sin':
      return sinCosSeries(a, ctx, false)[0];
    case 'cos':
      return sinCosSeries(a, ctx, false)[1];
    case 'sinh':
      return sinCosSeries(a, ctx, true)[0];
    case 'cosh':
      return sinCosSeries(a, ctx, true)[1];
    case 'tan':
    case 'tanh':
    case 'cot':
    case 'coth':
    case 'sec':
    case 'sech':
    case 'csc':
    case 'csch': {
      const [s, c] = sinCosSeries(a, ctx, fn.endsWith('h'));
      if (fn.startsWith('tan')) return multiply(s, reciprocal(c, ctx), ctx);
      if (fn.startsWith('cot')) return multiply(c, reciprocal(s, ctx), ctx);
      return reciprocal(fn.startsWith('se') ? c : s, ctx);
    }
    case 'abs':
      return scale(a, sxNum(leadingSign(a, 'abs')), R0, ctx);
    case 'sign':
      return constant(sxNum(leadingSign(a, 'sign')));
    case 'floor':
    case 'ceil': {
      const { c0, r } = splitConstant(a, fn);
      const base = sxCall(fn, c0);
      if (sxInteger(c0) === null || (r.terms.length === 0 && r.order === null))
        return constant(base);
      const s = leadingSign(r, fn);
      if (fn === 'floor') return constant(s < 0 ? sxSub(base, SX_ONE) : base);
      return constant(s > 0 ? sxAdd(base, SX_ONE) : base);
    }
    case 'gamma':
    case 'digamma': {
      const pole = gammaFamily(fn, null, a, ctx);
      return pole ?? taylorCall(fn, null, a, ctx);
    }
    case 'factorial':
      return expand(sxCall('gamma', sxAdd(args[0], SX_ONE)), ctx);
    case 'lambertW': {
      const { c0, r } = splitConstant(a, fn);
      if (sxIsZeroNum(c0)) {
        // W(u) = sum (-k)^(k-1)/k!*u^k
        return compose(
          r,
          (k) =>
            k === 0
              ? SX_ZERO
              : sxNum((k % 2 === 0 ? -1n : 1n) * BigInt(k) ** BigInt(k - 1), factorial(k)),
          ctx
        );
      }
      return taylorCall(fn, null, a, ctx);
    }
    case 'cosIntegral':
      throw new NoSeriesError('cosIntegral has no series rule');
    default:
      return byDerivative(fn, a, ctx) ?? taylorCall(fn, null, a, ctx);
  }
}

/** The series of `e` at `t = 0+`. */
function expand(e: Sx, ctx: Context): Puiseux {
  if (!sxHas(e, ctx.t)) return constant(e);
  switch (e.kind) {
    case 'num':
      return constant(e);
    case 'sym':
      return { terms: [{ e: R1, c: SX_ONE }], order: null };
    case 'add': {
      const parts = e.terms.map((x) => expand(x, ctx));
      return make(
        parts.flatMap((p) => p.terms),
        parts.reduce<BigRat | null>((o, p) => minOrder(o, p.order), null),
        ctx
      );
    }
    case 'mul':
      return e.factors.map((x) => expand(x, ctx)).reduce((a, b) => multiply(a, b, ctx));
    case 'pow':
      if (sxHas(e.exp, ctx.t)) {
        return expSeries(
          multiply(expand(e.exp, ctx), logSeries(expand(e.base, ctx), ctx), ctx),
          ctx
        );
      }
      if (e.base.kind === 'sym') {
        const q = sxRational(e.exp);
        if (q !== null) return { terms: [{ e: q, c: SX_ONE }], order: null };
      }
      return powerSeries(expand(e.base, ctx), e.exp, ctx);
    case 'call':
      return callSeries(e, ctx);
  }
}

/** The width factors that {@link expandAt} tries, in order. */
const WIDTHS = [2n, 5n, 12n, 30n];

/** Put the call `log(t)` back in place of the logarithm symbol. */
function restoreLog(c: Sx, t: string): Sx {
  return sxReplaceKeys(c, new Map([[LOG_SYMBOL.key, sxCall('log', sxSym(t, true))]]));
}

/**
 * Expand `e` at `t = 0+` until every term below `t^order` is known.
 *
 * @param e - Expression in the positive symbol `t`
 * @param t - Name of the expansion symbol
 * @param order - The terms with an exponent below this value are exact
 * @throws NoSeriesError when `e` has no generalized power series at 0
 */
export function expandAt(e: Sx, t: string, order: BigRat): Puiseux {
  const base = compareRat(order, R1) > 0 ? order : R1;
  let result: Puiseux | null = null;
  for (const factor of WIDTHS) {
    const ctx: Context = { t, width: bigRatAdd(base, { num: factor, den: 1n }) };
    try {
      const found = expand(e, ctx);
      if (found.order === null || compareRat(found.order, order) >= 0) {
        result = found;
        break;
      }
    } catch (error) {
      if (!(error instanceof PrecisionError)) throw error;
    }
  }
  if (result === null) throw new NoSeriesError('the series needs too many terms');
  const cut = result.order === null || compareRat(result.order, order) > 0 ? order : result.order;
  const all = result.terms.filter((x) => compareRat(x.e, cut) < 0);
  const exact = result.order === null && all.length === result.terms.length;
  return {
    terms: all.map((x) => ({ e: x.e, c: restoreLog(x.c, t) })),
    order: exact ? null : cut,
  };
}

/**
 * The leading term of `e` at `t = 0+`, or null when `e` is zero.
 *
 * @param e - Expression in the positive symbol `t`
 * @param t - Name of the expansion symbol
 * @param log - The value of `log(t)` in other symbols; without it a coefficient can hold `log(t)`
 * @throws NoSeriesError when `e` has no generalized power series at 0
 */
export function leadingTermAt(e: Sx, t: string, log?: Sx): PuiseuxTerm | null {
  for (const width of [1n, 3n, 8n, 20n, 45n]) {
    try {
      const found = expand(e, { t, width: { num: width, den: 1n }, log });
      if (found.terms.length > 0) {
        const [first] = found.terms;
        return { e: first.e, c: restoreLog(first.c, t) };
      }
      if (found.order === null) return null;
    } catch (error) {
      if (!(error instanceof PrecisionError)) throw error;
    }
  }
  throw new NoSeriesError('the leading term needs too many terms');
}

/** A context that keeps every term that the operands hold. */
const FULL: Context = { t: '', width: { num: 1_000_000n, den: 1n } };

/** The sum of two series in the same symbol. */
export function puiseuxAdd(a: Puiseux, b: Puiseux): Puiseux {
  return add(a, b, FULL);
}

/** The product of two series in the same symbol. */
export function puiseuxMultiply(a: Puiseux, b: Puiseux): Puiseux {
  return multiply(a, b, FULL);
}

/**
 * `a^p` for a constant exponent.
 *
 * @param width - How many powers above the leading one are kept when `a` is an exact sum
 */
export function puiseuxPower(a: Puiseux, p: Sx, width: BigRat): Puiseux {
  try {
    return powerSeries(a, p, { t: '', width });
  } catch (error) {
    if (error instanceof PrecisionError) {
      throw new NoSeriesError('the leading term of the series is not known');
    }
    throw error;
  }
}

/** The series of one constant. */
export function puiseuxConstant(c: Sx): Puiseux {
  return constant(c);
}
