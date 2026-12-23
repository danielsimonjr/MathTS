/**
 * Immutable continuous- and discrete-time LTI system models (`TransferFunctionModel`,
 * `StateSpaceModel`, `ZerosPolesGainModel` / `ZerosPolesGain`) and factories
 * (`tf`, `ss`, `zpk`, `lti`, `dlti`).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import type {
  BodeResult,
  ControlComplexInput,
  ComplexPoint,
  ContinuousLtiTuple,
  ControlVectorInput,
  DampResult,
  DiscreteLtiTuple,
  DiscretizeMethod,
  FreqRespResult,
  LsimOptions,
  LtiModelType,
  LtiNormType,
  LtiSystemOptions,
  NormalizedStateSpace,
  StateSpace,
  StateSpaceRecord,
  TimeResponseOptions,
  ControlTimeResponseResult,
} from './types.js';
import {
  cAbs,
  ctrlCMul,
  cloneMat,
  frobeniusNorm,
  invertMatrix,
  matrixEigvals,
  mulMat,
  negMat,
  ctrlPolyAdd,
  ctrlPolyMul,
  polyRootsReal,
  ctrlPolyScale,
  ctrlPolySub,
  scaleMat,
  sortComplexPoints,
  subMat,
  toComplexPoint,
  toFiniteVector,
  trimPoly,
} from './linalg-helpers.js';
import {
  type AbcdMatrixInput,
  abcdNormalize,
  discretizeSsRaw,
  ss2zpk,
  ssToTfSisoRaw,
  tfToSsMimoRaw,
  tfToSsSisoRaw,
  tfToZpkRaw,
  zpk2ss,
  zpkToTfRaw,
} from './conversions.js';
import {
  ctrbRaw,
  dampRaw,
  dcgainSsRaw,
  dcgainTfSisoRaw,
  evalRationalComplex,
  evalZpkComplex,
  evalfrSsRaw,
  feedbackSsRaw,
  ltiNormRaw,
  obsvRaw,
  parallelSsRaw,
  seriesSsRaw,
} from './kernels-analysis.js';
import {
  dfreqrespSsRaw,
  dfreqrespTfRaw,
  dfreqrespZpkRaw,
  dimpulseRaw,
  dstepRaw,
  freqrespSsRaw,
  freqrespZpkRaw,
  freqsRaw,
  impulseContinuousRaw,
  initialRaw,
  controlLinspace,
  stepContinuousRaw,
} from './kernels-response.js';
import {
  absorbSampleDelays,
  assertSameDt,
  channelDelays,
  delayFrequencyResponse,
  delayTransferMatrix,
  delayedBode,
  delayedDlsim,
  delayedImpulse,
  delayedInitial,
  delayedLsim,
  delayedStep,
  delaysInSamples,
  hasDelay,
  internalDelayError,
  parallelDelays,
  separateDelays,
  seriesDelays,
  zohWithDelay,
} from './system-kernels/delay-channels.js';

/** Continuous-time LTI model union (`dt === 0`). */
export type LtiSystem = TransferFunctionModel | StateSpaceModel | ZerosPolesGainModel;

/** Discrete-time LTI model union (`dt > 0`). */
export type DltiSystem = TransferFunctionModel | StateSpaceModel | ZerosPolesGainModel;

/** Any LTI model class instance (continuous or discrete). */
export type LtiModel = TransferFunctionModel | StateSpaceModel | ZerosPolesGainModel;

/** Any LTI system specification accepted by analysis, response, and interconnection routines. */
export type LtiModelInput = LtiModel | StateSpaceRecord | ContinuousLtiTuple | DiscreteLtiTuple;

/** Sample-time or option bag parameter accepted by model constructors and factories. */
export type DtOrOptions = number | null | LtiSystemOptions;

// ---------------------------------------------------------------------------
// Shared metadata parsing helpers
// ---------------------------------------------------------------------------

interface ParsedMetadata {
  dt: number;
  name?: string;
  inputName: string[];
  outputName: string[];
  stateName: string[];
  inputDelay: number[];
  outputDelay: number[];
  ioDelay?: number[][];
}

function defaultChannelNames(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);
}

function parseDt(raw: number | null | undefined, name: string): number {
  if (raw === null || raw === undefined || raw === 0) return 0;
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    throw new RangeError(
      `${name}: sample period dt must be 0 (continuous) or > 0 (discrete), got ${String(raw)}`
    );
  }
  return raw;
}

function parseMetadata(
  dtOrOpts: DtOrOptions | undefined,
  inputs: number,
  outputs: number,
  states: number,
  name: string
): ParsedMetadata {
  if (dtOrOpts === undefined || dtOrOpts === null || typeof dtOrOpts === 'number') {
    return {
      dt: parseDt(dtOrOpts, name),
      inputName: defaultChannelNames('u', inputs),
      outputName: defaultChannelNames('y', outputs),
      stateName: defaultChannelNames('x', states),
      inputDelay: new Array<number>(inputs).fill(0),
      outputDelay: new Array<number>(outputs).fill(0),
    };
  }
  if (typeof dtOrOpts !== 'object') {
    throw new TypeError(`${name}: options must be a sample period number or options object`);
  }
  const dtVal = dtOrOpts.dt !== undefined ? dtOrOpts.dt : dtOrOpts.Ts;
  const dt = parseDt(dtVal, name);

  const inputName =
    dtOrOpts.inputName !== undefined
      ? Array.from(dtOrOpts.inputName)
      : defaultChannelNames('u', inputs);
  if (inputName.length !== inputs) {
    throw new RangeError(
      `${name}: inputName length (${inputName.length}) must equal inputs (${inputs})`
    );
  }

  const outputName =
    dtOrOpts.outputName !== undefined
      ? Array.from(dtOrOpts.outputName)
      : defaultChannelNames('y', outputs);
  if (outputName.length !== outputs) {
    throw new RangeError(
      `${name}: outputName length (${outputName.length}) must equal outputs (${outputs})`
    );
  }

  const stateName =
    dtOrOpts.stateName !== undefined
      ? Array.from(dtOrOpts.stateName)
      : defaultChannelNames('x', states);
  if (stateName.length !== states) {
    throw new RangeError(
      `${name}: stateName length (${stateName.length}) must equal states (${states})`
    );
  }

  const inputDelay =
    dtOrOpts.inputDelay !== undefined
      ? toFiniteVector(dtOrOpts.inputDelay, `${name}.inputDelay`)
      : new Array<number>(inputs).fill(0);
  if (inputDelay.length !== inputs || inputDelay.some((d) => d < 0)) {
    throw new RangeError(`${name}: inputDelay must be length ${inputs} with non-negative values`);
  }

  const outputDelay =
    dtOrOpts.outputDelay !== undefined
      ? toFiniteVector(dtOrOpts.outputDelay, `${name}.outputDelay`)
      : new Array<number>(outputs).fill(0);
  if (outputDelay.length !== outputs || outputDelay.some((d) => d < 0)) {
    throw new RangeError(`${name}: outputDelay must be length ${outputs} with non-negative values`);
  }

  let ioDelay: number[][] | undefined;
  if (dtOrOpts.ioDelay !== undefined) {
    if (dtOrOpts.ioDelay.length !== outputs) {
      throw new RangeError(`${name}: ioDelay row count must equal outputs (${outputs})`);
    }
    ioDelay = dtOrOpts.ioDelay.map((row) => {
      const r = toFiniteVector(row, `${name}.ioDelay`);
      if (r.length !== inputs || r.some((d) => d < 0)) {
        throw new RangeError(
          `${name}: ioDelay rows must have length ${inputs} with non-negative values`
        );
      }
      return r;
    });
  }

  return {
    dt,
    name: dtOrOpts.name,
    inputName,
    outputName,
    stateName,
    inputDelay,
    outputDelay,
    ioDelay,
  };
}

function normalizeSisoPolyPair(
  numIn: ControlVectorInput,
  denIn: ControlVectorInput,
  name: string
): { num: number[]; den: number[] } {
  const numRaw = toFiniteVector(numIn, `${name} numerator`);
  const denRaw = toFiniteVector(denIn, `${name} denominator`);
  if (numRaw.length === 0) {
    throw new RangeError(`${name}: numerator polynomial must not be empty`);
  }
  if (denRaw.length === 0) {
    throw new RangeError(`${name}: denominator polynomial must not be empty`);
  }
  const denTrim = trimPoly(denRaw);
  if (denTrim[0] === 0) {
    throw new RangeError(`${name}: denominator polynomial must not be identically zero`);
  }
  const a0 = denTrim[0];
  const den = denTrim.map((v) => v / a0);
  const num = trimPoly(numRaw.map((v) => v / a0));
  return { num, den };
}

function is3DPolyMatrix(
  v: unknown
): v is readonly (readonly (readonly number[] | Float64Array)[])[] {
  return Array.isArray(v) && v.length > 0 && Array.isArray(v[0]) && Array.isArray(v[0][0]);
}

function formatPoly(coeffs: readonly number[], variable: string): string {
  const deg = coeffs.length - 1;
  const terms: string[] = [];
  for (let i = 0; i < coeffs.length; i++) {
    const c = coeffs[i];
    if (c === 0) continue;
    const p = deg - i;
    const mag = Number(Math.abs(c).toPrecision(6));
    const sign = c < 0 ? '-' : '+';
    const powerStr = p === 0 ? '' : p === 1 ? variable : `${variable}^${p}`;
    const coefStr = p > 0 && mag === 1 ? '' : String(mag);
    if (terms.length === 0) {
      terms.push(`${c < 0 ? '-' : ''}${coefStr}${powerStr}`);
    } else {
      terms.push(`${sign} ${coefStr}${powerStr}`);
    }
  }
  return terms.length === 0 ? '0' : terms.join(' ');
}

