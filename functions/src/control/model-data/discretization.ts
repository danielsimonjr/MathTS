/**
 * Conversion between continuous- and discrete-time models: `c2d`, `d2c`, `d2d`,
 * `toContinuousTimeModel`.
 *
 * @packageDocumentation
 */

import { matrixLogm } from '@danielsimonjr/mathts-matrix';
import { discretizeSsRaw } from '../conversions.js';
import {
  addMat,
  cAbs,
  cExp,
  cloneMat,
  ctrlCDiv,
  ctrlCMul,
  ctrlCSub,
  eyeMat,
  invertMatrix,
  matrixEigvals,
  matrixExp,
  mulMat,
  scaleMat,
  solveMatrixSystem,
  subMat,
  zerosMat,
} from '../linalg-helpers.js';
import {
  type LtiModel,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  toLtiModel,
} from '../models.js';
import type { ComplexPoint, LtiSystemOptions, NormalizedStateSpace } from '../types.js';
import { sliceMat, splitInvariantSubspace } from '../system-kernels/equations.js';
import { ioMetadata } from '../system-kernels/model-access.js';
import { channelDelays, delaysInSamples, zohWithDelay } from '../system-kernels/delay-channels.js';

/** Discretization methods of {@link c2d}. */
export type C2dMethod =
  | 'zoh'
  | 'foh'
  | 'impulse'
  | 'tustin'
  | 'bilinear'
  | 'prewarp'
  | 'matched'
  | 'forward'
  | 'backward';

/** Inverse conversion methods of {@link d2c}. */
export type D2cMethod =
  | 'zoh'
  | 'foh'
  | 'impulse'
  | 'tustin'
  | 'bilinear'
  | 'prewarp'
  | 'matched'
  | 'forward'
  | 'backward';

/** Options of {@link c2d}. */
export interface C2dOptions {
  /** Conversion method (default `'zoh'`). */
  method?: C2dMethod;
  /** Critical frequency (rad/s) where `'prewarp'` keeps the response exact. */
  prewarpFrequency?: number;
}

/** Options of {@link d2c}, {@link d2d} and {@link toContinuousTimeModel}. */
export interface D2cOptions {
  /** Conversion method (default `'zoh'`; `'tustin'` for {@link toContinuousTimeModel}). */
  method?: D2cMethod;
  /** Critical frequency (rad/s) where `'prewarp'` keeps the response exact. */
  prewarpFrequency?: number;
}

const ORIGIN_TOLERANCE = 1.4901161193847656e-8;

function checkSampleTime(Ts: unknown, name: string): number {
  if (typeof Ts !== 'number') {
    throw new TypeError(`${name}: the sample time must be a number, got ${typeof Ts}`);
  }
  if (!Number.isFinite(Ts) || Ts <= 0) {
    throw new RangeError(`${name}: the sample time must be finite and positive, got ${Ts}`);
  }
  return Ts;
}

/** Bilinear scale `beta` in `s = beta (z - 1) / (z + 1)`. */
function bilinearScale(method: string, w0: number | undefined, Ts: number, name: string): number {
  if (method !== 'prewarp') return 2 / Ts;
  if (typeof w0 !== 'number' || !(w0 > 0) || !(w0 < Math.PI / Ts)) {
    throw new RangeError(
      `${name}: 'prewarp' needs prewarpFrequency in (0, pi/Ts) rad/s, got ${String(w0)}`
    );
  }
  return w0 / Math.tan((w0 * Ts) / 2);
}

