/**
 * PID tuning: loop shaping to a phase margin, and the Ziegler-Nichols and Cohen-Coon rules.
 *
 * @packageDocumentation
 */

import {
  cAbs,
  cArg,
  invertMatrix,
  matrixExp,
  mulMat,
  scaleMat,
  subMat,
  eyeMat,
} from '../linalg-helpers.js';
import { evalRationalComplex } from '../kernels-analysis.js';
import { allmargin } from '../frequency.js';
import { type LtiModel, type LtiModelInput, TransferFunctionModel, toLtiModel } from '../models.js';
import type { ComplexPoint } from '../types.js';
import {
  boundaryPoint,
  channelDelays,
  evalModelAt,
  hasDelay,
} from '../system-kernels/model-access.js';
import { absorbDelay, pade } from '../model-data/delays.js';
import {
  type IntegratorFormula,
  PidController,
  pid,
  pid2,
  pidTermValues,
} from '../model-data/pid-controllers.js';
import { getPeakGain } from '../frequency-analysis/extremal-gains.js';

/** Controller types of {@link pidtune}; `F` marks a derivative filter, `2` two degrees of freedom. */
export type PidTuneType =
  | 'P'
  | 'I'
  | 'PI'
  | 'PD'
  | 'PDF'
  | 'PID'
  | 'PIDF'
  | 'PI2'
  | 'PD2'
  | 'PDF2'
  | 'PID2'
  | 'PIDF2'
  | 'I-PD'
  | 'I-PDF'
  | 'ID-P'
  | 'IDF-P'
  | 'PI-D'
  | 'PI-DF';

/** Tuning methods of {@link pidtune}. */
export type PidTuneMethod = 'phaseMargin' | 'zieglerNichols' | 'cohenCoon';

/** Options of {@link pidtune}. */
export interface PidTuneOptions {
  /** Target phase margin in degrees (default 60; method `'phaseMargin'`). */
  phaseMargin?: number;
  /** Target gain crossover in rad/s (default: chosen by the tuner; method `'phaseMargin'`). */
  crossoverFrequency?: number;
  /** Tuning method (default `'phaseMargin'`). */
  method?: PidTuneMethod;
  /**
   * Derivative filter divisor `N` with `Tf = Td / N`, for the types with a filter
   * (Mathematica `PIDDerivativeFilter`). Default: `Tf = 1 / (10 wc)`.
   */
  derivativeFilter?: number;
  /** Setpoint weights `[b, c]` of a two-degree-of-freedom type (Mathematica `PIDFeedforward`). */
  feedforward?: readonly [number, number];
  /** Discrete formula of the integral term (default `'ForwardEuler'`). */
  iFormula?: IntegratorFormula;
  /** Discrete formula of the derivative (default `'ForwardEuler'` with a filter, else `'BackwardEuler'`). */
  dFormula?: IntegratorFormula;
}

/** Properties of the tuned loop. */
export interface PidTuneInfo {
  /** Whether the closed loop is stable (delays included). */
  stable: boolean;
  /** Gain crossover of the loop in rad/s (`NaN` when the loop gain never crosses 1). */
  crossoverFrequency: number;
  /** Phase margin in degrees (`Infinity` without a gain crossover). */
  phaseMargin: number;
}

/** Result of {@link pidtune}. */
export interface PidTuneResult {
  /** Tuned controller. */
  controller: PidController;
  /** Loop properties. */
  info: PidTuneInfo;
}

interface TuneType {
  p: boolean;
  i: boolean;
  d: boolean;
  filter: boolean;
  dof: 1 | 2;
  weights?: [number, number];
}

