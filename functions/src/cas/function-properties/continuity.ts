/**
 * Continuity of a real function of one variable: discontinuities with their kinds.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxHas,
  sxMul,
  sxNum,
  sxRational,
  sxSub,
} from '../exact-expression/sx.js';
import {
  printSx,
  requireVariable,
  sxConstantSign,
  sxIsZero,
  sxToNumber,
  sxValueAt,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxCoefficients } from '../exact-expression/sx-rational.js';
import {
  type LimitSide,
  type LimitValue,
  OscillationError,
  isComplexConstant,
  oneSidedLimit,
  sameLimit,
} from '../exact-expression/gruntz.js';
import {
  type IntervalEnd,
  type RealInterval,
  type RealZero,
  distinct,
  readInterval,
  realAt,
  realZeros,
  requireOneVariable,
} from './real-zeros.js';

/** The kind of a discontinuity. */
export type DiscontinuityKind = 'removable' | 'jump' | 'infinite' | 'oscillating';

/** One discontinuity of a function, or a periodic family of them. */
export interface DiscontinuityPoint {
  /** The point as exact text, or as a decimal when no exact form is known. */
  x: string;
  /** The point as a number. */
  approx: number;
  /** How the function fails to be continuous there. */
  kind: DiscontinuityKind;
  /** The limit from the left as text; `null` when it does not exist or is not real. */
  left: string | null;
  /** The limit from the right as text; `null` when it does not exist or is not real. */
  right: string | null;
  /** The point repeats with this period (only on an unbounded interval). */
  period?: string;
}

/** One-sided behaviour of a function at a point. */
export type SideLimit =
  | { readonly kind: 'limit'; readonly value: LimitValue }
  | { readonly kind: 'oscillating' }
  | { readonly kind: 'undefined' };

/** The limit of `e` at an exact point from one side, with the ways in which it can fail. */
export function sideLimit(e: Sx, x: string, point: Sx, side: LimitSide): SideLimit {
  const at = sxToNumber(point) ?? NaN;
  const probe = realAt(e, x, at + (side === 'right' ? 1e-7 : -1e-7) * Math.max(1, Math.abs(at)));
  try {
    const value = oneSidedLimit(e, x, point, side);
    if (value.kind === 'finite' && isComplexConstant(value.value)) return { kind: 'undefined' };
    // sqrt(x) tends to 0 from the left through imaginary values: it is not defined there.
    if (Number.isNaN(probe)) return { kind: 'undefined' };
    return { kind: 'limit', value };
  } catch (error) {
    if (error instanceof OscillationError) return { kind: 'oscillating' };
    if (error instanceof RangeError && Number.isNaN(probe)) return { kind: 'undefined' };
    throw error;
  }
}