/** Tustin substitution `s = beta (z - 1)/(z + 1)` with the input-scaled realization of scipy. */
function tustinForward(
  sys: NormalizedStateSpace,
  beta: number,
  name: string
): NormalizedStateSpace {
  const n = sys.A.length;
  if (n === 0) return sys;
  let inv: number[][];
  try {
    inv = invertMatrix(subMat(eyeMat(n), scaleMat(sys.A, 1 / beta)), name);
  } catch {
    throw new RangeError(`${name}: the model has a pole at s = ${beta}, which maps to infinity`);
  }
  const Bd = scaleMat(mulMat(inv, sys.B), 2 / beta);
  return {
    A: mulMat(inv, addMat(eyeMat(n), scaleMat(sys.A, 1 / beta))),
    B: Bd,
    C: mulMat(sys.C, inv),
    D: addMat(sys.D, scaleMat(mulMat(sys.C, Bd), 0.5)),
  };
}

/** Inverse of {@link tustinForward}. */
function tustinBackward(
  sys: NormalizedStateSpace,
  beta: number,
  name: string
): NormalizedStateSpace {
  const n = sys.A.length;
  if (n === 0) return sys;
  let inv: number[][];
  try {
    inv = invertMatrix(addMat(sys.A, eyeMat(n)), name);
  } catch {
    throw new RangeError(`${name}: a pole at z = -1 has no continuous equivalent`);
  }
  return {
    A: scaleMat(mulMat(inv, subMat(sys.A, eyeMat(n))), beta),
    B: scaleMat(mulMat(inv, sys.B), beta),
    C: scaleMat(mulMat(sys.C, inv), 2),
    D: subMat(sys.D, mulMat(mulMat(sys.C, inv), sys.B)),
  };
}

/** Backward rectangular rule `s = (z - 1)/(z Ts)`. */
function backwardRule(sys: NormalizedStateSpace, Ts: number, name: string): NormalizedStateSpace {
  const n = sys.A.length;
  if (n === 0) return sys;
  let inv: number[][];
  try {
    inv = invertMatrix(subMat(eyeMat(n), scaleMat(sys.A, Ts)), name);
  } catch {
    throw new RangeError(`${name}: the model has a pole at s = 1/Ts, which maps to infinity`);
  }
  const Bd = scaleMat(mulMat(inv, sys.B), Ts);
  return { A: inv, B: Bd, C: mulMat(sys.C, inv), D: addMat(sys.D, mulMat(sys.C, Bd)) };
}

function convertRealization(
  sys: NormalizedStateSpace,
  Ts: number,
  method: C2dMethod,
  w0: number | undefined
): NormalizedStateSpace {
  switch (method) {
    case 'zoh':
    case 'foh':
    case 'impulse':
      return discretizeSsRaw(sys, Ts, method);
    case 'forward':
      return discretizeSsRaw(sys, Ts, 'euler');
    case 'backward':
      return backwardRule(sys, Ts, 'c2d');
    case 'tustin':
    case 'bilinear':
    case 'prewarp':
      return tustinForward(sys, bilinearScale(method, w0, Ts, 'c2d'), 'c2d');
    default:
      throw new RangeError(`c2d: unknown method '${String(method)}'`);
  }
}

function productOfDifferences(x: ComplexPoint, roots: readonly ComplexPoint[]): ComplexPoint {
  return roots.reduce((acc, r) => ctrlCMul(acc, ctrlCSub(x, r)), { re: 1, im: 0 });
}

/** Real frequency (in 1/s) clear of every root, where the matched method equates the gains. */
function gainMatchPoint(roots: readonly ComplexPoint[], Ts: number): number {
  let w = 0;
  while (roots.some((r) => Math.hypot(r.re - w, r.im) < ORIGIN_TOLERANCE)) {
    w += 0.1 / Ts;
  }
  return w;
}

