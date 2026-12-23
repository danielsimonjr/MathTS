/**
 * Frequency-response data models (`frd`) and point evaluation (`evalfr`).
 *
 * @packageDocumentation
 */

import {
  ctrlCMul,
  toComplexPoint,
  toFiniteVector,
  unwrapRadians,
  cAbs,
  cArg,
} from '../linalg-helpers.js';
import { type LtiModelInput, isLtiModel, toLtiModel } from '../models.js';
import type {
  BodeResult,
  ComplexPoint,
  ControlComplexInput,
  ControlVectorInput,
  LtiSystemOptions,
} from '../types.js';
import { boundaryPoint, delayFactor, evalModelAt } from '../system-kernels/model-access.js';
import { DelayStateSpaceModel } from './delays.js';
import { DescriptorStateSpaceModel } from './descriptor.js';
import { isModelLike } from '../state-realizations/gramians.js';

/** Any system whose transfer matrix can be evaluated at a complex point. */
export type EvaluableSystem = LtiModelInput | DelayStateSpaceModel | DescriptorStateSpaceModel;

/** Response samples: one value per frequency (SISO), or `response[k][output][input]`. */
export type FrequencyResponseInput =
  readonly ControlComplexInput[] | readonly (readonly (readonly ControlComplexInput[])[])[];

/** Options of {@link frd}. */
export interface FrdOptions extends LtiSystemOptions {
  /** Unit of the frequency vector (default `'rad/s'`). */
  frequencyUnit?: 'rad/s' | 'Hz';
}

/** Result of {@link frdata}. */
export interface FrdData {
  /** Response samples `response[k][output][input]`. */
  response: ComplexPoint[][][];
  /** Frequencies in rad/s. */
  freq: number[];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/**
 * Immutable frequency-response data model: samples of a transfer matrix at given
 * frequencies. Create it with {@link frd}.
 */
export class FrequencyResponseDataModel {
  /** Model representation tag (`'frd'`). */
  readonly type = 'frd';
  /** Samples `response[k][output][input]`, delays excluded. */
  readonly response: readonly ComplexPoint[][][];
  /** Increasing frequencies in rad/s. */
  readonly frequency: readonly number[];
  /** Sample period (`0` for continuous time). */
  readonly dt: number;
  /** Number of inputs. */
  readonly inputs: number;
  /** Number of outputs. */
  readonly outputs: number;
  /** Channel names and delays, as model options. */
  readonly metadata: LtiSystemOptions;

  /** Build and validate a frequency-response model; see {@link frd}. */
  constructor(response: ComplexPoint[][][], frequency: number[], options: LtiSystemOptions = {}) {
    if (response.length !== frequency.length) {
      throw new RangeError(
        `frd: got ${response.length} response samples for ${frequency.length} frequencies`
      );
    }
    if (frequency.some((w) => w < 0)) throw new RangeError('frd: frequencies must be >= 0');
    const dt = options.dt ?? options.Ts ?? 0;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
      throw new RangeError(`frd: the sample time must be >= 0, got ${String(dt)}`);
    }
    if (dt > 0 && frequency.some((w) => w > (Math.PI / dt) * (1 + 1e-9))) {
      throw new RangeError('frd: discrete-time frequencies must not exceed pi/Ts');
    }
    const outputs = response.length > 0 ? response[0].length : 0;
    const inputs = outputs > 0 ? response[0][0].length : 0;
    if (response.some((H) => H.length !== outputs || H.some((r) => r.length !== inputs))) {
      throw new RangeError('frd: every response sample must have the same size');
    }
    const order = frequency.map((_, i) => i).sort((a, b) => frequency[a] - frequency[b]);
    this.frequency = order.map((i) => frequency[i]);
    if (this.frequency.some((w, i) => i > 0 && w === this.frequency[i - 1])) {
      throw new RangeError('frd: frequencies must be distinct');
    }
    this.response = order.map((i) => response[i]);
    this.dt = dt;
    this.inputs = inputs;
    this.outputs = outputs;
    this.metadata = { ...options, dt };
  }