/** The points at which a part of `e` can fail to be continuous. */
export function suspectPoints(e: Sx, x: string, at: RealInterval, caller: string): RealZero[] {
  const out: RealZero[] = [];
  const zerosOf = (u: Sx): void => {
    if (sxHas(u, x)) out.push(...realZeros(u, x, at, caller));
  };
  const integersOf = (u: Sx, top?: number): void => {
    // The points at which u is an integer (at most `top`).
    const line = sxCoefficients(u, x);
    if (line === null || line.length !== 2) {
      throw new RangeError(`${caller}: a step function of a non-linear argument is not supported`);
    }
    const [b, a] = line;
    const slope = sxToNumber(a);
    const start = sxToNumber(b);
    if (slope === null || start === null) return;
    const step = sxCall('abs', sxDiv(SX_ONE, a));
    if (!Number.isFinite(at.lowValue) || !Number.isFinite(at.highValue)) {
      if (top !== undefined) {
        throw new RangeError(`${caller}: give a bounded interval for this function`);
      }
      out.push({ exact: sxDiv(sxMul(sxNum(-1), b), a), value: -start / slope, period: step });
      return;
    }
    const ends = [slope * at.lowValue + start, slope * at.highValue + start].sort((p, q) => p - q);
    const last = Math.min(Math.floor(ends[1] + 1e-9), top ?? Infinity);
    if (last - ends[0] > 10_000)
      throw new RangeError(`${caller}: the interval holds too many steps`);
    for (let n = Math.ceil(ends[0] - 1e-9); n <= last; n++) {
      const exact = sxDiv(sxSub(sxNum(n), b), a);
      out.push({ exact, value: sxToNumber(exact) ?? (n - start) / slope });
    }
  };
  const visit = (n: Sx): void => {
    if (!sxHas(n, x)) return;
    switch (n.kind) {
      case 'add':
        n.terms.forEach(visit);
        return;
      case 'mul':
        n.factors.forEach(visit);
        return;
      case 'pow': {
        visit(n.base);
        visit(n.exp);
        const r = sxRational(n.exp);
        if (r === null || r.num < 0n || r.den !== 1n) zerosOf(n.base);
        return;
      }
      case 'call': {
        n.args.forEach(visit);
        const [u] = n.args;
        if (['tan', 'sec'].includes(n.fn)) zerosOf(sxCall('cos', u));
        else if (['cot', 'csc'].includes(n.fn)) zerosOf(sxCall('sin', u));
        else if (['log', 'sign', 'coth', 'csch', 'cosIntegral', 'expIntegralEi'].includes(n.fn)) {
          zerosOf(u);
        } else if (n.fn === 'atanh') {
          zerosOf(sxSub(u, SX_ONE));
          zerosOf(sxAdd(u, SX_ONE));
        } else if (['floor', 'ceil', 'fix'].includes(n.fn)) integersOf(u);
        else if (n.fn === 'round') integersOf(sxAdd(u, sxNum(1, 2)));
        else if (n.fn === 'mod' && n.args.length === 2) integersOf(sxDiv(u, n.args[1]));
        else if (['gamma', 'digamma', 'factorial'].includes(n.fn)) {
          integersOf(n.fn === 'factorial' ? sxAdd(u, SX_ONE) : u, 0);
        }
        return;
      }
      default:
        return;
    }
  };
  visit(e);
  return distinct(out);
}

const strictlyInside = (v: number, at: RealInterval): { left: boolean; right: boolean } => {
  const slack = 1e-12 * Math.max(1, Math.abs(v));
  return { left: v > at.lowValue + slack, right: v < at.highValue - slack };
};

function sideText(s: SideLimit | null): string | null {
  if (s === null || s.kind !== 'limit') return null;
  if (s.value.kind === 'infinite') return s.value.sign > 0 ? 'Infinity' : '-Infinity';
  return printSx(s.value.value);
}

/** Classify one point; null when the function is continuous there (on its domain). */
function classify(
  e: Sx,
  x: string,
  z: RealZero,
  at: RealInterval,
  caller: string
): DiscontinuityPoint | null {
  const approx = z.value;
  const common = {
    x: z.exact === null ? String(approx) : printSx(z.exact),
    approx,
    ...(z.period === undefined ? {} : { period: printSx(z.period) }),
  };
  if (z.exact === null) {
    // Without an exact point the kind follows from samples on both sides.
    const h = 1e-6 * Math.max(1, Math.abs(approx));
    const [l, r] = [realAt(e, x, approx - h), realAt(e, x, approx + h)];
    if (Math.abs(l) < 1e4 && Math.abs(r) < 1e4 && Math.abs(l - r) < 1e-3) return null;
    if (Math.abs(l) < 1e4 && Math.abs(r) < 1e4) {
      return { ...common, kind: 'jump', left: String(l), right: String(r) };
    }
    const text = (v: number): string | null =>
      Number.isNaN(v) ? null : v > 0 ? 'Infinity' : '-Infinity';
    return { ...common, kind: 'infinite', left: text(l), right: text(r) };
  }
  const use = strictlyInside(approx, at);
  let left: SideLimit | null = null;
  let right: SideLimit | null = null;
  try {
    if (use.left) left = sideLimit(e, x, z.exact, 'left');
    if (use.right) right = sideLimit(e, x, z.exact, 'right');
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new RangeError(`${caller}: cannot decide the behaviour at ${common.x}: ${error.message}`);
  }
  const sides = [left, right].filter((s): s is SideLimit => s !== null);
  const found = { ...common, left: sideText(left), right: sideText(right) };
  if (sides.every((s) => s.kind === 'undefined')) return null;
  if (sides.some((s) => s.kind === 'oscillating')) return { ...found, kind: 'oscillating' };
  const limits = sides.flatMap((s) => (s.kind === 'limit' ? [s.value] : []));
  if (limits.some((v) => v.kind === 'infinite')) return { ...found, kind: 'infinite' };
  if (limits.length === 2 && !sameLimit(limits[0], limits[1])) return { ...found, kind: 'jump' };
  const value = sxValueAt(e, x, z.exact);
  const [limit] = limits;
  if (value !== null && limit.kind === 'finite' && sxIsZero(sxSub(value, limit.value))) return null;
  // At the end of the interval one side is left: a value that differs from its limit is a jump.
  return { ...found, kind: value !== null && limits.length === 1 ? 'jump' : 'removable' };
}

