/**
 * Exact limits of kernel expressions (#1619) with the algorithm of Gruntz (1996): find the most
 * rapidly varying subexpressions, write the expression as a power series in one of them, and
 * continue with the leading coefficient.
 *
 * A special function at infinity is first written with its asymptotic series, and `sin(u)` with
 * `u -> infinity` becomes `sin(θ)` with a free angle `θ`. So a limit whose value still depends on
 * `θ` does not exist, and the range over `θ` gives the upper and the lower limit.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exCompile,
  exExpand,
  exEqual,
  exIsZero,
  exMapOperands,
  exReplace,
  exSign,
  exSubst,
  exTransform,
  exValue,
} from './ex-calculus.js';
import { EX_EULER_GAMMA, SeriesError, exSeries, type SeriesContext } from './ex-series.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exCoeff,
  exDiv,
  exExp,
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
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  exWalk,
  exWithRawPowers,
  type Ex,
} from './ex.js';

/** The symbol for positive infinity in the result of a limit. */
export const EX_INFINITY = /* @__PURE__ */ exSym('Infinity');
/** Negative infinity. */
export const EX_NEG_INFINITY = /* @__PURE__ */ exNeg(EX_INFINITY);

/** 1 for `Infinity`, -1 for `-Infinity`, 0 for any other expression. */
export function exInfinitySign(e: Ex): -1 | 0 | 1 {
  if (e.key === EX_INFINITY.key) return 1;
  const [c, rest] = exCoeff(e);
  return rest.key === EX_INFINITY.key ? (c.n > 0n ? 1 : -1) : 0;
}

/** The limit engine cannot decide the limit. */
export class LimitUnknownError extends Error {}

const signed = (s: number): Ex => (s > 0 ? EX_INFINITY : EX_NEG_INFINITY);

/** An oscillation with an amplitude that grows without bound: the limit points include ±Infinity. */
export class UnboundedOscillation extends LimitUnknownError {}

/** One oscillating phase: `w -> infinity` stands for the free angle `symbol`. */
interface Phase {
  readonly w: Ex;
  readonly symbol: string;
}

/** The state of one limit computation. */
class LimitRun {
  readonly phases: Phase[] = [];
  private readonly memo = new Map<string, Ex>();
  private depth = 0;
  private steps = 0;

  constructor(private readonly x: string) {}

  /** The limit of `e` for `x -> +Infinity`: an expression, or `±Infinity`. */
  limit(e: Ex, top = false): Ex {
    if (!exHas(e, this.x)) return e;
    const known = this.memo.get(e.key);
    if (known) return known;
    if (++this.steps > 2000 || this.depth > 24) throw new LimitUnknownError('too many steps');
    this.depth++;
    try {
      const out = this.compute(e, top);
      this.memo.set(e.key, out);
      return out;
    } finally {
      this.depth--;
    }
  }

  private compute(e: Ex, top: boolean): Ex {
    if (e.k === 'sym') return EX_INFINITY;
    if (e.k === 'add') {
      // A polynomial sum needs no series: the common quick case.
      const parts = e.args.filter((a) => a.k !== 'num');
      if (parts.length === 1) {
        const L = this.limit(parts[0], top);
        return exInfinitySign(L) !== 0 ? L : exAdd(L, e.args[0]);
      }
    }
    if (e.k === 'mul' && e.args[0].k === 'num') {
      const [c, rest] = exCoeff(e);
      const L = this.limit(rest, top);
      const s = exInfinitySign(L);
      return s !== 0 ? signed(s * (c.n > 0n ? 1 : -1)) : exMul(c, L);
    }
    const f = this.prepare(e);
    if (!exHas(f, this.x)) return f;
    if (f.k === 'sym') return EX_INFINITY;
    const lead = this.leadingTerm(f);
    if (lead.v > 1e-9) return EX_ZERO;
    if (lead.v < -1e-9) {
      if (top && this.changesSign(lead.c)) throw new UnboundedOscillation('unbounded oscillation');
      return signed(this.signAtInfinity(lead.c));
    }
    if (lead.c.key === f.key) throw new LimitUnknownError(`no progress on ${f.key}`);
    return this.limit(lead.c, top);
  }

