/**
 * Exact limits of exp-log expressions by Gruntz's algorithm.
 *
 * The variable tends to infinity through the positive symbol `z`. Each step finds the set of the
 * most rapidly varying subexpressions, writes the expression as a power series in one of them
 * (`w`, which tends to 0), and continues with the leading coefficient. The method decides every
 * limit of an expression that is built from `+ - * / ^`, `exp`, `log` and functions with a power
 * series at the point that their argument tends to. `gamma` and `erf` at infinity use their
 * asymptotic series.
 *
 * Reference: D. Gruntz, "On Computing Limits in a Symbolic Manipulation System", ETH Zurich,
 * 1996.
 *
 * @packageDocumentation
 */

import {
  SX_HALF,
  SX_I,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_TWO,
  SX_ZERO,
  type Sx,
  SxDomainError,
  sxAdd,
  sxCall,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from './sx.js';
import { sxConstantSign, sxIsZero } from './sx-text.js';
import { sxSimplify } from './sx-rational.js';
import { NoSeriesError, leadingTermAt } from './puiseux.js';

/** The value of a limit: a finite exact value, or an infinity with a sign. */
export type LimitValue =
  | { readonly kind: 'finite'; readonly value: Sx }
  | { readonly kind: 'infinite'; readonly sign: 1 | -1 };

/** The limit does not exist because the expression oscillates. */
export class OscillationError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'OscillationError';
  }
}

/** The algorithm cannot decide the limit. */
export class UndecidedLimitError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'UndecidedLimitError';
  }
}

const Z = 'z_inf_';
const W = 'w_small_';
/** The symbol that tends to infinity. */
export const LIMIT_SYMBOL = /* @__PURE__ */ sxSym(Z, true);
const W_SYMBOL = /* @__PURE__ */ sxSym(W, true);

const finite = (value: Sx): LimitValue => ({ kind: 'finite', value });
const infinite = (sign: 1 | -1): LimitValue => ({ kind: 'infinite', sign });

/** Counts the nested calls of one limit, so that a hard input ends with an error. */
interface Budget {
  steps: number;
}

function spend(budget: Budget): void {
  budget.steps -= 1;
  if (budget.steps < 0) throw new UndecidedLimitError('the limit needs too many steps');
}

/** Write hyperbolic functions and powers with a moving exponent with `exp`. */
function tractable(e: Sx, budget: Budget): Sx {
  if (!sxHas(e, Z)) return e;
  const mapped = sxMapChildren(e, (c) => tractable(c, budget));
  if (mapped.kind === 'pow' && sxHas(mapped.exp, Z)) {
    return sxCall('exp', sxMul(mapped.exp, sxCall('log', mapped.base)));
  }
  if (mapped.kind !== 'call') return mapped;
  const u = mapped.args[0];
  const up = (): Sx => sxCall('exp', u);
  const down = (): Sx => sxCall('exp', sxNeg(u));
  switch (mapped.fn) {
    case 'sinh':
      return sxMul(SX_HALF, sxSub(up(), down()));
    case 'cosh':
      return sxMul(SX_HALF, sxAdd(up(), down()));
    case 'tanh':
      return sxDiv(sxSub(up(), down()), sxAdd(up(), down()));
    case 'coth':
      return sxDiv(sxAdd(up(), down()), sxSub(up(), down()));
    case 'sech':
      return sxDiv(SX_TWO, sxAdd(up(), down()));
    case 'csch':
      return sxDiv(SX_TWO, sxSub(up(), down()));
    case 'factorial':
      return asymptotic(sxCall('gamma', sxAdd(u, SX_ONE)), budget);
    case 'combinations': {
      const [n, k] = mapped.args;
      const f = (x: Sx): Sx => tractable(sxCall('gamma', sxAdd(x, SX_ONE)), budget);
      return sxDiv(f(n), sxMul(f(k), f(sxSub(n, k))));
    }
    default:
      return asymptotic(mapped, budget);
  }
}

