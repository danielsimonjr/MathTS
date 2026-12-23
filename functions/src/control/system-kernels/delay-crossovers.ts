/**
 * Crossover frequencies and closed-loop stability of loops with a transport delay.
 *
 * The loop is `L = N/D * exp(-j lag)` on the stability boundary. The gain does not see the
 * delay; the phase does, so its crossovers come from a search: the exact stationary points
 * of the phase split the axis into monotone pieces, and each piece is bisected.
 *
 * @packageDocumentation
 */

import {
  cAbs,
  cArg,
  ctrlCMul,
  ctrlPolyAdd,
  ctrlPolyMul,
  ctrlPolyScale,
  ctrlPolySub,
  polyRootsReal,
  trimPoly,
} from '../linalg-helpers.js';
import { evalRationalComplex } from '../kernels-analysis.js';
import type { ComplexPoint } from '../types.js';

/** Largest number of phase crossovers that a search returns. */
const MAX_CROSSOVERS = 100_000;

/**
 * Rational loop with a lag. In continuous time the polynomials are in `s` and the lag at
 * `w` is `w * delay`; in discrete time they are in the bilinear variable
 * `(z - 1)/(z + 1)` and the lag is `delay` samples.
 */
export interface LaggedLoop {
  /** Numerator, highest power first. */
  num: readonly number[];
  /** Denominator, highest power first. */
  den: readonly number[];
  /** Delay in seconds or samples (`> 0`). */
  delay: number;
  /** `true` when the polynomials are in the bilinear variable. */
  discrete: boolean;
}

/** Split `p(j v) = X(u) + j v Y(u)` with `u = v^2`; both polynomials have the highest power first. */
export function splitEvenOddInW2(p: readonly number[]): {
  realPart: number[];
  imagOverW: number[];
} {
  const deg = p.length - 1;
  const maxEven = Math.floor(deg / 2);
  const maxOdd = deg >= 1 ? Math.floor((deg - 1) / 2) : -1;
  const reDesc = new Array<number>(maxEven + 1).fill(0);
  const imDesc = maxOdd >= 0 ? new Array<number>(maxOdd + 1).fill(0) : [0];

  for (let i = 0; i < p.length; i++) {
    const power = deg - i;
    const c = p[i];
    if (power % 2 === 0) {
      const k = power / 2; // s^(2k) = (-1)^k u^k
      const sign = k % 2 === 0 ? 1 : -1;
      reDesc[maxEven - k] = sign * c;
    } else {
      const k = (power - 1) / 2; // s^(2k+1) = j w (-1)^k u^k
      const sign = k % 2 === 0 ? 1 : -1;
      imDesc[maxOdd - k] = sign * c;
    }
  }
  return { realPart: trimPoly(reDesc), imagOverW: trimPoly(imDesc) };
}

/** Multiply polynomial `p(u)` by `u` (shift left by one power). */
export function polyMulByU(p: readonly number[]): number[] {
  if (p.length === 1 && p[0] === 0) return [0];
  return [...p, 0];
}

/** `|p(j v)|^2` as a polynomial in `u = v^2`. */
export function squaredMagnitude(p: readonly number[]): number[] {
  const { realPart, imagOverW } = splitEvenOddInW2(p);
  return ctrlPolyAdd(
    ctrlPolyMul(realPart, realPart),
    polyMulByU(ctrlPolyMul(imagOverW, imagOverW))
  );
}

function derivative(p: readonly number[]): number[] {
  const deg = p.length - 1;
  return deg === 0 ? [0] : p.slice(0, deg).map((c, i) => c * (deg - i));
}

/** Square roots of the roots near the positive real axis. Extra split points do no harm. */
function splitPoints(polyInU: readonly number[]): number[] {
  const p = trimPoly(polyInU);
  if (p.length <= 1) return [];
  return polyRootsReal(p)
    .filter((r) => r.re > 0 && Math.abs(r.im) <= 1e-3 * cAbs(r))
    .map((r) => Math.sqrt(cAbs(r)));
}