  /** Transport delay of the channel `(output, input)`. */
  channelDelay(output: number, input: number): number {
    const m = this.metadata;
    return (
      (m.outputDelay?.[output] ?? 0) +
      (m.inputDelay?.[input] ?? 0) +
      (m.ioDelay?.[output]?.[input] ?? 0)
    );
  }

  /** The same data with the delays folded into the response (MATLAB `absorbDelay`). */
  absorbDelay(): FrequencyResponseDataModel {
    const { name, inputName, outputName } = this.metadata;
    const response = this.response.map((H, k) =>
      H.map((row, i) =>
        row.map((h, j) => {
          const s = boundaryPoint(this.frequency[k], this.dt);
          return ctrlCMul(h, delayFactor(s, this.channelDelay(i, j), this.dt));
        })
      )
    );
    return new FrequencyResponseDataModel(response, [...this.frequency], {
      dt: this.dt,
      name,
      inputName,
      outputName,
    });
  }

  /**
   * Response at other frequencies by linear interpolation of the magnitude and the
   * unwrapped phase, delays included. Frequencies outside the data range throw.
   */
  interpolate(w: ControlVectorInput): ComplexPoint[][][] {
    const ws = toFiniteVector(w, 'frd.interpolate');
    const f = this.frequency;
    const full = this.absorbDelay().response;
    const channel = (i: number, j: number): { mag: number[]; phase: number[] } => ({
      mag: full.map((H) => cAbs(H[i][j])),
      phase: unwrapRadians(full.map((H) => cArg(H[i][j]))),
    });
    const tables = Array.from({ length: this.outputs }, (_, i) =>
      Array.from({ length: this.inputs }, (_2, j) => channel(i, j))
    );
    return ws.map((x) => {
      if (f.length === 0 || x < f[0] || x > f[f.length - 1]) {
        throw new RangeError(`frd: frequency ${x} is outside the data range`);
      }
      let k = f.findIndex((v) => v >= x);
      if (f[k] === x) return full[k].map((r) => r.map((h) => ({ ...h })));
      k -= 1;
      const s = (x - f[k]) / (f[k + 1] - f[k]);
      return tables.map((row) =>
        row.map(({ mag, phase }) => {
          const r = mag[k] + s * (mag[k + 1] - mag[k]);
          const a = phase[k] + s * (phase[k + 1] - phase[k]);
          return { re: r * Math.cos(a), im: r * Math.sin(a) };
        })
      );
    });
  }

  /** Bode magnitude (dB) and unwrapped phase (degrees) of one channel, delays included. */
  bode(output = 0, input = 0): BodeResult {
    if (output >= this.outputs || input >= this.inputs || output < 0 || input < 0) {
      throw new RangeError(`frd.bode: channel (${output}, ${input}) out of range`);
    }
    const H = this.absorbDelay().response.map((M) => M[output][input]);
    return {
      w: [...this.frequency],
      mag: H.map((h) => 20 * Math.log10(cAbs(h))),
      phase: unwrapRadians(H.map(cArg)).map((a) => (a * 180) / Math.PI),
    };
  }
}

function isMatrixSamples(
  r: FrequencyResponseInput
): r is readonly (readonly (readonly ControlComplexInput[])[])[] {
  return r.length > 0 && Array.isArray(r[0]);
}

/**
 * Create a frequency-response data model (MATLAB `frd`).
 *
 * `frd(response, freq, options)` stores measured samples; `frd(sys, w)` samples any LTI,
 * delay or descriptor model, multi-channel and discrete-time models included. The delays
 * of a sampled model are folded into the response.
 *
 * @param responseOrSys - Samples (`h[k]`, or `response[k][output][input]`), or a model
 * @param freq - Frequencies, rad/s unless `frequencyUnit` says otherwise
 * @param options - Sample time, names, delays and `frequencyUnit`
 * @returns Frequency-response data model
 *
 * @example
 * frd(tf([1], [1, 1]), [0, 1]).response[1][0][0]; // => { re: 0.5, im: -0.5 }
 */