/**
 * The discontinuities of a real function of one variable (Mathcad `discontPoints`).
 *
 * The candidates are the zeros of denominators, poles, steps and logarithm arguments; exact
 * one-sided limits then decide the kind of each one. A pole that cancels, as in `sin(x)/x`, is
 * `'removable'`. A border of the domain at which the function has a finite value, such as 0 for
 * `sqrt(x)`, is not a discontinuity.
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param interval - Closed interval `[low, high]`; numbers, exact text or infinities. The default
 *   is the whole real line, where periodic points are given once with their period.
 *
 * @example
 * discontPoints('(x^2 - 1)/(x - 1)', 'x')
 * // => [{ x: '1', approx: 1, kind: 'removable', left: '2', right: '2' }]
 */
export function discontPoints(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): DiscontinuityPoint[] {
  const x = requireVariable(variable, 'discontPoints');
  const e = toSx(expr, 'discontPoints');
  requireOneVariable(e, x, 'discontPoints');
  return findDiscontinuities(e, x, readInterval(interval, 'discontPoints'), 'discontPoints');
}

/** The work of {@link discontPoints} on parsed input. @internal */
export function findDiscontinuities(
  e: Sx,
  x: string,
  at: RealInterval,
  caller: string
): DiscontinuityPoint[] {
  return suspectPoints(e, x, at, caller)
    .map((z) => classify(e, x, z, at, caller))
    .filter((p): p is DiscontinuityPoint => p !== null);
}

/** True when the function has a real value at one sample point in each gap between breakpoints. */
export function isRealOn(e: Sx, x: string, at: RealInterval, breaks: readonly number[]): boolean {
  const low = Number.isFinite(at.lowValue) ? at.lowValue : Math.min(-10, ...breaks) - 10;
  const high = Number.isFinite(at.highValue) ? at.highValue : Math.max(10, ...breaks) + 10;
  const points = [low, ...breaks.filter((b) => b > low && b < high), high].sort((a, b) => a - b);
  for (let i = 0; i + 1 < points.length; i++) {
    for (const u of [0.271828, 0.618034, 0.874321]) {
      const v = points[i] + (points[i + 1] - points[i]) * u;
      if (Number.isNaN(realAt(e, x, v))) return false;
    }
  }
  return true;
}

/**
 * Test whether a real function is continuous on an interval, or at one point (Mathcad
 * `isContinuous`).
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param where - Closed interval `[low, high]`, or one point; default: the whole real line. The
 *   function must be real on the whole interval.
 *
 * @example
 * isContinuous('sin(x)/x', 'x')          // => false (0 is not in the domain)
 * isContinuous('abs(x)', 'x')            // => true
 * isContinuous('1/x', 'x', [1, 5])       // => true
 * isContinuous('floor(x)', 'x', '5/2')   // => true
 */
export function isContinuous(
  expr: string,
  variable: string,
  where?: readonly [IntervalEnd, IntervalEnd] | IntervalEnd
): boolean {
  const caller = 'isContinuous';
  const x = requireVariable(variable, caller);
  const e = toSx(expr, caller);
  requireOneVariable(e, x, caller);
  if (where === undefined || Array.isArray(where)) {
    const at = readInterval(where, caller);
    if (findDiscontinuities(e, x, at, caller).length > 0) return false;
    const breaks = suspectPoints(e, x, at, caller).map((z) => z.value);
    // Every root of an even-order radicand is a possible border of the domain.
    return isRealOn(e, x, at, breaks);
  }
  const point = toSx(where, caller, 'point');
  const value = sxValueAt(e, x, point);
  if (value === null) return false;
  if (sxConstantSign(value) === null) return false;
  return (['left', 'right'] as const).every((side) => {
    const s = sideLimit(e, x, point, side);
    return s.kind === 'limit' && s.value.kind === 'finite' && sxIsZero(sxSub(s.value.value, value));
  });
}