/** Numerator of `d|L|^2 / du`: its sign is the sign of the gain slope. */
function gainSlope(num: readonly number[], den: readonly number[]): number[] {
  const n2 = squaredMagnitude(num);
  const d2 = squaredMagnitude(den);
  return trimPoly(ctrlPolySub(ctrlPolyMul(derivative(n2), d2), ctrlPolyMul(n2, derivative(d2))));
}

const evalReal = (p: readonly number[], x: number): number => p.reduce((s, c) => s * x + c, 0);

/** Root of `N` (`sign = 1`) or `D` (`sign = -1`) as it enters the phase. */
interface PhaseTerm {
  a: number;
  b: number;
  sign: 1 | -1;
}

/** Continuous phase of the loop, exact up to the rounding of the roots. */
class LoopPhase {
  private readonly terms: PhaseTerm[];
  private readonly base: number;
  /** Positive frequencies of roots on the axis, where the phase jumps. */
  readonly jumps: number[];

  constructor(private readonly loop: LaggedLoop) {
    const read = (p: readonly number[], sign: 1 | -1): PhaseTerm[] =>
      (p.length > 1 ? polyRootsReal(p) : []).map((r) => ({
        a: Math.abs(r.re) <= 1e-9 * cAbs(r) ? 0 : r.re,
        b: r.im,
        sign,
      }));
    this.terms = [...read(loop.num, 1), ...read(loop.den, -1)];
    this.base = loop.num[0] / loop.den[0] < 0 ? Math.PI : 0;
    this.jumps = this.terms.filter((t) => t.a === 0 && t.b > 0).map((t) => t.b);
  }

  /** Root variable of the coordinate `x` (rad/s, or rad/sample in discrete time). */
  toRoot(x: number): number {
    return this.loop.discrete ? Math.tan(x / 2) : x;
  }

  /** Coordinate of the root variable `v`. */
  fromRoot(v: number): number {
    return this.loop.discrete ? 2 * Math.atan(v) : v;
  }

  /** Phase at the coordinate `x`; `side` picks the limit at a jump. */
  at(x: number, side: 1 | -1): number {
    const v = this.toRoot(x);
    let phase = this.base - x * this.loop.delay;
    for (const { a, b, sign } of this.terms) {
      let angle: number;
      if (a === 0) {
        const d = v - b;
        const up = Math.abs(d) <= 1e-12 * Math.max(v, Math.abs(b)) ? side : d;
        angle = up > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const t = Math.atan((v - b) / Math.abs(a));
        angle = a < 0 ? t : Math.PI - t;
      }
      phase += sign * angle;
    }
    return phase;
  }

  /** Slope of the phase over the coordinate `x`. */
  slope(x: number): number {
    const v = this.toRoot(x);
    const dv = this.loop.discrete ? (1 + v * v) / 2 : 1;
    let s = -this.loop.delay;
    for (const { a, b, sign } of this.terms) {
      if (a !== 0) s -= (sign * a * dv) / (a * a + (v - b) * (v - b));
    }
    return s;
  }

