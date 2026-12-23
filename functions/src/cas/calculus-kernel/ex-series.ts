/**
 * Generalised power series of kernel expressions (#1619): `Σ c_i * w^(p_i)` for `w -> 0+`, with
 * real exponents `p_i` in increasing order, exact coefficients and an error exponent. A
 * coefficient can hold the logarithm of `w` and every symbol other than `w`.
 *
 * The limit engine (`ex-limits.ts`) and the asymptotic functions share this arithmetic.
 *
 * @packageDocumentation
 */
import { exDiff, exEqual, exIsZero, exSign, exSubst, exValue } from './ex-calculus.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exDiv,
  exFn,
  exHas,
  exInt,
  exIs,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  exTerms,
  type Ex,
} from './ex.js';

/** One term `c * w^p`; `v` is the double value of `p`. */
export interface SeriesTerm {
  readonly c: Ex;
  readonly p: Ex;
  readonly v: number;
}

/** A truncated series: `terms + O(w^err)`; `err` is `Infinity` for an exact finite sum. */
export interface ExSeries {
  readonly terms: readonly SeriesTerm[];
  readonly err: number;
}

/** The series engine has no rule for the expression at the point. */
export class SeriesError extends Error {}

const GAP = 1e-9;
/** A Taylor expansion of an inner function uses at most this many terms. */
const MAX_TAYLOR = 40;
/** A series keeps at most this many terms. */
const MAX_TERMS = 400;

/** The Euler-Mascheroni constant, written with a function that the evaluator knows. */
export const EX_EULER_GAMMA = /* @__PURE__ */ exNeg(/* @__PURE__ */ exFn('digamma', EX_ONE));

const term = (c: Ex, p: Ex): SeriesTerm => {
  const v = exValue(p);
  if (v === null) throw new SeriesError(`symbolic exponent ${p.key}`);
  return { c, p, v };
};

const constant = (c: Ex): ExSeries => ({
  terms: exIsZero(c) ? [] : [{ c, p: EX_ZERO, v: 0 }],
  err: Infinity,
});

/** The exponent of the first term, or the error exponent of a series with no term. */
function valuation(s: ExSeries): number {
  return s.terms.length > 0 ? s.terms[0].v : s.err;
}

function collect(terms: SeriesTerm[], err: number): ExSeries {
  const sorted = terms.filter((t) => t.v < err - GAP).sort((a, b) => a.v - b.v);
  const out: SeriesTerm[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].v - sorted[i].v < GAP) j++;
    const group = sorted.slice(i, j);
    const c = exAdd(...group.map((t) => t.c));
    if (group.length === 1 ? !exIs(c, 0) : !exIsZero(c)) out.push({ ...sorted[i], c });
    i = j;
  }
  if (out.length > MAX_TERMS) return { terms: out.slice(0, MAX_TERMS), err: out[MAX_TERMS].v };
  return { terms: out, err };
}

/** `a + b`. */
export function seriesAdd(a: ExSeries, b: ExSeries): ExSeries {
  return collect([...a.terms, ...b.terms], Math.min(a.err, b.err));
}

/** `a * b`, to at most `R` above the leading exponent. */
export function seriesMul(a: ExSeries, b: ExSeries, R: number): ExSeries {
  const va = valuation(a);
  const vb = valuation(b);
  if (a.terms.length === 0 && a.err === Infinity) return a;
  if (b.terms.length === 0 && b.err === Infinity) return b;
  let err = Math.min(va + b.err, vb + a.err);
  const out: SeriesTerm[] = [];
  const cap = va + vb + R;
  let cut = false;
  for (const s of a.terms) {
    for (const t of b.terms) {
      const v = s.v + t.v;
      if (v >= Math.min(err, cap) - GAP) {
        if (v < err - GAP) cut = true;
        continue;
      }
      out.push({ c: exMul(s.c, t.c), p: exAdd(s.p, t.p), v });
    }
  }
  if (cut) err = Math.min(err, cap);
  return collect(out, err);
}

function scale(s: ExSeries, c: Ex, p: Ex = EX_ZERO): ExSeries {
  const dv = exValue(p) ?? 0;
  return {
    terms: s.terms.map((t) => ({ c: exMul(c, t.c), p: exAdd(t.p, p), v: t.v + dv })),
    err: s.err + dv,
  };
}