// ---------------------------------------------------------------------------
// TransferFunctionModel
// ---------------------------------------------------------------------------

/**
 * Immutable continuous- or discrete-time transfer function LTI model
 * `H(s) = num(s) / den(s)` (or `H(z) = num(z) / den(z)` for `dt > 0`).
 *
 * Polynomial coefficients are stored in descending powers of `s` or `z`
 * with normalized monic denominators (`den[0] === 1`). Supports both SISO
 * and MIMO rational matrices.
 */
export class TransferFunctionModel {
  /** Model representation tag (`'tf'`). */
  readonly type: LtiModelType = 'tf';
  /** Numerator coefficients of the `(0, 0)` (or SISO) channel, highest power first. */
  readonly num: readonly number[];
  /** Monic denominator coefficients of the `(0, 0)` (or SISO) channel, highest power first. */
  readonly den: readonly number[];
  /** Full `outputs x inputs` matrix of numerator coefficient arrays. */
  readonly numMatrix: readonly (readonly (readonly number[])[])[];
  /** Full `outputs x inputs` matrix of monic denominator coefficient arrays. */
  readonly denMatrix: readonly (readonly (readonly number[])[])[];
  /** Sample period (`0` for continuous-time, `> 0` for discrete-time). */
  readonly dt: number;
  /** Number of input channels. */
  readonly inputs: number;
  /** Number of output channels. */
  readonly outputs: number;
  /** Optional model name. */
  readonly name?: string;
  /** Input channel names. */
  readonly inputName: readonly string[];
  /** Output channel names. */
  readonly outputName: readonly string[];
  /** Per-input transport delays. */
  readonly inputDelay: readonly number[];
  /** Per-output transport delays. */
  readonly outputDelay: readonly number[];
  /** Optional `outputs x inputs` I/O delay matrix. */
  readonly ioDelay?: readonly (readonly number[])[];

  /**
   * Construct a transfer-function model from SISO coefficient vectors `(num, den)`
   * or MIMO `outputs x inputs` coefficient arrays `(numMatrix, denMatrix)`.
   *
   * @param num - Numerator polynomial (SISO) or `outputs x inputs` array of polynomials (MIMO)
   * @param den - Denominator polynomial (SISO) or `outputs x inputs` array of polynomials (MIMO)
   * @param dtOrOpts - Sample period (`0` = continuous, `> 0` = discrete) or options object
   */
  constructor(
    num: ControlVectorInput | readonly (readonly ControlVectorInput[])[],
    den: ControlVectorInput | readonly (readonly ControlVectorInput[])[],
    dtOrOpts?: DtOrOptions
  ) {
    if (is3DPolyMatrix(num) || is3DPolyMatrix(den)) {
      if (!is3DPolyMatrix(num) || !is3DPolyMatrix(den)) {
        throw new TypeError(
          'TransferFunctionModel: both num and den must be 3D arrays for MIMO transfer functions'
        );
      }
      const outputs = num.length;
      const inputs = num[0].length;
      if (den.length !== outputs || inputs === 0) {
        throw new RangeError(
          'TransferFunctionModel: num and den matrices must share non-empty shape'
        );
      }
      const nm: number[][][] = [];
      const dm: number[][][] = [];
      for (let i = 0; i < outputs; i++) {
        if (num[i].length !== inputs || den[i].length !== inputs) {
          throw new RangeError('TransferFunctionModel: ragged MIMO transfer function matrix');
        }
        const nRow: number[][] = [];
        const dRow: number[][] = [];
        for (let j = 0; j < inputs; j++) {
          const cell = normalizeSisoPolyPair(num[i][j], den[i][j], 'TransferFunctionModel');
          nRow.push(cell.num);
          dRow.push(cell.den);
        }
        nm.push(nRow);
        dm.push(dRow);
      }
      this.outputs = outputs;
      this.inputs = inputs;
      this.numMatrix = nm;
      this.denMatrix = dm;
      this.num = nm[0][0];
      this.den = dm[0][0];
    } else {
      const pair = normalizeSisoPolyPair(
        num as ControlVectorInput,
        den as ControlVectorInput,
        'TransferFunctionModel'
      );
      this.outputs = 1;
      this.inputs = 1;
      this.num = pair.num;
      this.den = pair.den;
      this.numMatrix = [[pair.num]];
      this.denMatrix = [[pair.den]];
    }

    const meta = parseMetadata(dtOrOpts, this.inputs, this.outputs, 0, 'TransferFunctionModel');
    this.dt = meta.dt;
    this.name = meta.name;
    this.inputName = meta.inputName;
    this.outputName = meta.outputName;
    this.inputDelay = meta.inputDelay;
    this.outputDelay = meta.outputDelay;
    this.ioDelay = meta.ioDelay;
  }

  /** MATLAB-style alias for {@link dt}. */
  get Ts(): number {
    return this.dt;
  }

  /** `true` when the system has one input and one output. */
  get isSiso(): boolean {
    return this.inputs === 1 && this.outputs === 1;
  }

  /** `true` when `dt > 0` (discrete-time). */
  get isDiscrete(): boolean {
    return this.dt > 0;
  }

  /** `true` when `dt === 0` (continuous-time). */
  get isContinuous(): boolean {
    return this.dt === 0;
  }

  /** `true` when every entry satisfies `deg(num) <= deg(den)`. */
  get isProper(): boolean {
    for (let i = 0; i < this.outputs; i++) {
      for (let j = 0; j < this.inputs; j++) {
        if (this.numMatrix[i][j].length > this.denMatrix[i][j].length) return false;
      }
    }
    return true;
  }

  /** `true` when every entry satisfies `deg(num) < deg(den)` (or numerator is zero). */
  get isStrictlyProper(): boolean {
    for (let i = 0; i < this.outputs; i++) {
      for (let j = 0; j < this.inputs; j++) {
        const n = this.numMatrix[i][j];
        const d = this.denMatrix[i][j];
        if (n.length === 1 && n[0] === 0) continue;
        if (n.length >= d.length) return false;
      }
    }
    return true;
  }

  /** Return a SISO `TransferFunctionModel` for channel `(outputIdx, inputIdx)`. */
  entry(outputIdx: number, inputIdx: number): TransferFunctionModel {
    if (
      !Number.isInteger(outputIdx) ||
      outputIdx < 0 ||
      outputIdx >= this.outputs ||
      !Number.isInteger(inputIdx) ||
      inputIdx < 0 ||
      inputIdx >= this.inputs
    ) {
      throw new RangeError(
        `TransferFunctionModel.entry: index (${outputIdx}, ${inputIdx}) out of bounds`
      );
    }
    return new TransferFunctionModel(
      this.numMatrix[outputIdx][inputIdx],
      this.denMatrix[outputIdx][inputIdx],
      {
        dt: this.dt,
        inputName: [this.inputName[inputIdx]],
        outputName: [this.outputName[outputIdx]],
        inputDelay: [this.inputDelay[inputIdx]],
        outputDelay: [this.outputDelay[outputIdx]],
        ioDelay: this.ioDelay && [[this.ioDelay[outputIdx][inputIdx]]],
      }
    );
  }

  /** Return a clone of this `TransferFunctionModel`. */
  toTf(): TransferFunctionModel {
    return this.isSiso
      ? new TransferFunctionModel(this.num.slice(), this.den.slice(), this.copyOptions())
      : new TransferFunctionModel(
          this.numMatrix.map((r) => r.map((c) => c.slice())),
          this.denMatrix.map((r) => r.map((c) => c.slice())),
          this.copyOptions()
        );
  }

  /** Convert to a controllable canonical {@link StateSpaceModel}. */
  toSs(): StateSpaceModel {
    const raw = this.isSiso
      ? tfToSsSisoRaw(this.num, this.den)
      : tfToSsMimoRaw(this.numMatrix, this.denMatrix);
    return new StateSpaceModel(raw.A, raw.B, raw.C, raw.D, this.copyOptions());
  }

  /** Convert a SISO transfer function to a {@link ZerosPolesGainModel}. */
  toZpk(): ZerosPolesGainModel {
    if (!this.isSiso) {
      throw new RangeError('TransferFunctionModel.toZpk: only SISO systems are supported');
    }
    const { z, p, k } = tfToZpkRaw(this.num, this.den);
    return new ZerosPolesGainModel(z, p, k, this.copyOptions());
  }

  /** Discretize a continuous-time transfer function with sample period `dt`. */
  toDiscrete(dt: number, method: DiscretizeMethod = 'zoh'): TransferFunctionModel {
    if (this.isDiscrete) {
      throw new RangeError('TransferFunctionModel.toDiscrete: system is already discrete-time');
    }
    return this.toSs().toDiscrete(dt, method).toTf();
  }

  /** Compute system poles. */
  poles(): ComplexPoint[] {
    if (this.isSiso) return polyRootsReal(this.den);
    return this.toSs().poles();
  }

  /** Compute system zeros (SISO). */
  zeros(): ComplexPoint[] {
    if (!this.isSiso) {
      return this.toSs().zeros();
    }
    if (this.num.length === 1 && this.num[0] === 0) return [];
    return polyRootsReal(this.num);
  }

  /** Compute DC gain (`number` for SISO, `number[][]` for MIMO). */
  dcgain(): number | number[][] {
    if (this.isSiso) {
      return dcgainTfSisoRaw(this.num, this.den, this.dt);
    }
    return Array.from({ length: this.outputs }, (_, i) =>
      Array.from({ length: this.inputs }, (_, j) =>
        dcgainTfSisoRaw(this.numMatrix[i][j], this.denMatrix[i][j], this.dt)
      )
    );
  }

  /** Compute natural frequencies, damping ratios, and time constants of poles. */
  damp(): DampResult {
    return dampRaw(this.poles(), this.dt);
  }

