/**
 * Rewriting of elementary functions for the limit algorithm.
 *
 * Gruntz's algorithm knows `exp`, `log`, powers and functions with a power series. This file
 * writes the other elementary functions of the parser with them: `hypot`, the odd roots, the
 * reciprocal inverse functions, `atan2`, and the functions that are decided by a sign (`abs`,
 * `sign`, `min`, `max`, `floor`, `ceil`, `round`, `fix`, `mod`).
 *
 * @packageDocumentation
 */

import {
  SX_HALF,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_TWO,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxHas,
  sxInteger,
  sxIsOneNum,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSub,
} from './sx.js';
import { sxIsZero, sxToNumber } from './sx-text.js';
import { sxSimplify } from './sx-rational.js';

/** The value of a limit: a finite exact value, or an infinity with a sign. */
export type LimitValue =
  | { readonly kind: 'finite'; readonly value: Sx }
  | { readonly kind: 'infinite'; readonly sign: 1 | -1 };

/** What the rewriting needs from the limit algorithm; both may throw a RangeError. */
export interface LimitRules {
  /** The symbol that tends to infinity. */
  symbol: string;
  /** The sign of an expression for all large values of the symbol. */
  sign: (e: Sx) => -1 | 0 | 1;
  limit: (e: Sx) => LimitValue;
}

/** `u - floor(u)` for a growing `u`: a part between 0 and 1 without a limit. */
export const FRACTIONAL_PART = 'fractional_part_';

const RECIPROCAL_INVERSE: Readonly<Record<string, string>> = {
  asec: 'acos',
  acsc: 'asin',
  acot: 'atan',
  asech: 'acosh',
  acsch: 'asinh',
  acoth: 'atanh',
};

/** Bounds of an expression that hold for every value of the symbol, or null. */
export function boundsOf(e: Sx, symbol: string): [number, number] | null {
  if (!sxHas(e, symbol)) {
    const v = sxToNumber(e);
    return v === null ? null : [v, v];
  }
  if (e.kind === 'call') {
    if (e.fn === 'sin' || e.fn === 'cos') return [-1, 1];
    if (e.fn === FRACTIONAL_PART) return [0, 1];
    if (e.fn === 'atan') return [-Math.PI / 2, Math.PI / 2];
    if (e.fn === 'tanh' || e.fn === 'erf') return [-1, 1];
    if (e.fn === 'exp' || e.fn === 'log') {
      const inner = boundsOf(e.args[0], symbol);
      if (e.fn === 'exp')
        return inner === null ? [0, Infinity] : [Math.exp(inner[0]), Math.exp(inner[1])];
      return inner !== null && inner[0] > 0 ? [Math.log(inner[0]), Math.log(inner[1])] : null;
    }
    if (e.fn === 'abs') {
      const inner = boundsOf(e.args[0], symbol);
      return [0, inner === null ? Infinity : Math.max(-inner[0], inner[1])];
    }
    return null;
  }
  if (e.kind === 'add' || e.kind === 'mul') {
    const parts = (e.kind === 'add' ? e.terms : e.factors).map((x) => boundsOf(x, symbol));
    let out: [number, number] = e.kind === 'add' ? [0, 0] : [1, 1];
    for (const p of parts) {
      if (p === null) return null;
      if (e.kind === 'add') out = [out[0] + p[0], out[1] + p[1]];
      else {
        const corners = [out[0] * p[0], out[0] * p[1], out[1] * p[0], out[1] * p[1]];
        out = [Math.min(...corners), Math.max(...corners)];
      }
    }
    return out.some(Number.isNaN) ? null : out;
  }
  if (e.kind === 'pow') {
    const n = sxInteger(e.exp);
    const base = boundsOf(e.base, symbol);
    if (n === null || n <= 0 || base === null) return null;
    const ends = [base[0] ** n, base[1] ** n];
    const low = n % 2 === 0 && base[0] < 0 && base[1] > 0 ? 0 : Math.min(...ends);
    return [low, Math.max(...ends)];
  }
  return null;
}

/** The sign of `e` for all large values, also for a bounded oscillation such as `sin(x) - 2`. */
function signOf(e: Sx, rules: LimitRules): -1 | 0 | 1 {
  const bounds = boundsOf(e, rules.symbol);
  if (bounds !== null) {
    if (bounds[0] > 0) return 1;
    if (bounds[1] < 0) return -1;
  }
  return rules.sign(e);
}

