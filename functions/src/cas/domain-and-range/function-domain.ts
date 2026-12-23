/**
 * The real domain and the real range of a function (#1619).
 *
 * @packageDocumentation
 */
import {
  exCompile,
  exDiff,
  exLinear,
  exPolyCoeffs,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { LimitUnknownError, exInfinitySign, exLimitSide } from '../calculus-kernel/ex-limits.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_ZERO,
  exAdd,
  exDiv,
  exExp,
  exFn,
  exHas,
  exMul,
  exNeg,
  exRat,
  exSub,
  exSym,
  exSymbols,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import { MaxLimit, MinLimit } from '../asymptotic-analysis/limit-bounds.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { variableName, variableNames } from '../vector-fields/field-input.js';
import {
  FULL_TURN,
  REAL_LINE,
  breakExpressions,
  close,
  gridOf,
  hasCall,
  hasWave,
  holds,
  intersectSets,
  mergeSets,
  zerosInWindow,
  setText,
  solveCondition,
  type Condition,
  type SetInterval,
  type RealPoint,
  type SearchWindow,
  type ZeroRelation,
} from './real-sets.js';

/** The conditions under which every part of `e` has a real value. */
export function domainConditions(e: Ex, vars: readonly string[]): Condition[] {
  const out = new Map<string, Condition>();
  const add = (g: Ex, rel: ZeroRelation): void => {
    if (!vars.some((v) => exHas(g, v))) return;
    const old = out.get(g.key);
    // g > 0 covers g >= 0 and g != 0
    if (old === undefined) out.set(g.key, { g, rel });
    else if (old.rel !== rel) out.set(g.key, { g, rel: '>' });
  };
  exWalk(e, (n) => {
    if (n.k === 'pow') {
      const p = n.exp;
      if (p.k === 'num') {
        if (p.d === 1n) {
          if (p.n < 0n) add(n.base, '!=');
        } else add(n.base, p.n < 0n ? '>' : '>=');
        return;
      }
      // A variable or irrational exponent
      const b = exValue(n.base);
      if (b === null || b < 0) add(n.base, '>');
      return;
    }
    if (n.k !== 'fn') return;
    const u = n.args[n.args.length - 1];
    switch (n.name) {
      case 'log':
        // log(abs(u)) needs u != 0 only
        if (u.k === 'fn' && u.name === 'abs') add(u.args[0], '!=');
        else add(u, '>');
        return;
      case 'asin':
      case 'acos':
        add(exSub(EX_ONE, u), '>=');
        add(exAdd(EX_ONE, u), '>=');
        return;
      case 'atanh':
        add(exSub(EX_ONE, u), '>');
        add(exAdd(EX_ONE, u), '>');
        return;
      case 'acosh':
        add(exSub(u, EX_ONE), '>=');
        return;
      case 'tan':
        add(exFn('cos', u), '!=');
        return;
      case 'logIntegral':
        add(u, '>');
        add(exSub(u, EX_ONE), '!=');
        return;
      case 'expIntegralEi':
        add(u, '!=');
        return;
      case 'expIntegralE1':
      case 'cosIntegral':
      case 'besselK':
      case 'besselY':
      case 'lgamma':
        add(u, '>');
        return;
      case 'zeta':
        add(exSub(u, EX_ONE), '!=');
        return;
      case 'lambertW':
        add(exAdd(u, exExp(exRat(-1))), '>=');
        return;
      case 'gamma':
      case 'digamma':
        // 1/gamma has its zeros at the integers <= 0
        add(exDiv(EX_ONE, exFn('gamma', u)), '!=');
        return;
      case 'factorial':
        add(exDiv(EX_ONE, exFn('gamma', exAdd(u, EX_ONE))), '!=');
        return;
    }
  });
  return [...out.values()];
}

/** The function `f`; where it is `A + i*B`, it is real only for `B = 0`. */
function readFunction(f: SymInput, caller: string): { e: Ex; conditions: Condition[] } {
  const e = exParse(f, caller);
  const c = exHas(e, 'i') ? exPolyCoeffs(e, 'i', 1) : null;
  if (c === null || c.length !== 2) return { e, conditions: [] };
  return { e: c[0], conditions: [{ g: c[1], rel: '==' }] };
}

/** The text of a condition that is not solved. */
function conditionText(c: Condition): string {
  if (c.g.k === 'pow' && c.rel === '!=' && c.g.base.k === 'fn' && c.g.base.name === 'gamma') {
    return `!(${exText(c.g.base.args[0])} <= 0 && isInteger(${exText(c.g.base.args[0])}))`;
  }
  return `${exText(c.g)} ${c.rel} 0`;
}

/**
 * The largest set of real numbers on which a function is real (Wolfram `FunctionDomain`), as a
 * condition on its variables.
 *
 * For one variable without parameters the condition is solved. A condition with infinitely many
 * intervals (`tan(x)`), with parameters or with several variables stays as an inequality.
 *
 * @param f - The function
 * @param variable - Its variable, or a list of variables
 * @returns A condition such as `'x >= 0'`, `'-1 <= x && x <= 1'`, `'cos(x) != 0'`, `'true'` or
 *   `'false'`; an end point without a closed form is a decimal
 *
 * @example
 * FunctionDomain('sqrt(x^2 - 1)/(x - 2)', 'x') // 'x <= -1 || (1 <= x && x < 2) || x > 2'
 * FunctionDomain('log(1 - x^2 - y^2)', ['x', 'y']) // '1 - x^2 - y^2 > 0'
 */
export function FunctionDomain(f: SymInput, variable: string | readonly string[]): string {
  const caller = 'FunctionDomain';
  const vars = variableNames(typeof variable === 'string' ? [variable] : variable, caller);
  const { e, conditions: real } = readFunction(f, caller);
  const conditions = [...domainConditions(e, vars), ...real];
  if (vars.length > 1) {
    return conditions.length === 0 ? 'true' : conditions.map(conditionText).join(' && ');
  }
  const { set, open } = solveAll(conditions, vars[0]);
  const solved = setText(set, vars[0]);
  if (solved === 'false') return 'false';
  const parts = [solved, ...open.map(conditionText)].filter((t) => t !== 'true');
  if (parts.length === 0) return 'true';
  return parts.length === 1
    ? parts[0]
    : parts.map((p) => (p.includes('||') ? `(${p})` : p)).join(' && ');
}

/** The set where the solvable conditions hold, and the conditions that have no finite solution. */
function solveAll(
  conditions: readonly Condition[],
  x: string
): { set: SetInterval[]; open: Condition[] } {
  let set: SetInterval[] = [{ lo: null, hi: null, loClosed: false, hiClosed: false }];
  const open: Condition[] = [];
  for (const c of conditions) {
    const s = exSymbols(c.g).some((v) => v !== x) ? null : solveCondition(c, x, REAL_LINE);
    if (s === null) {
      if (!alwaysHolds(c, x)) open.push(c);
    } else set = intersectSets(set, s);
  }
  return { set, open };
}

/** True when a periodic condition holds at each point of its period with a margin. */
function alwaysHolds(c: Condition, x: string): boolean {
  if (exSymbols(c.g).some((v) => v !== x)) return false;
  const w = periodWindow(c.g, x);
  if (w === null) return false;
  const f = exCompile(c.g, [x]);
  const values = gridOf(w).map((t) => f([t]));
  const rel = c.rel === '!=' && values[0] < 0 ? '<' : c.rel === '!=' ? '>' : c.rel;
  const size = Math.max(...values.map(Math.abs));
  return values.every((v) => holds(v, rel)) && Math.min(...values.map(Math.abs)) > 1e-5 * size;
}

/** One period of `e`, when `x` occurs only in `sin`, `cos`, `tan` of commensurable angles. */
function periodWindow(e: Ex, x: string): SearchWindow | null {
  const slopes: Ex[] = [];
  let ok = true;
  const visit = (n: Ex): void => {
    if (!ok || !exHas(n, x)) return;
    if (n.k === 'sym') ok = false;
    else if (n.k === 'fn' && ['sin', 'cos', 'tan'].includes(n.name)) {
      const line = exLinear(n.args[0], x);
      if (line === null || exValue(line[0]) === null) ok = false;
      else slopes.push(line[0]);
    } else if (n.k === 'pow') [n.base, n.exp].forEach(visit);
    else if (n.k !== 'num') n.args.forEach(visit);
  };
  visit(e);
  if (!ok || slopes.length === 0) return null;
  // The largest slope of which every slope is an integer multiple
  let unit = slopes[0];
  for (const s of slopes.slice(1)) {
    const q = exSimplify(exDiv(s, unit));
    if (q.k !== 'num') return null;
    unit = exDiv(unit, exRat(q.d));
    let [a, b] = [q.n < 0n ? -q.n : q.n, q.d];
    while (b !== 0n) [a, b] = [b, a % b];
    unit = exMul(unit, exRat(a));
  }
  const slope = exValue(unit) ?? NaN;
  const period = exSimplify(exDiv(FULL_TURN, slope < 0 ? exNeg(unit) : unit));
  const P = exValue(period) ?? NaN;
  // The window starts at a point that is nothing special.
  return Number.isFinite(P) && P > 0 ? { lo: 0.0123 * P, hi: 1.0123 * P, period } : null;
}

/**
 * The set of values of a real function (Wolfram `FunctionRange`), as a condition on `y`.
 *
 * @param f - The function, or `[f, condition]` with inequalities for the variable such as
 *   `'x > 0 && x < 2'`
 * @param variable - Its variable
 * @param y - The name of the value (default `'y'`)
 * @returns A condition such as `'y >= 0'`, `'-1 <= y && y <= 1'` or `'true'`; an extreme value
 *   without a closed form is a decimal
 * @throws RangeError when the function has parameters, or infinitely many extreme values that
 *   have no bound in closed form
 *
 * @example
 * FunctionRange('x^2 - 2*x', 'x') // 'y >= -1'
 * FunctionRange('1/(1 + x^2)', 'x') // '0 < y && y <= 1'
 * FunctionRange(['x^2', 'x > 1 && x <= 3'], 'x') // '1 < y && y <= 9'
 */
export function FunctionRange(
  f: SymInput | readonly [f: SymInput, condition: string],
  variable: string,
  y = 'y'
): string {
  const caller = 'FunctionRange';
  const x = variableName(variable, caller);
  const name = variableName(y, caller);
  const pair = Array.isArray(f);
  const { e, conditions: real } = readFunction((pair ? f[0] : f) as SymInput, caller);
  const free = exSymbols(e).filter((s) => s !== x);
  if (free.length > 0) throw new RangeError(`${caller}: the function has the parameter ${free[0]}`);
  const conditions = [...domainConditions(e, [x]), ...real];
  if (pair) conditions.push(...readCondition(f[1], x, caller));
  if (!exHas(e, x) && conditions.length === 0) {
    const v = exValue(e);
    if (v === null) throw new RangeError(`${caller}: ${exText(e)} is not a real number`);
    return `${name} == ${exText(e)}`;
  }
  if (hasCall(e, ['floor', 'ceil', 'round', 'fix', 'mod', 'gamma', 'factorial', 'digamma'], x)) {
    throw new RangeError(`${caller}: the function has infinitely many jumps or poles`);
  }
  return setText(mergeSets(imageOf(e, x, conditions, caller)), name);
}

/** Read inequalities joined by `&&` or `and`. */
function readCondition(text: unknown, x: string, caller: string): Condition[] {
  if (typeof text !== 'string') throw new TypeError(`${caller}: a condition must be a string`);
  return text.split(/&&|\band\b/).flatMap((part) => {
    const tokens = part.split(/(<=|>=|==|!=|<|>)/);
    if (tokens.length !== 3 && tokens.length !== 5) {
      throw new RangeError(`${caller}: cannot read the condition '${text}'`);
    }
    const out: Condition[] = [];
    for (let i = 0; i + 2 < tokens.length; i += 2) {
      const g = exSub(exParse(tokens[i], caller), exParse(tokens[i + 2], caller));
      if (exSymbols(g).some((s) => s !== x)) {
        throw new RangeError(`${caller}: the condition '${text}' has a parameter`);
      }
      out.push({ g, rel: tokens[i + 1] as ZeroRelation });
    }
    return out;
  });
}

function imageOf(
  e: Ex,
  x: string,
  conditions: readonly Condition[],
  caller: string
): SetInterval[] {
  const window = hasWave(e, x) ? periodWindow(e, x) : null;
  const w = window ?? REAL_LINE;
  let set: SetInterval[] =
    window === null
      ? [{ lo: null, hi: null, loClosed: false, hiClosed: false }]
      : [{ lo: { v: w.lo, at: null }, hi: { v: w.hi, at: null }, loClosed: true, hiClosed: true }];
  for (const c of conditions) {
    if (window !== null && !exHas(exTransform(c.g, waveFree), x) === false) {
      // A condition on x itself: the period does not cover the domain
      return imageOnLine(e, x, conditions, caller);
    }
    const s = solveCondition(c, x, w);
    if (s === null) return imageOnLine(e, x, conditions, caller);
    set = intersectSets(set, s);
  }
  if (hasWave(e, x) && window === null) return imageOnLine(e, x, conditions, caller);
  if (window !== null && conditions.length === 0) {
    // The limit points at infinity of a periodic function are its values.
    const [low, high] = [MinLimit, MaxLimit].map((g) => {
      const at = exParse(g(exText(e), x, 'Infinity'), caller);
      const v = exValue(at) ?? NaN;
      return { v, at: at.k === 'num' && at.d > 1000000n ? null : at };
    });
    return [{ lo: low, hi: high, loClosed: true, hiClosed: true }];
  }
  const jumps = jumpPoints(e, x, w);
  if (jumps.length > 0) set = splitAt(set, jumps);
  const critical = criticalPoints(e, x, w);
  if (critical === null) return imageOnLine(e, x, conditions, caller);
  return set.map((s) => imageOfInterval(e, x, s, critical, caller));
}

/** The zeros of the arguments of `sign` and `heaviside`. */
function jumpPoints(e: Ex, x: string, w: SearchWindow): RealPoint[] {
  const out: RealPoint[] = [];
  exWalk(e, (n) => {
    if (n.k === 'fn' && (n.name === 'sign' || n.name === 'heaviside')) {
      out.push(...(zerosInWindow(n.args[0], x, w) ?? []));
    }
  });
  return out.sort((p, q) => p.v - q.v);
}

/** Split intervals at the points, which stay as single points. */
function splitAt(set: readonly SetInterval[], points: readonly RealPoint[]): SetInterval[] {
  let out = [...set];
  for (const p of points) {
    out = out.flatMap((s) => {
      if ((s.lo && p.v <= s.lo.v) || (s.hi && p.v >= s.hi.v)) return [s];
      return [
        { ...s, hi: p, hiClosed: false },
        { lo: p, hi: p, loClosed: true, hiClosed: true },
        { ...s, lo: p, loClosed: false },
      ];
    });
  }
  return out;
}

function waveFree(n: Ex): Ex {
  return n.k === 'fn' && ['sin', 'cos', 'tan'].includes(n.name) ? EX_ZERO : n;
}

/** The zeros of the derivative, and the points where the function has a corner. */
function criticalPoints(e: Ex, x: string, w: SearchWindow): RealPoint[] | null {
  const out: RealPoint[] = [];
  for (const g of [exSimplify(exDiff(e, x)), ...breakExpressions(e, x)]) {
    const zeros = zerosInWindow(g, x, w);
    if (zeros === null) return null;
    for (const z of zeros) if (!out.some((p) => close(p.v, z.v))) out.push(z);
  }
  return out.sort((p, q) => p.v - q.v);
}

/** A value of the function: attained or only approached. */
interface Extreme {
  /** Infinite for an unbounded function. */
  readonly v: number;
  readonly at: Ex | null;
  readonly attained: boolean;
}

function valueAt(e: Ex, x: string, p: RealPoint): Extreme {
  const f = exCompile(e, [x]);
  if (p.at === null) {
    // Rounding can put the end of an interval just outside the domain.
    const v = [0, 1e-12, -1e-12].map((h) => f([p.v + h])).find((q) => !Number.isNaN(q)) ?? NaN;
    // The value of a decimal point can still be a simple number.
    return { v: Number(v.toPrecision(13)), at: null, attained: true };
  }
  const exact = exSimplify(exSubst(e, { [x]: p.at }));
  return { v: exValue(exact) ?? f([p.v]), at: exact, attained: true };
}

function endValue(e: Ex, x: string, p: RealPoint | null, side: 1 | -1, caller: string): Extreme[] {
  const to = p ? p.at : exMul(exRat(-side), exSym('Infinity'));
  if (to === null) return p ? [{ ...valueAt(e, x, p), attained: false }] : [];
  let L: Ex | null = null;
  try {
    L = exLimitSide(e, x, to, side);
  } catch (err) {
    if (!(err instanceof LimitUnknownError)) throw err;
  }
  if (L === null) {
    const direction = side > 0 ? 'FromAbove' : 'FromBelow';
    return [MinLimit, MaxLimit].map((bound) => {
      try {
        return extremeOf(exParse(bound(exText(e), x, exText(to), { direction }), caller), caller);
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
        throw new RangeError(`${caller}: no rule gives the values near ${exText(to)}`);
      }
    });
  }
  return [extremeOf(L, caller)];
}

function extremeOf(L: Ex, caller: string): Extreme {
  const s = exInfinitySign(L);
  if (s !== 0) return { v: s * Infinity, at: null, attained: false };
  const v = exValue(L);
  if (v === null) throw new RangeError(`${caller}: a limit value is not a number`);
  return { v, at: L, attained: false };
}

function imageOfInterval(
  e: Ex,
  x: string,
  s: SetInterval,
  critical: readonly RealPoint[],
  caller: string
): SetInterval {
  const values: Extreme[] = [];
  if (s.lo && s.loClosed) values.push(valueAt(e, x, s.lo));
  else values.push(...endValue(e, x, s.lo, 1, caller));
  if (s.hi && s.hiClosed) values.push(valueAt(e, x, s.hi));
  else values.push(...endValue(e, x, s.hi, -1, caller));
  for (const p of critical) {
    if ((s.lo && p.v <= s.lo.v) || (s.hi && p.v >= s.hi.v)) continue;
    // A root by bisection next to an open end is the end itself, seen through rounding.
    if (p.at === null && [s.lo, s.hi].some((q) => q && Math.abs(q.v - p.v) < 1e-5)) continue;
    values.push(valueAt(e, x, p));
  }
  if (values.some((q) => Number.isNaN(q.v))) {
    throw new RangeError(`${caller}: the function has no value at an extreme point`);
  }
  return between(values);
}

function between(values: readonly Extreme[]): SetInterval {
  const pick = (sign: 1 | -1): { p: RealPoint | null; closed: boolean } => {
    const best = values.reduce((a, b) => (sign * b.v > sign * a.v ? b : a));
    if (!Number.isFinite(best.v)) return { p: null, closed: false };
    const equal = values.filter((q) => close(q.v, best.v));
    const exact = equal.find((q) => q.at !== null);
    return {
      p: { v: best.v, at: exact?.at ?? null },
      closed: equal.some((q) => q.attained),
    };
  };
  const [lo, hi] = [pick(-1), pick(1)];
  return { lo: lo.p, hi: hi.p, loClosed: lo.closed, hiClosed: hi.closed };
}

/**
 * The image of an oscillating function on the whole line: from its limit points at infinity and
 * its values on a long stretch.
 */
function imageOnLine(
  e: Ex,
  x: string,
  conditions: readonly Condition[],
  caller: string
): SetInterval[] {
  const refuse = (): never => {
    throw new RangeError(`${caller}: the function has infinitely many extreme values`);
  };
  const reach = 60;
  const w: SearchWindow = { lo: -reach - 0.0123, hi: reach + 0.0231, period: null };
  let set: SetInterval[] = [
    { lo: { v: w.lo, at: null }, hi: { v: w.hi, at: null }, loClosed: true, hiClosed: true },
  ];
  // A domain with infinitely many intervals has parts beyond the stretch.
  if (solveAll(conditions, x).open.length > 0) refuse();
  for (const c of conditions) set = intersectSets(set, solveCondition(c, x, w) ?? refuse());
  if (set.length === 0) return [];
  const critical = criticalPoints(e, x, w) ?? refuse();
  const parts = set.map((s) => imageOfInterval(e, x, s, critical, caller));
  const inside = mergeSets(parts);
  // Beyond the stretch only the limit points at infinity count.
  const [first, last] = [set[0], set[set.length - 1]];
  let bounds: Extreme[];
  try {
    bounds = [
      ...(last.hi && close(last.hi.v, w.hi) ? endValue(e, x, null, -1, caller) : []),
      ...(first.lo && close(first.lo.v, w.lo) ? endValue(e, x, null, 1, caller) : []),
    ];
  } catch (err) {
    if (err instanceof RangeError) return refuse();
    throw err;
  }
  if (bounds.length === 0) return inside;
  if (inside.length !== 1) refuse();
  const [m] = inside;
  const [low, high] = [Math.min(...bounds.map((b) => b.v)), Math.max(...bounds.map((b) => b.v))];
  const [lo, hi] = [m.lo?.v ?? -Infinity, m.hi?.v ?? Infinity];
  // The extremes of the stretch must beat the limit points clearly, or the function is unbounded.
  const margin = 1e-3 * (hi - lo);
  if (Number.isFinite(low) && low < lo + margin) refuse();
  if (Number.isFinite(high) && high > hi - margin) refuse();
  return [
    {
      lo: low === -Infinity ? null : m.lo,
      hi: high === Infinity ? null : m.hi,
      loClosed: low !== -Infinity && m.loClosed,
      hiClosed: high !== Infinity && m.hiClosed,
    },
  ];
}