  /** True when a factor of `e` depends on the free angles only and takes both signs. */
  private changesSign(e: Ex): boolean {
    return exFactors(e).some((g) => {
      const angles = exSymbols(g);
      if (angles.length === 0 || angles.some((s) => !s.startsWith('~t'))) return false;
      const signs = this.angleSigns(g, angles);
      return signs.has(1) && signs.has(-1);
    });
  }

  /**
   * The leading term of `e` for `x -> +Infinity` as an expression in `x`: `e` over the result
   * goes to 1.
   */
  leadingExpression(e: Ex): Ex {
    if (!exHas(e, this.x) || e.k === 'sym') return e;
    const f = this.prepare(e);
    if (!exHas(f, this.x) || f.k === 'sym') return f;
    const lead = this.leadingTerm(f);
    const down = (g: Ex): Ex => {
      let h = g;
      for (let i = 0; i < lead.shifts; i++) h = exSubst(h, { [this.x]: exLog(exSym(this.x)) });
      return h;
    };
    if (Math.abs(lead.v) < 1e-9) {
      if (lead.c.key === f.key) return f;
      return down(this.leadingExpression(lead.c));
    }
    const scale = exExp(this.settledExponent(exMul(rationalOf(lead.v), lead.logW)));
    return down(exMul(this.leadingExpression(lead.c), scale));
  }

  /** `e` without the terms that go to 0: `exp` of both has the same leading behaviour. */
  private settledExponent(e: Ex): Ex {
    let rest = e;
    const kept: Ex[] = [];
    for (let i = 0; i < 12; i++) {
      const L = this.limit(rest);
      if (exInfinitySign(L) === 0) return exAdd(...kept, L);
      const t = this.leadingExpression(rest);
      if (t.key === rest.key) return e;
      kept.push(t);
      rest = exSub(rest, t);
    }
    return e;
  }

  /** The sign of `e` for large `x`. */
  signAtInfinity(e: Ex): 1 | -1 {
    if (!exHas(e, this.x)) {
      const s = exSign(e) ?? this.signOverAngles(e);
      if (s === 1 || s === -1) return s;
      throw new LimitUnknownError(`undecided sign of ${e.key}`);
    }
    if (e.k === 'sym' || (e.k === 'fn' && e.name === 'exp')) return 1;
    if (e.k === 'mul') {
      return e.args.reduce<1 | -1>((s, a) => (s * this.signAtInfinity(a)) as 1 | -1, 1);
    }
    if (e.k === 'pow') {
      const n = exInt(e.exp);
      if (n !== null && n % 2 === 0) return 1;
      if (this.signAtInfinity(e.base) > 0) return 1;
      if (n !== null) return -1;
      throw new LimitUnknownError('a root of a negative value');
    }
    const f = this.prepare(e);
    if (f.k === 'fn' && f.name === 'log') {
      const L = this.limit(f.args[0]);
      const s = exInfinitySign(L);
      if (s > 0) return 1;
      if (exIsZero(L)) return -1;
      if (!exEqual(L, EX_ONE)) return this.signAtInfinity(exLog(L));
      return this.signAtInfinity(exSub(f.args[0], EX_ONE));
    }
    return this.signAtInfinity(this.leadingTerm(f).c);
  }

  /** The sign of a function of the free angles when it is the same for every angle. */
  private signOverAngles(e: Ex): number | null {
    const angles = exSymbols(e);
    if (angles.length === 0 || angles.some((s) => !s.startsWith('~t'))) return null;
    const signs = this.angleSigns(e, angles);
    return signs.size === 1 ? [...signs][0] : null;
  }

  private angleSigns(e: Ex, angles: readonly string[]): Set<number> {
    const fn = exCompile(e, angles);
    const signs = new Set<number>();
    for (let i = 0; i < 720; i++) {
      signs.add(Math.sign(fn(angles.map((_, m) => 0.0349 * i * (1 + 1.7 * m)))));
    }
    return signs;
  }

  // -------------------------------------------------------------------------
  // Preparation: write everything with exp, log, powers and regular functions
  // -------------------------------------------------------------------------