/** `floor(u)` for all large values of the symbol, or null when the limit of `u` is not known. */
function floorOf(u: Sx, rules: LimitRules): Sx | null {
  const to = rules.limit(u);
  if (to.kind === 'infinite') return sxSub(u, sxCall(FRACTIONAL_PART, u));
  const value = sxSimplify(to.value);
  const v = sxToNumber(value);
  if (v === null) return null;
  const nearest = sxNum(BigInt(Math.round(v)));
  if (!sxIsZero(sxSub(value, nearest))) {
    // Too close to an integer to tell the side in doubles
    if (Math.abs(v - Math.round(v)) <= 1e-9 * Math.max(1, Math.abs(v))) return null;
    return sxNum(BigInt(Math.floor(v)));
  }
  return signOf(sxSub(u, nearest), rules) < 0 ? sxSub(nearest, SX_ONE) : nearest;
}

function extreme(args: readonly Sx[], wanted: 1 | -1, rules: LimitRules): Sx {
  return args.reduce((a, b) => (signOf(sxSub(b, a), rules) === wanted ? b : a));
}

function angleOf(y: Sx, x: Sx, rules: LimitRules): Sx {
  const sx = signOf(x, rules);
  const sy = signOf(y, rules);
  if (sx === 0) return sxMul(sxNum(sy, 2), SX_PI);
  const angle = sxCall('atan', sxDiv(y, x));
  if (sx > 0) return angle;
  return sy < 0 ? sxSub(angle, SX_PI) : sxAdd(angle, SX_PI);
}

function rewriteCall(fn: string, args: readonly Sx[], rules: LimitRules): Sx | null {
  if (fn === 'hypot' && args.length > 0) {
    return sxPow(sxAdd(...args.map((a) => sxPow(a, SX_TWO))), SX_HALF);
  }
  if ((fn === 'max' || fn === 'min') && args.length > 0) {
    return extreme(args, fn === 'max' ? 1 : -1, rules);
  }
  if (args.length === 2) {
    const [a, b] = args;
    if (fn === 'atan2') return angleOf(a, b, rules);
    if (fn === 'mod') {
      const whole = floorOf(sxDiv(a, b), rules);
      return whole === null ? null : sxSub(a, sxMul(b, whole));
    }
    return null;
  }
  if (args.length !== 1) return null;
  const u = args[0];
  if (Object.hasOwn(RECIPROCAL_INVERSE, fn)) {
    return sxCall(RECIPROCAL_INVERSE[fn], sxPow(u, SX_NEG_ONE));
  }
  switch (fn) {
    case 'abs':
      return sxMul(sxNum(signOf(u, rules)), u);
    case 'sign':
      return sxNum(signOf(u, rules));
    case 'cbrt': {
      const s = signOf(u, rules);
      if (s === 0) return SX_ZERO;
      return sxMul(sxNum(s), sxPow(sxMul(sxNum(s), u), sxNum(1, 3)));
    }
    case 'floor':
      return floorOf(u, rules);
    case 'ceil': {
      const down = floorOf(sxNeg(u), rules);
      return down === null ? null : sxNeg(down);
    }
    case 'fix': {
      const s = signOf(u, rules);
      const size = floorOf(sxMul(sxNum(s), u), rules);
      return size === null ? null : sxMul(sxNum(s), size);
    }
    case 'round': {
      // Half away from zero, as `round` evaluates
      const s = signOf(u, rules);
      const size = floorOf(sxAdd(sxMul(sxNum(s), u), SX_HALF), rules);
      return size === null ? null : sxMul(sxNum(s), size);
    }
    default:
      return null;
  }
}

/**
 * Rewrite the elementary functions in `e` that the limit algorithm has no rule for. A call whose
 * sign or limit cannot be decided stays as it is.
 */
export function rewriteElementary(e: Sx, rules: LimitRules): Sx {
  if (!sxHas(e, rules.symbol)) return e;
  const mapped = sxMapChildren(e, (c) => rewriteElementary(c, rules));
  if (mapped.kind !== 'call') return mapped;
  try {
    return rewriteCall(mapped.fn, mapped.args, rules) ?? mapped;
  } catch (error) {
    if (error instanceof RangeError) return mapped;
    throw error;
  }
}