/** `Σ_k coeff(k) * d^k` for a series `d` with a positive valuation. */
function compose(coeff: (k: number) => Ex, d: ExSeries, R: number): ExSeries {
  const step = valuation(d);
  let sum = constant(coeff(0));
  if (d.terms.length === 0) return d.err === Infinity ? sum : { ...sum, err: d.err };
  let power: ExSeries = constant(EX_ONE);
  for (let k = 1; ; k++) {
    if (k * step >= R - GAP) return seriesAdd(sum, { terms: [], err: k * step });
    if (k > MAX_TAYLOR) return seriesAdd(sum, { terms: [], err: k * step });
    power = seriesMul(power, d, R);
    const c = coeff(k);
    if (!exIs(c, 0)) sum = seriesAdd(sum, scale(power, c));
  }
}

/** The binomial coefficient `C(a, k)` of a symbolic `a`. */
function binomial(a: Ex, k: number): Ex {
  let out: Ex = EX_ONE;
  for (let i = 0; i < k; i++) out = exMul(out, exDiv(exSub(a, exRat(i)), exRat(i + 1)));
  return out;
}

function factorialEx(k: number): Ex {
  return exFn('factorial', exRat(k));
}

function doubleFactorial(n: number): Ex {
  let f = 1n;
  for (let i = BigInt(n); i > 1n; i -= 2n) f *= i;
  return exRat(f);
}

/** The Bernoulli numbers B_0..B_n as exact rationals. */
export function exBernoulliNumbers(n: number): Ex[] {
  const b: Ex[] = [EX_ONE];
  for (let m = 1; m <= n; m++) {
    const parts: Ex[] = [];
    for (let k = 0; k < m; k++) parts.push(exMul(binomial(exRat(m + 1), k), b[k]));
    b.push(exMul(exRat(-1, m + 1), exAdd(...parts)));
  }
  return b;
}

const INV_SQRT_PI = /* @__PURE__ */ exPow(EX_PI, /* @__PURE__ */ exRat(-1, 2));

/**
 * Maclaurin coefficients. The names with `~` are the formal asymptotic series that the limit
 * engine puts in place of a special function at infinity: `erf(u) = 1 - exp(-u^2)*~erfcx(1/u)`.
 */
const MACLAURIN: Record<string, (k: number, first?: Ex) => Ex> = {
  sin: (k) => (k % 2 === 0 ? EX_ZERO : exDiv(sign((k - 1) / 2), factorialEx(k))),
  cos: (k) => (k % 2 === 1 ? EX_ZERO : exDiv(sign(k / 2), factorialEx(k))),
  atan: (k) => (k % 2 === 0 ? EX_ZERO : exMul(sign((k - 1) / 2), exRat(1, k))),
  erf: (k) =>
    k % 2 === 0
      ? EX_ZERO
      : exMul(
          EX_TWO,
          INV_SQRT_PI,
          exDiv(sign((k - 1) / 2), exMul(factorialEx((k - 1) / 2), exRat(k)))
        ),
  erfi: (k) =>
    k % 2 === 0
      ? EX_ZERO
      : exMul(EX_TWO, INV_SQRT_PI, exPow(exMul(factorialEx((k - 1) / 2), exRat(k)), EX_NEG_ONE)),
  sinIntegral: (k) =>
    k % 2 === 0 ? EX_ZERO : exDiv(sign((k - 1) / 2), exMul(exRat(k), factorialEx(k))),
  polylog: (k, s) => (k === 0 ? EX_ZERO : exPow(exRat(k), exNeg(s ?? EX_TWO))),
  // Ei(u) - log|u| - gamma, and the relatives for Ci
  '~ein': (k) => (k === 0 ? EX_ZERO : exPow(exMul(exRat(k), factorialEx(k)), EX_NEG_ONE)),
  '~cin': (k) =>
    k === 0 || k % 2 === 1 ? EX_ZERO : exDiv(sign(k / 2), exMul(exRat(k), factorialEx(k))),
  '~erfcx': (k) =>
    k % 2 === 0
      ? EX_ZERO
      : exMul(
          sign((k - 1) / 2),
          INV_SQRT_PI,
          doubleFactorial(k - 2),
          exPow(EX_TWO, exRat(-(k - 1) / 2))
        ),
  '~erfix': (k) =>
    k % 2 === 0
      ? EX_ZERO
      : exMul(INV_SQRT_PI, doubleFactorial(k - 2), exPow(EX_TWO, exRat(-(k - 1) / 2))),
  '~eix': (k) => (k === 0 ? EX_ZERO : factorialEx(k - 1)),
  '~sif': (k) => (k % 2 === 0 ? EX_ZERO : exMul(sign((k - 1) / 2), factorialEx(k - 1))),
  '~sig': (k) => (k % 2 === 1 || k === 0 ? EX_ZERO : exMul(sign(k / 2 - 1), factorialEx(k - 1))),
  // f and g of the Fresnel integrals in t = 1/u
  '~frf': (k) =>
    k % 4 === 1
      ? exMul(sign((k - 1) / 4), doubleFactorial(k - 2), exPow(EX_PI, exRat(-(k - 1) / 2 - 1)))
      : EX_ZERO,
  '~frg': (k) =>
    k % 4 === 3
      ? exMul(sign((k - 3) / 4), doubleFactorial(k - 2), exPow(EX_PI, exRat(-(k - 3) / 2 - 2)))
      : EX_ZERO,
  '~stirling': (k) =>
    k % 2 === 0 ? EX_ZERO : exDiv(exBernoulliNumbers(k + 1)[k + 1], exRat(k * (k + 1))),
  '~digamma': (k) => (k === 0 || k % 2 === 1 ? EX_ZERO : exDiv(exBernoulliNumbers(k)[k], exRat(k))),
  // Hankel sums a_k(nu) of the Bessel functions
  '~hankel': (k, nu) => hankel(k, nu ?? EX_ZERO),
  '~hankelAlt': (k, nu) => exMul(sign(k), hankel(k, nu ?? EX_ZERO)),
  '~hankelP': (k, nu) => (k % 2 === 1 ? EX_ZERO : exMul(sign(k / 2), hankel(k, nu ?? EX_ZERO))),
  '~hankelQ': (k, nu) =>
    k % 2 === 0 ? EX_ZERO : exMul(sign((k - 1) / 2), hankel(k, nu ?? EX_ZERO)),
};