/** Stirling coefficients of `gamma(z)*exp(z)*z^(1/2 - z)/sqrt(2*pi)` in powers of `1/z`. */
const STIRLING: ReadonlyArray<readonly [bigint, bigint]> = [
  [1n, 1n],
  [1n, 12n],
  [1n, 288n],
  [-139n, 51840n],
  [-571n, 2488320n],
  [163879n, 209018880n],
  [5246819n, 75246796800n],
];

/** Replace gamma, erf and similar calls whose argument grows by their asymptotic series. */
function asymptotic(e: Sx, budget: Budget): Sx {
  if (e.kind !== 'call' || e.args.length !== 1) return e;
  if (!['gamma', 'lgamma', 'digamma', 'erf', 'erfc', 'lambertW'].includes(e.fn)) return e;
  const u = e.args[0];
  let to: LimitValue;
  try {
    to = limitAtInfinity(u, budget);
  } catch (error) {
    if (error instanceof RangeError) return e;
    throw error;
  }
  if (to.kind === 'finite') return e;
  const inverse = sxPow(u, SX_NEG_ONE);
  if (e.fn === 'erf' || e.fn === 'erfc') {
    const v = to.sign > 0 ? u : sxNeg(u);
    // erfc(v) = exp(-v^2)/(v*sqrt(pi))*(1 - 1/(2v^2) + 3/(4v^4) - ...)
    const terms: Sx[] = [];
    let c: Sx = SX_ONE;
    for (let k = 0; k < 6; k++) {
      terms.push(sxMul(c, sxPow(v, sxNum(-2 * k))));
      c = sxMul(c, sxNum(-(2 * k + 1), 2));
    }
    const small = sxMul(
      sxCall('exp', sxNeg(sxPow(v, SX_TWO))),
      sxPow(SX_PI, sxNum(-1, 2)),
      sxPow(v, SX_NEG_ONE),
      sxAdd(...terms)
    );
    if (e.fn === 'erf') return sxMul(sxNum(to.sign), sxSub(SX_ONE, small));
    return to.sign > 0 ? small : sxSub(SX_TWO, small);
  }
  if (to.sign < 0) throw new OscillationError(`${e.fn} has no limit at negative infinity`);
  const log = sxCall('log', u);
  if (e.fn === 'digamma') {
    const at = (k: number): Sx => sxPow(u, sxNum(-k));
    return sxAdd(
      log,
      sxMul(sxNum(-1, 2), inverse),
      sxMul(sxNum(-1, 12), at(2)),
      sxMul(sxNum(1, 120), at(4)),
      sxMul(sxNum(-1, 252), at(6)),
      sxMul(sxNum(1, 240), at(8))
    );
  }
  if (e.fn === 'lambertW') {
    // W(u) = L1 - L2 + L2/L1 + L2*(L2 - 2)/(2*L1^2) + ..., L1 = log(u), L2 = log(log(u)).
    const l2 = sxCall('log', log);
    return sxAdd(
      log,
      sxNeg(l2),
      sxDiv(l2, log),
      sxDiv(sxMul(l2, sxSub(l2, SX_TWO)), sxMul(SX_TWO, sxPow(log, SX_TWO)))
    );
  }
  const main = sxSub(sxMul(sxSub(u, SX_HALF), log), u);
  if (e.fn === 'lgamma') {
    return sxAdd(
      main,
      sxMul(SX_HALF, sxCall('log', sxMul(SX_TWO, SX_PI))),
      sxMul(sxNum(1, 12), inverse),
      sxMul(sxNum(-1, 360), sxPow(u, sxNum(-3))),
      sxMul(sxNum(1, 1260), sxPow(u, sxNum(-5)))
    );
  }
  const series = STIRLING.map(([n, d], k) => sxMul(sxNum(n, d), sxPow(u, sxNum(-k))));
  return sxMul(sxPow(sxMul(SX_TWO, SX_PI), SX_HALF), sxCall('exp', main), sxAdd(...series));
}