  /** `e` with hyperbolic functions, variable exponents and functions at infinity rewritten. */
  prepare(e: Ex): Ex {
    if (!exHas(e, this.x) || e.k === 'num' || e.k === 'sym') return e;
    const f = exMapOperands(e, (c) => this.prepare(c));
    if (f.k === 'pow' && exHas(f.exp, this.x)) {
      if (f.base.k === 'num' && f.base.n <= 0n) throw new LimitUnknownError('power of a negative');
      return exExp(exMul(f.exp, exLog(f.base)));
    }
    if (f.k !== 'fn') return this.checkedDivision(f);
    const u = f.args[f.args.length - 1];
    if (!exHas(u, this.x) && f.args.length === 1) return f;
    const next = this.rewriteCall(f.name, u, f.args[0]);
    return next ?? f;
  }

  /** A quotient or a logarithm whose operand oscillates through 0 has no uniform limit. */
  private checkedDivision(f: Ex): Ex {
    if (f.k === 'pow' && exSign(f.exp) !== 1) this.requireNoZero(f.base);
    return f;
  }

  private requireNoZero(base: Ex): void {
    const angles = this.phases.map((p) => p.symbol).filter((s) => exHas(base, s));
    if (angles.length === 0) return;
    const vars = [this.x, ...angles];
    const fn = exCompile(base, vars);
    for (const at of [60, 1e3, 1e5]) {
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < 180; i++) {
        const v = fn([at, ...angles.map((_, m) => 0.0349 * i * (m + 1))]);
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
      if (!(low > 0 || high < 0)) {
        throw new LimitUnknownError('a divisor oscillates through 0');
      }
    }
  }

  private rewriteCall(name: string, u: Ex, first: Ex): Ex | null {
    switch (name) {
      case 'sinh':
        return exMul(EX_HALF, exSub(exExp(u), exExp(exNeg(u))));
      case 'cosh':
        return exMul(EX_HALF, exAdd(exExp(u), exExp(exNeg(u))));
      case 'tanh': {
        const q = exExp(exMul(exRat(-2), u));
        return exDiv(exSub(EX_ONE, q), exAdd(EX_ONE, q));
      }
      case 'logIntegral':
        return this.prepare(exFn('expIntegralEi', exLog(u)));
      case 'log':
        this.requireNoZero(u);
        return null;
      case 'exp':
      case 'abs':
      case 'sign':
      case 'cbrt':
        return name === 'cbrt' ? exMul(exFn('sign', u), exPow(exFn('abs', u), exRat(1, 3))) : null;
      case 'harmonic':
        return this.prepare(exAdd(exFn('digamma', exAdd(u, EX_ONE)), EX_EULER_GAMMA));
      case 'factorial':
        return this.prepare(exMul(u, exFn('gamma', u)));
      case 'binomial':
      case 'combinations': {
        const g = (v: Ex): Ex => exFn('gamma', exAdd(v, EX_ONE));
        return this.prepare(exDiv(g(first), exMul(g(u), g(exSub(first, u)))));
      }
      case 'floor':
      case 'ceil':
      case 'round':
        throw new LimitUnknownError(`no limit rule for ${name}`);
    }
    let L: Ex;
    try {
      L = this.limit(u);
    } catch (e) {
      if (e instanceof ExUndefinedError) throw new LimitUnknownError(e.message);
      throw e;
    }
    const s = exInfinitySign(L);
    if (s === 0) {
      if (name === 'lgamma' || name === 'loggamma') return this.prepare(exLog(exFn('gamma', u)));
      return null;
    }
    const next = this.atInfinity(name, u, s, first);
    if (next === null) throw new LimitUnknownError(`no rule for ${name} at infinity`);
    return next;
  }