  /** Compute the H2 (`p = 2`) or H-infinity (`p = Infinity`) system norm. */
  norm(p: LtiNormType = 2, tol = 1e-9): number {
    return this.toSs().norm(p, tol);
  }

  /** Evaluate the transfer function at a complex point `s` (or `z`), delays included. */
  evalfr(s: ControlComplexInput): ComplexPoint | ComplexPoint[][] {
    const pt = toComplexPoint(s, 'evalfr');
    const H = delayTransferMatrix(
      this,
      this.numMatrix.map((row, i) =>
        row.map((num, j) => evalRationalComplex(num, this.denMatrix[i][j], pt))
      ),
      pt
    );
    return this.isSiso ? H[0][0] : H;
  }

  /** Negate the model (`-sys`). */
  negate(): TransferFunctionModel {
    return this.scale(-1);
  }

  /** Scale the model by a finite scalar `k` (`k * sys`). */
  scale(k: number): TransferFunctionModel {
    if (typeof k !== 'number' || !Number.isFinite(k)) {
      throw new RangeError(`TransferFunctionModel.scale: factor must be finite, got ${String(k)}`);
    }
    if (this.isSiso) {
      return new TransferFunctionModel(
        ctrlPolyScale(this.num, k),
        this.den.slice(),
        this.copyOptions()
      );
    }
    return new TransferFunctionModel(
      this.numMatrix.map((row) => row.map((c) => ctrlPolyScale(c, k))),
      this.denMatrix.map((row) => row.map((c) => c.slice())),
      this.copyOptions()
    );
  }

  /** Parallel addition `this + other`. */
  add(other: LtiModel | number): TransferFunctionModel {
    return this.parallel(other);
  }

  /** Parallel subtraction `this - other`. */
  sub(other: LtiModel | number): TransferFunctionModel {
    if (typeof other === 'number') {
      return this.parallel(-other);
    }
    return this.parallel(other.negate());
  }

  /** Series multiplication `other * this` (cascade) or scalar scaling when `other` is a number. */
  mul(other: LtiModel | number): TransferFunctionModel {
    if (typeof other === 'number') return this.scale(other);
    return this.series(other);
  }

  /** Series interconnection (`other * this`). */
  series(other: LtiModel | number): TransferFunctionModel {
    if (typeof other === 'number') return this.scale(other);
    const dt = assertSameDt(this.dt, other.dt, 'series');
    const delays = seriesDelays(this, other);
    if (delays === undefined) return absorbed(this, 'series').series(absorbed(other, 'series'));
    if (this.isSiso && other.isSiso) {
      const oTf = other.toTf();
      return new TransferFunctionModel(
        ctrlPolyMul(this.num, oTf.num),
        ctrlPolyMul(this.den, oTf.den),
        { dt, ...delays }
      );
    }
    const ssRes = seriesSsRaw(this.toSs(), other.toSs());
    return new StateSpaceModel(ssRes.A, ssRes.B, ssRes.C, ssRes.D, { dt, ...delays }).toTf();
  }

  /** Parallel interconnection (`this + other`). */
  parallel(other: LtiModel | number): TransferFunctionModel {
    if (typeof other === 'number') {
      if (!Number.isFinite(other)) {
        throw new RangeError(`parallel: scalar must be finite, got ${other}`);
      }
      if (!this.isSiso) {
        throw new RangeError('parallel: scalar addition is only supported for SISO models');
      }
      if (hasDelay(this)) return absorbed(this, 'parallel').parallel(other);
      return new TransferFunctionModel(
        ctrlPolyAdd(this.num, ctrlPolyScale(this.den, other)),
        this.den.slice(),
        { dt: this.dt }
      );
    }
    const dt = assertSameDt(this.dt, other.dt, 'parallel');
    const delays = parallelDelays(this, other);
    if (delays === undefined) {
      return absorbed(this, 'parallel').parallel(absorbed(other, 'parallel'));
    }
    if (this.isSiso && other.isSiso) {
      const oTf = other.toTf();
      return new TransferFunctionModel(
        ctrlPolyAdd(ctrlPolyMul(this.num, oTf.den), ctrlPolyMul(oTf.num, this.den)),
        ctrlPolyMul(this.den, oTf.den),
        { dt, ...delays }
      );
    }
    const ssRes = parallelSsRaw(this.toSs(), other.toSs());
    return new StateSpaceModel(ssRes.A, ssRes.B, ssRes.C, ssRes.D, { dt, ...delays }).toTf();
  }

  /** Feedback interconnection `this / (1 - sign * this * other)` (default negative unity feedback). */
  feedback(other?: LtiModel | number, sign: 1 | -1 = -1): TransferFunctionModel {
    if (sign !== 1 && sign !== -1) {
      throw new RangeError(`feedback: sign must be -1 or 1, got ${String(sign)}`);
    }
    if (hasDelay(this) || (isLtiModel(other) && hasDelay(other))) {
      const path = isLtiModel(other) ? absorbed(other, 'feedback') : other;
      return absorbed(this, 'feedback').feedback(path, sign);
    }
    if (this.isSiso && (other === undefined || typeof other === 'number' || other.isSiso)) {
      const oTf =
        other === undefined
          ? new TransferFunctionModel([1], [1], { dt: this.dt })
          : typeof other === 'number'
            ? new TransferFunctionModel([other], [1], { dt: this.dt })
            : other.toTf();
      const dt = assertSameDt(this.dt, oTf.dt, 'feedback');
      const num = ctrlPolyMul(this.num, oTf.den);
      const den = ctrlPolySub(
        ctrlPolyMul(this.den, oTf.den),
        ctrlPolyScale(ctrlPolyMul(this.num, oTf.num), sign)
      );
      if (den.length === 1 && den[0] === 0) {
        throw new RangeError('feedback: algebraic loop is singular (zero closed-loop denominator)');
      }
      return new TransferFunctionModel(num, den, { dt });
    }
    return this.toSs().feedback(other, sign).toTf();
  }

  /** Compute complex frequency response (`H(jw)` continuous, `H(e^{jw})` discrete). */
  freqresp(w?: ControlVectorInput, n = 10000): FreqRespResult {
    if (!this.isSiso) {
      throw new RangeError('freqresp: only SISO systems are supported');
    }
    if (this.isDiscrete) {
      return delayFrequencyResponse(this, dfreqrespTfRaw(this.num, this.den, w, n, false));
    }
    return delayFrequencyResponse(
      this,
      freqsRaw(this.num, this.den, w ?? n, this.zeros(), this.poles())
    );
  }

  /** Compute Bode magnitude (dB) and unwrapped phase (deg) over frequency vector `w` (rad/s). */
  bode(w?: ControlVectorInput, n = 100): BodeResult {
    if (!this.isSiso) {
      throw new RangeError('bode: only SISO systems are supported');
    }
    if (this.isDiscrete) {
      const wSample =
        w !== undefined ? toFiniteVector(w, 'bode').map((om) => om * this.dt) : undefined;
      const fr = dfreqrespTfRaw(this.num, this.den, wSample, n, false);
      return delayedBode(
        this,
        fr,
        fr.w.map((om) => om / this.dt)
      );
    }
    const fr = freqsRaw(this.num, this.den, w ?? n, this.zeros(), this.poles());
    return delayedBode(this, fr, fr.w.slice());
  }

  /** Compute step response. */
  step(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    return this.toSs().step(opts);
  }

  /** Compute impulse response. */
  impulse(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    return this.toSs().impulse(opts);
  }

  /** Simulate linear time response for input trajectory `u` and time vector `t`. */
  lsim(
    u: ControlVectorInput | readonly (readonly number[])[],
    t?: ControlVectorInput,
    x0?: ControlVectorInput,
    opts?: LsimOptions
  ): ControlTimeResponseResult {
    return this.toSs().lsim(u, t, x0, opts);
  }

  /** Human-readable representation of the transfer function. */
  toString(): string {
    const v = this.isDiscrete ? 'z' : 's';
    const dtTag = this.isDiscrete ? ` (dt=${this.dt})` : '';
    if (this.isSiso) {
      return `TransferFunction((${formatPoly(this.num, v)}) / (${formatPoly(this.den, v)})${dtTag})`;
    }
    return `TransferFunction(${this.outputs}x${this.inputs}${dtTag})`;
  }

  private copyOptions(): LtiSystemOptions {
    return {
      dt: this.dt,
      name: this.name,
      inputName: this.inputName,
      outputName: this.outputName,
      inputDelay: this.inputDelay,
      outputDelay: this.outputDelay,
      ioDelay: this.ioDelay,
    };
  }
}

// ---------------------------------------------------------------------------
// StateSpaceModel
// ---------------------------------------------------------------------------

/**
 * Immutable continuous- or discrete-time state-space LTI model:
 * - Continuous (`dt === 0`): `dx/dt = A x + B u`, `y = C x + D u`
 * - Discrete (`dt > 0`): `x[k+1] = A x[k] + B u[k]`, `y[k] = C x[k] + D u[k]`
 *
 * Implements the existing {@link StateSpace} interface (`{ A, B, C, D }`) while adding
 * `dt`, channel names/delays, conversions, interconnections, norms, and simulation methods.
 */
export class StateSpaceModel implements StateSpace {
  /** Model representation tag (`'ss'`). */
  readonly type: LtiModelType = 'ss';
  /** State matrix (`states x states`). */
  readonly A: number[][];
  /** Input matrix (`states x inputs`). */
  readonly B: number[][];
  /** Output matrix (`outputs x states`). */
  readonly C: number[][];
  /** Feedthrough matrix (`outputs x inputs`). */
  readonly D: number[][];
  /** Sample period (`0` for continuous-time, `> 0` for discrete-time). */
  readonly dt: number;
  /** Number of states. */
  readonly states: number;
  /** Number of input channels. */
  readonly inputs: number;
  /** Number of output channels. */
  readonly outputs: number;
  /** Optional model name. */
  readonly name?: string;
  /** State names. */
  readonly stateName: readonly string[];
  /** Input channel names. */
  readonly inputName: readonly string[];
  /** Output channel names. */
  readonly outputName: readonly string[];
  /** Per-input transport delays. */
  readonly inputDelay: readonly number[];
  /** Per-output transport delays. */
  readonly outputDelay: readonly number[];
  /** Optional `outputs x inputs` I/O delay matrix. */
  readonly ioDelay?: readonly (readonly number[])[];

