/**
 * Real zeros of an expression on an interval, exact where the equation has an exact form.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  sxAdd,
  sxFreeSymbols,
  sxHas,
  sxIsZeroNum,
  sxMul,
  sxNum,
  sxSub,
} from '../exact-expression/sx.js';
import {
  evaluateSx,
  sxConstantSign,
  sxIsZero,
  sxToNumber,
  toSx,
} from '../exact-expression/sx-text.js';
import { solveEquation, NoExactSolutionError } from '../equation-solving/exact-solve.js';
import { realRoots } from '../../../../functions/src/typed/polynomial/real-roots.js';

/** A real interval; an infinite end has the value `null` in exact form. */
export interface RealInterval {
  readonly low: Sx | null;
  readonly high: Sx | null;
  readonly lowValue: number;
  readonly highValue: number;
}

/** An end of an interval: a number, an exact text such as `'pi/2'`, or an infinity. */
export type IntervalEnd = number | string;

/** A real zero: an exact value when one is known, and its double value. */
export interface RealZero {
  readonly exact: Sx | null;
  readonly value: number;
  /** The zeros repeat with this period. Only on an unbounded interval. */
  readonly period?: Sx;
}

function readEnd(v: unknown, caller: string): { exact: Sx | null; value: number } {
  if (v === Infinity || v === -Infinity) return { exact: null, value: v };
  if (typeof v === 'string') {
    const m = /^\s*([+-]?)\s*(?:Infinity|inf|oo)\s*$/i.exec(v);
    if (m !== null) return { exact: null, value: m[1] === '-' ? -Infinity : Infinity };
  }
  const exact = toSx(v, caller, 'interval end');
  const value = sxToNumber(exact);
  if (value === null) throw new TypeError(`${caller}: an interval end must be a real constant`);
  return { exact, value };
}

/** Read `[low, high]`; the default is the whole real line. */
export function readInterval(interval: unknown, caller: string): RealInterval {
  if (interval === undefined) {
    return { low: null, high: null, lowValue: -Infinity, highValue: Infinity };
  }
  if (!Array.isArray(interval) || interval.length !== 2) {
    throw new TypeError(`${caller}: the interval must be [low, high]`);
  }
  const low = readEnd(interval[0], caller);
  const high = readEnd(interval[1], caller);
  if (!(low.value < high.value)) {
    throw new RangeError(`${caller}: the interval needs low < high`);
  }
  return { low: low.exact, high: high.exact, lowValue: low.value, highValue: high.value };
}

/** Check that the expression has no other symbol than its variable. */
export function requireOneVariable(e: Sx, variable: string, caller: string): void {
  for (const name of sxFreeSymbols(e)) {
    if (name !== variable && name !== 'pi') {
      throw new RangeError(
        `${caller}: the expression holds the symbol ${name}; give it a value first`
      );
    }
  }
}

/** The real value of `e` at `x`, or NaN. */
export function realAt(e: Sx, variable: string, x: number): number {
  try {
    const v = evaluateSx(e, { [variable]: x });
    if (Math.abs(v.im) > 1e-12 * Math.max(v.m, Math.abs(v.re), 1e-300)) return NaN;
    return v.re;
  } catch {
    return NaN;
  }
}

const inside = (v: number, at: RealInterval): boolean => {
  const slack = 1e-12 * Math.max(1, Math.abs(v));
  return v >= at.lowValue - slack && v <= at.highValue + slack;
};

const MAX_FAMILY_POINTS = 10_000;

/** The points `base + k*period` inside a bounded interval. */
function membersInside(base: Sx, period: Sx, at: RealInterval, caller: string): RealZero[] {
  const b = sxToNumber(base);
  const p = sxToNumber(period);
  if (b === null || p === null || p <= 0) return [];
  const from = Math.ceil((at.lowValue - b) / p - 1e-9);
  const to = Math.floor((at.highValue - b) / p + 1e-9);
  if (to - from > MAX_FAMILY_POINTS) {
    throw new RangeError(`${caller}: the interval holds more than ${MAX_FAMILY_POINTS} points`);
  }
  const out: RealZero[] = [];
  for (let k = from; k <= to; k++) {
    const exact = sxAdd(base, sxMul(sxNum(k), period));
    out.push({ exact, value: sxToNumber(exact) ?? b + k * p });
  }
  return out;
}

const SCAN_STEPS = 4000;

