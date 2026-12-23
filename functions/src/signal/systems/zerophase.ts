/**
 * Zero-phase response of a digital filter (`zerophase`), matching MATLAB
 * `[Hr, w, phi] = zerophase(...)`.
 *
 * @packageDocumentation
 */
import type { Complex } from '@danielsimonjr/mathts-core';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { DigitalFilter } from '../filters/filter-objects.js';
import { polyRootsAberth, type RealVec } from '../filters/filter-transforms.js';
import { isCtfInput, readCtf, sos2ctf, type CtfInput, type CtfSections } from './ctf.js';
import {
  evalDigitalPoly,
  readVec,
  resolveDigitalFreqGrid,
  type DigitalResponseOptions,
} from './system-analysis.js';

/** Result of {@link zerophase}. */
export interface ZerophaseResult {
  /** Zero-phase response: real, and negative where the filter reverses the sign. */
  h: number[];
  /** Frequencies (rad/sample, or Hz when `fs` is given). */
  w: number[];
  /** Continuous phase in radians, `H = h * exp(i * phi)`. */
  phi: number[];
}

/** Roots this near to the unit circle are zeros on the circle: there the amplitude changes sign. */
const CIRCLE_TOL = 1e-7;

/** One polynomial in `z^-1` as `amplitude(w) * exp(i * phase(w))` with a continuous phase. */
interface Factor {
  /** Number of quarter turns in the phase at `w = 0+`. */
  quarterTurns: number;
  /** Value and phase without the quarter turns. */
  at(w: number): { amplitude: number; phase: number };
}

function symmetry(c: readonly number[]): 1 | -1 | 0 {
  let even = true;
  let odd = true;
  for (let i = 0; i < c.length; i++) {
    const mirror = c[c.length - 1 - i];
    if (c[i] !== mirror) even = false;
    if (c[i] !== -mirror) odd = false;
  }
  return even ? 1 : odd ? -1 : 0;
}

/** Closed form for linear phase: `exp(-i w N / 2)` times a real sum of cosines or `i` times sines. */
function linearPhaseFactor(c: readonly number[], delay: number, sign: 1 | -1): Factor {
  const half = (c.length - 1) / 2;
  return {
    quarterTurns: sign === 1 ? 0 : 1,
    at(w) {
      let amplitude = 0;
      for (let i = 0; i < c.length; i++) {
        const angle = w * (half - i);
        amplitude += c[i] * (sign === 1 ? Math.cos(angle) : Math.sin(angle));
      }
      return { amplitude, phase: -w * (half + delay) };
    },
  };
}

/** Phase and sign from the roots, magnitude and exact phase from the polynomial itself. */
function rootFactor(c: readonly number[], delay: number): Factor {
  const roots = polyRootsAberth(c);
  const onCircle: number[] = [];
  const inside: Complex[] = [];
  const outside: Complex[] = [];
  let sign = c[0] < 0 ? -1 : 1;
  let quarterTurns = 0;
  for (const r of roots) {
    const radius = Math.hypot(r.re, r.im);
    if (Math.abs(radius - 1) <= CIRCLE_TOL) {
      if (Math.abs(r.im) <= CIRCLE_TOL && r.re > 0) quarterTurns++;
      else if (r.im > CIRCLE_TOL) onCircle.push(r.re / radius);
      // A zero at -1 gives 2 cos(w/2) >= 0, and the conjugate of a counted zero adds nothing.
    } else if (radius < 1) {
      inside.push(r);
    } else {
      outside.push(r);
      if (r.im === 0 && r.re > 0) sign = -sign;
    }
  }
  const nCircle = roots.length - inside.length - outside.length;
  return {
    quarterTurns,
    at(w) {
      const cw = Math.cos(w);
      const sw = Math.sin(w);
      let s = sign;
      for (const cosTheta of onCircle) if (cw < cosTheta) s = -s;
      // A zero at z = 1 is 2 i sin(w/2) exp(-i w/2); sin(w/2) is negative for w in (2 pi, 4 pi).
      if (quarterTurns % 2 === 1 && Math.sin(w / 2) < 0) s = -s;
      let phase = -w * (delay + nCircle / 2 + outside.length);
      for (const r of inside) {
        // arg(1 - r exp(-i w)), in (-pi/2, pi/2) because |r| < 1
        phase += Math.atan2(r.re * sw - r.im * cw, 1 - (r.re * cw + r.im * sw));
      }
      for (const r of outside) {
        // 1 - r exp(-i w) = -r exp(-i w) (1 - exp(i w) / r); the args of -r cancel in pairs
        const d = r.re * r.re + r.im * r.im;
        const re = (cw * r.re + sw * r.im) / d;
        const im = (sw * r.re - cw * r.im) / d;
        phase += Math.atan2(-im, 1 - re);
      }
      const { re, im } = evalDigitalPoly(c, w);
      const magnitude = Math.hypot(re, im);
      if (magnitude > 0) {
        // The direct value gives the phase to full precision; the roots give the branch.
        const base = phase + (quarterTurns * Math.PI) / 2 + (s < 0 ? Math.PI : 0);
        const exact = Math.atan2(im, re) - w * delay;
        phase += exact - base - 2 * Math.PI * Math.round((exact - base) / (2 * Math.PI));
      }
      return { amplitude: s * magnitude, phase };
    },
  };
}