  /**
   * Construct a state-space model from `(A, B, C, D)` matrices and optional sample time / metadata.
   *
   * @param A - State matrix (`n x n`)
   * @param B - Input matrix (`n x m`)
   * @param C - Output matrix (`p x n`)
   * @param D - Feedthrough matrix (`p x m`)
   * @param dtOrOpts - Sample period (`0` = continuous, `> 0` = discrete) or options object
   */
  constructor(
    A: AbcdMatrixInput,
    B: AbcdMatrixInput,
    C: AbcdMatrixInput,
    D: AbcdMatrixInput,
    dtOrOpts?: DtOrOptions
  ) {
    const aEmpty = A === null || A === undefined || (Array.isArray(A) && A.length === 0);
    const bEmpty = B === null || B === undefined || (Array.isArray(B) && B.length === 0);
    const cEmpty = C === null || C === undefined || (Array.isArray(C) && C.length === 0);

    let norm: NormalizedStateSpace;
    if (aEmpty && bEmpty && cEmpty && D !== null && D !== undefined) {
      // Allow static-gain state-space models with n = 0 states.
      const dOnly = abcdNormalize([], [], [], D);
      norm = dOnly;
    } else {
      norm = abcdNormalize(A, B, C, D);
    }

    this.A = cloneMat(norm.A);
    this.B = cloneMat(norm.B);
    this.C = cloneMat(norm.C);
    this.D = cloneMat(norm.D);
    this.states = this.A.length;
    this.outputs = this.D.length;
    this.inputs = this.outputs > 0 ? this.D[0].length : this.B.length > 0 ? this.B[0].length : 0;

    const meta = parseMetadata(dtOrOpts, this.inputs, this.outputs, this.states, 'StateSpaceModel');
    this.dt = meta.dt;
    this.name = meta.name;
    this.stateName = meta.stateName;
    this.inputName = meta.inputName;
    this.outputName = meta.outputName;
    this.inputDelay = meta.inputDelay;
    this.outputDelay = meta.outputDelay;
    this.ioDelay = meta.ioDelay;
  }

  /** MATLAB-style alias for {@link dt}. */
  get Ts(): number {
    return this.dt;
  }

  /** `true` when the system has one input and one output. */
  get isSiso(): boolean {
    return this.inputs === 1 && this.outputs === 1;
  }

  /** `true` when `dt > 0` (discrete-time). */
  get isDiscrete(): boolean {
    return this.dt > 0;
  }

  /** `true` when `dt === 0` (continuous-time). */
  get isContinuous(): boolean {
    return this.dt === 0;
  }

  /** State-space realizations are always proper. */
  get isProper(): boolean {
    return true;
  }

  /** `true` when the feedthrough matrix `D` is identically zero. */
  get isStrictlyProper(): boolean {
    return frobeniusNorm(this.D) === 0;
  }

  /** Return a deep clone of this `StateSpaceModel`. */
  toSs(): StateSpaceModel {
    return new StateSpaceModel(this.A, this.B, this.C, this.D, this.copyOptions());
  }

  /** Convert to a {@link TransferFunctionModel} (supports both SISO and MIMO). */
  toTf(): TransferFunctionModel {
    if (this.isSiso) {
      const { num, den } = ssToTfSisoRaw(this.A, this.B, this.C, this.D, 0, 0);
      return new TransferFunctionModel(num, den, this.ioOptions());
    }
    const numMat: number[][][] = [];
    const denMat: number[][][] = [];
    for (let i = 0; i < this.outputs; i++) {
      const nRow: number[][] = [];
      const dRow: number[][] = [];
      for (let j = 0; j < this.inputs; j++) {
        const cell = ssToTfSisoRaw(this.A, this.B, this.C, this.D, j, i);
        nRow.push(cell.num);
        dRow.push(cell.den);
      }
      numMat.push(nRow);
      denMat.push(dRow);
    }
    return new TransferFunctionModel(numMat, denMat, this.ioOptions());
  }

  /** Convert a SISO state-space model to a {@link ZerosPolesGainModel}. */
  toZpk(): ZerosPolesGainModel {
    if (!this.isSiso) {
      throw new RangeError('StateSpaceModel.toZpk: only SISO systems are supported');
    }
    const { z, p, k } = ss2zpk(this.A, this.B, this.C, this.D, 0);
    return new ZerosPolesGainModel(z, p, k, this.ioOptions());
  }

  /**
   * Discretize a continuous-time state-space model with sample period `dt`. The delays become
   * whole samples; `'zoh'` on a SISO model also handles a fractional delay exactly.
   */
  toDiscrete(dt: number, method: DiscretizeMethod = 'zoh'): StateSpaceModel {
    if (this.isDiscrete) {
      throw new RangeError('StateSpaceModel.toDiscrete: system is already discrete-time');
    }
    const tau = channelDelays(this);
    if (this.isSiso && method === 'zoh' && tau[0][0] > 0) {
      const { r, k } = zohWithDelay(this, dt, tau[0][0]);
      const { name, inputName, outputName } = this;
      const meta = { dt, name, inputName, outputName, inputDelay: [k] };
      return new StateSpaceModel(r.A, r.B, r.C, r.D, meta);
    }
    const disc = discretizeSsRaw(this, dt, method);
    return new StateSpaceModel(disc.A, disc.B, disc.C, disc.D, {
      ...this.copyOptions(),
      dt,
      inputDelay: delaysInSamples(this.inputDelay, dt, 'toDiscrete'),
      outputDelay: delaysInSamples(this.outputDelay, dt, 'toDiscrete'),
      ioDelay: this.ioDelay?.map((row) => delaysInSamples(row, dt, 'toDiscrete')),
    });
  }

  /** Compute system poles as eigenvalues of `A`. */
  poles(): ComplexPoint[] {
    return matrixEigvals(this.A);
  }

  /** Compute system zeros (SISO via `ss2zpk`; square MIMO with invertible `D` via `eig(A - B D^-1 C)`). */
  zeros(): ComplexPoint[] {
    if (this.isSiso) {
      return ss2zpk(this.A, this.B, this.C, this.D, 0).z;
    }
    if (this.inputs !== this.outputs) {
      throw new RangeError(
        `StateSpaceModel.zeros: non-square MIMO transmission zeros (${this.outputs}x${this.inputs}) are not defined`
      );
    }
    if (separateDelays(channelDelays(this)) === undefined) {
      return absorbed(this, 'StateSpaceModel.zeros').zeros();
    }
    if (this.states === 0) return [];
    try {
      const Dinv = invertMatrix(this.D, 'StateSpaceModel.zeros');
      const M = subMat(this.A, mulMat(mulMat(this.B, Dinv), this.C));
      return matrixEigvals(M);
    } catch {
      throw new RangeError(
        'StateSpaceModel.zeros: square MIMO transmission zeros with singular D are not supported'
      );
    }
  }

  /** Compute controllability matrix `[B, A B, ..., A^(n-1) B]`. */
  ctrb(): number[][] {
    return ctrbRaw(this.A, this.B);
  }

  /** Compute observability matrix `[C; C A; ...; C A^(n-1)]`. */
  obsv(): number[][] {
    return obsvRaw(this.A, this.C);
  }

  /** Compute DC gain (`number` for SISO, `number[][]` for MIMO). */
  dcgain(): number | number[][] {
    const mat = dcgainSsRaw(this, this.dt);
    return this.isSiso ? mat[0][0] : mat;
  }

  /** Compute natural frequencies, damping ratios, and time constants of poles. */
  damp(): DampResult {
    return dampRaw(this.poles(), this.dt);
  }

  /** Compute the H2 (`p = 2`) or H-infinity (`p = Infinity`) system norm. */
  norm(p: LtiNormType = 2, tol = 1e-9): number {
    // No delay changes the H2 norm; delays of single channels change the infinity norm.
    const model = p === 2 || p === 'H2' ? this : withSeparableDelays(this, 'ltiNorm');
    return ltiNormRaw(model, this.dt, p, tol);
  }

  /** Evaluate the transfer matrix `C (s I - A)^{-1} B + D` at complex `s` (or `z`), delays included. */
  evalfr(s: ControlComplexInput): ComplexPoint | ComplexPoint[][] {
    const pt = toComplexPoint(s, 'evalfr');
    const mat = delayTransferMatrix(this, evalfrSsRaw(this, pt), pt);
    return this.isSiso ? mat[0][0] : mat;
  }

  /** Negate the output (`-sys`). */
  negate(): StateSpaceModel {
    return new StateSpaceModel(this.A, this.B, negMat(this.C), negMat(this.D), this.copyOptions());
  }

  /** Scale the output by a finite scalar `k` (`k * sys`). */
  scale(k: number): StateSpaceModel {
    if (typeof k !== 'number' || !Number.isFinite(k)) {
      throw new RangeError(`StateSpaceModel.scale: factor must be finite, got ${String(k)}`);
    }
    return new StateSpaceModel(
      this.A,
      this.B,
      scaleMat(this.C, k),
      scaleMat(this.D, k),
      this.copyOptions()
    );
  }

  /** Parallel addition `this + other`. */
  add(other: LtiModel | number): StateSpaceModel {
    return this.parallel(other);
  }