  /** Coordinates that split the axis into pieces with a monotone phase. */
  breakpoints(): number[] {
    const n = splitEvenOddInW2(this.loop.num);
    const d = splitEvenOddInW2(this.loop.den);
    // N conj(D) = X(u) + j v Y(u) has the phase of N/D.
    const X = ctrlPolyAdd(
      ctrlPolyMul(n.realPart, d.realPart),
      polyMulByU(ctrlPolyMul(n.imagOverW, d.imagOverW))
    );
    const Y = ctrlPolySub(
      ctrlPolyMul(n.imagOverW, d.realPart),
      ctrlPolyMul(n.realPart, d.imagOverW)
    );
    const turn = ctrlPolySub(
      ctrlPolyMul(X, ctrlPolyAdd(Y, polyMulByU(ctrlPolyScale(derivative(Y), 2)))),
      polyMulByU(ctrlPolyScale(ctrlPolyMul(Y, derivative(X)), 2))
    );
    const size = ctrlPolyAdd(ctrlPolyMul(X, X), polyMulByU(ctrlPolyMul(Y, Y)));
    // d(phase)/dv = turn / size - d(lag)/dv, with d(lag)/dv = T or 2 k / (1 + u).
    const lagged = this.loop.discrete
      ? ctrlPolySub(ctrlPolyMul(turn, [1, 1]), ctrlPolyScale(size, 2 * this.loop.delay))
      : ctrlPolySub(turn, ctrlPolyScale(size, this.loop.delay));
    const resonances = this.terms.filter((t) => t.b > 0).map((t) => t.b);
    return [...splitPoints(lagged), ...this.jumps, ...resonances].map((v) => this.fromRoot(v));
  }
}

/** Response of the loop with its lag at the coordinate `x`. */
function loopResponse(loop: LaggedLoop, x: number): ComplexPoint {
  const v = loop.discrete ? Math.tan(x / 2) : x;
  const lag = x * loop.delay;
  return ctrlCMul(evalRationalComplex(loop.num, loop.den, { re: 0, im: v }), {
    re: Math.cos(lag),
    im: -Math.sin(lag),
  });
}

/** Newton steps on the phase of `-L`, from a bisected crossover. */
function polish(loop: LaggedLoop, phase: LoopPhase, x0: number, reach: number): number {
  let x = x0;
  for (let k = 0; k < 4; k++) {
    const h = loopResponse(loop, x);
    const slope = phase.slope(x);
    if (!(cAbs(h) > 0) || !Number.isFinite(cAbs(h)) || slope === 0) return x;
    const step = -cArg({ re: -h.re, im: -h.im }) / slope;
    if (!Number.isFinite(step) || Math.abs(step) > reach) return x;
    x += step;
    if (Math.abs(step) <= 1e-16 * x) break;
  }
  return x;
}

/**
 * Whether a phase crossover on the monotone tail of `|L|` ends the list: `|L|` moves away from
 * one on its way to `limit`, or it is within 0.1% of the limit.
 */
export function endsCrossoverList(gain: number, limit: number): boolean {
  const target = Math.abs(Math.log(limit));
  const closer = Number.isFinite(target) && target < Math.abs(Math.log(gain));
  return !closer || Math.abs(gain / limit - 1) <= 1e-3;
}

/**
 * Frequencies in `(0, pi)` rad/sample or `(0, infinity)` rad/s where the phase of a delayed
 * loop is an odd multiple of 180 degrees.
 *
 * A continuous-time delay gives infinitely many. The list then ends with the first crossover
 * beyond the last gain crossover and the last extremum of `|L|`; if `|L|` still moves towards
 * one from there, it goes on until `|L|` is within 0.1% of its limit (at most 1000 more).
 */
