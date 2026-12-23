/**
 * PID controller objects in parallel and standard form with one or two degrees of
 * freedom: `pid`, `pidstd`, `pid2`, `pidstd2`, `piddata`, `pidstddata`.
 *
 * @packageDocumentation
 */

import {
  matrixSvd,
  polyRootsReal,
  ctrlPolyMul,
  ctrlPolyAdd,
  ctrlPolyScale,
} from '../linalg-helpers.js';
import { type LtiModelInput, TransferFunctionModel, toLtiModel } from '../models.js';
import type { ComplexPoint } from '../types.js';

/** Discrete integrator formula used for the I or D term. */
export type IntegratorFormula = 'ForwardEuler' | 'BackwardEuler' | 'Trapezoidal';

/** Options of the PID constructors. */
export interface PidOptions {
  /** Sample time in seconds (`0` for continuous time, default). */
  dt?: number;
  /** MATLAB-style alias for `dt`. */
  Ts?: number;
  /** Discrete formula of the integral term (default `'ForwardEuler'`). */
  iFormula?: IntegratorFormula;
  /** Discrete formula of the derivative filter (default `'ForwardEuler'`). */
  dFormula?: IntegratorFormula;
}

/** Parallel-form parameters, from {@link piddata}. */
export interface PidData {
  /** Proportional gain. */
  Kp: number;
  /** Integral gain. */
  Ki: number;
  /** Derivative gain. */
  Kd: number;
  /** Time constant of the derivative filter. */
  Tf: number;
  /** Setpoint weight of the proportional term (two degrees of freedom only). */
  b?: number;
  /** Setpoint weight of the derivative term (two degrees of freedom only). */
  c?: number;
  /** Sample time (`0` for continuous time). */
  Ts: number;
}

/** Standard-form parameters, from {@link pidstddata}. */
export interface PidStdData {
  /** Overall gain. */
  Kp: number;
  /** Integral time (`Infinity` without integral action). */
  Ti: number;
  /** Derivative time. */
  Td: number;
  /** Derivative filter divisor (`Infinity` without a filter). */
  N: number;
  /** Setpoint weight of the proportional term (two degrees of freedom only). */
  b?: number;
  /** Setpoint weight of the derivative term (two degrees of freedom only). */
  c?: number;
  /** Sample time (`0` for continuous time). */
  Ts: number;
}

interface PidParameters {
  Kp: number;
  Ki: number;
  Kd: number;
  Tf: number;
  b: number;
  c: number;
}

const FORMULAS: readonly IntegratorFormula[] = ['ForwardEuler', 'BackwardEuler', 'Trapezoidal'];

/** Numerator `nu(z)` of the integrator `Ts nu(z) / (z - 1)`. */
function formulaNumerator(f: IntegratorFormula): number[] {
  return f === 'ForwardEuler' ? [1] : f === 'BackwardEuler' ? [1, 0] : [0.5, 0.5];
}

/** Integral and derivative terms as polynomial fractions; `Ki = Kd = 1`. */
function pidTerms(
  Tf: number,
  dt: number,
  iFormula: IntegratorFormula,
  dFormula: IntegratorFormula
): { iNum: number[]; iDen: number[]; dNum: number[]; dDen: number[] } {
  if (dt === 0) {
    return { iNum: [1], iDen: [1, 0], dNum: [1, 0], dDen: Tf === 0 ? [1] : [Tf, 1] };
  }
  return {
    iNum: ctrlPolyScale(formulaNumerator(iFormula), dt),
    iDen: [1, -1],
    dNum: [1, -1],
    dDen: ctrlPolyAdd([Tf, -Tf], ctrlPolyScale(formulaNumerator(dFormula), dt)),
  };
}