  /** Parallel subtraction `this - other`. */
  sub(other: LtiModel | number): StateSpaceModel {
    if (typeof other === 'number') return this.parallel(-other);
    return this.parallel(other.negate());
  }

  /** Series multiplication `other * this` (cascade) or scalar scaling when `other` is a number. */
  mul(other: LtiModel | number): StateSpaceModel {
    if (typeof other === 'number') return this.scale(other);
    return this.series(other);
  }

  /** Series interconnection (`other * this`). */
  series(other: LtiModel | number): StateSpaceModel {
    if (typeof other === 'number') return this.scale(other);
    const dt = assertSameDt(this.dt, other.dt, 'series');
    const delays = seriesDelays(this, other);
    if (delays === undefined) return absorbed(this, 'series').series(absorbed(other, 'series'));
    const res = seriesSsRaw(this, other.toSs());
    return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt, ...delays });
  }

  /** Parallel interconnection (`this + other`). */
  parallel(other: LtiModel | number): StateSpaceModel {
    if (typeof other === 'number') {
      if (!Number.isFinite(other)) {
        throw new RangeError(`parallel: scalar must be finite, got ${other}`);
      }
      if (hasDelay(this)) return absorbed(this, 'parallel').parallel(other);
      const D = this.D.map((r) => r.map((v) => v + other));
      return new StateSpaceModel(this.A, this.B, this.C, D, this.copyOptions());
    }
    const dt = assertSameDt(this.dt, other.dt, 'parallel');
    const delays = parallelDelays(this, other);
    if (delays === undefined) {
      return absorbed(this, 'parallel').parallel(absorbed(other, 'parallel'));
    }
    const res = parallelSsRaw(this, other.toSs());
    return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt, ...delays });
  }

  /** Feedback interconnection with `other` (defaults to unity identity gain, negative sign `-1`). */
  feedback(other?: LtiModel | number, sign: 1 | -1 = -1): StateSpaceModel {
    if (sign !== 1 && sign !== -1) {
      throw new RangeError(`feedback: sign must be -1 or 1, got ${String(sign)}`);
    }
    if (hasDelay(this) || (isLtiModel(other) && hasDelay(other))) {
      const path = isLtiModel(other) ? absorbed(other, 'feedback') : other;
      return absorbed(this, 'feedback').feedback(path, sign);
    }
    let fbSs: StateSpaceModel;
    if (other === undefined) {
      if (this.inputs !== this.outputs) {
        throw notSquareError(
          `feedback: unity feedback requires a square system (got ${this.outputs}x${this.inputs})`
        );
      }
      const I = Array.from({ length: this.inputs }, (_, i) =>
        Array.from({ length: this.inputs }, (__, j) => (i === j ? 1 : 0))
      );
      fbSs = new StateSpaceModel([], [], [], I, { dt: this.dt });
    } else if (typeof other === 'number') {
      if (!Number.isFinite(other)) {
        throw new RangeError(`feedback: gain must be finite, got ${other}`);
      }
      if (this.inputs !== this.outputs) {
        throw notSquareError(
          `feedback: scalar feedback requires a square system (got ${this.outputs}x${this.inputs})`
        );
      }
      const K = Array.from({ length: this.inputs }, (_, i) =>
        Array.from({ length: this.inputs }, (__, j) => (i === j ? other : 0))
      );
      fbSs = new StateSpaceModel([], [], [], K, { dt: this.dt });
    } else {
      assertSameDt(this.dt, other.dt, 'feedback');
      fbSs = other.toSs();
    }
    const res = feedbackSsRaw(this, fbSs, sign);
    return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt: this.dt });
  }

  /** Compute complex frequency response for SISO state-space models. */
  freqresp(w?: ControlVectorInput, n = 10000): FreqRespResult {
    if (!this.isSiso) {
      throw new RangeError('freqresp: only SISO systems are supported');
    }
    if (this.isDiscrete) {
      return delayFrequencyResponse(this, dfreqrespSsRaw(this, w, n, false));
    }
    return delayFrequencyResponse(this, freqrespSsRaw(this, w, n));
  }

  /** Compute Bode response (magnitude in dB, unwrapped phase in degrees) for SISO models. */
  bode(w?: ControlVectorInput, n = 100): BodeResult {
    if (!this.isSiso) {
      throw new RangeError('bode: only SISO systems are supported');
    }
    if (this.isDiscrete) {
      const wSample =
        w !== undefined ? toFiniteVector(w, 'bode').map((om) => om * this.dt) : undefined;
      const fr = dfreqrespSsRaw(this, wSample, n, false);
      return delayedBode(
        this,
        fr,
        fr.w.map((om) => om / this.dt)
      );
    }
    const fr = freqrespSsRaw(this, w, n);
    return delayedBode(this, fr, fr.w.slice());
  }

  /** Compute step response. */
  step(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    const n = opts.n ?? 100;
    const inputIdx = opts.input ?? 0;
    if (hasDelay(this)) return delayedStep(this, opts.t, n, opts.x0, inputIdx);
    if (this.isDiscrete) {
      return dstepRaw(this, this.dt, opts.t, n, opts.x0, inputIdx);
    }
    return stepContinuousRaw(this, opts.t, n, opts.x0, inputIdx);
  }

  /** Compute impulse response. */
  impulse(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    const n = opts.n ?? 100;
    const inputIdx = opts.input ?? 0;
    if (hasDelay(this)) return delayedImpulse(this, opts.t, n, opts.x0, inputIdx);
    if (this.isDiscrete) {
      return dimpulseRaw(this, this.dt, opts.t, n, opts.x0, inputIdx);
    }
    return impulseContinuousRaw(this, opts.t, n, opts.x0, inputIdx);
  }

  /** Compute zero-input response from initial state `x0`. */
  initial(
    x0: ControlVectorInput,
    opts: Omit<TimeResponseOptions, 'x0' | 'input'> = {}
  ): ControlTimeResponseResult {
    if (hasDelay(this)) return delayedInitial(this, x0, opts.t, opts.n ?? 100);
    return initialRaw(this, this.dt, x0, opts.t, opts.n ?? 100);
  }

  /** Simulate linear time response for input trajectory `u` and optional time vector `t`. */
  lsim(
    u: ControlVectorInput | readonly (readonly number[])[],
    t?: ControlVectorInput,
    x0?: ControlVectorInput,
    opts?: LsimOptions
  ): ControlTimeResponseResult {
    if (this.isDiscrete) {
      return delayedDlsim(this, this.dt, u, t, x0);
    }
    if (t === undefined) {
      throw new RangeError('lsim: time vector t is required for continuous-time systems');
    }
    return delayedLsim(this, u, t, x0, opts?.interp ?? true);
  }

  /** Human-readable summary of the state-space model. */
  toString(): string {
    const dtTag = this.isDiscrete ? `, dt=${this.dt}` : ', continuous';
    return `StateSpaceModel(states=${this.states}, inputs=${this.inputs}, outputs=${this.outputs}${dtTag})`;
  }

  private ioOptions(): LtiSystemOptions {
    return {
      dt: this.dt,
      name: this.name,
      inputName: this.inputName,
      outputName: this.outputName,
      inputDelay: this.inputDelay,
      outputDelay: this.outputDelay,
      ioDelay: this.ioDelay,
    };
  }

  private copyOptions(): LtiSystemOptions {
    return {
      ...this.ioOptions(),
      stateName: this.stateName,
    };
  }
}

// ---------------------------------------------------------------------------
// ZerosPolesGainModel (and SciPy alias ZerosPolesGain)
// ---------------------------------------------------------------------------

/**
 * Immutable continuous- or discrete-time zero-pole-gain SISO LTI model:
 * `H(s) = k * prod(s - z_i) / prod(s - p_j)` (or in `z` for `dt > 0`).
 */
export class ZerosPolesGainModel {
  /** Model representation tag (`'zpk'`). */
  readonly type: LtiModelType = 'zpk';
  /** System zeros. */
  readonly zerosList: readonly ComplexPoint[];
  /** System poles. */
  readonly polesList: readonly ComplexPoint[];
  /** Scalar gain `k`. */
  readonly gain: number;
  /** Sample period (`0` for continuous-time, `> 0` for discrete-time). */
  readonly dt: number;
  /** Number of inputs (always `1`). */
  readonly inputs = 1;
  /** Number of outputs (always `1`). */
  readonly outputs = 1;
  /** Optional model name. */
  readonly name?: string;
  /** Input channel names. */
  readonly inputName: readonly string[];
  /** Output channel names. */
  readonly outputName: readonly string[];
  /** Per-input transport delays. */
  readonly inputDelay: readonly number[];
  /** Per-output transport delays. */
  readonly outputDelay: readonly number[];
  /** Optional `1 x 1` I/O delay matrix. */
  readonly ioDelay?: readonly (readonly number[])[];

  /**
   * Construct a zero-pole-gain LTI model.
   *
   * @param zeros - Array of zeros (real or complex)
   * @param poles - Array of poles (real or complex)
   * @param gain - Finite scalar gain
   * @param dtOrOpts - Sample period (`0` = continuous, `> 0` = discrete) or options object
   */
  constructor(
    zeros: readonly ControlComplexInput[],
    poles: readonly ControlComplexInput[],
    gain: number,
    dtOrOpts?: DtOrOptions
  ) {
    if (!Array.isArray(zeros) || !Array.isArray(poles)) {
      throw new TypeError('ZerosPolesGainModel: zeros and poles must be arrays');
    }
    if (typeof gain !== 'number' || !Number.isFinite(gain)) {
      throw new RangeError(
        `ZerosPolesGainModel: gain must be a finite number, got ${String(gain)}`
      );
    }
    this.zerosList = sortComplexPoints(zeros.map((z) => toComplexPoint(z, 'ZerosPolesGainModel')));
    this.polesList = sortComplexPoints(poles.map((p) => toComplexPoint(p, 'ZerosPolesGainModel')));
    this.gain = gain;

    const meta = parseMetadata(dtOrOpts, 1, 1, 0, 'ZerosPolesGainModel');
    this.dt = meta.dt;
    this.name = meta.name;
    this.inputName = meta.inputName;
    this.outputName = meta.outputName;
    this.inputDelay = meta.inputDelay;
    this.outputDelay = meta.outputDelay;
    this.ioDelay = meta.ioDelay;
  }