const TYPES: Readonly<Record<PidTuneType, TuneType>> = {
  P: { p: true, i: false, d: false, filter: false, dof: 1 },
  I: { p: false, i: true, d: false, filter: false, dof: 1 },
  PI: { p: true, i: true, d: false, filter: false, dof: 1 },
  PD: { p: true, i: false, d: true, filter: false, dof: 1 },
  PDF: { p: true, i: false, d: true, filter: true, dof: 1 },
  PID: { p: true, i: true, d: true, filter: false, dof: 1 },
  PIDF: { p: true, i: true, d: true, filter: true, dof: 1 },
  PI2: { p: true, i: true, d: false, filter: false, dof: 2 },
  PD2: { p: true, i: false, d: true, filter: false, dof: 2 },
  PDF2: { p: true, i: false, d: true, filter: true, dof: 2 },
  PID2: { p: true, i: true, d: true, filter: false, dof: 2 },
  PIDF2: { p: true, i: true, d: true, filter: true, dof: 2 },
  'I-PD': { p: true, i: true, d: true, filter: false, dof: 2, weights: [0, 0] },
  'I-PDF': { p: true, i: true, d: true, filter: true, dof: 2, weights: [0, 0] },
  'ID-P': { p: true, i: true, d: true, filter: false, dof: 2, weights: [0, 1] },
  'IDF-P': { p: true, i: true, d: true, filter: true, dof: 2, weights: [0, 1] },
  'PI-D': { p: true, i: true, d: true, filter: false, dof: 2, weights: [1, 0] },
  'PI-DF': { p: true, i: true, d: true, filter: true, dof: 2, weights: [1, 0] },
};

/** Order of the Pade approximation used for the setpoint response of delayed loops. */
const DELAY_ORDER = 6;

interface Gains {
  Kp: number;
  Ki: number;
  Kd: number;
  Tf: number;
}

interface Tuner {
  /** Plant with exact delays, for the design equations. */
  plant: LtiModel;
  /** Transfer function with exact delays, for the margins. */
  exact: TransferFunctionModel;
  /** Rational plant, for the setpoint response. */
  rational: TransferFunctionModel;
  type: TuneType;
  iFormula: IntegratorFormula;
  dFormula: IntegratorFormula;
  N?: number;
}

function controllerOf(t: Tuner, g: Gains, weights: readonly [number, number]): PidController {
  const o = { dt: t.plant.dt, iFormula: t.iFormula, dFormula: t.dFormula };
  return t.type.dof === 1
    ? pid(g.Kp, g.Ki, g.Kd, g.Tf, o)
    : pid2(g.Kp, g.Ki, g.Kd, g.Tf, weights[0], weights[1], o);
}

/** Gains with `Kp + Ki I + Kd D = X` at the crossover; PID adds `Ti = 4 Td`. */
function solveGains(t: Tuner, wc: number, X: ComplexPoint, Tf: number): Gains[] {
  const { p, i, d } = t.type;
  const v = pidTermValues(
    boundaryPoint(wc, t.plant.dt),
    Tf,
    t.plant.dt,
    t.iFormula,
    t.dFormula,
    evalRationalComplex
  );
  const none = { Kp: 0, Ki: 0, Kd: 0, Tf };
  if (!i && !d) return [1, -1].map((s) => ({ ...none, Kp: s * cAbs(X) }));
  if (!p) return [1, -1].map((s) => ({ ...none, Ki: (s * cAbs(X)) / cAbs(v.i) }));
  if (!d) {
    const Ki = X.im / v.i.im;
    return [{ ...none, Kp: X.re - Ki * v.i.re, Ki }];
  }
  if (!i) {
    const Kd = X.im / v.d.im;
    return [{ ...none, Kp: X.re - Kd * v.d.re, Kd }];
  }
  // Kd = k0 + k1 Ki and Kp = p0 + p1 Ki turn 4 Ki Kd = Kp^2 into a quadratic in Ki.
  const k0 = X.im / v.d.im;
  const k1 = -v.i.im / v.d.im;
  const p0 = X.re - k0 * v.d.re;
  const p1 = -v.i.re - k1 * v.d.re;
  const a = 4 * k1 - p1 * p1;
  const b = 4 * k0 - 2 * p0 * p1;
  const c = -p0 * p0;
  const disc = b * b - 4 * a * c;
  if (disc < 0 || a === 0) return [];
  const q = -(b + (b >= 0 ? 1 : -1) * Math.sqrt(disc)) / 2;
  const roots = q === 0 ? [0] : [q / a, c / q];
  return roots
    .map((Ki) => ({ Kp: p0 + p1 * Ki, Ki, Kd: k0 + k1 * Ki, Tf }))
    .sort((x, y) => Math.abs(y.Ki) - Math.abs(x.Ki));
}