function hankel(k: number, nu: Ex): Ex {
  let out: Ex = EX_ONE;
  const four = exMul(exRat(4), exPow(nu, EX_TWO));
  for (let j = 1; j <= k; j++) {
    out = exMul(out, exDiv(exSub(four, exRat((2 * j - 1) ** 2)), exRat(8 * j)));
  }
  return out;
}

function sign(k: number): Ex {
  return exRat(k % 2 === 0 ? 1 : -1);
}

/** Functions whose derivatives of every order exist at each real point. */
const ENTIRE = new Set([
  'sin',
  'cos',
  'erf',
  'erfi',
  'sinIntegral',
  'sinhIntegral',
  'atan',
  'asinh',
]);

/** The context of an expansion: the small symbol, its logarithm, and the wanted extent. */
export interface SeriesContext {
  /** The small variable, `w -> 0+`. */
  readonly w: string;
  /** The expression that stands for `log(w)`. */
  readonly logW: Ex;
  /** Expand to this much above the leading exponent of each part. */
  readonly extent: number;
  /** The sign of a coefficient, when it is not a plain constant. */
  readonly signOf: (c: Ex) => number | null;
}

/** The series of `e` for `w -> 0+`. */
export function exSeries(e: Ex, ctx: SeriesContext): ExSeries {
  const { w, extent: R } = ctx;
  if (!exHas(e, w)) return constant(e);
  switch (e.k) {
    case 'num':
      return constant(e);
    case 'sym':
      return { terms: [{ c: EX_ONE, p: EX_ONE, v: 1 }], err: Infinity };
    case 'add':
      return e.args.map((a) => exSeries(a, ctx)).reduce(seriesAdd);
    case 'mul':
      return e.args.map((a) => exSeries(a, ctx)).reduce((a, b) => seriesMul(a, b, R));
    case 'pow': {
      if (exHas(e.exp, w)) return exSeries(rawExp(exMul(e.exp, exLog(e.base))), ctx);
      return seriesPow(exSeries(e.base, ctx), e.exp, ctx);
    }
    case 'fn':
      return seriesCall(e.name, e.args, ctx);
  }
}

function rawExp(u: Ex): Ex {
  return { k: 'fn', name: 'exp', args: [u], key: `exp[${u.key}]` };
}

