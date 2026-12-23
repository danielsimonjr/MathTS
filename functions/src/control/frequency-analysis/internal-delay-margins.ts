/**
 * Crossover frequencies and closed-loop stability of a state-space loop with internal
 * delays, by adaptive tracing of `L(jw)` up to a bound on the crossover frequencies.
 *
 * @packageDocumentation
 */

import { cAbs, cArg, ctrlCDiv, frobeniusNorm } from '../linalg-helpers.js';
import type { ComplexPoint } from '../types.js';
import { boundaryPoint } from '../system-kernels/model-access.js';
import { delayFactor } from '../system-kernels/delay-channels.js';
import { endsCrossoverList, phaseChange } from '../system-kernels/delay-crossovers.js';
import type { DelayStateSpaceModel } from '../model-data/delays.js';

/** Crossover frequencies (rad/s) and closed-loop stability of a loop. */
export interface LoopCrossovers {
  /** Frequencies with `|L| = 1`. */
  gain: number[];
  /** Frequencies with a phase of 180 degrees. */
  phase: number[];
  /** Whether `L / (1 + L)` is stable. */
  stable: boolean;
}

/** Norm bounds of the model after diagonal scaling of the states. */
interface NormBounds {
  /** `sum ||A_j||`. */
  a: number;
  /** `sum ||B_j|| * sum ||C_j||`. */
  bc: number;
  /** Undelayed feedthrough. */
  d0: number;
  /** `sum |D_j|` over the delayed terms. */
  dLate: number;
}

function normBounds(sys: DelayStateSpaceModel): NormBounds {
  const n = sys.states;
  const parts = [sys, ...sys.terms];
  const size = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_2, j) => parts.reduce((s, p) => s + Math.abs(p.A[i][j]), 0))
  );
  // Osborne scaling: make the off-diagonal row and column sums of every state equal.
  const scale = new Array<number>(n).fill(1);
  for (let sweep = 0; sweep < 30; sweep++) {
    for (let i = 0; i < n; i++) {
      let row = 0;
      let col = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        row += (size[i][j] * scale[j]) / scale[i];
        col += (size[j][i] * scale[i]) / scale[j];
      }
      if (row > 0 && col > 0) scale[i] *= Math.sqrt(row / col);
    }
  }
  const sum = (key: 'A' | 'B' | 'C'): number =>
    parts.reduce(
      (s, p) =>
        s +
        frobeniusNorm(
          p[key].map((r, i) =>
            r.map((v, j) => (v * (key === 'B' ? 1 : scale[j])) / (key === 'C' ? 1 : scale[i]))
          )
        ),
      0
    );
  return {
    a: n === 0 ? 0 : sum('A'),
    bc: n === 0 ? 0 : sum('B') * sum('C'),
    d0: sys.D[0][0],
    dLate: sys.terms.reduce((s, t) => s + Math.abs(t.D[0][0]), 0),
  };
}

/** Determinant of a complex matrix by elimination with row pivots. */
function complexDeterminant(M: ComplexPoint[][]): ComplexPoint {
  const n = M.length;
  let det: ComplexPoint = { re: 1, im: 0 };
  const mul = (a: ComplexPoint, b: ComplexPoint): ComplexPoint => ({
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  });
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (cAbs(M[i][k]) > cAbs(M[p][k])) p = i;
    const pivot = M[p][k];
    const size = pivot.re * pivot.re + pivot.im * pivot.im;
    if (size === 0) return { re: 0, im: 0 };
    if (p !== k) {
      [M[p], M[k]] = [M[k], M[p]];
      det = { re: -det.re, im: -det.im };
    }
    det = mul(det, pivot);
    for (let i = k + 1; i < n; i++) {
      const f = mul(M[i][k], { re: pivot.re / size, im: -pivot.im / size });
      if (f.re === 0 && f.im === 0) continue;
      for (let j = k + 1; j < n; j++) {
        const t = mul(f, M[k][j]);
        M[i][j] = { re: M[i][j].re - t.re, im: M[i][j].im - t.im };
      }
    }
  }
  return det;
}

/** Determinants of `sI - A(s)` and of `[sI - A(s), -B(s); C(s), shift + D(s)]`. */
function systemDeterminants(
  sys: DelayStateSpaceModel,
  s: ComplexPoint,
  shift: number
): { poles: ComplexPoint; zeros: ComplexPoint } {
  const n = sys.states;
  const factors = sys.terms.map((t) => delayFactor(s, t.delay, sys.dt));
  const entry = (key: 'A' | 'B' | 'C' | 'D', i: number, j: number, k: number): ComplexPoint => {
    let re = sys[key][i][j];
    let im = 0;
    sys.terms.forEach((t, q) => {
      re += t[key][i][j] * factors[q].re;
      im += t[key][i][j] * factors[q].im;
    });
    return { re: k * re, im: k * im };
  };
  const M = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_2, j) => {
      if (i < n && j < n) {
        const e = entry('A', i, j, -1);
        return i === j ? { re: e.re + s.re, im: e.im + s.im } : e;
      }
      if (i < n) return entry('B', i, 0, -1);
      if (j < n) return entry('C', 0, j, 1);
      const d = entry('D', 0, 0, 1);
      return { re: d.re + shift, im: d.im };
    })
  );
  const poles = complexDeterminant(M.slice(0, n).map((row) => row.slice(0, n)));
  return { poles, zeros: complexDeterminant(M) };
}