/** Sign changes and touching zeros of `e` on a grid, refined by bisection. */
function scanZeros(e: Sx, x: string, at: RealInterval): number[] {
  const f = (v: number): number => realAt(e, x, v);
  // An unbounded side is mapped to (-1, 1) with u/(1 - u^2).
  const bounded = Number.isFinite(at.lowValue) && Number.isFinite(at.highValue);
  const map = bounded
    ? (u: number): number => at.lowValue + (at.highValue - at.lowValue) * u
    : (u: number): number => {
        const w = 2 * u - 1;
        return w / (1 - w * w);
      };
  const out: number[] = [];
  let px = NaN;
  let py = NaN;
  let ppy = NaN;
  let ppx = NaN;
  for (let k = bounded ? 0 : 1; k <= SCAN_STEPS - (bounded ? 0 : 1); k++) {
    const v = map(k / SCAN_STEPS);
    if (!inside(v, at)) continue;
    const y = f(v);
    if (y === 0) out.push(v);
    else if (py * y < 0) {
      let [a, b, fa] = [px, v, py];
      for (
        let i = 0;
        i < 200 && Math.abs(b - a) > 2e-16 * Math.max(Math.abs(a), Math.abs(b));
        i++
      ) {
        const m = (a + b) / 2;
        const fm = f(m);
        if (fm === 0 || m === a || m === b) {
          a = b = m;
          break;
        }
        if (fa * fm < 0) b = m;
        else [a, fa] = [m, fm];
      }
      const root = (a + b) / 2;
      // A pole changes the sign as well: the values grow there.
      if (Math.abs(f(root)) <= Math.min(Math.abs(py), Math.abs(y))) out.push(root);
    } else if (Math.abs(py) < Math.abs(ppy) && Math.abs(py) <= Math.abs(y) && ppy * y > 0) {
      // A local minimum of |f| that can touch zero: golden-section search.
      let [a, b] = [ppx, v];
      for (let i = 0; i < 120; i++) {
        const [m1, m2] = [b - (b - a) * 0.6180339887498949, a + (b - a) * 0.6180339887498949];
        if (Math.abs(f(m1)) <= Math.abs(f(m2))) b = m2;
        else a = m1;
      }
      const m = (a + b) / 2;
      if (Math.abs(f(m)) <= 1e-13 * Math.max(Math.abs(ppy), Math.abs(y))) out.push(m);
    }
    [ppx, ppy, px, py] = [px, py, v, y];
  }
  return out;
}

/**
 * The real zeros of `e` on an interval, in ascending order.
 *
 * The exact solver answers first; the real roots of a polynomial factor without radicals come
 * from Sturm isolation. Any other equation is scanned on a grid of 4000 steps, so two zeros
 * closer than one step can be missed there.
 *
 * @throws RangeError when `e` is zero everywhere
 */
export function realZeros(e: Sx, x: string, at: RealInterval, caller: string): RealZero[] {
  if (!sxHas(e, x)) {
    if (sxIsZero(e)) throw new RangeError(`${caller}: the expression is zero everywhere`);
    return [];
  }
  const out: RealZero[] = [];
  try {
    const found = solveEquation(e, x, { real: true });
    if (found.identity) throw new RangeError(`${caller}: the expression is zero everywhere`);
    for (const exact of found.roots) {
      const value = sxToNumber(exact);
      if (value !== null && inside(value, at)) out.push({ exact, value });
    }
    for (const { poly } of found.unresolved) {
      for (const value of realRoots(poly.map(Number))) {
        if (inside(value, at)) out.push({ exact: null, value });
      }
    }
    const bounded = Number.isFinite(at.lowValue) && Number.isFinite(at.highValue);
    for (const { base, period } of found.families) {
      if (bounded) out.push(...membersInside(base, period, at, caller));
      else out.push({ exact: base, value: sxToNumber(base) ?? NaN, period });
    }
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    for (const value of scanZeros(e, x, at)) out.push({ exact: null, value });
  }
  return distinct(out);
}

/** Sort zeros and drop repeated ones. */
export function distinct(list: readonly RealZero[]): RealZero[] {
  const sorted = [...list].sort(
    (a, b) => a.value - b.value || Number(a.exact === null) - Number(b.exact === null)
  );
  const out: RealZero[] = [];
  for (const z of sorted) {
    const last = out[out.length - 1];
    const near =
      last !== undefined && Math.abs(last.value - z.value) <= 1e-9 * Math.max(1, Math.abs(z.value));
    if (near && !(last.exact && z.exact && !sxIsZero(sxSub(last.exact, z.exact)))) {
      if (last.exact === null && z.exact !== null) out[out.length - 1] = z;
      continue;
    }
    out.push(z);
  }
  return out;
}

/** The sign of `exact - bound`, exact when possible. */
export function compareConstants(a: Sx, b: Sx): number {
  const d = sxSub(a, b);
  if (sxIsZeroNum(d)) return 0;
  return sxConstantSign(d) ?? NaN;
}