  /** `name(u)` for `u -> s*Infinity`, written with exp, log and a series in `1/u`. */
  private atInfinity(name: string, u: Ex, s: 1 | -1 | 0, first: Ex): Ex | null {
    const t = exPow(u, EX_NEG_ONE);
    const sg = exRat(s);
    const v = exMul(sg, u);
    const tv = exMul(sg, t);
    const square = exPow(u, EX_TWO);
    const half = exMul(EX_HALF, EX_PI);
    switch (name) {
      case 'sin':
      case 'cos':
        return this.oscillation(name, u);
      case 'tan':
        throw new LimitUnknownError('tan oscillates through its poles');
      case 'atan':
        return exSub(exMul(sg, half), exFn('atan', t));
      case 'asinh':
        return exMul(sg, exLog(exAdd(v, exSqrt(exAdd(square, EX_ONE)))));
      case 'acosh':
        return exLog(exAdd(u, exSqrt(exSub(square, EX_ONE))));
      case 'erf':
        return exMul(sg, exSub(EX_ONE, exMul(exExp(exNeg(square)), exFn('~erfcx', tv))));
      case 'erfi':
        return exMul(sg, exExp(square), exFn('~erfix', tv));
      case 'expIntegralEi':
        return exMul(exExp(u), exFn('~eix', t));
      case 'expIntegralE1':
        return s > 0 ? exNeg(exMul(exExp(exNeg(u)), exFn('~eix', exNeg(t)))) : null;
      case 'sinhIntegral':
        return exMul(
          sg,
          EX_HALF,
          exSub(
            this.prepare(exFn('expIntegralEi', v)),
            this.prepare(exFn('expIntegralEi', exNeg(v)))
          )
        );
      case 'coshIntegral':
        return s > 0
          ? exMul(
              EX_HALF,
              exAdd(
                this.prepare(exFn('expIntegralEi', u)),
                this.prepare(exFn('expIntegralEi', exNeg(u)))
              )
            )
          : null;
      case 'sinIntegral':
      case 'cosIntegral': {
        if (name === 'cosIntegral' && s < 0) return null;
        const f = exFn('~sif', tv);
        const g = exFn('~sig', tv);
        const sin = this.oscillation('sin', v);
        const cos = this.oscillation('cos', v);
        return name === 'cosIntegral'
          ? exSub(exMul(f, sin), exMul(g, cos))
          : exMul(sg, exSub(half, exAdd(exMul(f, cos), exMul(g, sin))));
      }
      case 'fresnelC':
      case 'fresnelS': {
        const f = exFn('~frf', tv);
        const g = exFn('~frg', tv);
        const phase = exMul(half, square);
        const sin = this.oscillation('sin', phase);
        const cos = this.oscillation('cos', phase);
        const inner =
          name === 'fresnelC'
            ? exSub(exMul(f, sin), exMul(g, cos))
            : exNeg(exAdd(exMul(f, cos), exMul(g, sin)));
        return exMul(sg, exAdd(EX_HALF, inner));
      }
      case 'gamma':
        return s > 0 ? exExp(this.logGamma(u)) : null;
      case 'lgamma':
      case 'loggamma':
        return s > 0 ? this.logGamma(u) : null;
      case 'digamma':
        return s > 0 ? exSub(exSub(exLog(u), exMul(EX_HALF, t)), exFn('~digamma', t)) : null;
      case 'zeta':
        return s > 0 ? EX_ONE : null;
      case 'polylog':
        if (!exIs(first, 2) || s > 0) return null;
        // Li2(u) = -pi^2/6 - log(-u)^2/2 - Li2(1/u)
        return exSub(
          exSub(
            exMul(exRat(-1, 6), exPow(EX_PI, EX_TWO)),
            exMul(EX_HALF, exPow(exLog(exNeg(u)), EX_TWO))
          ),
          exFn('polylog', EX_TWO, t)
        );
      case 'besselJ':
      case 'besselY': {
        if (s < 0) return null;
        const chi = exSub(u, exMul(EX_HALF, EX_PI, exAdd(first, EX_HALF)));
        const sin = this.oscillation('sin', chi);
        const cos = this.oscillation('cos', chi);
        const P = exFn('~hankelP', first, t);
        const Q = exFn('~hankelQ', first, t);
        const amplitude = exSqrt(exDiv(EX_TWO, exMul(EX_PI, u)));
        return exMul(
          amplitude,
          name === 'besselJ'
            ? exSub(exMul(P, cos), exMul(Q, sin))
            : exAdd(exMul(P, sin), exMul(Q, cos))
        );
      }
      case 'besselI':
        return s > 0
          ? exMul(
              exExp(u),
              exPow(exMul(EX_TWO, EX_PI, u), exRat(-1, 2)),
              exFn('~hankelAlt', first, t)
            )
          : null;
      case 'besselK':
        return s > 0
          ? exMul(
              exExp(exNeg(u)),
              exSqrt(exDiv(EX_PI, exMul(EX_TWO, u))),
              exFn('~hankel', first, t)
            )
          : null;
      default:
        return null;
    }
  }

