/**
 * Exact extrema, monotonicity and period of real functions of one variable.
 *
 * @packageDocumentation
 */

import {
  SX_NEG_ONE,
  SX_PI,
  SX_TWO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxHas,
  sxMapChildren,
  sxMul,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  printSx,
  requireVariable,
  sxConstantSign,
  sxIsZero,
  sxToNumber,
  sxValueAt,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxCoefficients, sxSimplify } from '../exact-expression/sx-rational.js';
import {
  LIMIT_SYMBOL,
  type LimitValue,
  OscillationError,
  oneSidedLimit,
  signAtInfinity,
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
import {
  type DiscontinuityPoint,
  findDiscontinuities,
  isRealOn,
  suspectPoints,
} from './continuity.js';

/** One extremum of a function. */
export interface ExtremumPoint {
  /** Whether the function has a maximum or a minimum there. */
  kind: 'maximum' | 'minimum';
  /** The point as exact text, or as a decimal when no exact form is known. */
  x: string;
  /** The value of the function there, as exact text or a decimal. */
  value: string;
  /** The point as a number. */
  xApprox: number;
  /** The value as a number. */
  valueApprox: number;
  /** The extremum repeats with this period (only for a periodic function on an unbounded interval). */
  period?: string;
}

/** The part of the interval around a point that belongs to it. */
interface Candidate extends RealZero {
  readonly atLow: boolean;
  readonly atHigh: boolean;
}

/** `sign(f(point +- 1/z) - f(point))` for large `z`, or a sampled sign without an exact point. */
function sideSign(e: Sx, x: string, z: RealZero, f0: Sx | null, side: 1 | -1): number {
  if (z.exact !== null && f0 !== null) {
    try {
      const near = sxAdd(z.exact, sxMul(sxNum(side), sxPow(LIMIT_SYMBOL, SX_NEG_ONE)));
      return signAtInfinity(sxSub(sxReplaceSymbol(e, x, near), f0));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  const base = realAt(e, x, z.value);
  const h = 1e-4 * Math.max(1, Math.abs(z.value));
  const d = realAt(e, x, z.value + side * h) - base;
  return Math.abs(d) <= 1e-14 * Math.max(1, Math.abs(base)) ? 0 : Math.sign(d);
}

interface Analysis {
  e: Sx;
  x: string;
  at: RealInterval;
  candidates: Candidate[];
}

function analyse(expr: unknown, variable: unknown, interval: unknown, caller: string): Analysis {
  const x = requireVariable(variable, caller);
  const e = toSx(expr, caller);
  requireOneVariable(e, x, caller);
  const at = readInterval(interval, caller);
  const points: RealZero[] = [];
  if (sxHas(e, x)) {
    let slope: Sx;
    try {
      slope = differentiateSx(e, x);
    } catch (error) {
      if (error instanceof RangeError) throw new RangeError(`${caller}: ${error.message}`);
      throw error;
    }
    if (!sxIsZero(slope)) {
      points.push(...realZeros(sxHas(slope, x) ? slope : sxNum(1), x, at, caller));
      points.push(...suspectPoints(slope, x, at, caller));
    }
    points.push(...suspectPoints(e, x, at, caller));
  }
  const ends: RealZero[] = [];
  if (at.low !== null) ends.push({ exact: at.low, value: at.lowValue });
  if (at.high !== null) ends.push({ exact: at.high, value: at.highValue });
  const near = (a: number, b: number): boolean =>
    Number.isFinite(b) && Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b));
  const candidates = distinct([...wholePeriods(points, e, x, caller), ...ends]).map((z) => ({
    ...z,
    atLow: near(z.value, at.lowValue),
    atHigh: near(z.value, at.highValue),
  }));
  return { e, x, at, candidates };
}

/**
 * Give each periodic family of points the period of the function. `cos(x) = 0` has the period
 * `pi`, but `sin(x)` takes the values 1 and -1 there in turn.
 */
function wholePeriods(points: readonly RealZero[], e: Sx, x: string, caller: string): RealZero[] {
  const out: RealZero[] = [];
  let whole: Sx | null | undefined;
  for (const z of points) {
    if (z.period === undefined || z.exact === null) {
      out.push(z);
      continue;
    }
    if (whole === undefined) whole = periodOf(e, x);
    const ratio = whole === null ? null : sxRational(sxSimplify(sxDiv(whole, z.period)));
    if (whole === null || ratio === null) {
      throw new RangeError(
        `${caller}: the function has infinitely many critical points; give a bounded interval`
      );
    }
    // The family has ratio.den*k + j members in each period of the function.
    for (let j = 0n; j < ratio.num; j++) {
      const span = sxMul(whole, sxNum(ratio.den));
      const member = sxAdd(z.exact, sxMul(sxNum(j), z.period));
      const turns = Math.floor((sxToNumber(sxDiv(member, span)) ?? 0) + 1e-12);
      const exact = sxSub(member, sxMul(sxNum(turns), span));
      out.push({ exact, value: sxToNumber(exact) ?? NaN, period: span });
    }
  }
  return out;
}

/** The value of the function at a candidate: exact, or a double; null outside its domain. */
function valueAt(a: Analysis, z: RealZero): { exact: Sx | null; value: number } | null {
  if (z.exact !== null) {
    const v = sxValueAt(a.e, a.x, z.exact);
    if (v === null) return null;
    const value = sxToNumber(v);
    return value === null ? null : { exact: sxSimplify(v), value };
  }
  const value = realAt(a.e, a.x, z.value);
  return Number.isFinite(value) ? { exact: null, value } : null;
}

function localPoints(a: Analysis): ExtremumPoint[] {
  const out: ExtremumPoint[] = [];
  for (const z of a.candidates) {
    const v = valueAt(a, z);
    if (v === null) continue;
    const signs: number[] = [];
    if (!z.atLow) signs.push(sideSign(a.e, a.x, z, v.exact, -1));
    if (!z.atHigh) signs.push(sideSign(a.e, a.x, z, v.exact, 1));
    const defined = signs.filter((s) => !Number.isNaN(s));
    if (defined.length === 0 || defined.includes(0)) continue;
    const kind = defined.every((s) => s > 0)
      ? 'minimum'
      : defined.every((s) => s < 0)
        ? 'maximum'
        : null;
    if (kind === null) continue;
    out.push({
      kind,
      x: z.exact === null ? String(z.value) : printSx(z.exact),
      value: v.exact === null ? String(v.value) : printSx(v.exact),
      xApprox: z.value,
      valueApprox: v.value,
      ...(z.period === undefined ? {} : { period: printSx(z.period) }),
    });
  }
  return out;
}

const limitNumber = (v: LimitValue): number =>
  v.kind === 'infinite' ? v.sign * Infinity : (sxToNumber(v.value) ?? NaN);

/** The values that the function approaches but need not take: at infinity and at breaks. */
function openValues(a: Analysis, breaks: readonly DiscontinuityPoint[], caller: string): number[] {
  const out: number[] = [];
  for (const end of [-1, 1] as const) {
    if (Number.isFinite(end < 0 ? a.at.lowValue : a.at.highValue)) continue;
    if (Number.isNaN(realAt(a.e, a.x, end * 1e6)) && Number.isNaN(realAt(a.e, a.x, end * 50)))
      continue;
    try {
      out.push(limitNumber(oneSidedLimit(a.e, a.x, end)));
    } catch (error) {
      if (error instanceof OscillationError && a.candidates.some((c) => c.period !== undefined)) {
        continue;
      }
      if (error instanceof RangeError) {
        throw new RangeError(
          `${caller}: cannot decide the behaviour at infinity: ${error.message}`
        );
      }
      throw error;
    }
  }
  for (const b of breaks) {
    for (const side of [b.left, b.right]) {
      if (side === null) continue;
      out.push(
        side === 'Infinity'
          ? Infinity
          : side === '-Infinity'
            ? -Infinity
            : Number(evaluateText(side))
      );
    }
    if (b.kind === 'oscillating') {
      throw new RangeError(`${caller}: the function oscillates without a limit at ${b.x}`);
    }
  }
  return out;
}

const evaluateText = (text: string): number => sxToNumber(toSx(text, 'extrema')) ?? NaN;

function globalPoints(a: Analysis, wanted: 'maximum' | 'minimum', caller: string): ExtremumPoint[] {
  const sign = wanted === 'maximum' ? 1 : -1;
  const values: Array<{ z: Candidate; exact: Sx | null; value: number }> = [];
  for (const z of a.candidates) {
    const v = valueAt(a, z);
    if (v !== null) values.push({ z, ...v });
  }
  if (values.length === 0) return [];
  const breaks = findDiscontinuities(a.e, a.x, a.at, caller);
  const best = Math.max(...values.map((v) => sign * v.value));
  const slack = 1e-11 * Math.max(1, Math.abs(best));
  for (const v of openValues(a, breaks, caller)) if (sign * v > best + slack) return [];
  return values
    .filter((v) => sign * v.value >= best - slack)
    .map(({ z, exact, value }) => ({
      kind: wanted,
      x: z.exact === null ? String(z.value) : printSx(z.exact),
      value: exact === null ? String(value) : printSx(exact),
      xApprox: z.value,
      valueApprox: value,
      ...(z.period === undefined ? {} : { period: printSx(z.period) }),
    }));
}

/**
 * All local extrema of a function on an interval, in ascending order of the point (Mathcad
 * `localExtrema`).
 *
 * The candidates are the zeros of the derivative, the points without a derivative (`abs(x)` at
 * 0) and the ends of the interval. Exact one-sided expansions decide between a maximum, a
 * minimum and neither, so a flat inflection such as 0 for `x^3` is left out and 0 for `x^4` is a
 * minimum. An end of the interval counts as an extremum of the function on that interval.
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param interval - Closed interval `[low, high]` with numbers, exact text or infinities
 *   (default: the whole real line)
 * @returns Exact points and values. A periodic function on an unbounded interval gives one
 *   representative of each family with its period.
 *
 * @example
 * localExtrema('x^3 - 3*x', 'x')
 * // => maximum 2 at -1, minimum -2 at 1
 */
export function localExtrema(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  return localPoints(analyse(expr, variable, interval, 'localExtrema'));
}

/**
 * The local maxima of a function on an interval (Mathcad `localMaxima`). See
 * {@link localExtrema}.
 */
export function localMaxima(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  return localPoints(analyse(expr, variable, interval, 'localMaxima')).filter(
    (p) => p.kind === 'maximum'
  );
}

/**
 * The local minima of a function on an interval (Mathcad `localMinima`). See
 * {@link localExtrema}.
 */
export function localMinima(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  return localPoints(analyse(expr, variable, interval, 'localMinima')).filter(
    (p) => p.kind === 'minimum'
  );
}

/**
 * The points at which a function takes its largest value on an interval (Mathcad
 * `globalMaxima`).
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param interval - Closed interval `[low, high]` (default: the whole real line)
 * @returns Every point with the largest value; an empty list when the function has no largest
 *   value because it grows without bound or only approaches its supremum
 *
 * @example
 * globalMaxima('x*exp(-x)', 'x') // => [{ kind: 'maximum', x: '1', value: 'exp(-1)', ... }]
 */
export function globalMaxima(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  return globalPoints(analyse(expr, variable, interval, 'globalMaxima'), 'maximum', 'globalMaxima');
}

/**
 * The points at which a function takes its smallest value on an interval (Mathcad
 * `globalMinima`). See {@link globalMaxima}.
 *
 * @example
 * globalMinima('x^2 - 2*x', 'x') // => [{ kind: 'minimum', x: '1', value: '-1', ... }]
 */
export function globalMinima(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  return globalPoints(analyse(expr, variable, interval, 'globalMinima'), 'minimum', 'globalMinima');
}

/**
 * The global minima and maxima of a function on an interval, in ascending order of the point
 * (Mathcad `globalExtrema`). See {@link globalMaxima}.
 */
export function globalExtrema(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): ExtremumPoint[] {
  const a = analyse(expr, variable, interval, 'globalExtrema');
  return [
    ...globalPoints(a, 'minimum', 'globalExtrema'),
    ...globalPoints(a, 'maximum', 'globalExtrema'),
  ].sort((p, q) => p.xApprox - q.xApprox);
}

/** Options of {@link FunctionMonotonicity}. */
export interface MonotonicityOptions {
  /** Closed interval `[low, high]`; default: the whole real line. */
  domain?: readonly [IntervalEnd, IntervalEnd];
  /** Require a strictly increasing or decreasing function. Default false. */
  strict?: boolean;
}

/** `1` nondecreasing, `-1` nonincreasing, `0` constant, `null` none of them. */
export type MonotonicityResult = 1 | -1 | 0 | null;

/**
 * The monotonicity of a real function (Wolfram `FunctionMonotonicity`).
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param options - Domain and strictness
 * @returns `1` for a nondecreasing function, `-1` for a nonincreasing one, `0` for a constant
 *   and `null` when it is none of them on the whole domain. A pole inside the domain gives
 *   `null` when the function jumps back, as `1/x` does.
 * @throws RangeError when the function is not real on the whole domain
 *
 * @example
 * FunctionMonotonicity('x^3 + x', 'x')                          // => 1
 * FunctionMonotonicity('x^2', 'x', { domain: [-3, 0] })         // => -1
 * FunctionMonotonicity('floor(x)', 'x', { domain: [0, 4], strict: true }) // => null
 */
export function FunctionMonotonicity(
  expr: string,
  variable: string,
  options: MonotonicityOptions = {}
): MonotonicityResult {
  const caller = 'FunctionMonotonicity';
  const a = analyse(expr, variable, options.domain ?? onePeriodOfSlope(expr, variable), caller);
  const { e, x, at } = a;
  const breaks = a.candidates.map((c) => c.value);
  if (!isRealOn(e, x, at, breaks)) {
    throw new RangeError(`${caller}: the function is not real on the whole domain`);
  }
  if (!sxHas(e, x) || sxIsZero(differentiateSx(e, x))) {
    // The derivative is zero: a constant, or a step function that needs its jumps.
    if (findDiscontinuities(e, x, at, caller).length === 0)
      return options.strict === true ? null : 0;
  }
  const seen = new Set<number>();
  if (a.candidates.some((c) => c.period !== undefined)) {
    // A periodic function that is not constant goes up and down, or jumps back.
    return null;
  }
  const low = Number.isFinite(at.lowValue) ? at.lowValue : Math.min(0, ...breaks) - 20;
  const high = Number.isFinite(at.highValue) ? at.highValue : Math.max(0, ...breaks) + 20;
  const points = [low, ...breaks.filter((b) => b > low && b < high), high].sort((p, q) => p - q);
  const slope = differentiateSx(e, x);
  // The zeros of the slope are candidates, so a zero between two of them is a flat piece.
  let flat = false;
  for (let i = 0; i + 1 < points.length; i++) {
    const m = points[i] + (points[i + 1] - points[i]) * 0.5281;
    const d = realAt(slope, x, m);
    flat ||= d === 0;
    seen.add(Math.sign(d));
  }
  for (const b of findDiscontinuities(e, x, at, caller)) {
    const z = a.candidates.find((c) => Math.abs(c.value - b.approx) < 1e-12);
    const value = z === undefined ? null : valueAt(a, z);
    const chain = [b.left, value === null ? null : String(value.value), b.right]
      .filter((t): t is string => t !== null)
      .map((t) => (/Infinity/.test(t) ? Number(t) : evaluateText(t)));
    for (let i = 0; i + 1 < chain.length; i++) seen.add(Math.sign(chain[i + 1] - chain[i]));
  }
  seen.delete(0);
  if (seen.size === 0) return options.strict === true ? null : 0;
  if (seen.size > 1 || (options.strict === true && flat)) return null;
  return seen.has(1) ? 1 : -1;
}

/**
 * One period of the derivative when only the derivative is periodic, as for `x + sin(x)`: the
 * sign of the derivative there decides the whole line. Otherwise undefined.
 */
function onePeriodOfSlope(expr: string, variable: string): [string, string] | undefined {
  const caller = 'FunctionMonotonicity';
  const x = requireVariable(variable, caller);
  const e = toSx(expr, caller);
  requireOneVariable(e, x, caller);
  if (!sxHas(e, x) || periodOf(e, x) !== null) return undefined;
  const parts: Sx[] = [];
  partPeriods(e, x, parts);
  if (
    parts.length === 0 ||
    suspectPoints(e, x, readInterval(undefined, caller), caller).length > 0
  ) {
    return undefined;
  }
  const p = periodOf(differentiateSx(e, x), x);
  return p === null ? undefined : ['0', printSx(p)];
}

/** Collect the periods of the periodic parts of `e` in `x`. */
function partPeriods(e: Sx, x: string, out: Sx[]): void {
  const linearSlope = (u: Sx): Sx | null => {
    const c = sxCoefficients(u, x);
    return c !== null && c.length === 2 ? c[1] : null;
  };
  const visit = (n: Sx): void => {
    if (!sxHas(n, x)) return;
    if (n.kind === 'call') {
      const slope = linearSlope(n.args[0]);
      if (slope !== null) {
        const size = sxSimplify(sxCall('abs', slope));
        if (['sin', 'cos', 'sec', 'csc'].includes(n.fn)) {
          out.push(sxDiv(sxMul(SX_TWO, SX_PI), size));
          return;
        }
        if (n.fn === 'tan' || n.fn === 'cot') {
          out.push(sxDiv(SX_PI, size));
          return;
        }
        if (n.fn === 'floor' || n.fn === 'ceil' || n.fn === 'round') {
          out.push(sxDiv(sxNum(1), size));
          return;
        }
        if (n.fn === 'exp') {
          const c = sxCoefficients(slope, 'i');
          if (c !== null && c.length === 2 && sxIsZero(c[0])) {
            out.push(sxDiv(sxMul(SX_TWO, SX_PI), sxSimplify(sxCall('abs', c[1]))));
          }
          return;
        }
      }
    }
    sxMapChildren(n, (c) => {
      visit(c);
      return c;
    });
  };
  visit(e);
}

const gcdBig = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcdBig(b, a % b));