function seriesPow(s: ExSeries, exp: Ex, ctx: SeriesContext): ExSeries {
  if (s.terms.length === 0) {
    if (s.err === Infinity) {
      if (exSign(exp) === 1) return s;
      throw new ExUndefinedError('division by zero');
    }
    throw new SeriesError('no leading term');
  }
  const n = exInt(exp);
  if (n !== null && n > 0 && n <= 6 && s.err === Infinity && s.terms.length <= 6) {
    let out = s;
    for (let i = 1; i < n; i++) out = seriesMul(out, s, Infinity);
    return out;
  }
  const lead = s.terms[0];
  const rest = scale(
    { terms: s.terms.slice(1), err: s.err },
    exPow(lead.c, EX_NEG_ONE),
    exNeg(lead.p)
  );
  const head = term(exPow(lead.c, exp), exMul(lead.p, exp));
  const tail = compose((k) => binomial(exp, k), rest, ctx.extent);
  return scale(tail, head.c, head.p);
}

/** Split a series into its polar part, its constant coefficient and its vanishing part. */
function split(s: ExSeries): { polar: boolean; c0: Ex; d: ExSeries } {
  if (s.err <= GAP) throw new SeriesError('the constant term is not known');
  const c0 = s.terms.find((t) => Math.abs(t.v) < GAP)?.c ?? EX_ZERO;
  return {
    polar: valuation(s) < -GAP,
    c0,
    d: { terms: s.terms.filter((t) => t.v > GAP), err: s.err },
  };
}

function seriesLog(s: ExSeries, ctx: SeriesContext): ExSeries {
  if (s.terms.length === 0) throw new SeriesError('log of a series with no leading term');
  const lead = s.terms[0];
  const rest = scale(
    { terms: s.terms.slice(1), err: s.err },
    exPow(lead.c, EX_NEG_ONE),
    exNeg(lead.p)
  );
  const tail = compose(
    (k) => (k === 0 ? EX_ZERO : exMul(sign(k + 1), exRat(1, k))),
    rest,
    ctx.extent
  );
  const head = exAdd(exLog(lead.c), exMul(lead.p, ctx.logW));
  return seriesAdd(constant(head), tail);
}

function seriesExp(s: ExSeries, ctx: SeriesContext): ExSeries {
  const { polar, c0, d } = split(s);
  if (polar) throw new SeriesError('essential singularity');
  const tail = compose((k) => exPow(factorialEx(k), EX_NEG_ONE), d, ctx.extent);
  // exp(a*log(w) + b) = w^a * exp(b)
  if (ctx.logW.k === 'sym' && exHas(c0, ctx.logW.name)) {
    const a = exDiff(c0, ctx.logW.name);
    if (exHas(a, ctx.logW.name)) throw new SeriesError('exp of a nonlinear logarithm');
    const b = exSubst(c0, { [ctx.logW.name]: EX_ZERO });
    return scale(tail, exFn('exp', b), a);
  }
  // The same with a scale that is an expression, log(w) = -x
  const multiple = logMultiple(c0, ctx.logW);
  if (multiple === null) return scale(tail, exFn('exp', c0));
  return scale(tail, exFn('exp', exSub(c0, exMul(multiple, ctx.logW))), multiple);
}

/** The rational `a` for which `c - a*logW` loses the leading part of `logW`, or null. */
function logMultiple(c: Ex, logW: Ex): Ex | null {
  if (logW.k === 'num') return null;
  const lead = exTerms(logW)[0];
  for (const t of exTerms(c)) {
    const q = exDiv(t, lead);
    if (q.k === 'num' && q.n !== 0n) return q;
  }
  return null;
}