/** Transfer function of `kp + ki I + kd D` with the unused terms left out. */
function combineTerms(
  kp: number,
  ki: number,
  kd: number,
  terms: ReturnType<typeof pidTerms>
): { num: number[]; den: number[] } {
  let num = [kp];
  let den = [1];
  if (ki !== 0) {
    num = ctrlPolyAdd(
      ctrlPolyMul(num, terms.iDen),
      ctrlPolyScale(ctrlPolyMul(terms.iNum, den), ki)
    );
    den = ctrlPolyMul(den, terms.iDen);
  }
  if (kd !== 0) {
    num = ctrlPolyAdd(
      ctrlPolyMul(num, terms.dDen),
      ctrlPolyScale(ctrlPolyMul(terms.dNum, den), kd)
    );
    den = ctrlPolyMul(den, terms.dDen);
  }
  return { num, den };
}

function finite(value: unknown, label: string, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: ${label} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value))
    throw new RangeError(`${name}: ${label} must be finite, got ${value}`);
  return value;
}

/**
 * Immutable PID controller with one or two degrees of freedom.
 *
 * Parallel form: `u = Kp (b r - y) + Ki/s (r - y) + Kd s/(Tf s + 1) (c r - y)`.
 * Standard form: `u = Kp ((b r - y) + 1/(Ti s) (r - y) + Td s/(Td/N s + 1) (c r - y))`.
 * With one degree of freedom `b = c = 1` and the input is the error `e = r - y`.
 * In discrete time `1/s` becomes the chosen integrator formulas.
 */
export class PidController {
  /** Form of the parameter set the controller was created with. */
  readonly form: 'parallel' | 'standard';
  /** Degrees of freedom: 1 (error input) or 2 (inputs `[r, y]`). */
  readonly dof: 1 | 2;
  /** Sample period (`0` for continuous time). */
  readonly dt: number;
  /** Discrete formula of the integral term. */
  readonly iFormula: IntegratorFormula;
  /** Discrete formula of the derivative filter. */
  readonly dFormula: IntegratorFormula;
  private readonly p: PidParameters;