/** Characteristic function of the closed loop `L / (1 + L)`. */
const characteristic = (sys: DelayStateSpaceModel, s: ComplexPoint): ComplexPoint =>
  systemDeterminants(sys, s, 1).zeros;

/** Open-loop response at `w` rad/s; not finite on a pole. */
export function delayLoopResponse(sys: DelayStateSpaceModel, w: number): ComplexPoint {
  const { poles, zeros } = systemDeterminants(sys, boundaryPoint(w, sys.dt), 0);
  if (poles.re === 0 && poles.im === 0) return { re: Number.NaN, im: Number.NaN };
  return ctrlCDiv(zeros, poles);
}

/** Closed-loop stability by the argument principle. */
function isClosedLoopStable(sys: DelayStateSpaceModel, b: NormBounds): boolean {
  const lag = sys.terms.reduce((s, t) => Math.max(s, t.delay), 0) * (sys.states + 1);
  if (sys.dt > 0) {
    if (Math.abs(1 + b.d0) <= 1e-14) return false;
    // Outside the unit circle the function grows like z^n and has no poles.
    const turn = phaseChange(
      (th) => characteristic(sys, { re: Math.cos(th), im: Math.sin(th) }),
      0,
      Math.PI,
      0.5 / (lag + sys.states + 1)
    );
    return turn !== undefined && Math.round(turn / Math.PI) === sys.states;
  }
  const margin = Math.abs(1 + b.d0) - b.dLate;
  // A delayed feedthrough this large gives a neutral loop that high frequencies destabilize.
  if (margin <= 0) return false;
  if (sys.states === 0) return true;
  const radius = 1.01 * (b.a + b.bc / margin) + 1e-12;
  const arc = phaseChange(
    (th) => characteristic(sys, { re: radius * Math.cos(th), im: radius * Math.sin(th) }),
    0,
    Math.PI / 2,
    0.5 / (1 + sys.states + radius * lag)
  );
  const axis = phaseChange(
    (w) => characteristic(sys, { re: 0, im: w }),
    radius,
    0,
    0.5 / (lag + 1 / radius)
  );
  return arc !== undefined && axis !== undefined && Math.round((arc + axis) / Math.PI) === 0;
}

/** Largest frequency that can be a gain crossover. */
function gainCrossoverBound(b: NormBounds): number {
  const low = 1 - Math.abs(b.d0) - b.dLate;
  const high = Math.abs(b.d0) - b.dLate - 1;
  const room = Math.max(low, high);
  if (!(room > 1e-9)) {
    throw new RangeError(
      'allmargin: the feedthrough terms keep |L| around 1 up to infinite frequency, ' +
        'so the loop has no finite list of gain crossovers'
    );
  }
  return b.a + b.bc / room;
}

/** Values below this size are rounding noise of `log |L|` and of the phase. */
const NOISE = 1e-12;