function sameSign(g: Gains): boolean {
  const s = [g.Kp, g.Ki, g.Kd].filter((v) => v !== 0);
  return s.length > 0 && (s.every((v) => v > 0) || s.every((v) => v < 0));
}

/** Candidate gains at one crossover frequency, with the derivative filter resolved. */
function gainsAt(t: Tuner, wc: number, pm: number): Gains[] {
  const [[G]] = evalModelAt(t.plant, boundaryPoint(wc, t.plant.dt));
  const size = cAbs(G);
  if (!(size > 0) || !Number.isFinite(size)) return [];
  const phase = pm - Math.PI - cArg(G);
  const X = { re: Math.cos(phase) / size, im: Math.sin(phase) / size };
  if (!t.type.filter) return solveGains(t, wc, X, 0);
  const dt = t.plant.dt;
  const start = Math.max(1 / (10 * wc), dt);
  if (t.N === undefined) return solveGains(t, wc, X, start);
  // Tf = Td / N depends on the gains: solve by fixed-point iteration for each branch.
  const N = t.N;
  return solveGains(t, wc, X, start).flatMap((_, branch) => {
    let Tf = start;
    for (let k = 0; k < 200; k++) {
      const g = solveGains(t, wc, X, Tf)[branch];
      if (g === undefined || g.Kp === 0) return [];
      const next = g.Kd / g.Kp / N;
      if (!(next > 0) || (dt > 0 && next <= dt / 2)) return [];
      if (Math.abs(next - Tf) <= 1e-14 * next) return [{ ...g, Tf: next }];
      Tf = next;
    }
    return [];
  });
}

interface LoopCheck {
  stable: boolean;
  gm: number;
  pm: number;
  wc: number;
}

function checkLoop(t: Tuner, g: Gains): LoopCheck {
  const c = pid(g.Kp, g.Ki, g.Kd, g.Tf, {
    dt: t.plant.dt,
    iFormula: t.iFormula,
    dFormula: t.dFormula,
  });
  const m = allmargin(t.exact.series(c.toTf()));
  let pm = Number.POSITIVE_INFINITY;
  let wc = Number.NaN;
  m.phaseMargin.forEach((v, k) => {
    if (Math.abs(v) < Math.abs(pm)) {
      pm = v;
      wc = m.pmFrequency[k];
    }
  });
  const gm = m.gainMargin.reduce(
    (q, v) => (v > 0 ? Math.min(q, v > 1 ? v : 1 / v) : q),
    Number.POSITIVE_INFINITY
  );
  return { stable: m.stable, gm, pm, wc };
}

/**
 * Best design over a crossover grid around the plant dynamics: the largest low-frequency
 * gain (`Ki`, or `Kp` without integral action) that meets the margins.
 */
function autoTune(t: Tuner, pm: number): Gains | undefined {
  const dt = t.plant.dt;
  const scales = [...t.rational.poles(), ...t.rational.zeros()]
    .map((z) => (dt === 0 ? cAbs(z) : Math.hypot(Math.log(Math.max(cAbs(z), 1e-12)), cArg(z)) / dt))
    .filter((v) => v > 1e-8 && Number.isFinite(v));
  if (scales.length === 0) scales.push(dt === 0 ? 1 : 0.1 / dt);
  let hi = 10 * Math.max(...scales);
  const lo = Math.min(0.01 * Math.min(...scales), hi / 1e3);
  if (dt > 0) hi = Math.min(hi, (0.5 * Math.PI) / dt);
  const steps = 160;
  const merit = (g: Gains): number => Math.abs(t.type.i ? g.Ki : g.Kp);
  const deg = (pm * 180) / Math.PI;
  for (const minGain of [2, 1]) {
    let best: Gains | undefined;
    for (let k = 0; k <= steps; k++) {
      const wc = hi * (lo / hi) ** (k / steps);
      for (const g of gainsAt(t, wc, pm)) {
        if (!sameSign(g) || (best !== undefined && merit(g) <= merit(best))) continue;
        const check = checkLoop(t, g);
        if (check.stable && Math.abs(check.pm) >= deg * (1 - 1e-6) && check.gm >= minGain) {
          best = g;
        }
      }
    }
    if (best !== undefined) return best;
  }
  return undefined;
}