function matchedToDiscrete(
  model: ZerosPolesGainModel,
  Ts: number,
  meta: LtiSystemOptions
): ZerosPolesGainModel {
  const zc = model.zerosList;
  const pc = model.polesList;
  const map = (r: ComplexPoint): ComplexPoint => cExp({ re: r.re * Ts, im: r.im * Ts });
  const zd = zc.map(map);
  const pd = pc.map(map);
  if ([...zd, ...pd].some((r) => !Number.isFinite(r.re) || !Number.isFinite(r.im))) {
    throw new RangeError("c2d: 'matched' overflows; reduce the sample time");
  }
  // Every zero at infinity except one goes to z = -1.
  for (let k = pc.length - zc.length - 1; k > 0; k--) zd.push({ re: -1, im: 0 });
  const wc = gainMatchPoint([...zc, ...pc], Ts);
  const s0 = { re: wc, im: 0 };
  const z0 = { re: Math.exp(wc * Ts), im: 0 };
  const cont = ctrlCDiv(productOfDifferences(s0, zc), productOfDifferences(s0, pc));
  const disc = ctrlCDiv(productOfDifferences(z0, pd), productOfDifferences(z0, zd));
  return new ZerosPolesGainModel(zd, pd, model.gain * ctrlCMul(cont, disc).re, meta);
}

function matchedToContinuous(
  model: ZerosPolesGainModel,
  meta: LtiSystemOptions
): ZerosPolesGainModel {
  const Ts = model.dt;
  const zdAll = model.zerosList;
  const pd = model.polesList;
  if ([...zdAll, ...pd].some((r) => cAbs(r) < 2.220446049250313e-16)) {
    throw new RangeError("d2c: 'matched' does not support poles or zeros at z = 0");
  }
  const zd = zdAll.filter((r) => Math.hypot(r.re + 1, r.im) >= ORIGIN_TOLERANCE);
  const map = (r: ComplexPoint): ComplexPoint => {
    if (r.im === 0 && r.re < 0) {
      throw new RangeError("d2c: 'matched' needs poles and zeros off the negative real axis");
    }
    return { re: Math.log(cAbs(r)) / Ts, im: Math.atan2(r.im, r.re) / Ts };
  };
  const zc = zd.map(map);
  const pc = pd.map(map);
  const wc = gainMatchPoint([...zc, ...pc], Ts);
  const s0 = { re: wc, im: 0 };
  const z0 = { re: Math.exp(wc * Ts), im: 0 };
  const disc = ctrlCDiv(productOfDifferences(z0, zdAll), productOfDifferences(z0, pd));
  const cont = ctrlCDiv(productOfDifferences(s0, pc), productOfDifferences(s0, zc));
  return new ZerosPolesGainModel(zc, pc, model.gain * ctrlCMul(disc, cont).re, meta);
}

/** Apply a realization map and return the model type that came in. */
function mapRealization(
  model: LtiModel,
  meta: LtiSystemOptions,
  f: (sys: NormalizedStateSpace) => NormalizedStateSpace
): LtiModel {
  if (model instanceof StateSpaceModel) {
    const r = f(model);
    // Names survive only when the map keeps the states.
    const names = r.A.length === model.states ? { stateName: model.stateName } : {};
    return new StateSpaceModel(r.A, r.B, r.C, r.D, { ...meta, ...names });
  }
  if (model instanceof TransferFunctionModel && !model.isSiso) {
    const cells = model.numMatrix.map((row, i) =>
      row.map((_, j) => {
        const r = f(model.entry(i, j).toSs());
        return new StateSpaceModel(r.A, r.B, r.C, r.D, meta.dt ?? 0).toTf();
      })
    );
    return new TransferFunctionModel(
      cells.map((r) => r.map((c) => c.num)),
      cells.map((r) => r.map((c) => c.den)),
      meta
    );
  }
  const r = f(model.toSs());
  const out = new StateSpaceModel(r.A, r.B, r.C, r.D, meta);
  return model instanceof TransferFunctionModel ? out.toTf() : out.toZpk();
}