export function laggedPhaseCrossovers(
  loop: LaggedLoop,
  gainCrossovers: readonly number[]
): number[] {
  const phase = new LoopPhase(loop);
  const top = loop.discrete ? Math.PI : Number.POSITIVE_INFINITY;
  const cuts = [...new Set([0, ...phase.breakpoints()])]
    .filter((x) => x >= 0 && x < top)
    .sort((a, b) => a - b);
  const found: number[] = [];
  const push = (x: number): void => {
    if (found.length >= MAX_CROSSOVERS) {
      throw new RangeError('allmargin: the delay gives more than 100000 phase crossovers');
    }
    const last = found[found.length - 1];
    if (last === undefined || x - last > 1e-9 * Math.max(x, 1e-300)) found.push(x);
  };
  const bisect = (from: number, to: number, level: number, rising: boolean): number => {
    let [lo, hi] = [from, to];
    for (let k = 0; k < 200 && hi - lo > 4e-16 * hi; k++) {
      const mid = (lo + hi) / 2;
      if (phase.at(mid, 1) < level === rising) lo = mid;
      else hi = mid;
    }
    return polish(loop, phase, (lo + hi) / 2, to - from);
  };
  /** Odd multiples of pi from phase `a` to phase `b`, in the order the loop meets them. */
  const levels = (a: number, b: number): number[] => {
    const lo = Math.ceil((Math.min(a, b) / Math.PI - 1) / 2);
    const hi = Math.floor((Math.max(a, b) / Math.PI - 1) / 2);
    const out: number[] = [];
    for (let m = lo; m <= hi && out.length <= MAX_CROSSOVERS; m++) out.push((2 * m + 1) * Math.PI);
    return a <= b ? out : out.reverse();
  };
  const inner = (x: number): boolean => x > 0 && (!loop.discrete || Math.PI - x > 1e-9);
  const ends = loop.discrete ? [...cuts, Math.PI] : cuts;
  for (let i = 0; i + 1 < ends.length; i++) {
    const a = phase.at(ends[i], 1);
    const b = phase.at(ends[i + 1], -1);
    for (const level of levels(a, b)) {
      const x = bisect(ends[i], ends[i + 1], level, a < b);
      if (inner(x)) push(x);
    }
  }
  if (loop.discrete) return found;

  // Beyond the last split point the lag wins and the phase falls without end.
  const extrema = splitPoints(gainSlope(loop.num, loop.den));
  const settled = Math.max(0, ...gainCrossovers, ...extrema);
  const start = ends[ends.length - 1];
  const limit = gainAtInfinity(loop.num, loop.den);
  let from = start;
  let level = Math.floor((phase.at(start, 1) / Math.PI - 1) / 2) * 2 + 1;
  if (level * Math.PI >= phase.at(start, 1) - 1e-12) level -= 2;
  let extra = 0;
  for (;;) {
    const last = found[found.length - 1];
    if (last !== undefined && last > settled) {
      const gain = cAbs(loopResponse(loop, last));
      if (endsCrossoverList(gain, limit) || extra >= 1000) return found;
      extra += 1;
    }
    let width = Math.PI / loop.delay;
    while (phase.at(from + width, 1) > level * Math.PI) width *= 2;
    const x = bisect(from, from + width, level * Math.PI, false);
    push(x);
    from = x;
    level -= 2;
  }
}

/** `|N/D|` at infinite frequency. */
function gainAtInfinity(num: readonly number[], den: readonly number[]): number {
  if (num.length !== den.length) return num.length < den.length ? 0 : Number.POSITIVE_INFINITY;
  return Math.abs(num[0] / den[0]);
}

/**
 * Closed-loop stability of `L0(s) exp(-s T)` with negative unity feedback, `T > 0`.
 *
 * The roots at `T = 0` are counted, then the roots that cross the imaginary axis while the
 * delay grows to `T` (Cooke and van den Driessche). Roots cross at the gain crossovers of
 * `L0` only, to the right when `|L0|` falls there and to the left when it rises.
 *
 * @param num - Numerator of `L0`
 * @param den - Denominator of `L0`
 * @param T - Delay in seconds
 * @param gainCrossovers - Frequencies with `|L0| = 1`
 * @returns `false` also for a root on the axis and for `|L0(infinity)| >= 1`
 */