  /** SciPy-style alias for zeros array. */
  get z(): readonly ComplexPoint[] {
    return this.zerosList;
  }

  /** SciPy-style alias for poles array. */
  get p(): readonly ComplexPoint[] {
    return this.polesList;
  }

  /** SciPy-style alias for gain scalar. */
  get k(): number {
    return this.gain;
  }

  /** MATLAB-style alias for {@link dt}. */
  get Ts(): number {
    return this.dt;
  }

  /** Always `true` (ZPK models are SISO). */
  get isSiso(): boolean {
    return true;
  }

  /** `true` when `dt > 0` (discrete-time). */
  get isDiscrete(): boolean {
    return this.dt > 0;
  }

  /** `true` when `dt === 0` (continuous-time). */
  get isContinuous(): boolean {
    return this.dt === 0;
  }

  /** `true` when `zeros.length <= poles.length`. */
  get isProper(): boolean {
    return this.zerosList.length <= this.polesList.length;
  }

  /** `true` when `zeros.length < poles.length` or `gain === 0`. */
  get isStrictlyProper(): boolean {
    return this.gain === 0 || this.zerosList.length < this.polesList.length;
  }

  /** Return a clone of this `ZerosPolesGainModel`. */
  toZpk(): ZerosPolesGainModel {
    return new ZerosPolesGainModel(
      this.zerosList.map((c) => ({ ...c })),
      this.polesList.map((c) => ({ ...c })),
      this.gain,
      this.copyOptions()
    );
  }

  /** Convert to a {@link TransferFunctionModel}. */
  toTf(): TransferFunctionModel {
    const { num, den } = zpkToTfRaw(
      this.zerosList,
      this.polesList,
      this.gain,
      'ZerosPolesGainModel'
    );
    return new TransferFunctionModel(num, den, this.copyOptions());
  }

  /** Convert to a controllable canonical {@link StateSpaceModel}. */
  toSs(): StateSpaceModel {
    const raw = zpk2ss(this.zerosList, this.polesList, this.gain);
    return new StateSpaceModel(raw.A, raw.B, raw.C, raw.D, this.copyOptions());
  }

  /** Discretize a continuous-time ZPK model with sample period `dt`. */
  toDiscrete(dt: number, method: DiscretizeMethod = 'zoh'): ZerosPolesGainModel {
    if (this.isDiscrete) {
      throw new RangeError('ZerosPolesGainModel.toDiscrete: system is already discrete-time');
    }
    return this.toSs().toDiscrete(dt, method).toZpk();
  }

  /** Return a copy of system poles. */
  poles(): ComplexPoint[] {
    return this.polesList.map((c) => ({ ...c }));
  }

  /** Return a copy of system zeros. */
  zeros(): ComplexPoint[] {
    return this.zerosList.map((c) => ({ ...c }));
  }

  /** Compute DC gain (`H(0)` continuous, `H(1)` discrete). */
  dcgain(): number {
    if (this.gain === 0) return 0;
    const pt: ComplexPoint = this.isDiscrete ? { re: 1, im: 0 } : { re: 0, im: 0 };
    // Filter exact cancellations at the evaluation point first.
    const remZ: ComplexPoint[] = [];
    const remP: ComplexPoint[] = [];
    let zAtPt = 0;
    let pAtPt = 0;
    for (const z of this.zerosList) {
      if (cAbs({ re: z.re - pt.re, im: z.im - pt.im }) <= 1e-13) zAtPt++;
      else remZ.push(z);
    }
    for (const p of this.polesList) {
      if (cAbs({ re: p.re - pt.re, im: p.im - pt.im }) <= 1e-13) pAtPt++;
      else remP.push(p);
    }
    if (zAtPt > pAtPt) return 0;
    let numVal: ComplexPoint = { re: this.gain, im: 0 };
    for (const z of remZ) numVal = ctrlCMul(numVal, { re: pt.re - z.re, im: pt.im - z.im });
    let denVal: ComplexPoint = { re: 1, im: 0 };
    for (const p of remP) denVal = ctrlCMul(denVal, { re: pt.re - p.re, im: pt.im - p.im });
    if (pAtPt > zAtPt) {
      const sign = Math.sign(numVal.re) * Math.sign(denVal.re);
      return sign >= 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    }
    return numVal.re / denVal.re;
  }

  /** Compute natural frequencies, damping ratios, and time constants of poles. */
  damp(): DampResult {
    return dampRaw(this.polesList, this.dt);
  }

  /** Compute the H2 (`p = 2`) or H-infinity (`p = Infinity`) system norm. */
  norm(p: LtiNormType = 2, tol = 1e-9): number {
    return this.toSs().norm(p, tol);
  }

  /** Evaluate `H(s)` (or `H(z)`) at a complex point, delays included. */
  evalfr(s: ControlComplexInput): ComplexPoint {
    const pt = toComplexPoint(s, 'evalfr');
    const h = evalZpkComplex(this.zerosList, this.polesList, this.gain, pt);
    return delayTransferMatrix(this, [[h]], pt)[0][0];
  }

  /** Negate the model (`-sys`). */
  negate(): ZerosPolesGainModel {
    return this.scale(-1);
  }

  /** Scale gain by `k`. */
  scale(k: number): ZerosPolesGainModel {
    if (typeof k !== 'number' || !Number.isFinite(k)) {
      throw new RangeError(`ZerosPolesGainModel.scale: factor must be finite, got ${String(k)}`);
    }
    return new ZerosPolesGainModel(
      this.zerosList.map((c) => ({ ...c })),
      this.polesList.map((c) => ({ ...c })),
      this.gain * k,
      this.copyOptions()
    );
  }

  /** Parallel addition `this + other`. */
  add(other: LtiModel | number): TransferFunctionModel {
    return this.toTf().parallel(other);
  }

  /** Parallel subtraction `this - other`. */
  sub(other: LtiModel | number): TransferFunctionModel {
    return this.toTf().sub(other);
  }

  /** Series multiplication `other * this` or scalar scaling. */
  mul(other: LtiModel | number): ZerosPolesGainModel | TransferFunctionModel {
    if (typeof other === 'number') return this.scale(other);
    return this.series(other);
  }

  /** Series interconnection (`other * this`). */
  series(other: LtiModel | number): ZerosPolesGainModel | TransferFunctionModel {
    if (typeof other === 'number') return this.scale(other);
    const dt = assertSameDt(this.dt, other.dt, 'series');
    if (other instanceof ZerosPolesGainModel) {
      return new ZerosPolesGainModel(
        [...this.zerosList, ...other.zerosList],
        [...this.polesList, ...other.polesList],
        this.gain * other.gain,
        { dt, ...seriesDelays(this, other) }
      );
    }
    return this.toTf().series(other);
  }

  /** Parallel interconnection (`this + other`). */
  parallel(other: LtiModel | number): TransferFunctionModel {
    return this.toTf().parallel(other);
  }

  /** Feedback interconnection. */
  feedback(other?: LtiModel | number, sign: 1 | -1 = -1): TransferFunctionModel {
    return this.toTf().feedback(other, sign);
  }

  /** Compute complex frequency response. */
  freqresp(w?: ControlVectorInput, n = 10000): FreqRespResult {
    if (this.isDiscrete) {
      return delayFrequencyResponse(
        this,
        dfreqrespZpkRaw(this.zerosList, this.polesList, this.gain, w, n, false)
      );
    }
    return delayFrequencyResponse(
      this,
      freqrespZpkRaw(this.zerosList, this.polesList, this.gain, w, n)
    );
  }

  /** Compute Bode magnitude (dB) and unwrapped phase (deg). */
  bode(w?: ControlVectorInput, n = 100): BodeResult {
    if (this.isDiscrete) {
      const wSample =
        w !== undefined ? toFiniteVector(w, 'bode').map((om) => om * this.dt) : undefined;
      const fr = dfreqrespZpkRaw(this.zerosList, this.polesList, this.gain, wSample, n, false);
      return delayedBode(
        this,
        fr,
        fr.w.map((om) => om / this.dt)
      );
    }
    const fr = freqrespZpkRaw(this.zerosList, this.polesList, this.gain, w, n);
    return delayedBode(this, fr, fr.w.slice());
  }

  /** Compute step response. */
  step(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    return this.toSs().step(opts);
  }

  /** Compute impulse response. */
  impulse(opts: TimeResponseOptions = {}): ControlTimeResponseResult {
    return this.toSs().impulse(opts);
  }

  /** Simulate linear time response. */
  lsim(
    u: ControlVectorInput | readonly (readonly number[])[],
    t?: ControlVectorInput,
    x0?: ControlVectorInput,
    opts?: LsimOptions
  ): ControlTimeResponseResult {
    return this.toSs().lsim(u, t, x0, opts);
  }

  /** Human-readable summary of the ZPK model. */
  toString(): string {
    const dtTag = this.isDiscrete ? `, dt=${this.dt}` : ', continuous';
    return `ZerosPolesGainModel(zeros=${this.zerosList.length}, poles=${this.polesList.length}, gain=${this.gain}${dtTag})`;
  }

  private copyOptions(): LtiSystemOptions {
    return {
      dt: this.dt,
      name: this.name,
      inputName: this.inputName,
      outputName: this.outputName,
      inputDelay: this.inputDelay,
      outputDelay: this.outputDelay,
      ioDelay: this.ioDelay,
    };
  }
}