function seriesCall(name: string, args: readonly Ex[], ctx: SeriesContext): ExSeries {
  const u = args[args.length - 1];
  if (args.length > 2 || (args.length === 2 && exHas(args[0], ctx.w))) {
    throw new SeriesError(`no series rule for ${name}`);
  }
  if (name === 'exp') return seriesExp(exSeries(u, ctx), ctx);
  if (name === 'log') return seriesLog(exSeries(u, ctx), ctx);
  const again = (e: Ex): ExSeries => exSeries(e, ctx);
  const s = exSeries(u, ctx);
  if (name === 'abs' || name === 'sign') {
    if (s.terms.length === 0) {
      if (s.err === Infinity) return s;
      throw new SeriesError('abs of a series with no leading term');
    }
    const sg = ctx.signOf(s.terms[0].c);
    if (sg === null || sg === 0) throw new SeriesError('undecided sign');
    return name === 'sign' ? constant(exRat(sg)) : scale(s, exRat(sg));
  }
  const { polar, c0, d } = split(s);
  if (polar) throw new SeriesError(`${name} at infinity`);
  const atZero = exIsZero(c0);
  switch (name) {
    case 'expIntegralEi':
      if (atZero) return again(exAdd(EX_EULER_GAMMA, exLog(exFn('abs', u)), exFn('~ein', u)));
      break;
    case 'expIntegralE1':
      if (atZero) {
        return again(exNeg(exAdd(EX_EULER_GAMMA, exLog(u), exFn('~ein', exNeg(u)))));
      }
      break;
    case 'cosIntegral':
      if (atZero) return again(exAdd(EX_EULER_GAMMA, exLog(u), exFn('~cin', u)));
      break;
    case 'logIntegral':
      if (atZero || exEqual(c0, EX_ONE)) return again(exFn('expIntegralEi', exLog(u)));
      break;
    case 'gamma': {
      const n = exInt(c0);
      if (n !== null && n <= 0) {
        const factors = Array.from({ length: 1 - n }, (_, i) => exAdd(u, exRat(i)));
        return again(exDiv(exFn('gamma', exAdd(u, exRat(1 - n))), exMul(...factors)));
      }
      break;
    }
    case 'asin':
      if (exEqual(c0, EX_ONE)) return again(exSub(exMul(EX_HALF, EX_PI), exFn('acos', u)));
      if (exEqual(c0, EX_NEG_ONE)) return again(exNeg(exFn('asin', exNeg(u))));
      break;
    case 'acos':
      if (exEqual(c0, EX_ONE)) {
        const root = exSqrt(exMul(EX_HALF, exSub(EX_ONE, u)));
        return again(exMul(EX_TWO, exFn('asin', root)));
      }
      if (exEqual(c0, EX_NEG_ONE)) return again(exSub(EX_PI, exFn('acos', exNeg(u))));
      break;
    case 'acosh':
      if (exEqual(c0, EX_ONE)) {
        return again(exMul(EX_TWO, exFn('asinh', exSqrt(exMul(EX_HALF, exSub(u, EX_ONE))))));
      }
      break;
    case 'atanh':
      return again(exMul(EX_HALF, exSub(exLog(exAdd(EX_ONE, u)), exLog(exSub(EX_ONE, u)))));
    case 'tan':
      return again(exDiv(exFn('sin', u), exFn('cos', u)));
    case 'polylog':
      if (exIs(args[0], 2) && exEqual(c0, EX_ONE)) {
        // Li2(u) = pi^2/6 - log(u)*log(1 - u) - Li2(1 - u)
        const v = exSub(EX_ONE, u);
        return again(
          exSub(
            exSub(exMul(exRat(1, 6), exPow(EX_PI, EX_TWO)), exMul(exLog(u), exLog(v))),
            exFn('polylog', EX_TWO, v)
          )
        );
      }
      break;
  }
  if (atZero && Object.hasOwn(MACLAURIN, name)) {
    const first = args.length === 2 ? args[0] : undefined;
    return compose((k) => MACLAURIN[name](k, first), d, ctx.extent);
  }
  if (name.startsWith('~')) {
    // The argument is one coefficient: a slower scale, on which the function stays as it is.
    if (d.terms.length === 0 && d.err === Infinity) {
      return constant(exFn(name, ...args.slice(0, -1), c0));
    }
    throw new SeriesError(`${name} away from 0`);
  }
  return compose(taylorAt(name, args.slice(0, -1), c0), d, ctx.extent);
}

/** The Taylor coefficients of `name` at the point `c0` from the derivative rules. */
function taylorAt(name: string, first: readonly Ex[], c0: Ex): (k: number) => Ex {
  const z = '~z';
  const derivatives: Ex[] = [exFn(name, ...first, exSym(z))];
  return (k) => {
    while (derivatives.length <= k) {
      derivatives.push(exDiff(derivatives[derivatives.length - 1], z));
    }
    const at = exSubst(derivatives[k], { [z]: c0 });
    if (!ENTIRE.has(name)) {
      const v = exValue(at);
      if (v !== null && !Number.isFinite(v)) throw new SeriesError(`${name} is singular here`);
    }
    return exDiv(at, factorialEx(k));
  };
}
