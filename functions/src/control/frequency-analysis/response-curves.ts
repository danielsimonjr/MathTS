/**
 * Frequency-domain curves: `sigma`, `nyquist`, `nichols`, `systemBandwidth`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  cAbs,
  cArg,
  ctrlPolyMul,
  ctrlPolyScale,
  ctrlPolySub,
  eyeMat,
  matrixSingularValues,
  solveComplexMatrixSystem,
  toFiniteVector,
  unwrapRadians,
} from '../linalg-helpers.js';
import { evalRationalComplex } from '../kernels-analysis.js';
import { controlLogspace, defaultContinuousFreqGrid } from '../kernels-response.js';
import { bilinearToWPlane, positiveSqrtRoots } from '../frequency.js';
import { type LtiModelInput, toLtiModel } from '../models.js';
import type { ComplexPoint, ControlVectorInput } from '../types.js';
import { boundaryPoint } from '../system-kernels/model-access.js';
import { DelayStateSpaceModel } from '../model-data/delays.js';
import { DescriptorStateSpaceModel } from '../model-data/descriptor.js';
import {
  type EvaluableSystem,
  FrequencyResponseDataModel,
  systemEvaluator,
} from '../model-data/frequency-data.js';

/** Systems accepted by the frequency curves, measured data included. */
export type FrequencyCurveInput = EvaluableSystem | FrequencyResponseDataModel;

/** Matrix whose singular values {@link sigma} computes: `H`, `H^-1`, `I + H`, `I + H^-1`. */
export type SigmaType = 0 | 1 | 2 | 3;

/** Result of {@link sigma}. */
export interface SigmaResult {
  /** Singular values: `sv[i][k]` is the `i`th largest at frequency `w[k]`. */
  sv: number[][];
  /** Frequencies in rad/s. */
  w: number[];
}

/** Channel selection of {@link nyquist} and {@link nichols}. */
export interface CurveOptions {
  /** Zero-based output (default 0). */
  output?: number;
  /** Zero-based input (default 0). */
  input?: number;
  /** Number of points of the automatic frequency grid (default 500). */
  n?: number;
}

/** Result of {@link nyquist}. */
export interface NyquistResult {
  /** Real part of the response. */
  re: number[];
  /** Imaginary part of the response. */
  im: number[];
  /** Frequencies in rad/s. */
  w: number[];
}

/** Result of {@link nichols}. */
export interface NicholsResult {
  /** Magnitude in decibels. */
  mag: number[];
  /** Unwrapped phase in degrees. */
  phase: number[];
  /** Frequencies in rad/s. */
  w: number[];
}

/** Frequency grid that covers the poles and zeros of a system. */
export function automaticFrequencies(sys: FrequencyCurveInput, n: number, name: string): number[] {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`${name}: the number of points must be an integer >= 2, got ${String(n)}`);
  }
  if (sys instanceof FrequencyResponseDataModel) return [...sys.frequency];
  let dt: number;
  let roots: ComplexPoint[];
  if (sys instanceof DelayStateSpaceModel) {
    const free = sys.toDelayFree(sys.dt === 0 ? 2 : 0);
    dt = free.dt;
    roots = free.poles();
  } else {
    const model = sys instanceof DescriptorStateSpaceModel ? sys : toLtiModel(sys, 'any', name);
    dt = model.dt;
    let zeros: ComplexPoint[] = [];
    try {
      zeros = model.zeros();
    } catch {
      // Multi-channel models without simple zeros: the poles alone set the range.
    }
    roots = [...model.poles(), ...zeros];
  }
  if (dt === 0) return defaultContinuousFreqGrid([], roots, n);
  const top = Math.PI / dt;
  const slow = roots.reduce((m, z) => {
    const f = Math.hypot(Math.log(Math.max(cAbs(z), 1e-12)), Math.atan2(z.im, z.re)) / dt;
    return f > 1e-6 * top ? Math.min(m, f) : m;
  }, top);
  return controlLogspace(Math.log10(slow / 100), Math.log10(top), n);
}

