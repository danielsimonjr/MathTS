/**
 * Exact limits: the Wolfram-style {@link Limit} and the limits of sequences.
 *
 * @packageDocumentation
 */

import type { AssumptionInput } from '../../../../functions/src/typed/algebra/assumptions-store.js';
import {
  type Sx,
  sxAdd,
  sxCall,
  sxHas,
  sxMapChildren,
  sxMul,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceKeys,
  sxReplaceSymbol,
  sxSub,
  sxSym,
  SX_I,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_TWO,
} from '../exact-expression/sx.js';
import {
  printSx,
  requireVariable,
  sxConstantSign,
  sxIsZero,
  sxToNumber,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxCoefficients } from '../exact-expression/sx-rational.js';
import { applyAssumptions } from '../exact-expression/sx-assumptions.js';
import {
  type LimitPoint,
  type LimitSide,
  type LimitValue,
  isComplexConstant,
  OscillationError,
  oneSidedLimit,
  sameLimit,
  UndecidedLimitError,
} from '../exact-expression/gruntz.js';

/** Options of {@link Limit}. */
export interface LimitOptions {
  /** `'both'` (default), `'left'` (from below) or `'right'` (from above). */
  direction?: 'both' | 'left' | 'right';
  /** Facts about the parameters, such as `'a > 0'` or `{ a: 'positive' }`. */
  assumptions?: AssumptionInput;
}

/** Text of a limit that does not exist. */
const NO_LIMIT = 'Indeterminate';

const INFINITY_TEXT = /^([+-]?)\s*(?:Infinity|inf|oo)$/i;

/** Read the point of a limit: an infinity or an exact value. @internal */
export function readLimitPoint(value: unknown, caller: string): LimitPoint {
  if (value === Infinity) return 1;
  if (value === -Infinity) return -1;
  if (typeof value === 'string') {
    const m = INFINITY_TEXT.exec(value.trim());
    if (m !== null) return m[1] === '-' ? -1 : 1;
  }
  return toSx(value, caller, 'point');
}

/** Write the value of a limit as text. @internal */
export function limitText(v: LimitValue, restore: (e: Sx) => Sx = (e) => e): string {
  if (v.kind === 'infinite') return v.sign > 0 ? 'Infinity' : '-Infinity';
  return printSx(restore(v.value));
}

/** The double value of a limit; NaN for a value that is not real. */
function limitNumber(v: LimitValue): number {
  if (v.kind === 'infinite') return v.sign * Infinity;
  return sxToNumber(v.value) ?? NaN;
}

/** Both one-sided limits, or the single limit at an infinite point. */
function sidesOf(
  e: Sx,
  variable: string,
  point: LimitPoint,
  direction: 'both' | 'left' | 'right'
): LimitValue[] {
  const sides: LimitSide[] =
    typeof point === 'number' ? ['right'] : direction === 'both' ? ['left', 'right'] : [direction];
  return sides.map((side) => oneSidedLimit(e, variable, point, side));
}

/**
 * The exact limit as a double, for the numeric `limit`: NaN when it does not exist, and null when
 * the exact method cannot decide. @internal
 */
export function exactLimitNumber(
  expr: string,
  variable: string,
  point: number,
  direction?: 'left' | 'right'
): number | null {
  try {
    const e = toSx(expr, 'limit');
    const values = sidesOf(e, variable, readLimitPoint(point, 'limit'), direction ?? 'both');
    if (values.some((v) => v.kind === 'finite' && isComplexConstant(v.value))) return null;
    if (values.length === 2 && !sameLimit(values[0], values[1])) return NaN;
    const value = limitNumber(values[values.length - 1]);
    return Number.isNaN(value) ? null : value;
  } catch (error) {
    if (error instanceof OscillationError) return NaN;
    if (error instanceof RangeError || error instanceof SyntaxError || error instanceof TypeError) {
      return null;
    }
    throw error;
  }
}

