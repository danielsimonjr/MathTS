import { unaryVectorTransform } from '../../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Group Delay
// =============================================================================

/**
 * Compute the group delay of a digital filter defined by numerator and
 * denominator polynomial coefficients.
 *
 * Group delay is the negative derivative of the phase response with
 * respect to angular frequency.
 *
 * @param b - Numerator coefficients (FIR for IIR: b/a)
 * @param a - Denominator coefficients (use [1] for FIR)
 * @param w - Optional array of angular frequencies; defaults to 512 points in [0, pi]
 * @returns Object with { w: number[], delay: number[] }
 */
export const groupDelay = /* @__PURE__ */ mathTyped('groupDelay', {
  'any, any': groupDelayValue,
  'any, any, any': groupDelayValue,
}) as typeof groupDelayValue;

function groupDelayValue(
  numerator: ScientificVector,
  denominator: ScientificVector,
  frequencies?: ScientificVector
): { w: number[]; delay: number[] } {
  const b = vectorCoordinates('groupDelay', numerator);
  const a = vectorCoordinates('groupDelay', denominator);
  const w = frequencies === undefined ? undefined : vectorCoordinates('groupDelay', frequencies);
  const nFreqs: i32 = w ? w.length : 512;
  const freqs: number[] = w
    ? w
    : Array.from({ length: nFreqs }, (_, i) => (i * Math.PI) / (nFreqs - 1));

  const delay: number[] = new Array(nFreqs);

  for (let fi: i32 = 0; fi < nFreqs; fi++) {
    const omega: f64 = freqs[fi];

    // Evaluate B(e^jw) and its derivative
    let bRe: f64 = 0,
      bIm: f64 = 0,
      dbRe: f64 = 0,
      dbIm: f64 = 0;
    for (let k: i32 = 0; k < b.length; k++) {
      const c: f64 = Math.cos(k * omega);
      const s: f64 = Math.sin(k * omega);
      bRe += b[k] * c;
      bIm -= b[k] * s;
      dbRe -= k * b[k] * s;
      dbIm -= k * b[k] * c;
    }

    // Evaluate A(e^jw) and its derivative
    let aRe: f64 = 0,
      aIm: f64 = 0,
      daRe: f64 = 0,
      daIm: f64 = 0;
    for (let k: i32 = 0; k < a.length; k++) {
      const c: f64 = Math.cos(k * omega);
      const s: f64 = Math.sin(k * omega);
      aRe += a[k] * c;
      aIm -= a[k] * s;
      daRe -= k * a[k] * s;
      daIm -= k * a[k] * c;
    }

    // H = B/A, group delay = -d(angle(H))/dw
    // Using: gd = Re{ (B'*A - B*A') / (B*A) } where ' = d/dw (complex)
    // Simplification: gd = Re{B'/B} - Re{A'/A}
    const bMagSq: f64 = bRe * bRe + bIm * bIm;
    const aMagSq: f64 = aRe * aRe + aIm * aIm;

    if (bMagSq < 1e-30 || aMagSq < 1e-30) {
      delay[fi] = 0;
    } else {
      // gd = -Im{H'/H} = Im{A'/A} - Im{B'/B}
      // Im{X'/X} = (X'_im * X_re - X'_re * X_im) / |X|^2
      const imBB: f64 = (dbIm * bRe - dbRe * bIm) / bMagSq;
      const imAA: f64 = (daIm * aRe - daRe * aIm) / aMagSq;
      delay[fi] = imAA - imBB;
    }
  }

  return { w: freqs, delay };
}

// =============================================================================
// Unwrap Phase
// =============================================================================

/**
 * Floating-point remainder with the sign of the divisor, as `numpy.mod` (`npy_divmod`) for
 * floats. A zero result is +0 for a positive divisor. A NaN or an infinite dividend gives NaN.
 * `((a % b) + b) % b` is not the same: its addition rounds.
 */
function floatMod(a: f64, b: f64): f64 {
  let r: f64 = a % b;
  if (r !== 0) {
    if (r < 0 !== b < 0) r += b;
  } else {
    // A zero remainder takes the sign of the divisor (`copysign(0, b)` in `npy_divmod`).
    r = b < 0 ? -0 : 0;
  }
  return r;
}

/**
 * Unwrap phase angles by adding multiples of 2*pi, so no step between neighbours exceeds pi.
 *
 * This is `numpy.unwrap` with period 2*pi and `discont = pi`: each correction comes from the
 * raw difference of two neighbours, and the corrections add up in one pass, so the cost is
 * O(n) at any phase value. A step of exactly -pi becomes +pi when the raw step was positive.
 * Values equal `numpy.unwrap` to the last bit. A step that is NaN, infinite or overflows has
 * no wrapped value: that entry and every later entry are NaN, as in NumPy.
 *
 * @param phase - Vector of phase values in radians
 * @returns Unwrapped values with the input matrix shape and storage for matrix vectors
 * @throws TypeError for a nested Array; a matrix must be a vector
 */
export const unwrapPhase = /* @__PURE__ */ unaryVectorTransform('unwrapPhase', unwrapPhaseArray);

function unwrapPhaseArray(phase: number[] | Float64Array): number[] {
  // A nested array is not a phase signal: its rows would be read as strings and NaN.
  if (Array.isArray(phase) && Array.isArray(phase[0])) {
    throw new TypeError('unwrapPhase: phase must be a 1-D array or a typed array');
  }
  // An array is read in place: a Float64Array copy of it costs more than the loop. Any other
  // value goes through toSamples, which converts a typed array and rejects the rest by name.
  const samples: ArrayLike<number> = Array.isArray(phase)
    ? phase
    : toSamples('unwrapPhase', phase, 'phase');
  const n: i32 = samples.length;
  if (n === 0) return [];
  const period: f64 = 2 * Math.PI;
  const result: number[] = new Array<number>(n);
  let previous: f64 = samples[0];
  result[0] = previous;
  let cumulative: f64 = 0;
  for (let i: i32 = 1; i < n; i++) {
    const current: f64 = samples[i];
    const diff: f64 = current - previous;
    previous = current;
    // A step below pi keeps its value: its correction is exactly zero, so the remainder (a slow
    // fmod) runs only for a step of pi or more, or a NaN step, whose correction is NaN.
    if (!(Math.abs(diff) < Math.PI)) {
      let wrapped: f64 = floatMod(diff + Math.PI, period) - Math.PI;
      if (wrapped === -Math.PI && diff > 0) wrapped = Math.PI;
      cumulative += wrapped - diff;
    }
    result[i] = current + cumulative;
  }
  return result;
}