/** Sample a system along the stability boundary: `H[k][output][input]`. */
export function sampleResponse(
  sys: FrequencyCurveInput,
  w: ControlVectorInput | undefined,
  n: number,
  name: string
): { w: number[]; H: ComplexPoint[][][]; inputs: number; outputs: number; dt: number } {
  if (sys instanceof FrequencyResponseDataModel) {
    const data = w === undefined ? sys.absorbDelay().response : sys.interpolate(w);
    return {
      w: w === undefined ? [...sys.frequency] : toFiniteVector(w, name),
      H: data.map((M) => M),
      inputs: sys.inputs,
      outputs: sys.outputs,
      dt: sys.dt,
    };
  }
  const e = systemEvaluator(sys, name);
  const ws = w === undefined ? automaticFrequencies(sys, n, name) : toFiniteVector(w, name);
  return {
    w: ws,
    H: ws.map((v) => e.at(boundaryPoint(v, e.dt))),
    inputs: e.inputs,
    outputs: e.outputs,
    dt: e.dt,
  };
}

/** Singular values of a complex matrix, largest first, through its real embedding. */
export function complexSingularValues(H: readonly (readonly ComplexPoint[])[]): number[] {
  const rows = H.length;
  const cols = H[0]?.length ?? 0;
  const M = [
    ...H.map((r) => [...r.map((z) => z.re), ...r.map((z) => -z.im)]),
    ...H.map((r) => [...r.map((z) => z.im), ...r.map((z) => z.re)]),
  ];
  const s = matrixSingularValues(M);
  return Array.from({ length: Math.min(rows, cols) }, (_, i) => s[2 * i]);
}

/**
 * Singular values of the frequency response (MATLAB `sigma`).
 *
 * `type` selects the matrix: 0 `H`, 1 `H^-1`, 2 `I + H`, 3 `I + H^-1`; the last three
 * need a square system. Transport delays are included.
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param w - Frequencies in rad/s (default: automatic grid)
 * @param type - 0 (default), 1, 2 or 3
 * @returns `{ sv, w }`
 *
 * @example
 * sigma(tf([1], [1, 1]), [0, 1]).sv; // => [[1, 1 / sqrt(2)]]
 */
export function sigma(
  sys: FrequencyCurveInput,
  w?: ControlVectorInput,
  type: SigmaType = 0
): SigmaResult {
  if (type !== 0 && type !== 1 && type !== 2 && type !== 3) {
    throw new RangeError(`sigma: type must be 0, 1, 2 or 3, got ${String(type)}`);
  }
  const s = sampleResponse(sys, w, 500, 'sigma');
  const { inputs: m, outputs: p } = s;
  if (type !== 0 && m !== p) throw notSquareError(`sigma: type ${type} needs a square system`);
  const I = eyeMat(m).map((r) => r.map((v) => ({ re: v, im: 0 })));
  const plusI = (M: ComplexPoint[][]): ComplexPoint[][] =>
    M.map((r, i) => r.map((z, j) => ({ re: z.re + (i === j ? 1 : 0), im: z.im })));
  const columns = s.H.map((H) => {
    let M = H;
    if (type === 1 || type === 3) {
      try {
        M = solveComplexMatrixSystem(H, I, 'sigma');
      } catch {
        return new Array<number>(m).fill(Number.POSITIVE_INFINITY);
      }
    }
    return complexSingularValues(type >= 2 ? plusI(M) : M);
  });
  return {
    sv: Array.from({ length: Math.min(m, p) }, (_, i) => columns.map((c) => c[i])),
    w: s.w,
  };
}

function channelCurve(
  sys: FrequencyCurveInput,
  w: ControlVectorInput | undefined,
  options: CurveOptions,
  name: string
): { w: number[]; h: ComplexPoint[] } {
  const s = sampleResponse(sys, w, options.n ?? 500, name);
  const i = options.output ?? 0;
  const j = options.input ?? 0;
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i >= s.outputs ||
    !Number.isInteger(j) ||
    j < 0 ||
    j >= s.inputs
  ) {
    throw new RangeError(`${name}: channel (output ${String(i)}, input ${String(j)}) out of range`);
  }
  return { w: s.w, h: s.H.map((H) => H[i][j]) };
}

/**
 * Nyquist frequency response of one channel (MATLAB `nyquist` with outputs).
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param w - Frequencies in rad/s (default: automatic grid)
 * @param options - `{ output, input, n }`
 * @returns `{ re, im, w }`; `nyquistPlot` in `mathts-plot` draws the curve
 *
 * @example
 * nyquist(tf([1], [1, 1]), [1]); // => { re: [0.5], im: [-0.5], w: [1] }
 */