/**
 * The exact limit of an expression as a variable tends to a point (Wolfram `Limit`).
 *
 * The method is Gruntz's algorithm over exact series, so `(1 + 1/x)^x` gives `e` and
 * `(x! / x^x)^(1/x)` gives `exp(-1)`. For decimal answers use {@link limit}.
 *
 * @param expr - Expression string
 * @param variable - Variable that moves
 * @param point - Number, exact text (`'pi/2'`) or an infinity (`Infinity`, `'-Infinity'`)
 * @param options - Direction and assumptions
 * @returns Exact text; `'Infinity'` or `'-Infinity'`; `'Indeterminate'` when the limit does not
 *   exist (the two sides differ, or the expression oscillates)
 * @throws RangeError when the method cannot decide, for example when the sign of a parameter
 *   matters and no assumption gives it
 *
 * @example
 * Limit('(1 + a/x)^x', 'x', Infinity)                         // => 'exp(a)'
 * Limit('a*x', 'x', Infinity, { assumptions: 'a < 0' })       // => '-Infinity'
 * Limit('abs(x)/x', 'x', 0, { direction: 'left' })            // => '-1'
 */
export function Limit(
  expr: string | number,
  variable: string,
  point: string | number,
  options: LimitOptions = {}
): string {
  const name = requireVariable(variable, 'Limit');
  const direction = options.direction ?? 'both';
  if (direction !== 'both' && direction !== 'left' && direction !== 'right') {
    throw new TypeError(`Limit: direction must be 'both', 'left' or 'right'`);
  }
  const at = readLimitPoint(point, 'Limit');
  const facts = applyAssumptions(toSx(expr, 'Limit'), options.assumptions, [name]);
  let values: LimitValue[];
  try {
    values = sidesOf(facts.expression, name, at, direction);
  } catch (error) {
    if (error instanceof OscillationError) return NO_LIMIT;
    if (error instanceof UndecidedLimitError) {
      throw new RangeError(`Limit: cannot decide the limit of ${String(expr)}: ${error.message}`);
    }
    throw error;
  }
  if (values.length === 2 && !sameLimit(values[0], values[1])) return NO_LIMIT;
  return limitText(values[values.length - 1], facts.restore);
}

// ---------------------------------------------------------------------------
// Limits of sequences
// ---------------------------------------------------------------------------

/** Options of {@link DiscreteLimit}, {@link DiscreteMaxLimit} and {@link DiscreteMinLimit}. */
export interface DiscreteLimitOptions {
  /** Facts about the parameters, such as `'a > 0'`. */
  assumptions?: AssumptionInput;
}

/** The largest period of the residue classes that are examined one by one. */
const MAX_PERIOD = 720;

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));

/**
 * The period of the parts of `e` that repeat for integer `n`: `(-1)^n`, `i^n`, and sine and
 * cosine of a rational multiple of `pi*n`. An oscillation without a rational period is left in.
 */
function integerPeriod(e: Sx, n: string): number {
  let period = 1n;
  const include = (p: bigint): void => {
    const next = (period / gcd(period, p)) * p;
    if (next <= BigInt(MAX_PERIOD)) period = next;
  };
  const visit = (x: Sx): void => {
    if (!sxHas(x, n)) return;
    if (x.kind === 'pow' && !sxHas(x.base, n)) {
      const line = sxCoefficients(x.exp, n);
      const slope = line !== null && line.length === 2 ? sxRational(line[1]) : null;
      if (slope !== null && slope.den === 1n) {
        if (x.base.key === SX_I.key) include(4n);
        else if (sxConstantSign(x.base) === -1) include(2n);
      }
    }
    if (x.kind === 'call' && ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'].includes(x.fn)) {
      const line = sxCoefficients(x.args[0], n);
      if (line !== null && line.length === 2) {
        const turn = sxRational(sxMul(line[1], sxPow(SX_PI, SX_NEG_ONE)));
        // sin(p/q*pi*n) repeats after 2q/gcd(p, 2q) steps.
        if (turn !== null) include((2n * turn.den) / gcd(turn.num, 2n * turn.den));
      }
    }
    if (x.kind === 'call' && (x.fn === 'floor' || x.fn === 'ceil' || x.fn === 'mod')) {
      const line = sxCoefficients(x.args[0], n);
      const slope = line !== null && line.length === 2 ? sxRational(line[1]) : null;
      if (slope !== null && x.fn !== 'mod') include(slope.den);
      const modulus = x.fn === 'mod' ? sxRational(x.args[1]) : null;
      if (modulus !== null && modulus.num > 0n) include(modulus.num);
    }
    sxMapChildren(x, (c) => {
      visit(c);
      return c;
    });
  };
  visit(e);
  return Number(period);
}