/** Ultimate gain and period of the plant under proportional feedback. */
function ultimatePoint(t: Tuner): { Ku: number; Pu: number } {
  const m = allmargin(t.exact);
  let Ku = Number.POSITIVE_INFINITY;
  let w = Number.NaN;
  m.gainMargin.forEach((v, k) => {
    if (v > 0 && v < Ku && m.gmFrequency[k] > 0) {
      Ku = v;
      w = m.gmFrequency[k];
    }
  });
  if (!Number.isFinite(Ku)) {
    throw new RangeError('pidtune: the Ziegler-Nichols rule needs a finite ultimate gain');
  }
  return { Ku, Pu: (2 * Math.PI) / w };
}

/** First-order-plus-dead-time fit from the 28.3 % and 63.2 % points of the step response. */
function firstOrderFit(t: Tuner): { K: number; tau: number; theta: number } {
  if (t.plant.dt > 0) throw new RangeError('pidtune: the Cohen-Coon rule needs a continuous plant');
  const dead = channelDelays(t.plant)[0][0];
  const s = t.plant.toSs();
  if (s.states === 0 || s.poles().some((z) => z.re >= 0)) {
    throw new RangeError('pidtune: the Cohen-Coon rule needs a stable dynamic plant');
  }
  const Ai = invertMatrix(s.A, 'pidtune');
  const AiB = mulMat(Ai, s.B);
  const K = s.D[0][0] - mulMat(s.C, AiB)[0][0];
  if (K === 0) throw new RangeError('pidtune: the Cohen-Coon rule needs a nonzero DC gain');
  const y = (time: number): number =>
    s.D[0][0] +
    mulMat(mulMat(s.C, subMat(matrixExp(scaleMat(s.A, time)), eyeMat(s.states))), AiB)[0][0];
  const slow = 1 / Math.min(...s.poles().map((z) => -z.re));
  const reach = (level: number): number => {
    let a = 0;
    let b = 0;
    const step = slow / 200;
    while (y(b) / K < level) {
      a = b;
      b += step;
      if (b > 60 * slow) throw new RangeError('pidtune: the step response does not settle');
    }
    for (let k = 0; k < 80 && b - a > 1e-15 * b; k++) {
      const mid = (a + b) / 2;
      if (y(mid) / K < level) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  };
  const t28 = reach(1 - Math.exp(-1 / 3));
  const t63 = reach(1 - Math.exp(-1));
  const tau = 1.5 * (t63 - t28);
  return { K, tau, theta: t63 - tau + dead };
}

/** Gains of the closed-form tuning rules. */
function ruleGains(t: Tuner, method: 'zieglerNichols' | 'cohenCoon'): Gains {
  const { p, i, d, filter } = t.type;
  if (!p) throw new RangeError(`pidtune: the ${method} rule has no pure integral controller`);
  let Kp: number;
  let Ti = Number.POSITIVE_INFINITY;
  let Td = 0;
  if (method === 'zieglerNichols') {
    const { Ku, Pu } = ultimatePoint(t);
    if (i && d) [Kp, Ti, Td] = [0.6 * Ku, Pu / 2, Pu / 8];
    else if (i) [Kp, Ti] = [0.45 * Ku, Pu / 1.2];
    else if (d) [Kp, Td] = [0.8 * Ku, Pu / 8];
    else Kp = 0.5 * Ku;
  } else {
    const { K, tau, theta } = firstOrderFit(t);
    if (!(theta > 1e-9 * tau)) {
      throw new RangeError('pidtune: the Cohen-Coon rule needs a plant with apparent dead time');
    }
    const r = theta / tau;
    const k = 1 / (K * r);
    if (i && d) {
      Kp = k * (4 / 3 + r / 4);
      Ti = (theta * (32 + 6 * r)) / (13 + 8 * r);
      Td = (4 * theta) / (11 + 2 * r);
    } else if (i) {
      Kp = k * (0.9 + r / 12);
      Ti = (theta * (30 + 3 * r)) / (9 + 20 * r);
    } else if (d) {
      Kp = k * (5 / 4 + r / 6);
      Td = (theta * (6 - 2 * r)) / (22 + 3 * r);
    } else {
      Kp = k * (1 + r / 3);
    }
  }
  return {
    Kp,
    Ki: Kp / Ti,
    Kd: Kp * Td,
    Tf: filter ? Math.max(Td / (t.N ?? 10), t.plant.dt) : 0,
  };
}

/** Setpoint weight `b`: the largest of `1, 0.95, ..., 0` with peak gain from `r` to `y` at most 1.05. */
function setpointWeight(t: Tuner, g: Gains): number {
  const c = pid(g.Kp, g.Ki, g.Kd, g.Tf, {
    dt: t.plant.dt,
    iFormula: t.iFormula,
    dFormula: t.dFormula,
  });
  const sensitivity = t.rational.feedback(c.toTf());
  for (let k = 20; k > 0; k--) {
    const b = k / 20;
    const F = pid(b * g.Kp, g.Ki, 0, 0, { dt: t.plant.dt, iFormula: t.iFormula }).toTf();
    const loop = sensitivity.series(F).toSs();
    if (getPeakGainStable(loop.toTf()) <= 1.05) return b;
  }
  return 0;
}

/** Peak gain with the integrator of the prefilter cancelled against the closed-loop zero. */
function getPeakGainStable(sys: TransferFunctionModel): number {
  const dt = sys.dt;
  const at = dt === 0 ? 0 : 1;
  const strip = (p: readonly number[]): number[] => {
    const out: number[] = [];
    let carry = 0;
    for (let k = 0; k < p.length - 1; k++) {
      carry = carry * at + p[k];
      out.push(carry);
    }
    return out;
  };
  const near = (z: ComplexPoint): boolean => Math.hypot(z.re - at, z.im) < 1e-7;
  let g = sys;
  while (g.poles().some(near) && g.zeros().some(near)) {
    g = new TransferFunctionModel(strip(g.num), strip(g.den), dt);
  }
  return getPeakGain(g, 1e-6).gpeak;
}

function checkOptions(type: PidTuneType, o: PidTuneOptions): TuneType {
  const t = Object.hasOwn(TYPES, type) ? TYPES[type] : undefined;
  if (t === undefined) throw new RangeError(`pidtune: unknown controller type '${String(type)}'`);
  if (typeof o !== 'object' || o === null)
    throw new TypeError('pidtune: options must be an object');
  const positive = (v: unknown, label: string): void => {
    if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v) || v <= 0)) {
      throw new RangeError(`pidtune: ${label} must be finite and positive, got ${String(v)}`);
    }
  };
  positive(o.crossoverFrequency, 'crossoverFrequency');
  positive(o.derivativeFilter, 'derivativeFilter');
  positive(o.phaseMargin, 'phaseMargin');
  if (o.phaseMargin !== undefined && o.phaseMargin >= 180) {
    throw new RangeError('pidtune: phaseMargin must be less than 180 degrees');
  }
  if (o.derivativeFilter !== undefined && !t.filter) {
    throw new RangeError(`pidtune: type '${type}' has no derivative filter`);
  }
  if (o.feedforward !== undefined) {
    if (t.dof === 1 || t.weights !== undefined) {
      throw new RangeError(`pidtune: type '${type}' has no free setpoint weights`);
    }
    if (
      !Array.isArray(o.feedforward) ||
      o.feedforward.length !== 2 ||
      o.feedforward.some((v) => typeof v !== 'number' || !Number.isFinite(v))
    ) {
      throw new TypeError('pidtune: feedforward must be [b, c] with finite numbers');
    }
  }
  if (
    o.method !== undefined &&
    o.method !== 'phaseMargin' &&
    (o.crossoverFrequency !== undefined || o.phaseMargin !== undefined)
  ) {
    throw new RangeError(`pidtune: the ${o.method} rule takes no margin or crossover target`);
  }
  return t;
}