function makeFactor(coeffs: readonly number[]): Factor {
  let lo = 0;
  let hi = coeffs.length;
  while (lo < hi && coeffs[lo] === 0) lo++;
  while (hi > lo && coeffs[hi - 1] === 0) hi--;
  if (lo === hi) {
    return { quarterTurns: 0, at: () => ({ amplitude: 0, phase: 0 }) };
  }
  const c = coeffs.slice(lo, hi);
  const sym = symmetry(c);
  return sym === 0 ? rootFactor(c, lo) : linearPhaseFactor(c, lo, sym);
}

/** Fold quarter turns to 0, +1 or -1 and the sign that the fold costs. */
function foldQuarterTurns(turns: number): { turns: number; sign: number } {
  const rest = Math.abs(turns) % 2 === 0 ? 0 : Math.sign(turns);
  return { turns: rest, sign: ((turns - rest) / 2) % 2 === 0 ? 1 : -1 };
}

function readSystem(
  first: RealVec | VectorMatrix | DigitalFilter | CtfInput | readonly (readonly number[])[],
  a: RealVec | VectorMatrix | undefined
): CtfSections {
  if (first instanceof DigitalFilter) {
    return first.sos !== undefined ? sos2ctf(first.sos) : { B: [first.b], A: [first.a] };
  }
  if (isCtfInput(first)) return readCtf('zerophase', first);
  if (a === undefined && Array.isArray(first) && Array.isArray(first[0])) {
    return sos2ctf(nativeMatrixRows(first as NativeMatrixInput<readonly (readonly number[])[]>));
  }
  const b = readVec('zerophase', first as RealVec | VectorMatrix);
  const den = a === undefined ? [1] : readVec('zerophase', a);
  if (b.length === 0) throw new RangeError('zerophase: numerator b must be non-empty');
  return readCtf('zerophase', { B: [b], A: [den] });
}

/**
 * Zero-phase response of a digital filter, matching MATLAB
 * `[Hr, w, phi] = zerophase(b, a, n)`.
 *
 * The frequency response is written as `H(e^{jw}) = h(w) exp(j phi(w))` with a real `h` and a
 * continuous `phi`. `h` can be negative: it changes sign at each odd-order zero on the unit
 * circle, where the usual magnitude has a corner and the usual phase has a jump of pi. For a
 * linear-phase FIR filter of order `N`, `phi = -w N / 2` (types 1 and 2) or `pi/2 - w N / 2`
 * (types 3 and 4).
 *
 * `phi(0)` is `0`, or `±pi/2` when the filter has an odd net number of zeros at `z = 1`. This
 * package takes the phase from the factored transfer function, so it does not depend on the
 * frequency grid.
 *
 * @param first - Numerator `b`, a {@link DigitalFilter}, a `{ B, A, g }` cascade, or an `L x 6`
 *   second-order-section matrix
 * @param a - Denominator (default `[1]`); omit it for the other forms
 * @param worN - Number of points (default `512`), or the frequencies
 * @param opts - `{ whole?, fs?, includeNyquist? }`
 * @returns `{ h, w, phi }`
 * @example
 * zerophase([1, 2, 1], [1], [0, Math.PI / 2, Math.PI]).h; // [4, 2, 0]
 */
export function zerophase(
  first: RealVec | VectorMatrix | DigitalFilter | CtfInput | readonly (readonly number[])[],
  a?: RealVec | VectorMatrix,
  worN?: number | RealVec,
  opts?: DigitalResponseOptions
): ZerophaseResult {
  const sys = readSystem(first, a);
  const fs = opts?.fs ?? (first instanceof DigitalFilter ? first.sampleRate : undefined);
  const { omega, wOut } = resolveDigitalFreqGrid('zerophase', worN, { ...opts, fs });
  const num = sys.B.map(makeFactor);
  const den = sys.A.map(makeFactor);
  const count = (list: readonly Factor[]): number =>
    list.reduce((sum, f) => sum + f.quarterTurns, 0);
  const { turns, sign } = foldQuarterTurns(count(num) - count(den));
  const h: number[] = [];
  const phi: number[] = [];
  for (const w of omega) {
    let amplitude = sign;
    let phase = (turns * Math.PI) / 2;
    for (const f of num) {
      const v = f.at(w);
      amplitude *= v.amplitude;
      phase += v.phase;
    }
    for (const f of den) {
      const v = f.at(w);
      amplitude /= v.amplitude;
      phase -= v.phase;
    }
    h.push(amplitude);
    phi.push(phase);
  }
  return { h, w: wOut, phi };
}