/** Use that `m` is an integer: `b^(p*m + r)` with b < 0, floors and trigonometric shifts. */
function onResidue(e: Sx, m: string, positive: Sx): Sx {
  const visit = (x: Sx): Sx => {
    if (!sxHas(x, m)) return x;
    const y = sxMapChildren(x, visit);
    if (y.kind === 'pow' && !sxHas(y.base, m)) {
      const line = sxCoefficients(y.exp, m);
      if (line !== null && line.length === 2) {
        const slope = sxRational(line[1]);
        if (slope !== null && slope.den === 1n) {
          // b^(k*m + r) = (b^k)^m * b^r, and b^k is positive or 1 here.
          const head = sxPow(y.base, line[1]);
          if (sxConstantSign(head) === 1) {
            const tail = sxPow(y.base, line[0]);
            const same = sxIsZero(sxSub(head, SX_ONE));
            return same ? tail : sxMul(sxPow(head, sxSym(m)), tail);
          }
        }
      }
    }
    if (y.kind === 'call') {
      const line = sxCoefficients(y.args[0], m);
      if (line !== null && line.length === 2) {
        const [r, k] = line;
        if (['sin', 'cos', 'tan', 'cot', 'sec', 'csc'].includes(y.fn)) {
          const turns = sxRational(sxMul(k, sxPow(sxMul(SX_TWO, SX_PI), SX_NEG_ONE)));
          if (turns !== null && turns.den === 1n) return sxCall(y.fn, r);
        }
        const step = sxRational(k);
        if ((y.fn === 'floor' || y.fn === 'ceil') && step !== null && step.den === 1n) {
          return sxAdd(sxMul(k, sxSym(m)), sxCall(y.fn, r));
        }
        const modulus = y.fn === 'mod' ? sxRational(y.args[1]) : null;
        const start = sxRational(r);
        if (modulus !== null && step !== null && start !== null) {
          const q = { num: step.num * modulus.den, den: step.den * modulus.num };
          if (q.num % q.den === 0n && start.den === 1n && modulus.den === 1n) {
            return sxNum(((start.num % modulus.num) + modulus.num) % modulus.num);
          }
        }
      }
    }
    return y;
  };
  return sxReplaceSymbol(visit(e), m, positive);
}

/** The limits of the subsequences `n = p*m + r` that have no rational oscillation left. */
function subsequenceLimits(e: Sx, n: string): LimitValue[] {
  const period = integerPeriod(e, n);
  const m = 'm_sequence_';
  const out: LimitValue[] = [];
  for (let r = 0; r < period; r++) {
    const step = sxAdd(sxMul(sxNum(period), sxSym(m)), sxNum(r));
    const part = onResidue(sxReplaceSymbol(e, n, step), m, sxSym(m, true));
    out.push(oneSidedLimit(part, m, 1));
  }
  return out;
}

const compareLimits = (a: LimitValue, b: LimitValue): number => {
  if (a.kind === 'infinite' && b.kind === 'infinite') return a.sign - b.sign;
  if (a.kind === 'infinite') return a.sign;
  if (b.kind === 'infinite') return -b.sign;
  const s = sxConstantSign(sxSub(a.value, b.value));
  if (s === null) throw new UndecidedLimitError('the sign of a difference is not known');
  return s;
};

/**
 * The largest and the smallest limit point of a sequence whose oscillating parts enter in one
 * linear place: `A(n)*sin(q*n) + B(n)` covers the interval `[B - |A|, B + |A|]` when `q/pi` is
 * irrational.
 */
function denseBounds(e: Sx, n: string): [LimitValue, LimitValue] | null {
  const calls = new Map<string, Sx>();
  const collect = (x: Sx): void => {
    if (x.kind === 'call' && (x.fn === 'sin' || x.fn === 'cos') && sxHas(x, n)) {
      const line = sxCoefficients(x.args[0], n);
      if (line !== null && line.length === 2) calls.set(x.key, x);
      return;
    }
    sxMapChildren(x, (c) => {
      collect(c);
      return c;
    });
  };
  collect(e);
  if (calls.size !== 1) return null;
  const [[key]] = calls;
  const wave = 'w_wave_';
  const line = sxCoefficients(sxReplaceKeys(e, new Map([[key, sxSym(wave)]])), wave);
  if (line === null || line.length !== 2) return null;
  const amplitude = oneSidedLimit(sxCall('abs', line[1]), n, 1);
  const middle = oneSidedLimit(line[0], n, 1);
  if (middle.kind === 'infinite') return amplitude.kind === 'finite' ? [middle, middle] : null;
  if (amplitude.kind === 'infinite') {
    return [
      { kind: 'infinite', sign: -1 },
      { kind: 'infinite', sign: 1 },
    ];
  }
  return [
    { kind: 'finite', value: sxSub(middle.value, amplitude.value) },
    { kind: 'finite', value: sxAdd(middle.value, amplitude.value) },
  ];
}