  /** The Stirling series of `log(gamma(u))`. */
  private logGamma(u: Ex): Ex {
    return exAdd(
      exMul(exSub(u, EX_HALF), exLog(u)),
      exNeg(u),
      exMul(EX_HALF, exLog(exMul(EX_TWO, EX_PI))),
      exFn('~stirling', exPow(u, EX_NEG_ONE))
    );
  }

  /** `sin(u)` or `cos(u)` for `u -> ±Infinity`, with a free angle in place of `u`. */
  private oscillation(name: 'sin' | 'cos', u: Ex): Ex {
    return exFn(name, this.phaseOf(u));
  }

  private phaseOf(u: Ex): Ex {
    for (const { w, symbol } of this.phases) {
      const ratio = this.limit(exCancel(exDiv(u, w)));
      if (ratio.k !== 'num' || ratio.n === 0n) continue;
      const offset = exSub(u, exMul(ratio, w));
      const L = this.limit(offset);
      if (exInfinitySign(L) !== 0) continue;
      return exAdd(exMul(ratio, exSym(symbol)), offset);
    }
    const symbol = `~t${this.phases.length}`;
    this.phases.push({ w: u, symbol });
    return exSym(symbol);
  }

  // -------------------------------------------------------------------------
  // Most rapidly varying subexpressions
  // -------------------------------------------------------------------------

  private mrv(e: Ex): Ex[] {
    if (!exHas(e, this.x)) return [];
    switch (e.k) {
      case 'num':
        return [];
      case 'sym':
        return [e];
      case 'add':
      case 'mul':
        return e.args.map((a) => this.mrv(a)).reduce((a, b) => this.faster(a, b), []);
      case 'pow':
        return this.mrv(e.base);
      case 'fn': {
        const inner = e.args.map((a) => this.mrv(a)).reduce((a, b) => this.faster(a, b), []);
        if (e.name !== 'exp') return inner;
        return exInfinitySign(this.limit(e.args[0])) !== 0 ? this.faster([e], inner) : inner;
      }
    }
  }

  private faster(a: Ex[], b: Ex[]): Ex[] {
    if (a.length === 0) return b;
    if (b.length === 0) return a;
    const union = (): Ex[] => {
      const keys = new Set(a.map((e) => e.key));
      return [...a, ...b.filter((e) => !keys.has(e.key))];
    };
    if (a.some((e) => b.some((f) => f.key === e.key))) return union();
    const logOf = (e: Ex): Ex => (e.k === 'fn' ? e.args[0] : exLog(e));
    const c = this.limit(exDiv(logOf(a[0]), logOf(b[0])));
    if (exInfinitySign(c) !== 0) return a;
    return exIsZero(c) ? b : union();
  }

  /** The leading term `c * w^v` of `e`, with `w -> 0+` the most rapidly varying scale. */
  leadingTerm(e: Ex): { c: Ex; v: number; logW: Ex; shifts: number } {
    // Each member of the class stands as a symbol while x moves up to exp(x): the member 1/x
    // would otherwise merge into exp(-x), which is no longer a member by its text.
    const members = this.mrv(e);
    if (members.length === 0) return { c: e, v: 0, logW: EX_ZERO, shifts: 0 };
    members.sort((a, b) => exSize(a) - exSize(b));
    const names = new Map(members.map((o, i) => [o.key, exSym(`~m${i}`) as Ex]));
    let f = exReplace(e, names);
    let omega = members;
    let shifts = 0;
    for (let i = 0; omega.some((o) => o.k === 'sym'); i++) {
      if (i > 6) throw new LimitUnknownError('the scale does not settle');
      const up = { [this.x]: exExp(exSym(this.x)) };
      f = exSubst(f, up);
      omega = omega.map((o) => exSubst(o, up));
      shifts++;
    }
    const w = '~w';
    const g = omega[0];
    if (g.k !== 'fn') throw new LimitUnknownError('no scale');
    const gArg = g.args[0];
    const up = exInfinitySign(this.limit(gArg)) > 0;
    const table = new Map<string, Ex>();
    // exp(-x) is not a member by its text when exp(x) is one
    const settle = (e: Ex): Ex =>
      exTransform(e, (n) => {
        if (n.k !== 'fn' || n.name !== 'exp') return n;
        const q = exDiv(n.args[0], gArg);
        return q.k === 'num' ? exPow(exSym(w), up ? exNeg(q) : q) : n;
      });
    const values: Record<string, Ex> = {};
    omega.forEach((o, i) => {
      if (o.k !== 'fn') throw new LimitUnknownError('no scale');
      const c = this.limit(exCancel(exDiv(o.args[0], gArg)));
      if (exInfinitySign(c) !== 0 || exIsZero(c)) throw new LimitUnknownError('unequal scales');
      const rest = settle(exReplace(exExp(exExpand(exSub(o.args[0], exMul(c, gArg)))), table));
      const value = exMul(rest, exPow(exSym(w), up ? exNeg(c) : c));
      table.set(o.key, value);
      values[`~m${i}`] = value;
    });
    const rewritten = exSubst(f, values);
    const logW = up ? exNeg(gArg) : gArg;
    if (!exHas(rewritten, w)) return { c: rewritten, v: 0, logW, shifts };
    for (const extent of [1, 2, 4, 8, 16, 26]) {
      const ctx: SeriesContext = {
        w,
        logW,
        extent,
        signOf: (c) => this.signAtInfinity(c),
      };
      let s;
      try {
        s = exSeries(rewritten, ctx);
      } catch (err) {
        if (err instanceof SeriesError && /leading term|constant term/.test(err.message)) continue;
        throw err;
      }
      if (s.terms.length > 0) return { c: s.terms[0].c, v: s.terms[0].v, logW, shifts };
      if (s.err === Infinity) return { c: EX_ZERO, v: 1, logW, shifts };
    }
    throw new LimitUnknownError('no leading term');
  }
}

