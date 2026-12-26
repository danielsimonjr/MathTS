/**
 * Mathcad IIR filter design: the Chebyshev prototype `cheby(n, e)` and the functions that map an
 * analog lowpass prototype to a digital filter, `iirlow`, `iirhigh`, `iirpass` and `iirstop`.
 *
 * A Mathcad filter is a matrix of second-order sections with two columns per section: the
 * numerator, then the denominator. The first row holds the quadratic term. In a prototype the
 * rows are the powers `s^2, s, 1`; in a digital filter they are `z^2, z, 1`, which are the same
 * numbers as `1, z^-1, z^-2`.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { cheb1ap } from './iir-design.js';
import {
  coerceZpk,
  cplxpair,
  designFromAnalogProto,
  polyFromRoots,
  polyRootsAberth,
  trimLeadingZeros,
  zpkToTf,
  type BaFilter,
  type ComplexRootInput,
  type FilterBtype,
  type IirDesignResult,
  type RealVec,
  type ZpkFilter,
} from './filter-transforms.js';

/** Result form: the Mathcad section matrix (default), or a form of the SciPy designers. */
export type MathcadIirOutput = 'matrix' | 'sos' | 'ba' | 'zpk';

/** Options for {@link iirlow}, {@link iirhigh}, {@link iirpass} and {@link iirstop}. */
export interface MathcadIirOptions<O extends MathcadIirOutput = MathcadIirOutput> {
  /** Form of the result (default `'matrix'`). */
  output?: O;
}

/** Options for {@link cheby}. */
export interface MathcadChebyOptions<O extends 'matrix' | 'ba' | 'zpk' = 'matrix' | 'ba' | 'zpk'> {
  /** `'epsilon'` (default) reads the ripple as the factor `e`; `'dB'` reads it in decibels. */
  rippleUnit?: 'epsilon' | 'dB';
  /** Form of the result (default `'matrix'`). */
  output?: O;
}

/** Analog lowpass prototype: a Mathcad section matrix, `{ b, a }`, or `{ z, p, k }`. */
export type MathcadPrototype =
  | readonly (readonly number[])[]
  | { readonly b: RealVec; readonly a: RealVec }
  | {
      readonly z: readonly ComplexRootInput[];
      readonly p: readonly ComplexRootInput[];
      readonly k: number;
    };

/** Result type of the Mathcad designers for an `output` option. */
export type MathcadIirResult<O extends MathcadIirOutput> = O extends 'ba'
  ? BaFilter
  : O extends 'zpk'
    ? ZpkFilter
    : number[][];

/** Zeros, poles and gain of one rational function with descending coefficients. */
function rationalToZpk(fn: string, num: readonly number[], den: readonly number[]): ZpkFilter {
  if (![...num, ...den].every(Number.isFinite)) {
    throw new RangeError(`${fn}: prototype coefficients must be finite`);
  }
  const b = trimLeadingZeros(num);
  const a = trimLeadingZeros(den);
  if (a.length === 0 || a[0] === 0) {
    throw new RangeError(`${fn}: a prototype denominator must not be zero`);
  }
  return { z: polyRootsAberth(b), p: polyRootsAberth(a), k: (b[0] ?? 0) / a[0] };
}

function readPrototype(fn: string, proto: MathcadPrototype): ZpkFilter {
  if (typeof proto !== 'object' || proto === null) {
    throw new TypeError(`${fn}: the prototype must be a section matrix, { b, a } or { z, p, k }`);
  }
  if ('z' in proto) return coerceZpk(fn, proto.z, proto.p, proto.k);
  if ('b' in proto) {
    return rationalToZpk(fn, numberVector(fn, proto.b), numberVector(fn, proto.a));
  }
  if (!Array.isArray(proto) || proto.length !== 3) {
    throw new RangeError(`${fn}: a prototype matrix must have three rows (s^2, s, 1)`);
  }
  const rows = (proto as readonly unknown[]).map((row) => numberVector(fn, row));
  const width = rows[0].length;
  if (width < 2 || width % 2 !== 0 || rows.some((row) => row.length !== width)) {
    throw new RangeError(`${fn}: a prototype matrix must have two columns per section`);
  }
  const out: ZpkFilter = { z: [], p: [], k: 1 };
  for (let c = 0; c < width; c += 2) {
    const section = rationalToZpk(
      fn,
      rows.map((row) => row[c]),
      rows.map((row) => row[c + 1])
    );
    out.z.push(...section.z);
    out.p.push(...section.p);
    out.k *= section.k;
  }
  return out;
}