function sequenceBounds(
  expr: string | number,
  variable: string,
  options: DiscreteLimitOptions,
  caller: string
): { low: LimitValue; high: LimitValue; restore: (e: Sx) => Sx } {
  const name = requireVariable(variable, caller);
  const facts = applyAssumptions(toSx(expr, caller), options.assumptions, [name]);
  const e = sxReplaceSymbol(facts.expression, name, sxSym(name, true));
  let bounds: LimitValue[];
  try {
    bounds = subsequenceLimits(e, name);
  } catch (error) {
    if (!(error instanceof OscillationError)) {
      if (error instanceof UndecidedLimitError) {
        throw new RangeError(
          `${caller}: cannot decide the limit of ${String(expr)}: ${error.message}`
        );
      }
      throw error;
    }
    const wave = denseBounds(e, name);
    if (wave === null) {
      throw new RangeError(`${caller}: cannot bound the oscillation of ${String(expr)}`);
    }
    bounds = wave;
  }
  let low = bounds[0];
  let high = bounds[0];
  for (const b of bounds.slice(1)) {
    if (sameLimit(b, low) || sameLimit(b, high)) continue;
    if (compareLimits(b, low) < 0) low = b;
    if (compareLimits(b, high) > 0) high = b;
  }
  return { low, high, restore: facts.restore };
}

/**
 * The limit of a sequence as the integer `n` tends to infinity (Wolfram `DiscreteLimit`).
 *
 * The variable takes integer values only, so `sin(pi*n)` has the limit 0 and `(-1)^(2*n)` has
 * the limit 1.
 *
 * @param expr - Expression in the integer variable
 * @param variable - Integer variable
 * @param options - Assumptions about the parameters
 * @returns Exact text, `'Infinity'`, `'-Infinity'`, or `'Indeterminate'` when the sequence has
 *   more than one limit point
 *
 * @example
 * DiscreteLimit('(1 + 1/n)^n', 'n') // => 'e'
 * DiscreteLimit('(-1)^n', 'n')      // => 'Indeterminate'
 */
export function DiscreteLimit(
  expr: string | number,
  variable: string,
  options: DiscreteLimitOptions = {}
): string {
  const { low, high, restore } = sequenceBounds(expr, variable, options, 'DiscreteLimit');
  return sameLimit(low, high) ? limitText(high, restore) : NO_LIMIT;
}

/**
 * The upper limit (limit superior) of a sequence (Wolfram `DiscreteMaxLimit`).
 *
 * @param expr - Expression in the integer variable
 * @param variable - Integer variable
 * @param options - Assumptions about the parameters
 * @returns Exact text, `'Infinity'` or `'-Infinity'`
 *
 * @example
 * DiscreteMaxLimit('(-1)^n*(1 + 1/n)', 'n') // => '1'
 */
export function DiscreteMaxLimit(
  expr: string | number,
  variable: string,
  options: DiscreteLimitOptions = {}
): string {
  const { high, restore } = sequenceBounds(expr, variable, options, 'DiscreteMaxLimit');
  return limitText(high, restore);
}

/**
 * The lower limit (limit inferior) of a sequence (Wolfram `DiscreteMinLimit`).
 *
 * @param expr - Expression in the integer variable
 * @param variable - Integer variable
 * @param options - Assumptions about the parameters
 * @returns Exact text, `'Infinity'` or `'-Infinity'`
 *
 * @example
 * DiscreteMinLimit('sin(n) + 1/n', 'n') // => '-1'
 */
export function DiscreteMinLimit(
  expr: string | number,
  variable: string,
  options: DiscreteLimitOptions = {}
): string {
  const { low, restore } = sequenceBounds(expr, variable, options, 'DiscreteMinLimit');
  return limitText(low, restore);
}