/**
 * Tune a PID controller for a plant (MATLAB `pidtune`, Mathematica `PIDTune`).
 *
 * `'phaseMargin'` (default) gives the loop `C G` unit gain and the target phase margin at
 * the crossover `wc`; the PID types also use `Ti = 4 Td`. Without `crossoverFrequency` the
 * tuner takes the crossover that gives the largest integral gain (proportional gain for types
 * without integral action) among stable loops with gains of one sign and a gain margin of at
 * least 2; that gives the best rejection of a constant load disturbance. The gains differ from those of MATLAB, whose algorithm is not
 * published. `'zieglerNichols'` applies the ultimate-gain table and `'cohenCoon'` the
 * reaction-curve table with a first-order-plus-dead-time fit.
 *
 * The types with free setpoint weights (`'PI2'`, `'PID2'`, ...) use `c = 0` and the largest
 * `b` that keeps the peak gain from setpoint to output within 1.05, unless `feedforward`
 * gives the weights.
 *
 * @param sys - SISO plant; delays are allowed
 * @param type - Controller type
 * @param options - Targets, method, derivative filter and setpoint weights
 * @returns `{ controller, info }`
 *
 * @example
 * pidtune(tf([1], [1, 1]), 'PI', { crossoverFrequency: 1 }).info.phaseMargin; // => 60
 */