/** Section rows `[b0, b1, b2, a0, a1, a2]` as the Mathcad matrix with two columns per section. */
function sectionsToMatrix(sos: readonly (readonly number[])[]): number[][] {
  return [0, 1, 2].map((r) => sos.flatMap((row) => [row[r], row[r + 3]]));
}

function checkFrequency(fn: string, name: string, f: unknown): number {
  if (typeof f !== 'number')
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof f})`);
  if (!(f > 0 && f < 0.5)) {
    throw new RangeError(
      `${fn}: ${name} must lie between 0 and 0.5 of the sampling frequency (got ${f})`
    );
  }
  return f;
}

function design<O extends MathcadIirOutput>(
  fn: string,
  proto: MathcadPrototype,
  Wn: number | readonly number[],
  btype: FilterBtype,
  opts: MathcadIirOptions<O> | undefined
): MathcadIirResult<O> {
  const output: MathcadIirOutput = opts?.output ?? 'matrix';
  if (output !== 'matrix' && output !== 'sos' && output !== 'ba' && output !== 'zpk') {
    throw new RangeError(
      `${fn}: output must be 'matrix', 'sos', 'ba' or 'zpk' (got ${String(output)})`
    );
  }
  const zpk = readPrototype(fn, proto);
  if (zpk.p.length === 0) throw new RangeError(`${fn}: the prototype must have a pole`);
  if ([...zpk.z, ...zpk.p].some((root) => root.re === 0 && root.im === 0)) {
    throw new RangeError(`${fn}: a lowpass prototype must not have a zero or pole at s = 0`);
  }
  const result: IirDesignResult = designFromAnalogProto(fn, zpk, Wn, {
    btype,
    analog: false,
    output: output === 'matrix' ? 'sos' : output,
    fs: 1,
  });
  const shaped = output === 'matrix' ? sectionsToMatrix(result as number[][]) : result;
  return shaped as MathcadIirResult<O>;
}

/**
 * Analog lowpass Chebyshev (type I) prototype with cutoff 1 rad/s, the Mathcad function
 * `cheby(n, e)`. {@link cheby1} is the SciPy and MATLAB digital designer.
 *
 * `e` is the ripple factor: the passband gain stays between `1 / sqrt(1 + e^2)` and `1`. Give a
 * value in decibels with `{ rippleUnit: 'dB' }`. The result is a section matrix for
 * {@link iirlow} and its siblings.
 *
 * @param n - Filter order, a positive integer
 * @param ripple - Ripple factor `e > 0`
 * @param opts - `{ rippleUnit?, output? }`
 * @returns `3 x 2m` section matrix, or `{ b, a }` / `{ z, p, k }`
 * @example
 * cheby(2, 1); // columns [0, 0, 0.5] and [1, 0.6436, 0.7071]
 */
export function cheby<O extends 'matrix' | 'ba' | 'zpk' = 'matrix'>(
  n: number,
  ripple: number,
  opts?: MathcadChebyOptions<O>
): MathcadIirResult<O> {
  if (typeof n !== 'number') throw new TypeError(`cheby: n must be a number (got ${typeof n})`);
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`cheby: n must be a positive integer (got ${n})`);
  }
  if (typeof ripple !== 'number') {
    throw new TypeError(`cheby: ripple must be a number (got ${typeof ripple})`);
  }
  if (!Number.isFinite(ripple) || ripple <= 0) {
    throw new RangeError(`cheby: ripple must be positive and finite (got ${ripple})`);
  }
  const unit = opts?.rippleUnit ?? 'epsilon';
  if (unit !== 'epsilon' && unit !== 'dB') {
    throw new RangeError(`cheby: rippleUnit must be 'epsilon' or 'dB' (got ${String(unit)})`);
  }
  const output: 'matrix' | 'ba' | 'zpk' = opts?.output ?? 'matrix';
  const db = unit === 'dB' ? ripple : (10 * Math.log1p(ripple * ripple)) / Math.LN10;
  const zpk = cheb1ap(n, db);
  if (output === 'zpk') return zpk as MathcadIirResult<O>;
  if (output === 'ba') return zpkToTf(zpk.z, zpk.p, zpk.k) as MathcadIirResult<O>;
  if (output !== 'matrix') {
    throw new RangeError(`cheby: output must be 'matrix', 'ba' or 'zpk' (got ${String(output)})`);
  }
  // An all-pole section is constant / (s^2 + a1 s + a0); the first section carries the gain.
  const poles = cplxpair(zpk.p, 1e-10);
  const sections: number[][] = [];
  for (let i = 0; i < poles.length; i += 2) {
    const den = polyFromRoots(poles.slice(i, i + 2));
    while (den.length < 3) den.unshift(0);
    sections.push([0, 0, i === 0 ? zpk.k : 1, ...den]);
  }
  return sectionsToMatrix(sections) as MathcadIirResult<O>;
}

/**
 * Digital lowpass filter from an analog lowpass prototype, the Mathcad function `iirlow(A, f)`.
 *
 * The prototype is scaled to the cutoff and mapped with the bilinear transform; the cutoff is
 * prewarped, so the digital filter has the prototype's gain at 1 rad/s at exactly `f`.
 *
 * @param proto - Analog prototype with cutoff 1 rad/s: a section matrix from {@link cheby},
 *   `{ b, a }`, or `{ z, p, k }` (for example from `buttap`, `besselap`, `cheb2ap`)
 * @param f - Cutoff as a fraction of the sampling frequency, `0 < f < 0.5`
 * @param opts - `{ output? }`
 * @returns `3 x 2m` section matrix, or the form that `output` names
 * @example
 * iirlow(buttap(2), 0.25, { output: 'ba' }).b; // [0.2929, 0.5858, 0.2929]
 */
export function iirlow<O extends MathcadIirOutput = 'matrix'>(
  proto: MathcadPrototype,
  f: number,
  opts?: MathcadIirOptions<O>
): MathcadIirResult<O> {
  return design('iirlow', proto, checkFrequency('iirlow', 'f', f), 'low', opts);
}

/**
 * Digital highpass filter from an analog lowpass prototype, the Mathcad function
 * `iirhigh(A, f)`. See {@link iirlow} for the prototype and output forms.
 *
 * @param proto - Analog lowpass prototype with cutoff 1 rad/s
 * @param f - Cutoff as a fraction of the sampling frequency, `0 < f < 0.5`
 * @param opts - `{ output? }`
 * @returns `3 x 2m` section matrix, or the form that `output` names
 */
export function iirhigh<O extends MathcadIirOutput = 'matrix'>(
  proto: MathcadPrototype,
  f: number,
  opts?: MathcadIirOptions<O>
): MathcadIirResult<O> {
  return design('iirhigh', proto, checkFrequency('iirhigh', 'f', f), 'high', opts);
}

function checkBand(fn: string, flow: unknown, fhigh: unknown): [number, number] {
  const lo = checkFrequency(fn, 'flow', flow);
  const hi = checkFrequency(fn, 'fhigh', fhigh);
  if (!(lo < hi)) throw new RangeError(`${fn}: flow must be less than fhigh (got ${lo}, ${hi})`);
  return [lo, hi];
}

/**
 * Digital bandpass filter from an analog lowpass prototype, the Mathcad function
 * `iirpass(A, flow, fhigh)`. The order is twice that of the prototype. See {@link iirlow} for the
 * prototype and output forms.
 *
 * @param proto - Analog lowpass prototype with cutoff 1 rad/s
 * @param flow - Lower cutoff as a fraction of the sampling frequency
 * @param fhigh - Upper cutoff as a fraction of the sampling frequency, `flow < fhigh < 0.5`
 * @param opts - `{ output? }`
 * @returns Section matrix, or the form that `output` names
 */
export function iirpass<O extends MathcadIirOutput = 'matrix'>(
  proto: MathcadPrototype,
  flow: number,
  fhigh: number,
  opts?: MathcadIirOptions<O>
): MathcadIirResult<O> {
  return design('iirpass', proto, checkBand('iirpass', flow, fhigh), 'bandpass', opts);
}

/**
 * Digital bandstop filter from an analog lowpass prototype, the Mathcad function
 * `iirstop(A, flow, fhigh)`. The order is twice that of the prototype. See {@link iirlow} for the
 * prototype and output forms.
 *
 * @param proto - Analog lowpass prototype with cutoff 1 rad/s
 * @param flow - Lower cutoff as a fraction of the sampling frequency
 * @param fhigh - Upper cutoff as a fraction of the sampling frequency, `flow < fhigh < 0.5`
 * @param opts - `{ output? }`
 * @returns Section matrix, or the form that `output` names
 */
export function iirstop<O extends MathcadIirOutput = 'matrix'>(
  proto: MathcadPrototype,
  flow: number,
  fhigh: number,
  opts?: MathcadIirOptions<O>
): MathcadIirResult<O> {
  return design('iirstop', proto, checkBand('iirstop', flow, fhigh), 'bandstop', opts);
}