export function frd(
  responseOrSys: FrequencyResponseInput | EvaluableSystem,
  freq: ControlVectorInput,
  options: FrdOptions = {}
): FrequencyResponseDataModel {
  const { frequencyUnit = 'rad/s', ...meta } = options;
  if (frequencyUnit !== 'rad/s' && frequencyUnit !== 'Hz') {
    throw new RangeError(
      `frd: frequencyUnit must be 'rad/s' or 'Hz', got '${String(frequencyUnit)}'`
    );
  }
  const scale = frequencyUnit === 'Hz' ? 2 * Math.PI : 1;
  const w = toFiniteVector(freq, 'frd').map((v) => v * scale);
  if (
    responseOrSys instanceof DelayStateSpaceModel ||
    responseOrSys instanceof DescriptorStateSpaceModel ||
    isModelLike(responseOrSys)
  ) {
    const evaluate = systemEvaluator(responseOrSys, 'frd');
    const names = isLtiModel(responseOrSys)
      ? { inputName: responseOrSys.inputName, outputName: responseOrSys.outputName }
      : {};
    return new FrequencyResponseDataModel(
      w.map((v) => evaluate.at(boundaryPoint(v, evaluate.dt))),
      w,
      { ...names, ...meta, dt: evaluate.dt }
    );
  }
  if (!Array.isArray(responseOrSys)) {
    throw new TypeError('frd: expected response samples or a model');
  }
  const samples = responseOrSys as FrequencyResponseInput;
  const response = isMatrixSamples(samples)
    ? samples.map((H) => H.map((row) => row.map((h) => toComplexPoint(h, 'frd'))))
    : (samples as readonly ControlComplexInput[]).map((h) => [[toComplexPoint(h, 'frd')]]);
  return new FrequencyResponseDataModel(response, w, meta);
}

/** Evaluator of the full transfer matrix of any supported system, delays included. */
export function systemEvaluator(
  sys: EvaluableSystem,
  name: string
): { dt: number; inputs: number; outputs: number; at: (s: ComplexPoint) => ComplexPoint[][] } {
  if (sys instanceof DelayStateSpaceModel || sys instanceof DescriptorStateSpaceModel) {
    return {
      dt: sys.dt,
      inputs: sys.inputs,
      outputs: sys.outputs,
      at: (s) => {
        const H = sys.evalfr(s);
        return Array.isArray(H) ? H : [[H]];
      },
    };
  }
  const model = toLtiModel(sys, 'any', name);
  return {
    dt: model.dt,
    inputs: model.inputs,
    outputs: model.outputs,
    at: (s) => evalModelAt(model, s),
  };
}

/**
 * Extract the samples of a frequency-response model (MATLAB `frdata`).
 *
 * @param sys - Frequency-response data model
 * @returns `{ response, freq, Ts }`; delays stay in the model metadata
 *
 * @example
 * frdata(frd([1, 0.5], [1, 10])).freq; // => [1, 10]
 */
export function frdata(sys: FrequencyResponseDataModel): FrdData {
  if (!(sys instanceof FrequencyResponseDataModel)) {
    throw new TypeError('frdata: expected a frequency-response model created with frd');
  }
  return {
    response: sys.response.map((H) => H.map((r) => r.map((h) => ({ ...h })))),
    freq: [...sys.frequency],
    Ts: sys.dt,
  };
}

/**
 * Evaluate a transfer function at one complex point (MATLAB `evalfr`).
 *
 * Transport delays are included: `exp(-s tau)` in continuous time, `z^-tau` in discrete
 * time.
 *
 * @param sys - LTI, delay or descriptor model
 * @param x - Point `s` (or `z`)
 * @returns Complex value for a SISO model, `outputs x inputs` matrix otherwise
 *
 * @example
 * evalfr(tf([1], [1, 1]), { re: 0, im: 1 }); // => { re: 0.5, im: -0.5 }
 */
export function evalfr(
  sys: EvaluableSystem,
  x: ControlComplexInput
): ComplexPoint | ComplexPoint[][] {
  const e = systemEvaluator(sys, 'evalfr');
  const H = e.at(toComplexPoint(x, 'evalfr'));
  return e.inputs === 1 && e.outputs === 1 ? H[0][0] : H;
}