/** The most rapidly varying subexpressions of `e`, as a map from key to expression. */
type FastSet = Map<string, Sx>;

const union = (a: FastSet, b: FastSet): FastSet => new Map([...a, ...b]);

/** The larger of two sets by growth; their union when both grow alike. */
function fasterSet(a: FastSet, b: FastSet, budget: Budget): FastSet {
  if (a.size === 0) return b;
  if (b.size === 0) return a;
  for (const key of a.keys()) if (b.has(key)) return union(a, b);
  const order = compareGrowth(firstOf(a), firstOf(b), budget);
  return order > 0 ? a : order < 0 ? b : union(a, b);
}

function firstOf(s: FastSet): Sx {
  for (const e of s.values()) return e;
  throw new UndecidedLimitError('an empty set has no element');
}

/** 1 when `a` varies faster than `b`, -1 when slower, 0 for the same class. */
function compareGrowth(a: Sx, b: Sx, budget: Budget): -1 | 0 | 1 {
  const c = limitAtInfinity(sxDiv(logOf(a), logOf(b)), budget);
  if (c.kind === 'infinite') return 1;
  return sxIsZero(c.value) ? -1 : 0;
}

const logOf = (e: Sx): Sx => (e.kind === 'call' && e.fn === 'exp' ? e.args[0] : sxCall('log', e));

function fastestSubexpressions(e: Sx, budget: Budget): FastSet {
  if (!sxHas(e, Z)) return new Map();
  switch (e.kind) {
    case 'num':
      return new Map();
    case 'sym':
      return new Map([[e.key, e]]);
    case 'call':
      if (e.fn === 'exp') {
        const inner = fastestSubexpressions(e.args[0], budget);
        if (limitAtInfinity(e.args[0], budget).kind === 'infinite') {
          const self: FastSet = new Map([[e.key, e]]);
          const order = compareGrowth(e, firstOf(inner), budget);
          return order > 0 ? self : order < 0 ? inner : union(self, inner);
        }
        return inner;
      }
      return e.args
        .map((a) => fastestSubexpressions(a, budget))
        .reduce((a, b) => fasterSet(a, b, budget));
    case 'pow':
      return fasterSet(
        fastestSubexpressions(e.base, budget),
        fastestSubexpressions(e.exp, budget),
        budget
      );
    case 'add':
    case 'mul':
      return (e.kind === 'add' ? e.terms : e.factors)
        .map((a) => fastestSubexpressions(a, budget))
        .reduce((a, b) => fasterSet(a, b, budget));
  }
}

/** Replace `z` by `exp(z)`, so that the slowest class becomes an exponential. */
const moveUp = (e: Sx): Sx => sxReplaceSymbol(e, Z, sxCall('exp', LIMIT_SYMBOL));

/** The leading term `c*w^k` of `e` for its fastest scale `w`; `log(w)` has the value `logW`. */
function leadingTerm(e: Sx, budget: Budget): { c: Sx; k: -1 | 0 | 1 } | null {
  let expression = e;
  let fast = fastestSubexpressions(expression, budget);
  if (fast.size === 0) return { c: expression, k: 0 };
  let guard = 0;
  while ([...fast.values()].some((f) => f.kind === 'sym')) {
    if (++guard > 4) throw new UndecidedLimitError('the scale of the expression does not settle');
    expression = moveUp(expression);
    fast = new Map([...fast.values()].map(moveUp).map((f) => [f.key, f]));
  }
  // The smallest member of the class is the scale: w = exp(-|s|).
  const scale = [...fast.values()].reduce((a, b) => (b.key.length < a.key.length ? b : a));
  const s = logOf(scale);
  const grows = limitAtInfinity(s, budget);
  const direction = grows.kind === 'infinite' ? grows.sign : 1;
  const logW = direction > 0 ? sxNeg(s) : s;
  const rewritten = rewrite(expression, { fast, logW, moved: guard > 0 }, budget);
  const lead = leadingTermAt(rewritten, W, logW);
  if (lead === null) return null;
  return { c: lead.c, k: lead.e.num > 0n ? 1 : lead.e.num < 0n ? -1 : 0 };
}