/**
 * The smallest positive period of a function (Wolfram `FunctionPeriod`).
 *
 * The period is found from the sines, cosines, tangents, steps and complex exponentials of a
 * linear argument, and is then tested at sample points together with its fractions, so
 * `sin(x)^2` has the period `pi`.
 *
 * @param expr - Expression
 * @param variable - Name of the variable
 * @returns The period as exact text; `'0'` when the function is not periodic (or constant)
 *
 * @example
 * FunctionPeriod('sin(2*x) + cos(3*x)', 'x') // => '2*pi'
 * FunctionPeriod('sin(x)^2', 'x')            // => 'pi'
 * FunctionPeriod('sin(x) + sin(pi*x)', 'x')  // => '0'
 */
export function FunctionPeriod(expr: string, variable: string): string {
  const x = requireVariable(variable, 'FunctionPeriod');
  const period = periodOf(toSx(expr, 'FunctionPeriod'), x);
  return period === null ? '0' : printSx(period);
}

/** The smallest period of `e` in `x`, or null. */
function periodOf(e: Sx, x: string): Sx | null {
  const parts: Sx[] = [];
  partPeriods(e, x, parts);
  if (parts.length === 0) return null;
  // The common period is parts[0] times the least common multiple of the ratios.
  let num = 1n;
  let den = 1n;
  for (const p of parts) {
    const r = sxRational(sxSimplify(sxDiv(p, parts[0])));
    if (r === null || r.num <= 0n) return null;
    // lcm(num/den, r) for reduced fractions is lcm(num, r.num)/gcd(den, r.den).
    num = (num / gcdBig(num, r.num)) * r.num;
    den = gcdBig(den, r.den);
  }
  const common = sxMul(parts[0], sxNum(num, den));
  const repeats = (p: Sx): boolean => sameFunction(sxReplaceSymbol(e, x, sxAdd(sxSym(x), p)), e);
  if (!repeats(common)) return null;
  let best = common;
  for (let round = 0; round < 6; round++) {
    const k = [2, 3, 5, 7, 11, 13].find((q) => repeats(sxMul(best, sxNum(1, q))));
    if (k === undefined) break;
    best = sxMul(best, sxNum(1, k));
  }
  return sxSimplify(best);
}