/**
 * Convert a continuous-time model to discrete time (MATLAB `c2d`).
 *
 * Methods: `'zoh'` (default) and `'foh'` are exact for piecewise-constant and
 * piecewise-linear inputs; `'impulse'` samples the impulse response (scaled by `Ts`,
 * strictly proper models only); `'tustin'`/`'bilinear'` and `'prewarp'` use
 * `s = beta (z - 1)/(z + 1)`; `'matched'` maps poles and zeros by `exp(s Ts)` and
 * matches the DC gain (SISO); `'forward'` and `'backward'` are the rectangular rules.
 *
 * The model type (state space, transfer function, zero-pole-gain) is kept. Delays that
 * are whole multiples of `Ts` become sample delays; `'zoh'` on a SISO model also handles
 * fractional delays exactly with one extra state.
 *
 * @param sys - Continuous-time LTI model, state-space record or tuple
 * @param Ts - Sample time in seconds
 * @param method - Method name, or `{ method, prewarpFrequency }`
 * @returns Discrete-time model of the same type
 *
 * @example
 * c2d(tf([1], [1, 1]), 0.1); // 0.09516 / (z - 0.9048)
 */
export function c2d(
  sys: LtiModelInput,
  Ts: number,
  method: C2dMethod | C2dOptions = 'zoh'
): LtiModel {
  const opts: C2dOptions = typeof method === 'string' ? { method } : method;
  const kind = opts.method ?? 'zoh';
  checkSampleTime(Ts, 'c2d');
  const model = toLtiModel(sys, 'any', 'c2d');
  if (model.isDiscrete) throw new RangeError('c2d: the model is already discrete-time');
  if (kind !== 'matched' && !model.isProper) {
    throw new RangeError(`c2d: '${kind}' needs a proper model`);
  }
  const meta: LtiSystemOptions = { ...ioMetadata(model), dt: Ts };
  const total = channelDelays(model);
  const siso = model.inputs === 1 && model.outputs === 1;
  if (siso && kind === 'zoh' && total[0][0] > 0) {
    const names = { inputName: meta.inputName, outputName: meta.outputName, name: meta.name };
    const { r, k } = zohWithDelay(model.toSs(), Ts, total[0][0]);
    const out = new StateSpaceModel(r.A, r.B, r.C, r.D, { ...names, dt: Ts, inputDelay: [k] });
    if (model instanceof StateSpaceModel) return out;
    return model instanceof TransferFunctionModel ? out.toTf() : out.toZpk();
  }
  meta.inputDelay = delaysInSamples(model.inputDelay, Ts, 'c2d');
  meta.outputDelay = delaysInSamples(model.outputDelay, Ts, 'c2d');
  if (model.ioDelay !== undefined) {
    meta.ioDelay = model.ioDelay.map((row) => delaysInSamples(row, Ts, 'c2d'));
  }
  if (kind === 'matched') {
    if (!siso) throw new RangeError("c2d: 'matched' needs a single-input single-output model");
    const out = matchedToDiscrete(model.toZpk(), Ts, meta);
    if (model instanceof StateSpaceModel) return out.toSs();
    return model instanceof TransferFunctionModel ? out.toTf() : out;
  }
  if (kind === 'impulse' && !model.isStrictlyProper) {
    throw new RangeError("c2d: 'impulse' needs a strictly proper model");
  }
  return mapRealization(model, meta, (r) => convertRealization(r, Ts, kind, opts.prewarpFrequency));
}

/** A discrete realization with the real logarithm of its state matrix. */
interface LogRealization {
  sys: NormalizedStateSpace;
  log: number[][];
}

/**
 * Real logarithm of the state matrix. A negative real pole has no real logarithm of its own:
 * its mode is doubled, `A1 -> A1 (x) I2`, and `log(-A1) (x) I2 + I (x) [0 pi; -pi 0]` is a real
 * logarithm of the doubled block, so the order grows by one per negative pole.
 */