/** Two members of the fastest class have an irrational ratio of their logarithms. */
class IrrationalScaleError extends Error {}

/**
 * Take the dominant term out of each sum: `log(2^z + 3^z)` becomes
 * `z*log(3) + log(1 + exp(z*(log(2) - log(3))))`. After it, the scales `2^z` and `3^z` no longer
 * stand side by side.
 */
function splitDominant(e: Sx, budget: Budget): Sx {
  if (!sxHas(e, Z)) return e;
  const y = sxMapChildren(e, (c) => splitDominant(c, budget));
  const sum = y.kind === 'call' && y.fn === 'log' ? y.args[0] : y.kind === 'pow' ? y.base : y;
  if (sum.kind !== 'add') return y;
  let main = sum.terms[0];
  for (const t of sum.terms.slice(1)) {
    const q = limitAtInfinity(sxDiv(t, main), budget);
    if (q.kind === 'infinite') main = t;
  }
  if (main.kind === 'num') return y;
  const inverse = sxPow(main, SX_NEG_ONE);
  const rest = sxAdd(...sum.terms.map((t) => (t.key === main.key ? SX_ONE : sxMul(t, inverse))));
  if (y.kind === 'call') return sxAdd(splitLog(main), sxCall('log', rest));
  if (y.kind === 'pow') return sxMul(sxPow(main, y.exp), sxPow(rest, y.exp));
  return sxMul(main, rest);
}

/** `log` of a product, with the logarithm of each exponential factor written out. */
function splitLog(e: Sx): Sx {
  const factors = e.kind === 'mul' ? e.factors : [e];
  const powers = factors.filter((f) => f.kind === 'call' && f.fn === 'exp');
  const others = factors.filter((f) => !powers.includes(f));
  return sxAdd(...powers.map(logOf), sxCall('log', sxMul(...others)));
}

/** The class of the fastest scale while an expression is rewritten in `w`. */
interface FastClass {
  fast: FastSet;
  logW: Sx;
  /** True after `z` became `exp(z)`: a power of `z` is then `exp(k*z)`, outside `fast`. */
  moved: boolean;
}

/** Write each member `exp(u)` of the class as `exp(u - c*log(w))*w^c`. */
function rewrite(e: Sx, scale: FastClass, budget: Budget): Sx {
  if (!sxHas(e, Z)) return e;
  if (e.kind === 'call' && e.fn === 'exp' && (scale.moved || scale.fast.has(e.key))) {
    const u = e.args[0];
    const c = limitAtInfinity(sxDiv(u, scale.logW), budget);
    if (c.kind !== 'finite') throw new UndecidedLimitError('the class holds unequal scales');
    if (!sxIsZero(c.value)) {
      if (sxRational(c.value) === null) throw new IrrationalScaleError();
      const rest = sxSimplify(sxSub(u, sxMul(c.value, scale.logW)));
      const smaller = rewrite(rest, scale, budget);
      return sxMul(sxCall('exp', smaller), sxPow(W_SYMBOL, c.value));
    }
  }
  return sxMapChildren(e, (x) => rewrite(x, scale, budget));
}