/**
 * Delay-free form of a discrete-time model: its delays become poles at `z = 0`.
 *
 * Interconnections use it when the result cannot carry the delays of its parts. A model
 * without delays comes back unchanged; continuous delays throw.
 */
export function absorbed<M extends LtiModel>(model: M, name: string): M;
/** Implementation of the `absorbed` overload. */
export function absorbed(model: LtiModel, name: string): LtiModel {
  if (!hasDelay(model)) return model;
  if (model.isContinuous) throw internalDelayError(name);
  const tau = channelDelays(model);
  if (tau.some((row) => row.some((d) => !Number.isInteger(d)))) {
    throw new RangeError(`${name}: delays must be whole samples`);
  }
  const meta: LtiSystemOptions = {
    dt: model.dt,
    name: model.name,
    inputName: model.inputName,
    outputName: model.outputName,
  };
  const zeros = (count: number): number[] => new Array<number>(count).fill(0);
  if (model instanceof ZerosPolesGainModel) {
    const poles = [...model.polesList, ...zeros(tau[0][0]).map(() => ({ re: 0, im: 0 }))];
    return new ZerosPolesGainModel(model.zerosList, poles, model.gain, meta);
  }
  if (model instanceof TransferFunctionModel) {
    const den = model.denMatrix.map((row, i) => row.map((d, j) => [...d, ...zeros(tau[i][j])]));
    return model.isSiso
      ? new TransferFunctionModel(model.num, den[0][0], meta)
      : new TransferFunctionModel(model.numMatrix, den, meta);
  }
  const free = absorbSampleDelays(model);
  return new StateSpaceModel(free.A, free.B, free.C, free.D, meta);
}

/**
 * The model itself when its delays act on whole inputs and outputs, which leaves norms and
 * transmission zeros unchanged; else its delay-free form (see {@link absorbed}).
 */
export function withSeparableDelays<M extends LtiModel>(model: M, name: string): M {
  return separateDelays(channelDelays(model)) === undefined ? absorbed(model, name) : model;
}

/** SciPy-named alias of {@link ZerosPolesGainModel} (`scipy.signal.ZerosPolesGain`). */
export { ZerosPolesGainModel as ZerosPolesGain };

// ---------------------------------------------------------------------------
// Type guard & input normalizer
// ---------------------------------------------------------------------------

/** Return `true` if `value` is an instance of `TransferFunctionModel`, `StateSpaceModel`, or `ZerosPolesGainModel`. */
export function isLtiModel(value: unknown): value is LtiModel {
  return (
    value instanceof TransferFunctionModel ||
    value instanceof StateSpaceModel ||
    value instanceof ZerosPolesGainModel
  );
}

function isStateSpaceRecord(value: unknown): value is StateSpaceRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'A' in value &&
    'B' in value &&
    'C' in value &&
    'D' in value
  );
}

/**
 * Normalize any {@link LtiModelInput} (model instance, plain `{ A, B, C, D, dt? }` record,
 * or SciPy tuple) into a concrete {@link LtiModel}, enforcing continuous/discrete mode when requested.
 */
export function toLtiModel(
  input: LtiModelInput,
  mode: 'any' | 'continuous' | 'discrete' = 'any',
  name = 'control'
): LtiModel {
  let model: LtiModel;

  if (isLtiModel(input)) {
    model = input;
  } else if (isStateSpaceRecord(input)) {
    model = new StateSpaceModel(input.A, input.B, input.C, input.D, { dt: input.dt ?? 0 });
  } else if (Array.isArray(input)) {
    if (mode === 'discrete') {
      if (input.length === 3 && typeof input[2] === 'number') {
        const dt = input[2];
        if (!(dt > 0 && Number.isFinite(dt))) {
          throw new RangeError(`${name}: discrete tuple requires positive finite dt`);
        }
        model = new TransferFunctionModel(
          input[0] as ControlVectorInput,
          input[1] as ControlVectorInput,
          dt
        );
      } else if (
        input.length === 4 &&
        typeof input[2] === 'number' &&
        typeof input[3] === 'number'
      ) {
        const dt = input[3];
        if (!(dt > 0 && Number.isFinite(dt))) {
          throw new RangeError(`${name}: discrete tuple requires positive finite dt`);
        }
        model = new ZerosPolesGainModel(
          input[0] as readonly ControlComplexInput[],
          input[1] as readonly ControlComplexInput[],
          input[2],
          dt
        );
      } else if (input.length === 5 && typeof input[4] === 'number') {
        const dt = input[4];
        if (!(dt > 0 && Number.isFinite(dt))) {
          throw new RangeError(`${name}: discrete tuple requires positive finite dt`);
        }
        model = new StateSpaceModel(
          input[0] as AbcdMatrixInput,
          input[1] as AbcdMatrixInput,
          input[2] as AbcdMatrixInput,
          input[3] as AbcdMatrixInput,
          dt
        );
      } else {
        throw new TypeError(
          `${name}: expected a discrete LTI model or tuple (num, den, dt), (z, p, k, dt), or (A, B, C, D, dt)`
        );
      }
    } else if (input.length === 2) {
      model = new TransferFunctionModel(
        input[0] as ControlVectorInput,
        input[1] as ControlVectorInput,
        0
      );
    } else if (input.length === 3 && typeof input[2] === 'number') {
      model = new ZerosPolesGainModel(
        input[0] as readonly ControlComplexInput[],
        input[1] as readonly ControlComplexInput[],
        input[2],
        0
      );
    } else if (input.length === 4) {
      model = new StateSpaceModel(
        input[0] as AbcdMatrixInput,
        input[1] as AbcdMatrixInput,
        input[2] as AbcdMatrixInput,
        input[3] as AbcdMatrixInput,
        0
      );
    } else {
      throw new TypeError(
        `${name}: expected an LTI model, { A, B, C, D } record, or tuple (num, den) / (z, p, k) / (A, B, C, D)`
      );
    }
  } else {
    throw new TypeError(
      `${name}: expected an LTI model (TransferFunctionModel, StateSpaceModel, ZerosPolesGainModel), { A, B, C, D } record, or tuple`
    );
  }

  if (mode === 'continuous' && model.isDiscrete) {
    throw new RangeError(`${name}: continuous-time system required (got discrete dt=${model.dt})`);
  }
  if (mode === 'discrete' && model.isContinuous) {
    throw new RangeError(`${name}: discrete-time system required (got continuous dt=0)`);
  }
  return model;
}

// ---------------------------------------------------------------------------
// Public factories: tf, ss, zpk, lti, dlti
// ---------------------------------------------------------------------------

/**
 * Create a {@link TransferFunctionModel} from numerator/denominator polynomials,
 * a static gain scalar, or by converting an existing LTI model (MATLAB `tf`).
 *
 * @param numOrSys - Numerator polynomial(s), static gain scalar, or existing LTI model
 * @param denOrDt - Denominator polynomial(s) (or sample period / options when converting or static gain)
 * @param dtOrOpts - Sample period (`0` continuous, `> 0` discrete) or {@link LtiSystemOptions}
 * @returns Immutable {@link TransferFunctionModel}
 *
 * @example
 * const G = tf([1], [1, 3, 2]);          // 1 / (s^2 + 3s + 2)
 * const Gd = tf([0.5], [1, -0.5], 0.1);  // discrete with dt = 0.1
 */
export function tf(
  numOrSys:
    | LtiModel
    | StateSpaceRecord
    | number
    | ControlVectorInput
    | readonly (readonly ControlVectorInput[])[],
  denOrDt?: ControlVectorInput | readonly (readonly ControlVectorInput[])[] | DtOrOptions,
  dtOrOpts?: DtOrOptions
): TransferFunctionModel {
  if (isLtiModel(numOrSys)) {
    return numOrSys.toTf();
  }
  if (isStateSpaceRecord(numOrSys)) {
    return new StateSpaceModel(numOrSys.A, numOrSys.B, numOrSys.C, numOrSys.D, {
      dt: numOrSys.dt ?? 0,
    }).toTf();
  }
  if (typeof numOrSys === 'number') {
    if (!Number.isFinite(numOrSys)) {
      throw new RangeError(`tf: static gain must be finite, got ${numOrSys}`);
    }
    return new TransferFunctionModel([numOrSys], [1], denOrDt as DtOrOptions | undefined);
  }
  if (denOrDt === undefined) {
    throw new TypeError('tf: denominator polynomial is required');
  }
  return new TransferFunctionModel(
    numOrSys,
    denOrDt as ControlVectorInput | readonly (readonly ControlVectorInput[])[],
    dtOrOpts
  );
}

/**
 * Create a {@link StateSpaceModel} from `(A, B, C, D)` matrices, a static gain matrix `D`,
 * or by converting an existing LTI model (MATLAB `ss`).
 *
 * @param aOrSys - State matrix `A`, static gain `D`, or existing LTI model / record
 * @param bOrDt - Input matrix `B` (or sample period / options for static gain)
 * @param C - Output matrix `C`
 * @param D - Feedthrough matrix `D`
 * @param dtOrOpts - Sample period (`0` continuous, `> 0` discrete) or {@link LtiSystemOptions}
 * @returns Immutable {@link StateSpaceModel}
 *
 * @example
 * const sys = ss([[-1, 0], [0, -2]], [[1], [1]], [[1, 0]], [[0]]);
 */