export function nyquist(
  sys: FrequencyCurveInput,
  w?: ControlVectorInput,
  options: CurveOptions = {}
): NyquistResult {
  const c = channelCurve(sys, w, options, 'nyquist');
  return { re: c.h.map((z) => z.re), im: c.h.map((z) => z.im), w: c.w };
}

/**
 * Nichols frequency response of one channel (MATLAB `nichols` with outputs).
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param w - Frequencies in rad/s (default: automatic grid)
 * @param options - `{ output, input, n }`
 * @returns `{ mag, phase, w }` with the magnitude in decibels and the unwrapped phase in
 *   degrees; `nicholsPlot` in `mathts-plot` draws the curve
 *
 * @example
 * nichols(tf([1], [1, 1]), [1]).phase; // => [-45]
 */
export function nichols(
  sys: FrequencyCurveInput,
  w?: ControlVectorInput,
  options: CurveOptions = {}
): NicholsResult {
  const c = channelCurve(sys, w, options, 'nichols');
  return {
    mag: c.h.map((z) => 20 * Math.log10(cAbs(z))),
    phase: unwrapRadians(c.h.map(cArg)).map((a) => (a * 180) / Math.PI),
    w: c.w,
  };
}

/** Frequencies (rad/s) where a SISO rational response has magnitude `level`, by polynomial root finding. */
export function magnitudeCrossings(
  num: readonly number[],
  den: readonly number[],
  dt: number,
  level: number
): number[] {
  const { numW, denW } = dt === 0 ? { numW: num, denW: den } : bilinearToWPlane(num, den);
  // |p(jv)|^2 as a polynomial in u = v^2, from p(s) p(-s) with s^2 = -u.
  const squared = (p: readonly number[]): number[] => {
    const deg = p.length - 1;
    const prod = ctrlPolyMul(
      p,
      p.map((c, i) => ((deg - i) % 2 === 0 ? c : -c))
    );
    return prod.filter((_, i) => i % 2 === 0).map((c, i) => ((deg - i) % 2 === 0 ? c : -c));
  };
  const roots = positiveSqrtRoots(
    ctrlPolySub(squared(numW), ctrlPolyScale(squared(denW), level * level))
  );
  return dt === 0 ? roots : roots.map((v) => (2 / dt) * Math.atan(v));
}

/**
 * Bandwidth of a SISO system (MATLAB `bandwidth(sys)`).
 *
 * The first frequency where the gain falls below `10^(dbdrop / 20)` times the DC gain.
 * Returns `Infinity` when the gain never falls that far and `NaN` when the DC gain is
 * zero or infinite. The crossing comes from polynomial roots, not from a frequency grid.
 * (`bandwidth(matrix)` in `mathts-matrix` is the matrix bandwidth, hence the name.)
 *
 * @param sys - SISO LTI model
 * @param dbdrop - Gain drop in decibels, negative (default -3)
 * @returns Bandwidth in rad/s
 *
 * @example
 * systemBandwidth(tf([1], [1, 1])); // => 0.9976 (the -3 dB point)
 */
export function systemBandwidth(sys: LtiModelInput, dbdrop = -3): number {
  const model = toLtiModel(sys, 'any', 'systemBandwidth');
  if (model.inputs !== 1 || model.outputs !== 1) {
    throw new RangeError('systemBandwidth: the system must be single-input single-output');
  }
  if (typeof dbdrop !== 'number' || !(dbdrop < 0) || !Number.isFinite(dbdrop)) {
    throw new RangeError(
      `systemBandwidth: dbdrop must be finite and negative, got ${String(dbdrop)}`
    );
  }
  const g = model.toTf();
  const dc = Math.abs(g.dcgain() as number);
  if (!(dc > 0) || !Number.isFinite(dc)) return Number.NaN;
  const level = dc * 10 ** (dbdrop / 20);
  const crossings = magnitudeCrossings(g.num, g.den, g.dt, level);
  const top = g.dt === 0 ? Number.POSITIVE_INFINITY : Math.PI / g.dt;
  for (let i = 0; i < crossings.length; i++) {
    const next = crossings[i + 1] ?? Math.min(top, 2 * crossings[i]);
    const h = evalRationalComplex(g.num, g.den, boundaryPoint((crossings[i] + next) / 2, g.dt));
    if (cAbs(h) < level) return crossings[i];
  }
  return Number.POSITIVE_INFINITY;
}