/** The sign of `e` for all large `z`. */
export function signAtInfinity(e: Sx, budget: Budget = { steps: 5000 }): -1 | 0 | 1 {
  spend(budget);
  if (!sxHas(e, Z)) {
    const s = sxConstantSign(e);
    if (s === null) throw new UndecidedLimitError('the sign of a coefficient is not known');
    return s;
  }
  if (e.kind === 'sym') return 1;
  if (e.kind === 'call' && e.fn === 'exp') return 1;
  if (e.kind === 'mul') {
    let s = 1;
    for (const f of e.factors) s *= signAtInfinity(f, budget);
    return s > 0 ? 1 : s < 0 ? -1 : 0;
  }
  if (e.kind === 'pow') {
    const b = signAtInfinity(e.base, budget);
    if (b >= 0) return b;
    const n = sxInteger(e.exp);
    if (n !== null) return n % 2 === 0 ? 1 : -1;
    throw new UndecidedLimitError('the sign of a root of a negative value is not real');
  }
  if (e.kind === 'call' && e.fn === 'log') {
    return signAtInfinity(sxSub(e.args[0], SX_ONE), budget);
  }
  const lead = leadingTerm(e, budget);
  return lead === null ? 0 : signAtInfinity(lead.c, budget);
}

/** True when `e` stays between two finite values for all large `z`. */
function isBounded(e: Sx, budget: Budget): boolean {
  if (!sxHas(e, Z)) return true;
  if (e.kind === 'call' && (e.fn === 'sin' || e.fn === 'cos')) return !sxHas(e, 'i');
  try {
    return limitAtInfinity(e, budget).kind === 'finite';
  } catch (error) {
    if (!(error instanceof OscillationError)) return false;
  }
  if (e.kind === 'add') return e.terms.every((t) => isBounded(t, budget));
  if (e.kind === 'mul') return e.factors.every((t) => isBounded(t, budget));
  if (e.kind === 'pow') {
    const n = sxInteger(e.exp);
    return n !== null && n > 0 && isBounded(e.base, budget);
  }
  return e.kind === 'call' && (e.fn === 'atan' || e.fn === 'abs') && isBounded(e.args[0], budget);
}

/** True when `sin` or `cos` of a growing argument is part of `e`. */
function findOscillation(e: Sx, budget: Budget): boolean {
  if (!sxHas(e, Z)) return false;
  if (e.kind === 'call' && ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'].includes(e.fn)) {
    if (limitAtInfinity(e.args[0], budget).kind === 'infinite') return true;
  }
  const children =
    e.kind === 'add'
      ? e.terms
      : e.kind === 'mul'
        ? e.factors
        : e.kind === 'pow'
          ? [e.base, e.exp]
          : e.kind === 'call'
            ? e.args
            : [];
  return children.some((c) => findOscillation(c, budget));
}

/** The squeeze rule: a bounded oscillating part does not change a dominant term. */
function squeeze(e: Sx, budget: Budget): LimitValue {
  if (e.kind === 'mul') {
    const calm = e.factors.filter((f) => !findOscillation(f, budget));
    const wild = e.factors.filter((f) => !calm.includes(f));
    if (wild.length > 0 && wild.every((f) => isBounded(f, budget))) {
      const c = limitAtInfinity(sxMul(...calm), budget);
      if (c.kind === 'finite' && sxIsZero(c.value)) return finite(SX_ZERO);
    }
  }
  if (e.kind === 'add') {
    const calm = e.terms.filter((f) => !findOscillation(f, budget));
    const wild = e.terms.filter((f) => !calm.includes(f));
    const main = limitAtInfinity(sxAdd(...calm), budget);
    if (main.kind === 'finite') {
      const parts = wild.map((f) => squeeze(f, budget));
      if (parts.every((p) => p.kind === 'finite')) {
        return finite(
          sxAdd(main.value, ...parts.map((p) => (p.kind === 'finite' ? p.value : SX_ZERO)))
        );
      }
    } else if (
      wild.every((f) => {
        // |f/main| -> 0 or f bounded keeps the infinity.
        if (isBounded(f, budget)) return true;
        try {
          const q = squeeze(sxDiv(f, sxAdd(...calm)), budget);
          return q.kind === 'finite' && sxIsZero(q.value);
        } catch (error) {
          if (error instanceof RangeError) return false;
          throw error;
        }
      })
    ) {
      return main;
    }
  }
  throw new OscillationError('the expression oscillates, so it has no limit');
}