export function isDelayedLoopStable(
  num: readonly number[],
  den: readonly number[],
  T: number,
  gainCrossovers: readonly number[]
): boolean {
  if (gainAtInfinity(num, den) >= 1) return false;
  let count = 0;
  for (const r of polyRootsReal(ctrlPolyAdd(num, den))) {
    const size = cAbs(r);
    if (Math.abs(r.re) > 1e-9 * Math.max(size, 1e-12)) {
      if (r.re > 0) count += 1;
      continue;
    }
    // A root on the axis at T = 0 stays there when it is zero or cancels in N/D.
    const d = evalComplexSize(den, r);
    if (size <= 1e-12 || d <= 1e-9 * den.reduce((s, c) => s + Math.abs(c), 0)) return false;
  }
  const slope = gainSlope(num, den);
  for (const w of gainCrossovers) {
    if (w <= 0) continue;
    const rate = evalReal(slope, w * w);
    const floor = slope.reduce((s, c) => s * w * w + Math.abs(c), 0) * 1e-9;
    if (Math.abs(rate) <= floor) continue;
    const phi = cArg(evalRationalComplex(num, den, { re: 0, im: w }));
    const turn = 2 * Math.PI;
    let first = (((phi - Math.PI) % turn) + turn) % turn;
    if (turn - first <= 1e-9) first = 0;
    const reach = (w * T - first) / turn;
    const nearest = Math.round(reach);
    if (nearest >= 0 && Math.abs(reach - nearest) * turn <= 1e-9 * Math.max(1, w * T)) {
      return false;
    }
    if (reach < 0) continue;
    const passes = Math.floor(reach) + 1;
    if (rate < 0) count += 2 * passes;
    else count -= 2 * (first <= 1e-9 ? passes - 1 : passes);
  }
  return count === 0;
}

function evalComplexSize(p: readonly number[], z: ComplexPoint): number {
  return cAbs(evalRationalComplex(p, [1], z));
}

/**
 * Change of the phase of a smooth function along `[from, to]`, or `undefined` when the
 * function vanishes on the way.
 */
export function phaseChange(
  f: (x: number) => ComplexPoint,
  from: number,
  to: number,
  longest: number
): number | undefined {
  const dir = Math.sign(to - from);
  const span = Math.abs(to - from);
  const angle = (a: ComplexPoint, b: ComplexPoint): number =>
    Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
  const close = (a: ComplexPoint, b: ComplexPoint): boolean =>
    Math.hypot(b.re - a.re, b.im - a.im) <= 0.4 * cAbs(a);
  let done = 0;
  let here = f(from);
  if (cAbs(here) === 0) return undefined;
  let step = Math.min(longest, span / 100);
  let total = 0;
  while (done < span) {
    const h = Math.min(step, span - done);
    const mid = f(from + dir * (done + h / 2));
    const end = f(from + dir * (done + h));
    if (cAbs(mid) > 0 && cAbs(end) > 0 && close(here, mid) && close(mid, end)) {
      total += angle(here, mid) + angle(mid, end);
      here = end;
      done = span - done - h <= 1e-15 * span ? span : done + h;
      step = Math.min(longest, 1.6 * h);
    } else {
      step = h / 2;
      if (step <= 1e-14 * span) return undefined;
    }
  }
  return total;
}

/**
 * Closed-loop stability of `z^-k N(z)/D(z)` with negative unity feedback.
 *
 * All roots of `D(z) + z^-k N(z)` lie inside the unit circle exactly when it turns `deg D`
 * times along the circle.
 */
export function isShiftedLoopStable(
  num: readonly number[],
  den: readonly number[],
  k: number
): boolean {
  if (num.length > den.length) return false;
  const at = (p: readonly number[], c: number, s: number): ComplexPoint =>
    evalRationalComplex(p, [1], { re: c, im: s });
  const f = (th: number): ComplexPoint => {
    const [c, s] = [Math.cos(th), Math.sin(th)];
    const d = at(den, c, s);
    const n = ctrlCMul(at(num, c, s), { re: Math.cos(k * th), im: -Math.sin(k * th) });
    return { re: d.re + n.re, im: d.im + n.im };
  };
  const turn = phaseChange(f, 0, Math.PI, 0.5 / (k + den.length));
  return turn !== undefined && Math.round(turn / Math.PI) === den.length - 1;
}