/** The behaviour of an expression at one side of a point. */
export interface LimitForm {
  /** The limit; it can hold the angle symbols of {@link angles}. */
  readonly value: Ex;
  /** The free angles on which the value depends. */
  readonly angles: readonly string[];
}

/** `x -> to` from one side, as `x = f(X)` with `X -> +Infinity`. */
function approach(x: string, to: Ex, side: 1 | -1): Ex {
  const X = exSym(x);
  const s = exInfinitySign(to);
  if (s !== 0) return s > 0 ? X : exNeg(X);
  return exAdd(to, exMul(exRat(side), exPow(X, EX_NEG_ONE)));
}

/** Functions with a jump, where substitution of the point is not a limit. */
const JUMPS = new Set(['sign', 'floor', 'ceil', 'round', 'heaviside', 'atan2']);

/** The value of `e` at `x = to` when every part of `e` is continuous there, else null. */
export function exContinuousValue(e: Ex, x: string, to: Ex): Ex | null {
  if (exInfinitySign(to) !== 0) return null;
  let jump = false;
  exWalk(e, (n) => {
    if (n.k === 'fn' && JUMPS.has(n.name)) jump = true;
  });
  if (jump) return null;
  let at: Ex;
  try {
    at = exSubst(e, { [x]: to });
    if (exSymbols(at).length > 0) return exHas(at, 'Infinity') ? null : symbolicValue(e, x, to, at);
  } catch (err) {
    if (err instanceof ExUndefinedError) return null;
    throw err;
  }
  const v = exValue(at);
  return v !== null && Number.isFinite(v) && regularParts(e, x, to) ? at : null;
}

/** A substituted value with parameters is accepted when no divisor or logarithm vanishes. */
function symbolicValue(e: Ex, x: string, to: Ex, at: Ex): Ex | null {
  return regularParts(e, x, to) ? at : null;
}

function regularParts(e: Ex, x: string, to: Ex): boolean {
  let ok = true;
  exWalk(e, (n) => {
    if (!ok) return;
    let inner: Ex | null = null;
    if (n.k === 'pow' && exSign(n.exp) !== 1) inner = n.base;
    else if (n.k === 'fn' && SINGULAR_AT_ZERO.has(n.name)) inner = n.args[n.args.length - 1];
    if (inner === null || !exHas(inner, x)) return;
    try {
      const v = exSubst(inner, { [x]: to });
      if (exIsZero(v)) ok = false;
      const num = exValue(v);
      if (num !== null && Math.abs(num) < 1e-13) ok = false;
    } catch {
      ok = false;
    }
  });
  return ok;
}