/**
 * The limit of `e` as the symbol {@link LIMIT_SYMBOL} tends to infinity.
 *
 * @throws OscillationError when the limit does not exist
 * @throws UndecidedLimitError when the algorithm cannot decide
 */
export function limitAtInfinity(e: Sx, budget: Budget = { steps: 5000 }): LimitValue {
  spend(budget);
  if (!sxHas(e, Z)) return finite(e);
  if (e.kind === 'sym') return infinite(1);
  if (findOscillation(e, budget)) return squeeze(e, budget);
  let lead: { c: Sx; k: -1 | 0 | 1 } | null;
  try {
    const f = tractable(e, budget);
    try {
      lead = leadingTerm(f, budget);
    } catch (error) {
      if (!(error instanceof IrrationalScaleError)) throw error;
      lead = leadingTerm(splitDominant(f, budget), budget);
    }
  } catch (error) {
    if (error instanceof IrrationalScaleError) {
      throw new UndecidedLimitError('two scales of growth have an irrational ratio');
    }
    if (error instanceof NoSeriesError || error instanceof SxDomainError) {
      throw new UndecidedLimitError(error.message);
    }
    throw error;
  }
  if (lead === null || lead.k > 0) return finite(SX_ZERO);
  if (lead.k < 0) {
    const s = signAtInfinity(lead.c, budget);
    if (s === 0) throw new UndecidedLimitError('a leading coefficient is zero');
    return infinite(s);
  }
  return limitAtInfinity(lead.c, budget);
}

/** The point of a limit: a finite exact value or a signed infinity. */
export type LimitPoint = Sx | 1 | -1;

/** The direction from which the variable tends to a finite point. */
export type LimitSide = 'left' | 'right';

/**
 * The one-sided limit of `e` as `variable` tends to `point`.
 *
 * @throws OscillationError, UndecidedLimitError
 */
export function oneSidedLimit(
  e: Sx,
  variable: string,
  point: LimitPoint,
  side: LimitSide = 'right'
): LimitValue {
  const x =
    point === 1
      ? LIMIT_SYMBOL
      : point === -1
        ? sxNeg(LIMIT_SYMBOL)
        : sxAdd(point, sxMul(sxNum(side === 'right' ? 1 : -1), sxPow(LIMIT_SYMBOL, SX_NEG_ONE)));
  const value = limitAtInfinity(sxReplaceSymbol(e, variable, x));
  if (value.kind === 'infinite') return value;
  return finite(sxSimplify(value.value));
}

/** True when two limit values are the same. */
export function sameLimit(a: LimitValue, b: LimitValue): boolean {
  if (a.kind === 'infinite' || b.kind === 'infinite') {
    return a.kind === 'infinite' && b.kind === 'infinite' && a.sign === b.sign;
  }
  return sxIsZero(sxSub(a.value, b.value));
}

/** True when a constant has a non-zero imaginary part. */
export function isComplexConstant(e: Sx): boolean {
  if (!sxHas(e, 'i') && sxFreeSymbols(e).size > 0) return false;
  return !sxIsZeroNum(e) && sxConstantSign(e) === null && sxHasImaginaryUnit(e);
}

function sxHasImaginaryUnit(e: Sx): boolean {
  if (sxHas(e, SX_I.name)) return true;
  if (e.kind === 'pow') {
    return (e.base.kind === 'num' && e.base.value.num < 0n) || sxHasImaginaryUnit(e.base);
  }
  if (e.kind === 'add') return e.terms.some(sxHasImaginaryUnit);
  if (e.kind === 'mul') return e.factors.some(sxHasImaginaryUnit);
  return e.kind === 'call' && e.args.some(sxHasImaginaryUnit);
}