function realLogarithm(sys: NormalizedStateSpace, name: string): LogRealization {
  const poles = matrixEigvals(sys.A);
  const scale = Math.max(1e-300, ...poles.map(cAbs));
  if (poles.some((z) => cAbs(z) <= 1e-12 * scale)) {
    throw new RangeError(`${name}: a pole at z = 0 has no continuous equivalent; use 'tustin'`);
  }
  const negative = (z: ComplexPoint): boolean => z.re < 0 && Math.abs(z.im) <= 1e-10 * cAbs(z);
  if (!poles.some(negative)) return { sys, log: matrixLogm(sys.A).toArray() };
  const m = sys.D[0].length;
  const split = splitInvariantSubspace(sys.A, negative, name);
  const n1 = split.n1;
  const rest = split.A2.length;
  const n = 2 * n1 + rest;
  const A = zerosMat(n, n);
  const B = zerosMat(n, m);
  const C = zerosMat(sys.C.length, n);
  const log = zerosMat(n, n);
  const Bt = mulMat(split.Ti, sys.B, m);
  const Ct = mulMat(sys.C, split.T);
  const L1 = matrixLogm(scaleMat(split.A1, -1)).toArray();
  for (let i = 0; i < n1; i++) {
    for (let j = 0; j < n1; j++) {
      for (const k of [0, 1]) {
        A[2 * i + k][2 * j + k] = split.A1[i][j];
        log[2 * i + k][2 * j + k] = L1[i][j];
      }
    }
    log[2 * i][2 * i + 1] = Math.PI;
    log[2 * i + 1][2 * i] = -Math.PI;
    B[2 * i] = [...Bt[i]];
    C.forEach((r, q) => {
      r[2 * i] = Ct[q][i];
    });
  }
  const L2 = rest > 0 ? matrixLogm(split.A2).toArray() : [];
  for (let i = 0; i < rest; i++) {
    for (let j = 0; j < rest; j++) {
      A[2 * n1 + i][2 * n1 + j] = split.A2[i][j];
      log[2 * n1 + i][2 * n1 + j] = L2[i][j];
    }
    B[2 * n1 + i] = [...Bt[n1 + i]];
    C.forEach((r, q) => {
      r[2 * n1 + i] = Ct[q][n1 + i];
    });
  }
  return { sys: { A, B, C, D: sys.D }, log };
}

/** Inverse of the impulse-invariant conversion `(e^(A Ts), e^(A Ts) B Ts, C, C B Ts)`. */
function invertImpulse(sys0: NormalizedStateSpace, Ts: number, name: string): NormalizedStateSpace {
  if (sys0.A.length === 0) return sys0;
  const { sys, log } = realLogarithm(sys0, name);
  const B = solveMatrixSystem(sys.A, sys.B, name);
  const first = mulMat(sys.C, B);
  const size = Math.max(1e-300, ...[...first, ...sys.D].flat().map(Math.abs));
  if (first.some((r, i) => r.some((v, j) => Math.abs(v - sys.D[i][j]) > 1e-9 * size))) {
    throw new RangeError(
      `${name}: the model is not the impulse-invariant equivalent of a strictly proper system`
    );
  }
  return {
    A: scaleMat(log, 1 / Ts),
    B: scaleMat(B, 1 / Ts),
    C: cloneMat(sys.C),
    D: zerosMat(sys.D.length, sys.D[0].length),
  };
}