export function pidtune(
  sys: LtiModelInput,
  type: PidTuneType,
  options: PidTuneOptions = {}
): PidTuneResult {
  const spec = checkOptions(type, options);
  const plant = toLtiModel(sys, 'any', 'pidtune');
  if (plant.inputs !== 1 || plant.outputs !== 1) {
    throw new RangeError('pidtune: the plant must be single-input single-output');
  }
  let rational: LtiModel = plant;
  if (hasDelay(plant)) rational = plant.isDiscrete ? absorbDelay(plant) : pade(plant, DELAY_ORDER);
  const t: Tuner = {
    plant,
    exact: plant.toTf(),
    rational: rational.toTf(),
    type: spec,
    iFormula: options.iFormula ?? 'ForwardEuler',
    dFormula: options.dFormula ?? (spec.filter ? 'ForwardEuler' : 'BackwardEuler'),
    N: options.derivativeFilter,
  };
  const method = options.method ?? 'phaseMargin';
  let g: Gains | undefined;
  if (method === 'zieglerNichols' || method === 'cohenCoon') {
    g = ruleGains(t, method);
  } else if (method === 'phaseMargin') {
    const pm = ((options.phaseMargin ?? 60) * Math.PI) / 180;
    const wc = options.crossoverFrequency;
    if (wc === undefined) {
      g = autoTune(t, pm);
      if (g === undefined) {
        throw new RangeError(
          `pidtune: no '${type}' controller reaches the phase margin with a stable loop`
        );
      }
    } else {
      if (plant.dt > 0 && wc * plant.dt >= Math.PI) {
        throw new RangeError('pidtune: crossoverFrequency must lie below the Nyquist frequency');
      }
      const all = gainsAt(t, wc, pm);
      g =
        all.find((v) => checkLoop(t, v).stable && sameSign(v)) ??
        all.find((v) => checkLoop(t, v).stable) ??
        all[0];
      if (g === undefined) {
        throw new RangeError(`pidtune: no '${type}' controller reaches the targets at ${wc} rad/s`);
      }
    }
  } else {
    throw new RangeError(`pidtune: unknown method '${String(method)}'`);
  }
  const check = checkLoop(t, g);
  let weights: readonly [number, number] = options.feedforward ?? spec.weights ?? [1, 0];
  if (spec.dof === 2 && options.feedforward === undefined && spec.weights === undefined) {
    weights = [check.stable ? setpointWeight(t, g) : 1, 0];
  }
  return {
    controller: controllerOf(t, g, weights),
    info: { stable: check.stable, crossoverFrequency: check.wc, phaseMargin: check.pm },
  };
}