/** Functions that are continuous on the real axis. */
const CONTINUOUS = /* @__PURE__ */ new Set([
  'sin',
  'cos',
  'exp',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'abs',
  'erf',
  'erfc',
  'sech',
  'cbrt',
  'airyAi',
  'airyAiPrime',
  'airyBi',
  'airyBiPrime',
  'fresnelC',
  'fresnelS',
  'sinIntegral',
]);

/** Whether a function is continuous at the real value `v`. */
function isContinuousAt(fn: string, v: number): boolean {
  if (CONTINUOUS.has(fn)) return true;
  switch (fn) {
    case 'log':
    case 'gamma':
    case 'digamma':
      return v > 1e-9;
    case 'asin':
    case 'acos':
    case 'atanh':
      return Math.abs(v) < 1 - 1e-9;
    case 'acosh':
      return v > 1 + 1e-9;
    case 'tan':
    case 'sec':
      return Math.abs(Math.cos(v)) > 1e-9;
    case 'cot':
    case 'csc':
      return Math.abs(Math.sin(v)) > 1e-9;
    case 'coth':
    case 'csch':
      return Math.abs(v) > 1e-9;
    default:
      return false;
  }
}

const finite = (value: Sx): LimitValue => ({ kind: 'finite', value });

/** The limit of `fn(u)` for `u` tending to an infinity, or null. */
function callAtInfinity(fn: string, sign: 1 | -1): LimitValue | null {
  switch (fn) {
    case 'exp':
      return sign > 0 ? { kind: 'infinite', sign: 1 } : finite(SX_ZERO);
    case 'log':
    case 'acosh':
      return sign > 0 ? { kind: 'infinite', sign: 1 } : null;
    case 'cosh':
    case 'abs':
      return { kind: 'infinite', sign: 1 };
    case 'sinh':
    case 'asinh':
    case 'cbrt':
      return { kind: 'infinite', sign };
    case 'atan':
      return finite(sxMul(sxNum(sign, 2), SX_PI));
    case 'tanh':
    case 'erf':
      return finite(sxNum(sign));
    case 'airyAi':
      return finite(SX_ZERO);
    case 'airyBi':
      return sign > 0 ? { kind: 'infinite', sign: 1 } : finite(SX_ZERO);
    case 'fresnelC':
    case 'fresnelS':
      return finite(sxNum(sign, 2));
    case 'sinIntegral':
      return finite(sxMul(sxNum(sign, 2), SX_PI));
    default:
      return null;
  }
}

/**
 * The limit of a function or a power of an argument that has the limit `to`, by continuity, or
 * null when continuity does not decide it.
 */
export function limitByContinuity(e: Sx, to: LimitValue): LimitValue | null {
  if (e.kind === 'call' && e.args.length === 1) {
    if (to.kind === 'infinite') return callAtInfinity(e.fn, to.sign);
    const v = sxToNumber(to.value);
    return v !== null && isContinuousAt(e.fn, v) ? finite(sxCall(e.fn, to.value)) : null;
  }
  if (e.kind !== 'pow') return null;
  const n = sxInteger(e.exp);
  const p = sxToNumber(e.exp);
  if (p === null || p === 0) return null;
  if (to.kind === 'infinite') {
    if (p < 0 && (to.sign > 0 || n !== null)) return finite(SX_ZERO);
    if (to.sign > 0) return { kind: 'infinite', sign: 1 };
    return n === null ? null : { kind: 'infinite', sign: n % 2 === 0 ? 1 : -1 };
  }
  const v = sxToNumber(to.value);
  if (v === null) return null;
  const inside = v > 1e-9 || (n !== null && (n > 0 || v < -1e-9));
  return inside ? finite(sxIsOneNum(e.exp) ? to.value : sxPow(to.value, e.exp)) : null;
}

/** Replace the {@link FRACTIONAL_PART} calls, so that the expression can be evaluated. */
export function withFloors(e: Sx): Sx {
  if (e.kind === 'num' || e.kind === 'sym') return e;
  const mapped = sxMapChildren(e, withFloors);
  if (mapped.kind !== 'call' || mapped.fn !== FRACTIONAL_PART) return mapped;
  return sxSub(mapped.args[0], sxCall('floor', mapped.args[0]));
}