/** Equality at generic points: a function of a period holds steps, which no identity rule reads. */
function sameFunction(a: Sx, b: Sx): boolean {
  const d = sxSub(a, b);
  if (d.kind === 'num') return d.value.num === 0n;
  return sxIsZero(d);
}

/** Result of {@link functionAnalysis}. */
export interface FunctionAnalysis {
  /** True when the function is real and continuous on the whole interval. */
  continuous: boolean;
  /** The discontinuities. */
  discontinuities: DiscontinuityPoint[];
  /** Local extrema. */
  localExtrema: ExtremumPoint[];
  /** Global extrema. */
  globalExtrema: ExtremumPoint[];
  /** The zeros of the function as text. */
  zeros: string[];
  /** The limits at the ends of an unbounded interval, as `[-Infinity end, Infinity end]`. */
  endBehaviour: [string | null, string | null];
}

/**
 * Continuity, discontinuities, extrema, zeros and end behaviour of a function in one call
 * (Mathcad function analysis).
 *
 * @param expr - Expression in one variable
 * @param variable - Name of the variable
 * @param interval - Closed interval `[low, high]` (default: the whole real line)
 *
 * @example
 * functionAnalysis('x^3 - 3*x', 'x').zeros // => ['-sqrt(3)', '0', 'sqrt(3)']
 */