  /** Build a controller from parallel-form parameters; use {@link pid} and its variants instead. */
  constructor(
    form: 'parallel' | 'standard',
    dof: 1 | 2,
    params: { Kp: number; Ki: number; Kd: number; Tf: number; b: number; c: number },
    options: PidOptions,
    name = 'pid'
  ) {
    const dt = options.dt ?? options.Ts ?? 0;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
      throw new RangeError(`${name}: the sample time must be >= 0, got ${String(dt)}`);
    }
    const iFormula = options.iFormula ?? 'ForwardEuler';
    const dFormula = options.dFormula ?? 'ForwardEuler';
    for (const f of [iFormula, dFormula]) {
      if (!FORMULAS.includes(f)) {
        throw new RangeError(`${name}: unknown integrator formula '${String(f)}'`);
      }
    }
    if (params.Tf < 0) throw new RangeError(`${name}: Tf must be >= 0, got ${params.Tf}`);
    if (dt > 0 && params.Kd !== 0) {
      const { dDen } = pidTerms(params.Tf, dt, iFormula, dFormula);
      if (params.Tf === 0 && dFormula === 'Trapezoidal') {
        throw new RangeError(`${name}: the 'Trapezoidal' derivative needs Tf > 0`);
      }
      const poles = dDen[0] === 0 ? [] : polyRootsReal(dDen);
      if (params.Tf > 0 && poles.some((z) => Math.hypot(z.re, z.im) >= 1)) {
        throw new RangeError(
          `${name}: the derivative filter is unstable; increase Tf or reduce dt`
        );
      }
    }
    this.form = form;
    this.dof = dof;
    this.p = { ...params, Tf: params.Kd === 0 ? 0 : params.Tf };
    this.dt = dt;
    this.iFormula = iFormula;
    this.dFormula = dFormula;
  }

  /** Proportional gain. */
  get Kp(): number {
    return this.p.Kp;
  }
  /** Integral gain (parallel form). */
  get Ki(): number {
    return this.p.Ki;
  }
  /** Derivative gain (parallel form). */
  get Kd(): number {
    return this.p.Kd;
  }
  /** Time constant of the derivative filter. */
  get Tf(): number {
    return this.p.Tf;
  }
  /** Setpoint weight of the proportional term. */
  get b(): number {
    return this.p.b;
  }
  /** Setpoint weight of the derivative term. */
  get c(): number {
    return this.p.c;
  }
  /** Integral time `Kp / Ki` (standard form). */
  get Ti(): number {
    return this.p.Ki === 0 ? Number.POSITIVE_INFINITY : this.p.Kp / this.p.Ki;
  }
  /** Derivative time `Kd / Kp` (standard form). */
  get Td(): number {
    return this.p.Kd === 0 ? 0 : this.p.Kd / this.p.Kp;
  }
  /** Derivative filter divisor `Td / Tf` (standard form). */
  get N(): number {
    return this.p.Tf === 0 || this.p.Kd === 0 ? Number.POSITIVE_INFINITY : this.Td / this.p.Tf;
  }

  /** Controller type: a combination of `P`, `I`, `D` and `F` (derivative filter). */
  get controllerType(): string {
    const { Kp, Ki, Kd, Tf } = this.p;
    const s = `${Kp !== 0 ? 'P' : ''}${Ki !== 0 ? 'I' : ''}${Kd !== 0 ? (Tf > 0 ? 'DF' : 'D') : ''}`;
    return s === '' ? 'P' : s;
  }

  /**
   * Transfer function of the controller: `u/e` with one degree of freedom, or the
   * `1 x 2` matrix from `[r, y]` to `u` with two. Improper when `Kd != 0` and `Tf = 0`
   * in continuous time.
   */
  toTf(): TransferFunctionModel {
    const { Kp, Ki, Kd, Tf, b, c } = this.p;
    const terms = pidTerms(Tf, this.dt, this.iFormula, this.dFormula);
    if (this.dof === 1) {
      const g = combineTerms(Kp, Ki, Kd, terms);
      return new TransferFunctionModel(g.num, g.den, this.dt);
    }
    const r = combineTerms(b * Kp, Ki, c * Kd, terms);
    const y = combineTerms(-Kp, -Ki, -Kd, terms);
    return new TransferFunctionModel([[r.num, y.num]], [[r.den, y.den]], {
      dt: this.dt,
      inputName: ['r', 'y'],
      outputName: ['u'],
    });
  }
}