/** Inverse of the zero-order-hold and triangle-hold conversions. */
function invertHold(
  sys0: NormalizedStateSpace,
  Ts: number,
  foh: boolean,
  name: string
): NormalizedStateSpace {
  if (sys0.A.length === 0) return sys0;
  const { sys, log } = realLogarithm(sys0, name);
  const n = sys.A.length;
  const A = scaleMat(log, 1 / Ts);
  // exp([A Ts, I Ts, 0; 0, 0, I; 0, 0, 0]) holds the step and ramp integrals of exp(A t).
  const big = zerosMat(3 * n, 3 * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) big[i][j] = A[i][j] * Ts;
    big[i][n + i] = Ts;
    big[n + i][2 * n + i] = 1;
  }
  const E = matrixExp(big);
  const step = sliceMat(E, 0, n, n, 2 * n);
  if (!foh) {
    return { A, B: solveMatrixSystem(step, sys.B, name), C: cloneMat(sys.C), D: cloneMat(sys.D) };
  }
  const ramp = sliceMat(E, 0, n, 2 * n, 3 * n);
  const L = addMat(subMat(step, ramp), mulMat(sys.A, ramp));
  const B = solveMatrixSystem(L, sys.B, name);
  return { A, B, C: cloneMat(sys.C), D: subMat(sys.D, mulMat(sys.C, mulMat(ramp, B))) };
}

function continuousRealization(
  sys: NormalizedStateSpace,
  Ts: number,
  method: D2cMethod,
  w0: number | undefined,
  name: string
): NormalizedStateSpace {
  const n = sys.A.length;
  switch (method) {
    case 'zoh':
    case 'foh':
      return invertHold(sys, Ts, method === 'foh', name);
    case 'impulse':
      return invertImpulse(sys, Ts, name);
    case 'tustin':
    case 'bilinear':
    case 'prewarp':
      return tustinBackward(sys, bilinearScale(method, w0, Ts, name), name);
    case 'forward':
      return n === 0
        ? sys
        : {
            A: scaleMat(subMat(sys.A, eyeMat(n)), 1 / Ts),
            B: scaleMat(sys.B, 1 / Ts),
            C: cloneMat(sys.C),
            D: cloneMat(sys.D),
          };
    case 'backward': {
      if (n === 0) return sys;
      let inv: number[][];
      try {
        inv = invertMatrix(sys.A, name);
      } catch {
        throw new RangeError(`${name}: 'backward' does not support a pole at z = 0`);
      }
      const iB = mulMat(inv, sys.B);
      return {
        A: scaleMat(subMat(eyeMat(n), inv), 1 / Ts),
        B: scaleMat(iB, 1 / Ts),
        C: mulMat(sys.C, inv),
        D: subMat(sys.D, mulMat(sys.C, iB)),
      };
    }
    default:
      throw new RangeError(`${name}: unknown method '${String(method)}'`);
  }
}

function toContinuous(sys: LtiModelInput, opts: D2cOptions, name: string): LtiModel {
  const kind = opts.method ?? 'zoh';
  const model = toLtiModel(sys, 'any', name);
  if (model.isContinuous) throw new RangeError(`${name}: the model is already continuous-time`);
  const Ts = model.dt;
  const meta: LtiSystemOptions = {
    ...ioMetadata(model),
    dt: 0,
    inputDelay: model.inputDelay.map((k) => k * Ts),
    outputDelay: model.outputDelay.map((k) => k * Ts),
    ioDelay: model.ioDelay?.map((row) => row.map((k) => k * Ts)),
  };
  if (kind === 'matched') {
    if (model.inputs !== 1 || model.outputs !== 1) {
      throw new RangeError(`${name}: 'matched' needs a single-input single-output model`);
    }
    const out = matchedToContinuous(model.toZpk(), meta);
    if (model instanceof StateSpaceModel) return out.toSs();
    return model instanceof TransferFunctionModel ? out.toTf() : out;
  }
  if (!model.isProper) throw new RangeError(`${name}: '${kind}' needs a proper model`);
  return mapRealization(model, meta, (r) =>
    continuousRealization(r, Ts, kind, opts.prewarpFrequency, name)
  );
}

