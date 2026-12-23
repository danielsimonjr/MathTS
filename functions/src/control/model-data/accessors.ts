/**
 * Model data access and model predicates: `ssdata`, `tfdata`, `zpkdata`, `filt`,
 * `isproper`, `isStableSystem`, `db2mag`, `mag2db`, `gensig`.
 *
 * @packageDocumentation
 */

import { cAbs, cloneMat, toFiniteVector } from '../linalg-helpers.js';
import {
  type LtiModelInput,
  TransferFunctionModel,
  ZerosPolesGainModel,
  toLtiModel,
} from '../models.js';
import type { ComplexPoint, ControlVectorInput, LtiSystemOptions } from '../types.js';
import { toStateSpaceModel } from '../system-kernels/model-access.js';
import { DescriptorStateSpaceModel } from './descriptor.js';

/** Result of {@link ssdata}. */
export interface SsData {
  /** State matrix. */
  A: number[][];
  /** Input matrix. */
  B: number[][];
  /** Output matrix. */
  C: number[][];
  /** Feedthrough matrix. */
  D: number[][];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/** Result of {@link tfdata} for one channel (`'v'`). */
export interface TfVectorData {
  /** Numerator, padded with leading zeros to the length of `den`. */
  num: number[];
  /** Monic denominator, highest power first. */
  den: number[];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/** Result of {@link tfdata}: `num[i][j]` and `den[i][j]` belong to output `i`, input `j`. */
export interface TfCellData {
  /** Numerators, padded with leading zeros to the length of the denominators. */
  num: number[][][];
  /** Monic denominators, highest power first. */
  den: number[][][];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/** Result of {@link zpkdata} for one channel (`'v'`). */
export interface ZpkVectorData {
  /** Zeros. */
  z: ComplexPoint[];
  /** Poles. */
  p: ComplexPoint[];
  /** Gain. */
  k: number;
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/** Result of {@link zpkdata}: entry `[i][j]` belongs to output `i`, input `j`. */
export interface ZpkCellData {
  /** Zeros of each channel. */
  z: ComplexPoint[][][];
  /** Poles of each channel. */
  p: ComplexPoint[][][];
  /** Gain matrix. */
  k: number[][];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/** Waveforms of {@link gensig}. */
export type SignalType = 'sin' | 'sine' | 'cos' | 'cosine' | 'square' | 'pulse';

/** Result of {@link gensig}. */
export interface GeneratedSignal {
  /** Signal samples. */
  u: number[];
  /** Time vector. */
  t: number[];
}

/**
 * Extract state-space matrices from any proper LTI model (MATLAB `ssdata`).
 *
 * Transfer functions and zero-pole-gain models are converted first.
 *
 * @param sys - LTI model, tuple or record
 * @returns `{ A, B, C, D, Ts }` as fresh arrays
 *
 * @example
 * ssdata(tf([1], [1, 1])); // => { A: [[-1]], B: [[1]], C: [[1]], D: [[0]], Ts: 0 }
 */
export function ssdata(sys: LtiModelInput): SsData {
  const m = toStateSpaceModel(sys, 'ssdata');
  return { A: cloneMat(m.A), B: cloneMat(m.B), C: cloneMat(m.C), D: cloneMat(m.D), Ts: m.dt };
}

function checkFormat(format: unknown, siso: boolean, name: string): boolean {
  if (format === undefined) return false;
  if (format !== 'v')
    throw new RangeError(`${name}: the format must be 'v', got '${String(format)}'`);
  if (!siso) throw new RangeError(`${name}: 'v' needs a single-input single-output model`);
  return true;
}

/**
 * Extract numerator and denominator coefficients (MATLAB `tfdata`).
 *
 * @param sys - LTI model, tuple or record
 * @param format - `'v'` returns plain vectors for a SISO model instead of `[i][j]` cells
 * @returns `{ num, den, Ts }`
 *
 * @example
 * tfdata(tf([1], [1, 1]), 'v'); // => { num: [0, 1], den: [1, 1], Ts: 0 }
 */
export function tfdata(sys: LtiModelInput, format: 'v'): TfVectorData;
export function tfdata(sys: LtiModelInput): TfCellData;
/** Implementation of the `tfdata` overloads. */
export function tfdata(sys: LtiModelInput, format?: 'v'): TfVectorData | TfCellData {
  const model = toLtiModel(sys, 'any', 'tfdata');
  const vector = checkFormat(format, model.inputs === 1 && model.outputs === 1, 'tfdata');
  const g = model.toTf();
  const den = g.denMatrix.map((r) => r.map((c) => c.slice()));
  const num = g.numMatrix.map((r, i) =>
    r.map((c, j) => [...new Array<number>(Math.max(0, den[i][j].length - c.length)).fill(0), ...c])
  );
  return vector ? { num: num[0][0], den: den[0][0], Ts: g.dt } : { num, den, Ts: g.dt };
}

/**
 * Extract zeros, poles and gains (MATLAB `zpkdata`).
 *
 * @param sys - LTI model, tuple or record
 * @param format - `'v'` returns plain vectors for a SISO model instead of `[i][j]` cells
 * @returns `{ z, p, k, Ts }`
 *
 * @example
 * zpkdata(tf([2, 2], [1, 5, 6]), 'v').k; // => 2
 */
export function zpkdata(sys: LtiModelInput, format: 'v'): ZpkVectorData;
export function zpkdata(sys: LtiModelInput): ZpkCellData;
/** Implementation of the `zpkdata` overloads. */
export function zpkdata(sys: LtiModelInput, format?: 'v'): ZpkVectorData | ZpkCellData {
  const model = toLtiModel(sys, 'any', 'zpkdata');
  const vector = checkFormat(format, model.inputs === 1 && model.outputs === 1, 'zpkdata');
  const channel = (i: number, j: number): ZerosPolesGainModel => {
    if (model instanceof ZerosPolesGainModel) return model;
    return model.toTf().entry(i, j).toZpk();
  };
  const cells = Array.from({ length: model.outputs }, (_, i) =>
    Array.from({ length: model.inputs }, (_2, j) => channel(i, j))
  );
  const copy = (pts: readonly ComplexPoint[]): ComplexPoint[] => pts.map((q) => ({ ...q }));
  if (vector) {
    const c = cells[0][0];
    return { z: copy(c.zerosList), p: copy(c.polesList), k: c.gain, Ts: model.dt };
  }
  return {
    z: cells.map((r) => r.map((c) => copy(c.zerosList))),
    p: cells.map((r) => r.map((c) => copy(c.polesList))),
    k: cells.map((r) => r.map((c) => c.gain)),
    Ts: model.dt,
  };
}

/**
 * Discrete-time filter from polynomials in `z^-1` (MATLAB `filt`).
 *
 * `num` and `den` hold ascending powers of `z^-1`, as in digital signal processing.
 *
 * @param num - Numerator coefficients of `1, z^-1, z^-2, ...`
 * @param den - Denominator coefficients of `1, z^-1, z^-2, ...`
 * @param Ts - Sample time in seconds (default 1), or model options
 * @returns Discrete-time transfer function in positive powers of `z`
 *
 * @example
 * filt([0, 3], [1, 4, 2]); // 3 z / (z^2 + 4 z + 2)
 */
export function filt(
  num: ControlVectorInput,
  den: ControlVectorInput,
  Ts: number | LtiSystemOptions = 1
): TransferFunctionModel {
  const options: LtiSystemOptions = typeof Ts === 'number' ? { dt: Ts } : { dt: 1, ...Ts };
  const dt = options.dt ?? options.Ts;
  if (typeof dt !== 'number' || !(dt > 0)) {
    throw new RangeError(`filt: the sample time must be positive, got ${String(dt)}`);
  }
  const b = toFiniteVector(num, 'filt numerator');
  const a = toFiniteVector(den, 'filt denominator');
  if (b.length === 0 || a.length === 0) {
    throw new RangeError('filt: numerator and denominator must not be empty');
  }
  const n = Math.max(b.length, a.length);
  const pad = (v: number[]): number[] => [...v, ...new Array<number>(n - v.length).fill(0)];
  return new TransferFunctionModel(pad(b), pad(a), options);
}

/**
 * `true` when the transfer function is proper: no channel has more zeros than poles
 * (MATLAB `isproper`). Descriptor models are checked through their infinite dynamics.
 *
 * @param sys - LTI or descriptor model
 * @returns Whether the model is proper
 *
 * @example
 * isproper(tf([1, 0], [1])); // => false
 */
export function isproper(sys: LtiModelInput | DescriptorStateSpaceModel): boolean {
  if (sys instanceof DescriptorStateSpaceModel) return sys.isProper;
  return toLtiModel(sys, 'any', 'isproper').isProper;
}

/**
 * `true` when every pole of an LTI model is strictly stable (MATLAB `isstable` for models).
 *
 * Poles must satisfy `Re(s) < 0` in continuous time and `|z| < 1` in discrete time. The
 * name differs from MATLAB because `isstable(b, a)` already tests digital filters.
 *
 * @param sys - LTI or descriptor model
 * @returns Whether the model is stable
 *
 * @example
 * isStableSystem(tf([1], [1, 1])); // => true
 */
export function isStableSystem(sys: LtiModelInput | DescriptorStateSpaceModel): boolean {
  const model =
    sys instanceof DescriptorStateSpaceModel ? sys : toLtiModel(sys, 'any', 'isStableSystem');
  return model.poles().every((z) => (model.dt === 0 ? z.re < 0 : cAbs(z) < 1));
}

function mapNumbers(
  x: number | ControlVectorInput,
  f: (v: number) => number,
  name: string
): number | number[] {
  if (typeof x === 'number') return f(x);
  if (!Array.isArray(x) && !(x instanceof Float64Array)) {
    throw new TypeError(`${name}: expected a number or an array of numbers`);
  }
  return Array.from(x, (v) => {
    if (typeof v !== 'number') throw new TypeError(`${name}: expected numbers, got ${typeof v}`);
    return f(v);
  });
}

/**
 * Convert decibels to magnitude, `10^(dB / 20)` (MATLAB `db2mag`).
 *
 * @param db - Value or array in decibels
 * @returns Magnitude, same shape
 *
 * @example
 * db2mag(20); // => 10
 */
export function db2mag(db: number): number;
export function db2mag(db: ControlVectorInput): number[];
/** Implementation of the `db2mag` overloads. */
export function db2mag(db: number | ControlVectorInput): number | number[] {
  return mapNumbers(db, (v) => 10 ** (v / 20), 'db2mag');
}

/**
 * Convert magnitude to decibels, `20 log10(mag)` (MATLAB `mag2db`).
 *
 * Zero gives `-Infinity` and a negative magnitude gives `NaN`, as in MATLAB.
 *
 * @param mag - Magnitude or array of magnitudes
 * @returns Decibels, same shape
 *
 * @example
 * mag2db(10); // => 20
 */
export function mag2db(mag: number): number;
export function mag2db(mag: ControlVectorInput): number[];
/** Implementation of the `mag2db` overloads. */
export function mag2db(mag: number | ControlVectorInput): number | number[] {
  return mapNumbers(mag, (v) => (v < 0 ? Number.NaN : 20 * Math.log10(v)), 'mag2db');
}

/**
 * Periodic test signal for time simulations (MATLAB `gensig`).
 *
 * `'sin'` (or `'sine'`) is `sin(2 pi t / tau)` and `'cos'` (`'cosine'`) its cosine; `'square'`
 * is 1 in the second half of each period and 0 in the first; `'pulse'` is 1 for one sample at the start of each period.
 *
 * @param type - `'sin'`, `'cos'`, `'square'` or `'pulse'`
 * @param tau - Period in seconds
 * @param tf - Duration in seconds (default `5 tau`)
 * @param ts - Sample spacing in seconds (default `tau / 64`)
 * @returns `{ u, t }`
 *
 * @example
 * gensig('square', 2, 3, 1).u; // => [0, 1, 0, 1]
 */
export function gensig(
  type: SignalType,
  tau: number,
  tf: number = 5 * tau,
  ts: number = tau / 64
): GeneratedSignal {
  for (const [label, v] of [
    ['tau', tau],
    ['tf', tf],
    ['ts', ts],
  ] as const) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
      throw new RangeError(`gensig: ${label} must be finite and positive, got ${String(v)}`);
    }
  }
  const count = Math.floor((tf / ts) * (1 + 1e-14) + 1e-12) + 1;
  const t = Array.from({ length: count }, (_, k) => k * ts);
  // Position inside the period, with values that round up to a whole period set to zero.
  const phase = t.map((v) => {
    const r = v - Math.floor(v / tau) * tau;
    return tau - r < 1e-10 * tau ? 0 : r;
  });
  switch (type) {
    case 'sin':
    case 'sine':
      return { t, u: t.map((v) => Math.sin((2 * Math.PI * v) / tau)) };
    case 'cos':
    case 'cosine':
      return { t, u: t.map((v) => Math.cos((2 * Math.PI * v) / tau)) };
    case 'square':
      return { t, u: phase.map((r) => (r >= (tau / 2) * (1 - 1e-12) ? 1 : 0)) };
    case 'pulse':
      return { t, u: phase.map((r) => (r < (1 - 1e-10) * ts ? 1 : 0)) };
    default:
      throw new RangeError(
        `gensig: type must be 'sin', 'cos', 'square' or 'pulse', got '${String(type)}'`
      );
  }
}
