/**
 * Frequency responses of zero-pole-gain systems (`freqsZpk`, `freqzZpk`), the automatic
 * analog frequency grid (`findfreqs`) and the SciPy second-order-section to ZPK conversion
 * (`sos2zpk`), matching `scipy.signal`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  cDiv,
  cMul,
  cScale,
  cSub,
  coerceZpk,
  polyRootsAberth,
  type ComplexRootInput,
  type RealVec,
  type ZpkFilter,
} from '../filters/filter-transforms.js';
import {
  logFrequencyGrid,
  readVec,
  resolveDigitalFreqGrid,
  type DigitalResponseOptions,
  type SystemFreqResponse,
} from './system-analysis.js';

/** Input form of {@link findfreqs}: transfer function (`'ba'`) or zeros and poles (`'zp'`). */
export type FindfreqsKind = 'ba' | 'zp';

function checkGridSize(fn: string, n: unknown): number {
  if (typeof n !== 'number') {
    throw new TypeError(`${fn}: the number of points must be a number (got ${typeof n})`);
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: the number of points must be a non-negative integer (got ${n})`);
  }
  assertAllocSize(fn, [n]);
  return n;
}

/**
 * Choose a logarithmic grid of `N` angular frequencies that shows the response of an analog
 * filter, matching `scipy.signal.findfreqs(num, den, N, kind='ba')`.
 *
 * The grid spans from a decade below the slowest pole or zero to a decade above the fastest.
 *
 * @param num - Numerator (highest power first), or the zeros when `kind` is `'zp'`
 * @param den - Denominator (highest power first), or the poles when `kind` is `'zp'`
 * @param N - Number of frequencies
 * @param kind - `'ba'` (default) or `'zp'`
 * @returns `N` angular frequencies in rad/s, logarithmically spaced
 * @example
 * findfreqs([1, 0], [1, 8, 25], 9); // 0.01, 0.0316..., 0.1, ..., 100
 */
export function findfreqs(num: RealVec, den: RealVec, N: number, kind?: 'ba'): number[];
export function findfreqs(
  zeros: readonly ComplexRootInput[],
  poles: readonly ComplexRootInput[],
  N: number,
  kind: 'zp'
): number[];
export function findfreqs(
  num: RealVec | readonly ComplexRootInput[],
  den: RealVec | readonly ComplexRootInput[],
  N: number,
  kind: FindfreqsKind = 'ba'
): number[] {
  const n = checkGridSize('findfreqs', N);
  let zeros: Complex[];
  let poles: Complex[];
  if (kind === 'ba') {
    const b = numberVector('findfreqs', num);
    const a = numberVector('findfreqs', den);
    if (![...b, ...a].every(Number.isFinite)) {
      throw new RangeError('findfreqs: coefficients must be finite');
    }
    if (a.every((v) => v === 0)) {
      throw new RangeError('findfreqs: the denominator must have a nonzero coefficient');
    }
    zeros = polyRootsAberth(b);
    poles = polyRootsAberth(a);
  } else if (kind === 'zp') {
    ({ z: zeros, p: poles } = coerceZpk(
      'findfreqs',
      num as readonly ComplexRootInput[],
      den as readonly ComplexRootInput[],
      1
    ));
  } else {
    throw new RangeError(`findfreqs: kind must be 'ba' or 'zp' (got ${String(kind)})`);
  }
  return n === 0 ? [] : logFrequencyGrid(zeros, poles, n);
}

/** `prod(x - r)` over the roots. */
function fromRoots(x: Complex, roots: readonly Complex[]): Complex {
  let acc = new Complex(1, 0);
  for (const r of roots) acc = cMul(acc, cSub(x, r));
  return acc;
}

/**
 * Frequency response of an analog filter in zero-pole-gain form,
 * `H(jw) = k prod(jw - z) / prod(jw - p)`, matching `scipy.signal.freqs_zpk(z, p, k, worN=200)`.
 *
 * @param z - Zeros (numbers, `Complex`, or `{ re, im }`)
 * @param p - Poles
 * @param k - Gain
 * @param worN - Number of points on the {@link findfreqs} grid (default `200`), or the angular
 *   frequencies in rad/s
 * @returns `{ w, h }`
 * @example
 * freqsZpk([], [-1], 1, [0, 1]).h; // [1, 0.5 - 0.5i]
 */
export function freqsZpk(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  worN: number | RealVec | VectorMatrix = 200
): SystemFreqResponse {
  const sys = coerceZpk('freqsZpk', z, p, k);
  let w: number[];
  if (typeof worN === 'number') {
    const n = checkGridSize('freqsZpk', worN);
    w = n === 0 ? [] : logFrequencyGrid(sys.z, sys.p, n);
  } else {
    w = readVec('freqsZpk', worN);
  }
  const h = w.map((omega) => {
    const s = new Complex(0, omega);
    return cDiv(cScale(fromRoots(s, sys.z), sys.k), fromRoots(s, sys.p));
  });
  return { w, h };
}

/**
 * Frequency response of a digital filter in zero-pole-gain form,
 * `H(e^{jw}) = k prod(e^{jw} - z) / prod(e^{jw} - p)`, matching
 * `scipy.signal.freqz_zpk(z, p, k, worN=512, whole=False, fs=2*pi)`.
 *
 * @param z - Zeros (numbers, `Complex`, or `{ re, im }`)
 * @param p - Poles
 * @param k - Gain
 * @param worN - Number of points (default `512`), or the frequencies in the units of `fs`
 * @param optsOrWhole - `{ whole?, fs?, includeNyquist? }`, or the `whole` flag
 * @param fs - Sampling frequency when the fifth argument is the `whole` flag
 * @returns `{ w, h }`
 */
export function freqzZpk(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  worN?: number | RealVec,
  optsOrWhole?: DigitalResponseOptions | boolean | 'whole' | 'half',
  fs?: number
): SystemFreqResponse {
  const sys = coerceZpk('freqzZpk', z, p, k);
  const opts: DigitalResponseOptions =
    typeof optsOrWhole === 'object' && optsOrWhole !== null
      ? optsOrWhole
      : { whole: optsOrWhole, fs };
  const { omega, wOut } = resolveDigitalFreqGrid('freqzZpk', worN, opts);
  const h = omega.map((w) => {
    const e = new Complex(Math.cos(w), Math.sin(w));
    return cDiv(cScale(fromRoots(e, sys.z), sys.k), fromRoots(e, sys.p));
  });
  return { w: wOut, h };
}

/**
 * Zeros, poles and gain of a cascade of second-order sections, matching
 * `scipy.signal.sos2zpk(sos)`.
 *
 * The result always has two zeros and two poles per section, so a first-order section adds a
 * zero and a pole at the origin. MATLAB `sos2zp` is {@link sos2zp}.
 *
 * @param sosInput - `nSections x 6` rows `[b0, b1, b2, a0, a1, a2]`
 * @returns `{ z, p, k }`
 * @example
 * sos2zpk([[1, -0.5, 0, 1, 0.25, 0]]); // z: 0.5, 0; p: -0.25, 0; k: 1
 */
export function sos2zpk(sosInput: NativeMatrixInput<readonly (readonly number[])[]>): ZpkFilter {
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  const z: Complex[] = [];
  const p: Complex[] = [];
  let k = 1;
  for (const section of sos) {
    if (section.length !== 6) {
      throw new RangeError('sos2zpk: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    for (const v of section) {
      if (typeof v !== 'number') {
        throw new TypeError(`sos2zpk: coefficients must be numbers (got ${typeof v})`);
      }
      if (!Number.isFinite(v)) throw new RangeError('sos2zpk: coefficients must be finite');
    }
    const b = section.slice(0, 3);
    const a = section.slice(3);
    if (a.every((v) => v === 0)) {
      throw new RangeError('sos2zpk: a section denominator must have a nonzero coefficient');
    }
    const lead = (c: readonly number[]): number => c.find((v) => v !== 0) ?? 0;
    const pad = (roots: Complex[]): Complex[] => {
      while (roots.length < 2) roots.push(new Complex(0, 0));
      return roots;
    };
    z.push(...pad(polyRootsAberth(b)));
    p.push(...pad(polyRootsAberth(a)));
    k *= lead(b) / lead(a);
  }
  return { z, p, k };
}