const SINGULAR_AT_ZERO = new Set([
  'log',
  'expIntegralEi',
  'expIntegralE1',
  'cosIntegral',
  'coshIntegral',
  'logIntegral',
  'gamma',
  'digamma',
  'besselY',
  'besselK',
]);

/**
 * The limit of `e` for `x -> to` from the side `side` (1 from above, -1 from below; the side has
 * no effect at infinity), with free angles for oscillating parts.
 *
 * @throws LimitUnknownError when the engine has no rule or cannot decide a sign
 */
export function exLimitForm(e: Ex, x: string, to: Ex, side: 1 | -1): LimitForm {
  if (!exHas(e, x)) return { value: e, angles: [] };
  const run = new LimitRun(x);
  let value: Ex;
  try {
    value = exWithRawPowers(() => {
      const f = exSubst(e, { [x]: approach(x, to, side) });
      return run.limit(exInfinitySign(to) === 0 ? exCancel(f) : f, true);
    });
    // Rebuild outside the raw mode, so that the powers of the result are canonical again.
    value = exTransform(value, (n) => n);
  } catch (err) {
    if (
      err instanceof SeriesError ||
      err instanceof ExUndefinedError ||
      err instanceof RangeError
    ) {
      throw new LimitUnknownError(err.message);
    }
    throw err;
  }
  const angles = run.phases.map((p) => p.symbol).filter((s) => exHas(value, s));
  return { value, angles };
}

/**
 * The one-sided limit of `e` for `x -> to`, `null` when it does not exist because `e` oscillates.
 *
 * @throws LimitUnknownError when the engine cannot decide
 */
export function exLimitSide(e: Ex, x: string, to: Ex, side: 1 | -1): Ex | null {
  const direct = exContinuousValue(e, x, to);
  if (direct !== null) return direct;
  try {
    const { value, angles } = exLimitForm(e, x, to, side);
    return angles.length === 0 ? value : null;
  } catch (err) {
    if (err instanceof UnboundedOscillation) return null;
    throw err;
  }
}

/**
 * The first `count` terms of the asymptotic expansion of `e` for `x -> to` from `side`, largest
 * first. Fewer terms come back when the expansion ends.
 *
 * @throws LimitUnknownError when the engine has no rule
 */
export function exExpansion(e: Ex, x: string, to: Ex, side: 1 | -1, count: number): Ex[] {
  const out: Ex[] = [];
  const X = exSym(x);
  const s = exInfinitySign(to);
  const back = s > 0 ? X : s < 0 ? exNeg(X) : exPow(exMul(exRat(side), exSub(X, to)), EX_NEG_ONE);
  const run = new LimitRun(x);
  try {
    let rest = exWithRawPowers(() => exSubst(e, { [x]: approach(x, to, side) }));
    for (let i = 0; i < count && !exIsZero(rest); i++) {
      const lead = exWithRawPowers(() => run.leadingExpression(rest));
      if (exIsZero(lead)) break;
      const phases = Object.fromEntries(run.phases.map((p) => [p.symbol, p.w]));
      const term = exTransform(exSubst(lead, phases), (n) => n);
      out.push(exCancel(exSubst(term, { [x]: back })));
      rest = exWithRawPowers(() => exSub(rest, lead));
    }
    return out;
  } catch (err) {
    if (
      err instanceof SeriesError ||
      err instanceof ExUndefinedError ||
      err instanceof RangeError
    ) {
      throw new LimitUnknownError(err.message);
    }
    throw err;
  }
}

/** The rational that a series exponent stands for. */
function rationalOf(v: number): Ex {
  for (let d = 1; d <= 720; d++) {
    const n = Math.round(v * d);
    if (Math.abs(v - n / d) < 1e-10) return exRat(n, d);
  }
  throw new LimitUnknownError(`the exponent ${v} is not rational`);
}

/** The two-sided limit of `e` for `x -> to`, or `null` when it does not exist. */
export function exLimit(e: Ex, x: string, to: Ex): Ex | null {
  const above = exLimitSide(e, x, to, 1);
  if (exInfinitySign(to) !== 0 || above === null) return above;
  const below = exLimitSide(e, x, to, -1);
  if (below === null) return null;
  const same =
    exInfinitySign(above) !== 0 || exInfinitySign(below) !== 0
      ? exInfinitySign(above) === exInfinitySign(below)
      : exEqual(above, below);
  return same ? above : null;
}