/**
 * Convert a discrete-time model to continuous time (MATLAB `d2c`).
 *
 * `'zoh'` (default), `'foh'` and `'impulse'` invert the exact conversions of {@link c2d}
 * through the matrix logarithm. A negative real pole becomes a complex pair, so the order
 * grows by one for each of them; a pole at `z = 0` has no continuous equivalent.
 * `'tustin'`/`'bilinear'`, `'prewarp'`, `'forward'` and `'backward'` invert the
 * substitutions, and `'matched'` maps poles and zeros by `log(z)/Ts` (SISO).
 *
 * @param sys - Discrete-time LTI model
 * @param method - Method name, or `{ method, prewarpFrequency }`
 * @returns Continuous-time model of the same type
 *
 * @example
 * d2c(c2d(ss([[-1]], [[1]], [[1]], [[0]]), 0.1)); // the original model
 */
export function d2c(sys: LtiModelInput, method: D2cMethod | D2cOptions = 'zoh'): LtiModel {
  return toContinuous(sys, typeof method === 'string' ? { method } : method, 'd2c');
}

/**
 * Convert a discrete-time model to continuous time (Mathematica `ToContinuousTimeModel`).
 *
 * Same conversions as {@link d2c}, with the bilinear transform as the default method.
 *
 * @param sys - Discrete-time LTI model
 * @param method - Method name, or `{ method, prewarpFrequency }`
 * @returns Continuous-time model of the same type
 *
 * @example
 * toContinuousTimeModel(tf([1, 1], [21, -19], 0.1)); // 1 / (s + 1)
 */
export function toContinuousTimeModel(
  sys: LtiModelInput,
  method: D2cMethod | D2cOptions = 'tustin'
): LtiModel {
  const opts = typeof method === 'string' ? { method } : { method: 'tustin' as const, ...method };
  return toContinuous(sys, opts, 'toContinuousTimeModel');
}

/**
 * Resample a discrete-time model (MATLAB `d2d`).
 *
 * `'zoh'` (default) resamples exactly: an integer ratio uses matrix powers and works for
 * every model; other ratios go through `d2c` and `c2d`, which add a state for each negative
 * real pole. `'tustin'` and the other methods always go through continuous time.
 *
 * @param sys - Discrete-time LTI model
 * @param Ts - New sample time in seconds
 * @param method - Method name, or `{ method, prewarpFrequency }`
 * @returns Model of the same type with sample time `Ts`
 *
 * @example
 * d2d(ss([[0.5]], [[1]], [[1]], [[0]], 0.1), 0.2).A; // => [[0.25]]
 */
export function d2d(
  sys: LtiModelInput,
  Ts: number,
  method: D2cMethod | D2cOptions = 'zoh'
): LtiModel {
  checkSampleTime(Ts, 'd2d');
  const opts: D2cOptions = typeof method === 'string' ? { method } : method;
  const model = toLtiModel(sys, 'any', 'd2d');
  if (model.isContinuous) throw new RangeError('d2d: the model must be discrete-time');
  const ratio = Ts / model.dt;
  const k = Math.round(ratio);
  if ((opts.method ?? 'zoh') === 'zoh' && k >= 1 && Math.abs(ratio - k) <= 1e-9 * k) {
    const samples = (d: number): number => {
      const q = Math.round(d / k);
      if (q * k !== d) {
        throw new RangeError(
          `d2d: the delay of ${d} samples is not a multiple of the new sample time`
        );
      }
      return q;
    };
    const meta: LtiSystemOptions = {
      ...ioMetadata(model),
      dt: Ts,
      inputDelay: model.inputDelay.map(samples),
      outputDelay: model.outputDelay.map(samples),
      ioDelay: model.ioDelay?.map((row) => row.map(samples)),
    };
    return mapRealization(model, meta, (r) => {
      if (r.A.length === 0) return r;
      let A = eyeMat(r.A.length);
      let B = zerosMat(r.A.length, r.B[0].length);
      for (let i = 0; i < k; i++) {
        B = addMat(mulMat(r.A, B), r.B);
        A = mulMat(r.A, A);
      }
      return { A, B, C: r.C, D: r.D };
    });
  }
  return c2d(toContinuous(model, opts, 'd2d'), Ts, opts);
}