/** Zero of a smooth function with a sign change on `[a, b]`. */
function refine(f: (w: number) => number, a: number, b: number): number {
  let [lo, hi] = [a, b];
  const low = f(lo) < 0;
  for (let k = 0; k < 200 && hi - lo > 4e-16 * hi; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0 === low) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Collects the sign changes of a smooth function along an increasing frequency. */
class CrossingTracer {
  readonly found: number[] = [];
  private last: { w: number; sign: number } | undefined;

  constructor(private readonly f: (w: number) => number) {}

  /** Forget the previous sample, after a jump. */
  reset(): void {
    this.last = undefined;
  }

  /** Visit three increasing frequencies with their values. */
  visit(w: readonly number[], v: readonly number[]): void {
    const [a, m, b] = v;
    if (a * m > 0 && m * b > 0 && Math.abs(m) < Math.min(Math.abs(a), Math.abs(b))) {
      this.pair(w[0], w[2], Math.sign(m));
    }
    v.forEach((value, i) => {
      if (Math.abs(value) <= NOISE) return;
      const sign = Math.sign(value);
      if (this.last !== undefined && this.last.sign !== sign) {
        this.found.push(refine(this.f, this.last.w, w[i]));
      }
      this.last = { w: w[i], sign };
    });
  }

  /** The curve bends towards zero inside a step: look for two crossings around its extremum. */
  private pair(from: number, to: number, sign: number): void {
    let [a, b] = [from, to];
    for (let k = 0; k < 80 && b - a > 1e-12 * b; k++) {
      const [x1, x2] = [a + 0.382 * (b - a), a + 0.618 * (b - a)];
      if (sign * this.f(x1) < sign * this.f(x2)) b = x2;
      else a = x1;
    }
    const low = (a + b) / 2;
    if (sign * this.f(low) < 0) {
      this.found.push(refine(this.f, from, low), refine(this.f, low, to));
    }
  }
}

/**
 * Crossovers and closed-loop stability of a single-input single-output delay model.
 *
 * The phase crossovers end with the first one beyond the last gain crossover and the last
 * extremum of `|L|`. If `|L|` still moves towards one from there, the list goes on until `|L|`
 * is within 0.1% of its high-frequency limit, or for 1000 crossovers. Several feedthrough
 * terms give no limit but a ripple; the list then covers the frequencies below the ripple.
 *
 * @param sys - Open loop
 * @returns Frequencies in rad/s, in increasing order, zero and the Nyquist frequency excluded
 */
export function traceDelayLoop(sys: DelayStateSpaceModel): LoopCrossovers {
  const bounds = normBounds(sys);
  const stable = isClosedLoopStable(sys, bounds);
  const discrete = sys.dt > 0;
  const nyquist = discrete ? Math.PI / sys.dt : Number.POSITIVE_INFINITY;
  const bound = discrete ? nyquist : gainCrossoverBound(bounds);
  const delays = sys.terms.map((t) => t.delay * (discrete ? sys.dt : 1));
  const shortest = Math.min(...delays);
  // Without states the lag alone sets the frequency scale.
  const reach = bound > 0 ? bound : (2 * Math.PI) / (delays.length > 0 ? shortest : 1);
  const through = Math.abs(bounds.d0) + bounds.dLate;
  const settled = through > 0 ? bounds.a + (1000 * bounds.bc) / through : 0;
  // One feedthrough term gives |L| a limit; without one the limit is zero.
  const single = [bounds.d0, ...sys.terms.map((t) => t.D[0][0])].filter((d) => d !== 0).length <= 1;
  const at = (w: number): ComplexPoint => delayLoopResponse(sys, w);
  const logGain = (L: ComplexPoint): number => Math.log(cAbs(L));
  // Phase of -L: zero at a phase crossover.
  const lead = (L: ComplexPoint): number => cArg({ re: -L.re, im: -L.im });
  const gain = new CrossingTracer((w) => logGain(at(w)));
  const phase = new CrossingTracer((w) => lead(at(w)));
  const close = (a: ComplexPoint, b: ComplexPoint): boolean =>
    Math.hypot(b.re - a.re, b.im - a.im) <= 0.3 * Math.min(cAbs(a), cAbs(b));
  const longest = Math.min(reach / 50, delays.length > 0 ? 0.5 / Math.max(...delays) : reach);
  const floor = 1e-13 * reach;
  const end = Math.min(
    nyquist,
    Math.max(20 * reach, settled) + (delays.length > 0 ? 40 / shortest : 0)
  );
  let w = 1e-9 * reach;
  let here = at(w);
  let step = w;
  let extremum = 0;
  let slope = 0;
  for (;;) {
    const beyond = Math.max(0, extremum, ...gain.found.slice(-2));
    const later = phase.found.filter((x) => x > beyond);
    const enough =
      later.length > 1000 ||
      (later.length > 0 &&
        (single ? endsCrossoverList(cAbs(at(later[later.length - 1])), through) : w >= settled));
    if (w >= end || (w >= bound && enough && !discrete)) break;
    const h = Math.min(step, longest, end - w);
    const [wm, wn] = [w + h / 2, h === end - w ? end : w + h];
    const mid = at(wm);
    const next = at(wn);
    const smooth = close(here, mid) && close(mid, next);
    if (!smooth && h > Math.max(floor, 1e-12 * w)) {
      step = h / 2;
      continue;
    }
    if (smooth) {
      const pts = [here, mid, next];
      const nodes = [w, wm, wn];
      const gains = pts.map(logGain);
      gain.visit(nodes, gains);
      const leads = pts.map(lead);
      if (leads.every((v) => Math.abs(v) < Math.PI / 2)) phase.visit(nodes, leads);
      else phase.reset();
      for (const change of [gains[1] - gains[0], gains[2] - gains[1]]) {
        if (Math.abs(change) <= NOISE) continue;
        if (slope !== 0 && Math.sign(change) !== slope) extremum = w;
        slope = Math.sign(change);
      }
    } else {
      gain.reset();
      phase.reset();
    }
    w = wn;
    here = next;
    step = 2 * h;
  }
  const clean = (list: readonly number[]): number[] =>
    [...list]
      .sort((a, b) => a - b)
      .filter((x, i, all) => i === 0 || x - all[i - 1] > 1e-9 * x)
      .filter((x) => !discrete || nyquist - x > 1e-9 * nyquist);
  const gains = clean(gain.found);
  const phases = clean(phase.found);
  if (discrete || !single) return { gain: gains, phase: phases, stable };
  const beyond = Math.max(0, extremum, ...gains);
  const last = phases.findIndex((x) => x > beyond && endsCrossoverList(cAbs(at(x)), through));
  return { gain: gains, phase: last < 0 ? phases : phases.slice(0, last + 1), stable };
}