export function functionAnalysis(
  expr: string,
  variable: string,
  interval?: readonly [IntervalEnd, IntervalEnd]
): FunctionAnalysis {
  const caller = 'functionAnalysis';
  const a = analyse(expr, variable, interval, caller);
  const { e, x, at } = a;
  const discontinuities = findDiscontinuities(e, x, at, caller);
  const breaks = a.candidates.map((c) => c.value);
  const end = (sign: 1 | -1, open: boolean): string | null => {
    if (!open) return null;
    try {
      const v = oneSidedLimit(e, x, sign);
      return v.kind === 'infinite' ? (v.sign > 0 ? 'Infinity' : '-Infinity') : printSx(v.value);
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  };
  const zeros = sxHas(e, x) ? realZeros(e, x, at, caller) : [];
  return {
    continuous: discontinuities.length === 0 && isRealOn(e, x, at, breaks),
    discontinuities,
    localExtrema: localPoints(a),
    globalExtrema: [
      ...globalPoints(a, 'minimum', caller),
      ...globalPoints(a, 'maximum', caller),
    ].sort((p, q) => p.xApprox - q.xApprox),
    zeros: zeros
      .filter((z) => z.exact === null || sxConstantSign(z.exact) !== null)
      .map((z) => (z.exact === null ? String(z.value) : printSx(z.exact))),
    endBehaviour: [end(-1, at.lowValue === -Infinity), end(1, at.highValue === Infinity)],
  };
}