function readOptions(value: unknown, name: string): PidOptions {
  if (value === undefined) return {};
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${name}: options must be an object`);
  }
  return value as PidOptions;
}

/** Solve for `[Kp, Ki, Kd]` with `Kp + Ki I + Kd D = num/den`; `undefined` when no exact fit exists. */
function fitGains(
  num: readonly number[],
  den: readonly number[],
  terms: ReturnType<typeof pidTerms>,
  useI: boolean,
  useD: boolean
): [number, number, number] | undefined {
  // Multiply through by den * iDen * dDen and match the polynomial coefficients.
  const one = [1];
  const iDen = useI ? terms.iDen : one;
  const dDen = useD ? terms.dDen : one;
  const all = ctrlPolyMul(iDen, dDen);
  const cols: number[][] = [ctrlPolyMul(den, all)];
  if (useI) cols.push(ctrlPolyMul(den, ctrlPolyMul(terms.iNum, dDen)));
  if (useD) cols.push(ctrlPolyMul(den, ctrlPolyMul(terms.dNum, iDen)));
  const rhs = ctrlPolyMul(num, all);
  const len = Math.max(rhs.length, ...cols.map((v) => v.length));
  const pad = (v: readonly number[]): number[] => [
    ...new Array<number>(len - v.length).fill(0),
    ...v,
  ];
  const colsP = cols.map(pad);
  const b = pad(rhs);
  const M = Array.from({ length: len }, (_, i) => colsP.map((v) => v[i]));
  const { U, S, V } = matrixSvd(M, false);
  const x = colsP.map((_, j) =>
    S.reduce((acc, s, k) => {
      if (!(s > 1e-13 * S[0])) return acc;
      let ub = 0;
      for (let i = 0; i < len; i++) ub += U[i][k] * b[i];
      return acc + (V[j][k] * ub) / s;
    }, 0)
  );
  const bNorm = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
  const res = Math.sqrt(
    b.reduce((s, v, i) => s + (v - colsP.reduce((q, col, j) => q + col[i] * x[j], 0)) ** 2, 0)
  );
  if (!(res <= 1e-9 * Math.max(bNorm, 1e-300))) return undefined;
  const clean = x.map((v) => (Math.abs(v) <= 1e-14 * Math.max(...x.map(Math.abs)) ? 0 : v));
  return [clean[0], useI ? clean[1] : 0, useD ? clean[useI ? 2 : 1] : 0];
}

/** Recover the PID parameters of a model; see `pid(sys)`. */
function pidFromModel(
  sys: LtiModelInput,
  dof: 1 | 2,
  options: PidOptions,
  name: string
): { params: PidParameters; dt: number } {
  const model = toLtiModel(sys, 'any', name);
  if (model.outputs !== 1 || model.inputs !== dof) {
    throw new RangeError(
      `${name}: expected a 1 x ${dof} model, got ${model.outputs} x ${model.inputs}`
    );
  }
  const g = model.toTf();
  const dt = g.dt;
  const iFormula = options.iFormula ?? 'ForwardEuler';
  const dFormula = options.dFormula ?? 'ForwardEuler';
  const channel = dof === 1 ? 0 : 1;
  const den = g.denMatrix[0][channel];
  const num = g.numMatrix[0][channel];
  const fail = (): RangeError => new RangeError(`${name}: the model is not a PID controller`);
  const poles = polyRootsReal(den);
  const atIntegrator = (z: ComplexPoint): boolean =>
    Math.hypot(z.re - (dt === 0 ? 0 : 1), z.im) < 1e-9;
  const others = poles.filter((z) => !atIntegrator(z));
  const integrators = poles.length - others.length;
  if (integrators > 1 || others.length > 1 || others.some((z) => z.im !== 0)) throw fail();
  let Tf = 0;
  if (others.length === 1) {
    const q = others[0].re;
    if (dt === 0) {
      Tf = -1 / q;
    } else {
      const nu = formulaNumerator(dFormula);
      const value = nu.length === 1 ? nu[0] : nu[0] * q + nu[1];
      Tf = (dt * value) / (1 - q);
      if (Math.abs(Tf) < 1e-14 * dt) Tf = 0;
    }
    if (!(Tf >= 0)) throw fail();
  }
  const hasFilterPole = others.length === 1;
  const improper =
    num.length > den.length || (num.length === den.length && dt > 0 && dFormula === 'ForwardEuler');
  const useD = hasFilterPole || improper;
  const terms = pidTerms(Tf, dt, iFormula, dFormula);
  const y = fitGains(num, den, terms, integrators === 1, useD);
  if (y === undefined) throw fail();
  if (dof === 1) return { params: { Kp: y[0], Ki: y[1], Kd: y[2], Tf, b: 1, c: 1 }, dt };
  const r = fitGains(g.numMatrix[0][0], g.denMatrix[0][0], terms, integrators === 1, useD);
  if (r === undefined || Math.abs(r[1] + y[1]) > 1e-9 * Math.abs(y[1])) throw fail();
  const [Kp, Ki, Kd] = y.map((v) => (v === 0 ? 0 : -v));
  return {
    params: { Kp, Ki, Kd, Tf, b: Kp === 0 ? 1 : r[0] / Kp, c: Kd === 0 ? 1 : r[2] / Kd },
    dt,
  };
}

function standardToParallel(
  Kp: number,
  Ti: number,
  Td: number,
  N: number,
  name: string
): { Kp: number; Ki: number; Kd: number; Tf: number } {
  finite(Kp, 'Kp', name);
  if (typeof Ti !== 'number' || !(Ti > 0)) {
    throw new RangeError(
      `${name}: Ti must be positive (Infinity for no integral action), got ${String(Ti)}`
    );
  }
  if (!(finite(Td, 'Td', name) >= 0)) throw new RangeError(`${name}: Td must be >= 0, got ${Td}`);
  if (typeof N !== 'number' || !(N > 0)) {
    throw new RangeError(`${name}: N must be positive (Infinity for no filter), got ${String(N)}`);
  }
  return {
    Kp,
    Ki: Ti === Number.POSITIVE_INFINITY ? 0 : Kp / Ti,
    Kd: Kp * Td,
    Tf: Td === 0 || N === Number.POSITIVE_INFINITY ? 0 : Td / N,
  };
}

function requireStandard(p: PidParameters, name: string): PidParameters {
  if (p.Kp === 0 && (p.Ki !== 0 || p.Kd !== 0)) {
    throw new RangeError(`${name}: the standard form needs Kp != 0`);
  }
  if (p.Ki * p.Kp < 0 || p.Kd * p.Kp < 0) {
    throw new RangeError(`${name}: the standard form needs gains of equal sign`);
  }
  return p;
}

function isSystem(value: unknown): value is LtiModelInput | PidController {
  return typeof value === 'object' && value !== null;
}

function convert(
  sys: LtiModelInput | PidController,
  form: 'parallel' | 'standard',
  dof: 1 | 2,
  options: unknown,
  name: string
): PidController {
  const given = readOptions(options, name);
  if (sys instanceof PidController) {
    if (sys.dof === 2 && dof === 1) {
      throw new RangeError(`${name}: a two-degree-of-freedom controller has no one-input form`);
    }
    if (given.dt !== undefined || given.Ts !== undefined) {
      throw new RangeError(`${name}: the sample time comes from the converted controller`);
    }
    const iFormula = given.iFormula ?? sys.iFormula;
    const dFormula = given.dFormula ?? sys.dFormula;
    if (iFormula === sys.iFormula && dFormula === sys.dFormula) {
      const { Kp, Ki, Kd, Tf, b, c } = sys;
      const params = { Kp, Ki, Kd, Tf, b, c };
      if (form === 'standard') requireStandard(params, name);
      return new PidController(form, dof, params, { dt: sys.dt, iFormula, dFormula }, name);
    }
    if (dof === 2 && sys.dof === 1) {
      const base = convert(sys, form, 1, options, name);
      return convert(base, form, 2, undefined, name);
    }
    return convert(sys.toTf(), form, dof, { iFormula, dFormula }, name);
  }
  if (given.dt !== undefined || given.Ts !== undefined) {
    throw new RangeError(`${name}: the sample time comes from the converted model`);
  }
  const { params, dt } = pidFromModel(sys, dof, given, name);
  if (form === 'standard') requireStandard(params, name);
  return new PidController(form, dof, params, { ...given, dt }, name);
}

/**
 * Parallel-form PID controller `C = Kp + Ki/s + Kd s/(Tf s + 1)` (MATLAB `pid`).
 *
 * In discrete time, `Ki/s` becomes `Ki IF(z)` and the derivative becomes
 * `Kd / (Tf + DF(z))` with the integrator formulas `Ts/(z-1)` (`'ForwardEuler'`),
 * `Ts z/(z-1)` (`'BackwardEuler'`) or `Ts/2 (z+1)/(z-1)` (`'Trapezoidal'`).
 * `pid(sys)` recovers the parameters from a transfer function or converts a
 * standard-form controller.
 *
 * @param Kp - Proportional gain, or a model/controller to convert
 * @param Ki - Integral gain (or the options when converting)
 * @param Kd - Derivative gain
 * @param Tf - Time constant of the derivative filter
 * @param options - Sample time and integrator formulas
 * @returns Controller object; `.toTf()` gives the transfer function
 *
 * @example
 * pid(1, 2, 3, 0.5).toTf(); // (7 s^2 + 4 s + 4) / (s^2 + 2 s)
 */
export function pid(
  Kp: number | LtiModelInput | PidController = 1,
  Ki: number | PidOptions = 0,
  Kd = 0,
  Tf = 0,
  options?: PidOptions
): PidController {
  if (isSystem(Kp)) return convert(Kp, 'parallel', 1, Ki === 0 ? undefined : Ki, 'pid');
  const params = {
    Kp: finite(Kp, 'Kp', 'pid'),
    Ki: finite(Ki, 'Ki', 'pid'),
    Kd: finite(Kd, 'Kd', 'pid'),
    Tf: finite(Tf, 'Tf', 'pid'),
    b: 1,
    c: 1,
  };
  return new PidController('parallel', 1, params, readOptions(options, 'pid'), 'pid');
}

/**
 * Standard-form PID controller `C = Kp (1 + 1/(Ti s) + Td s/(Td/N s + 1))` (MATLAB `pidstd`).
 *
 * @param Kp - Overall gain, or a model/controller to convert
 * @param Ti - Integral time (default `Infinity`: no integral action)
 * @param Td - Derivative time (default 0)
 * @param N - Derivative filter divisor (default `Infinity`: no filter)
 * @param options - Sample time and integrator formulas; see {@link pid}
 * @returns Controller object
 *
 * @example
 * pidstd(2, 4, 0.5, 10).Ki; // => 0.5
 */
export function pidstd(
  Kp: number | LtiModelInput | PidController = 1,
  Ti: number | PidOptions = Number.POSITIVE_INFINITY,
  Td = 0,
  N = Number.POSITIVE_INFINITY,
  options?: PidOptions
): PidController {
  if (isSystem(Kp)) {
    return convert(Kp, 'standard', 1, typeof Ti === 'number' ? undefined : Ti, 'pidstd');
  }
  if (typeof Ti !== 'number') throw new TypeError('pidstd: Ti must be a number');
  const params = { ...standardToParallel(Kp, Ti, Td, N, 'pidstd'), b: 1, c: 1 };
  return new PidController('standard', 1, params, readOptions(options, 'pidstd'), 'pidstd');
}

/**
 * Two-degree-of-freedom parallel PID controller (MATLAB `pid2`).
 *
 * `u = Kp (b r - y) + Ki/s (r - y) + Kd s/(Tf s + 1) (c r - y)`; the inputs are `[r, y]`.
 *
 * @param Kp - Proportional gain, or a `1 x 2` model/controller to convert
 * @param Ki - Integral gain
 * @param Kd - Derivative gain
 * @param Tf - Time constant of the derivative filter
 * @param b - Setpoint weight of the proportional term
 * @param c - Setpoint weight of the derivative term
 * @param options - Sample time and integrator formulas; see {@link pid}
 * @returns Controller object
 *
 * @example
 * pid2(1, 2, 0, 0, 0.5).toTf().numMatrix[0][0]; // => [0.5, 2]
 */
export function pid2(
  Kp: number | LtiModelInput | PidController = 1,
  Ki: number | PidOptions = 0,
  Kd = 0,
  Tf = 0,
  b = 1,
  c = 1,
  options?: PidOptions
): PidController {
  if (isSystem(Kp)) return convert(Kp, 'parallel', 2, Ki === 0 ? undefined : Ki, 'pid2');
  const params = {
    Kp: finite(Kp, 'Kp', 'pid2'),
    Ki: finite(Ki, 'Ki', 'pid2'),
    Kd: finite(Kd, 'Kd', 'pid2'),
    Tf: finite(Tf, 'Tf', 'pid2'),
    b: finite(b, 'b', 'pid2'),
    c: finite(c, 'c', 'pid2'),
  };
  return new PidController('parallel', 2, params, readOptions(options, 'pid2'), 'pid2');
}

/**
 * Two-degree-of-freedom standard-form PID controller (MATLAB `pidstd2`).
 *
 * `u = Kp ((b r - y) + (r - y)/(Ti s) + Td s/(Td/N s + 1) (c r - y))`; the inputs are `[r, y]`.
 *
 * @param Kp - Overall gain, or a `1 x 2` model/controller to convert
 * @param Ti - Integral time
 * @param Td - Derivative time
 * @param N - Derivative filter divisor
 * @param b - Setpoint weight of the proportional term
 * @param c - Setpoint weight of the derivative term
 * @param options - Sample time and integrator formulas; see {@link pid}
 * @returns Controller object
 *
 * @example
 * pidstd2(2, 4, 0, Infinity, 0.5, 0).b; // => 0.5
 */
export function pidstd2(
  Kp: number | LtiModelInput | PidController = 1,
  Ti: number | PidOptions = Number.POSITIVE_INFINITY,
  Td = 0,
  N = Number.POSITIVE_INFINITY,
  b = 1,
  c = 1,
  options?: PidOptions
): PidController {
  if (isSystem(Kp)) {
    return convert(Kp, 'standard', 2, typeof Ti === 'number' ? undefined : Ti, 'pidstd2');
  }
  if (typeof Ti !== 'number') throw new TypeError('pidstd2: Ti must be a number');
  const params = {
    ...standardToParallel(Kp, Ti, Td, N, 'pidstd2'),
    b: finite(b, 'b', 'pidstd2'),
    c: finite(c, 'c', 'pidstd2'),
  };
  return new PidController('standard', 2, params, readOptions(options, 'pidstd2'), 'pidstd2');
}

function asController(sys: PidController | LtiModelInput, name: string): PidController {
  if (sys instanceof PidController) return sys;
  const dof = toLtiModel(sys, 'any', name).inputs === 2 ? 2 : 1;
  return convert(sys, 'parallel', dof, undefined, name);
}

/**
 * Parallel-form parameters of a PID controller (MATLAB `piddata`, `piddata2`).
 *
 * @param sys - Controller, or a transfer function that is a PID controller
 * @returns `{ Kp, Ki, Kd, Tf, Ts }`, plus `b` and `c` with two degrees of freedom
 *
 * @example
 * piddata(pidstd(2, 4)).Ki; // => 0.5
 */
export function piddata(sys: PidController | LtiModelInput): PidData {
  const c = asController(sys, 'piddata');
  const base = { Kp: c.Kp, Ki: c.Ki, Kd: c.Kd, Tf: c.Tf, Ts: c.dt };
  return c.dof === 2 ? { ...base, b: c.b, c: c.c } : base;
}

/**
 * Standard-form parameters of a PID controller (MATLAB `pidstddata`, `pidstddata2`).
 *
 * @param sys - Controller, or a transfer function that is a PID controller
 * @returns `{ Kp, Ti, Td, N, Ts }`, plus `b` and `c` with two degrees of freedom
 *
 * @example
 * pidstddata(pid(2, 0.5, 1, 0.1)); // => { Kp: 2, Ti: 4, Td: 0.5, N: 5, Ts: 0 }
 */
export function pidstddata(sys: PidController | LtiModelInput): PidStdData {
  const c = asController(sys, 'pidstddata');
  requireStandard({ Kp: c.Kp, Ki: c.Ki, Kd: c.Kd, Tf: c.Tf, b: c.b, c: c.c }, 'pidstddata');
  const base = { Kp: c.Kp, Ti: c.Ti, Td: c.Td, N: c.N, Ts: c.dt };
  return c.dof === 2 ? { ...base, b: c.b, c: c.c } : base;
}

/** Complex values of the integral and derivative terms (`Ki = Kd = 1`) at `s` or `z`. */
export function pidTermValues(
  at: ComplexPoint,
  Tf: number,
  dt: number,
  iFormula: IntegratorFormula,
  dFormula: IntegratorFormula,
  evaluate: (num: readonly number[], den: readonly number[], at: ComplexPoint) => ComplexPoint
): { i: ComplexPoint; d: ComplexPoint } {
  const t = pidTerms(Tf, dt, iFormula, dFormula);
  return { i: evaluate(t.iNum, t.iDen, at), d: evaluate(t.dNum, t.dDen, at) };
}