export function ss(
  aOrSys: LtiModel | StateSpaceRecord | AbcdMatrixInput,
  bOrDt?: AbcdMatrixInput | DtOrOptions,
  C?: AbcdMatrixInput,
  D?: AbcdMatrixInput,
  dtOrOpts?: DtOrOptions
): StateSpaceModel {
  if (isLtiModel(aOrSys)) {
    return aOrSys.toSs();
  }
  if (isStateSpaceRecord(aOrSys)) {
    const opts =
      bOrDt !== undefined && (typeof bOrDt === 'number' || typeof bOrDt === 'object')
        ? (bOrDt as DtOrOptions)
        : { dt: aOrSys.dt ?? 0 };
    return new StateSpaceModel(aOrSys.A, aOrSys.B, aOrSys.C, aOrSys.D, opts);
  }
  if (C === undefined && D === undefined) {
    // Static gain form: ss(D, dtOrOpts?)
    if (aOrSys === null || aOrSys === undefined) {
      throw new TypeError('ss: expected (A, B, C, D), static gain D, or an LTI model');
    }
    if (typeof aOrSys === 'number' && !Number.isFinite(aOrSys)) {
      throw new RangeError(`ss: static gain must be finite, got ${aOrSys}`);
    }
    const staticOpts =
      bOrDt !== undefined &&
      (typeof bOrDt === 'number' ||
        bOrDt === null ||
        (!Array.isArray(bOrDt) && typeof bOrDt === 'object'))
        ? (bOrDt as DtOrOptions)
        : undefined;
    if (bOrDt !== undefined && staticOpts === undefined) {
      throw new TypeError('ss: expected 4 matrices (A, B, C, D) or static gain ss(D, dtOrOpts?)');
    }
    return new StateSpaceModel([], [], [], aOrSys, staticOpts);
  }
  return new StateSpaceModel(aOrSys, bOrDt as AbcdMatrixInput, C, D, dtOrOpts);
}

/**
 * Create a {@link ZerosPolesGainModel} from `(zeros, poles, gain)` or by converting
 * an existing SISO LTI model (MATLAB `zpk`).
 *
 * @param zerosOrSys - Array of zeros or existing SISO LTI model
 * @param poles - Array of poles
 * @param gain - Scalar gain
 * @param dtOrOpts - Sample period (`0` continuous, `> 0` discrete) or {@link LtiSystemOptions}
 * @returns Immutable {@link ZerosPolesGainModel}
 *
 * @example
 * const G = zpk([-1], [-2, -3], 4);
 */
export function zpk(
  zerosOrSys: LtiModel | StateSpaceRecord | readonly ControlComplexInput[],
  poles?: readonly ControlComplexInput[],
  gain?: number,
  dtOrOpts?: DtOrOptions
): ZerosPolesGainModel {
  if (isLtiModel(zerosOrSys)) {
    return zerosOrSys.toZpk();
  }
  if (isStateSpaceRecord(zerosOrSys)) {
    return new StateSpaceModel(zerosOrSys.A, zerosOrSys.B, zerosOrSys.C, zerosOrSys.D, {
      dt: zerosOrSys.dt ?? 0,
    }).toZpk();
  }
  if (!Array.isArray(zerosOrSys) || !Array.isArray(poles)) {
    throw new TypeError('zpk: expected (zeros, poles, gain) or an LTI model');
  }
  if (typeof gain !== 'number') {
    throw new TypeError('zpk: gain must be a number');
  }
  return new ZerosPolesGainModel(zerosOrSys, poles, gain, dtOrOpts);
}

/**
 * Continuous-time LTI factory matching `scipy.signal.lti`.
 *
 * Dispatches by arity:
 * - `lti(sys)` — validates continuous-time model and returns a clone
 * - `lti(num, den)` — returns {@link TransferFunctionModel} (`dt = 0`)
 * - `lti(zeros, poles, gain)` — returns {@link ZerosPolesGainModel} (`dt = 0`)
 * - `lti(A, B, C, D)` — returns {@link StateSpaceModel} (`dt = 0`)
 *
 * @param args - System model or 2 / 3 / 4 positional representation arguments
 * @returns Continuous-time {@link LtiSystem}
 */
export function lti(...args: readonly unknown[]): LtiSystem {
  if (args.length === 1) {
    const sys = toLtiModel(args[0] as LtiModelInput, 'continuous', 'lti');
    return sys instanceof TransferFunctionModel
      ? sys.toTf()
      : sys instanceof StateSpaceModel
        ? sys.toSs()
        : sys.toZpk();
  }
  if (args.length === 2) {
    return new TransferFunctionModel(
      args[0] as ControlVectorInput,
      args[1] as ControlVectorInput,
      0
    );
  }
  if (args.length === 3) {
    if (typeof args[2] !== 'number') {
      throw new TypeError('lti: expected (zeros, poles, gain) with numeric gain');
    }
    return new ZerosPolesGainModel(
      args[0] as readonly ControlComplexInput[],
      args[1] as readonly ControlComplexInput[],
      args[2],
      0
    );
  }
  if (args.length === 4) {
    return new StateSpaceModel(
      args[0] as AbcdMatrixInput,
      args[1] as AbcdMatrixInput,
      args[2] as AbcdMatrixInput,
      args[3] as AbcdMatrixInput,
      0
    );
  }
  throw new TypeError(
    `lti: expected 1 (model), 2 (num, den), 3 (z, p, k), or 4 (A, B, C, D) arguments, got ${args.length}`
  );
}

function isDtOptionsBag(v: unknown): v is { dt?: number; Ts?: number } {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    !(v instanceof Float64Array) &&
    !isLtiModel(v) &&
    !isStateSpaceRecord(v) &&
    ('dt' in v || 'Ts' in v || 'name' in v || 'inputName' in v || 'outputName' in v)
  );
}

/**
 * Discrete-time LTI factory matching `scipy.signal.dlti`.
 *
 * Dispatches by positional arguments (with optional trailing `dt` or `{ dt }` options;
 * `dt` defaults to `1` when omitted, matching SciPy):
 * - `dlti(sys, dt?)` — validates discrete-time model (or attaches positive `dt` to a record)
 * - `dlti(num, den, dtOrOpts?)` — returns discrete {@link TransferFunctionModel}
 * - `dlti(zeros, poles, gain, dtOrOpts?)` — returns discrete {@link ZerosPolesGainModel}
 * - `dlti(A, B, C, D, dtOrOpts?)` — returns discrete {@link StateSpaceModel}
 *
 * @param args - Discrete system specification arguments
 * @returns Discrete-time {@link DltiSystem}
 */
export function dlti(...args: readonly unknown[]): DltiSystem {
  if (args.length === 0 || args.length > 5) {
    throw new TypeError(`dlti: expected 1 to 5 arguments, got ${args.length}`);
  }

  // Peel trailing options object or explicit dt when unambiguous.
  let positional = args.slice();
  let dtOpt: DtOrOptions | undefined;

  const last = positional[positional.length - 1];
  if (positional.length >= 2 && isDtOptionsBag(last)) {
    dtOpt = last as LtiSystemOptions;
    positional = positional.slice(0, -1);
  } else if (
    (positional.length === 5 && typeof last === 'number') ||
    (positional.length === 4 && typeof positional[2] === 'number' && typeof last === 'number') ||
    (positional.length === 2 &&
      (isLtiModel(positional[0]) || isStateSpaceRecord(positional[0])) &&
      typeof last === 'number')
  ) {
    dtOpt = last as number;
    positional = positional.slice(0, -1);
  }

  const resolveDiscreteOpts = (fallbackDt = 1): DtOrOptions => {
    if (dtOpt === undefined) return fallbackDt;
    if (typeof dtOpt === 'number') {
      if (!(dtOpt > 0 && Number.isFinite(dtOpt))) {
        throw new RangeError(`dlti: dt must be a finite positive number, got ${dtOpt}`);
      }
      return dtOpt;
    }
    if (dtOpt === null) {
      throw new RangeError('dlti: dt must be a finite positive number');
    }
    const rawDt =
      dtOpt.dt !== undefined ? dtOpt.dt : dtOpt.Ts !== undefined ? dtOpt.Ts : fallbackDt;
    if (typeof rawDt !== 'number' || !(rawDt > 0 && Number.isFinite(rawDt))) {
      throw new RangeError(`dlti: dt must be a finite positive number, got ${String(rawDt)}`);
    }
    return { ...dtOpt, dt: rawDt };
  };

  if (positional.length === 1) {
    const first = positional[0];
    if (isLtiModel(first)) {
      if (first.isContinuous) {
        throw new RangeError('dlti: cannot wrap a continuous-time LTI model; use toDiscrete(dt)');
      }
      return first instanceof TransferFunctionModel
        ? first.toTf()
        : first instanceof StateSpaceModel
          ? first.toSs()
          : first.toZpk();
    }
    if (isStateSpaceRecord(first)) {
      const opts = resolveDiscreteOpts(first.dt && first.dt > 0 ? first.dt : 1);
      return new StateSpaceModel(first.A, first.B, first.C, first.D, opts);
    }
    throw new TypeError(
      'dlti: expected a discrete LTI model or (num, den) / (z, p, k) / (A, B, C, D)'
    );
  }

  if (positional.length === 2) {
    return new TransferFunctionModel(
      positional[0] as ControlVectorInput,
      positional[1] as ControlVectorInput,
      resolveDiscreteOpts(1)
    );
  }

  if (positional.length === 3) {
    if (typeof positional[2] !== 'number') {
      throw new TypeError('dlti: expected (zeros, poles, gain, dt?) with numeric gain');
    }
    return new ZerosPolesGainModel(
      positional[0] as readonly ControlComplexInput[],
      positional[1] as readonly ControlComplexInput[],
      positional[2],
      resolveDiscreteOpts(1)
    );
  }

  if (positional.length === 4) {
    return new StateSpaceModel(
      positional[0] as AbcdMatrixInput,
      positional[1] as AbcdMatrixInput,
      positional[2] as AbcdMatrixInput,
      positional[3] as AbcdMatrixInput,
      resolveDiscreteOpts(1)
    );
  }

  throw new TypeError(`dlti: invalid argument count (${args.length})`);
}

// Re-export controlLinspace internally for simulation/frequency modules via models if needed.
export { controlLinspace };
