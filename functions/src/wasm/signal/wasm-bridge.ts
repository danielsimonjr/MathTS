/**
 * WASM dispatch bridge for spectral signal kernels — Slice 5.6.
 *
 * Kernels covered:
 *   - `apply_window_f64`       — in-place window multiplication
 *   - `welch_psd_f64`          — Welch's overlapped-segment-averaging PSD
 *   - `bartlett_psd_f64`       — Bartlett's non-overlapped segment-averaging PSD
 *   - `goertzel_f64`           — Goertzel single-bin DFT (returns |X[k]|²)
 *   - `chirp_z_transform_f64`  — Bluestein chirp-Z transform
 *
 * Dispatch (for arrays ≥ WASM_SIGNAL_THRESHOLD = 4096 samples):
 *   1. AS managed kernel (the binary the functions package bundles).
 *   2. Fall back to pure-JS implementation.
 *
 * The legacy native-pointer path was removed from this bridge in the
 * migration Phase 5 functions cutover.
 *
 * Window-type encoding:
 *   0 = Hann, 1 = Hamming, 2 = Blackman, 3 = Rectangular (no-op)
 *
 * Any thrown error is swallowed and the JS fallback runs — the WASM tier
 * is an optimisation, not a correctness requirement.
 */

import { segmentOffset } from '../../signal/spectral/spectral-segments.js';
import { getWasm, isAsWasm, withAsF64, asReadReturnedF64 } from '../bridges/common.js';
import { wasmPolicyAllows } from '../policy.js';
import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';

// ---------------------------------------------------------------------------
// Threshold
// ---------------------------------------------------------------------------

/** Minimum sample count for WASM acceleration. */
export const WASM_SIGNAL_THRESHOLD = 4096;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Map string window name → integer type code (0 Hann, 1 Hamming, 2 Blackman, 3 rectangular).
 * An unknown name is rectangular. Every caller that needs the Hann aliases asks this function,
 * so the alias list lives in one place.
 */
export function windowTypeCode(name: string): number {
  switch (name) {
    case 'hann':
    case 'hanning':
      return 0;
    case 'hamming':
      return 1;
    case 'blackman':
      return 2;
    case 'rectangular':
    case 'rect':
    default:
      return 3;
  }
}

// ---------------------------------------------------------------------------
// Pure-JS fallback implementations
// ---------------------------------------------------------------------------

/** JS fallback: apply a window to `samples` in-place. */
export function applyWindowJS(samples: Float64Array, windowType: number): void {
  const n = samples.length;
  if (n === 0) return;
  const N1 = n - 1;
  switch (windowType) {
    case 0: // Hann
      for (let i = 0; i < n; i++) {
        samples[i] *= 0.5 * (1 - Math.cos((2 * Math.PI * i) / N1));
      }
      break;
    case 1: // Hamming
      for (let i = 0; i < n; i++) {
        samples[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / N1);
      }
      break;
    case 2: // Blackman
      for (let i = 0; i < n; i++) {
        samples[i] *=
          0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N1) + 0.08 * Math.cos((4 * Math.PI * i) / N1);
      }
      break;
    // Rectangular (3 or default): no-op
  }
}

/** JS fallback: Goertzel algorithm, returns |X[k]|² at `targetFreq`. */
export function goertzelJS(samples: Float64Array, targetFreq: number, sampleRate: number): number {
  const n = samples.length;
  if (n === 0 || sampleRate <= 0) return NaN;
  const k = (targetFreq * n) / sampleRate;
  const omega = (2 * Math.PI * k) / n;
  const coeff = 2 * Math.cos(omega);
  let sPrev2 = 0;
  let sPrev1 = 0;
  for (let i = 0; i < n; i++) {
    const s = samples[i] + coeff * sPrev1 - sPrev2;
    sPrev2 = sPrev1;
    sPrev1 = s;
  }
  return sPrev2 * sPrev2 + sPrev1 * sPrev1 - coeff * sPrev1 * sPrev2;
}

/** Radix-2 FFT on interleaved complex array (re0,im0,...). n must be power of 2. */
function _fftInterleavedJS(data: Float64Array, n: number, inverse: boolean): void {
  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = data[i * 2];
      data[i * 2] = data[j * 2];
      data[j * 2] = tmp;
      tmp = data[i * 2 + 1];
      data[i * 2 + 1] = data[j * 2 + 1];
      data[j * 2 + 1] = tmp;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size *= 2) {
    const halfSize = size / 2;
    const angle = (sign * 2 * Math.PI) / size;
    const wRe = Math.cos(angle);
    const wIm = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let tRe = 1;
      let tIm = 0;
      for (let k = 0; k < halfSize; k++) {
        const eIdx = (start + k) * 2;
        const oIdx = (start + k + halfSize) * 2;
        const eRe = data[eIdx];
        const eIm = data[eIdx + 1];
        const oRe = data[oIdx];
        const oIm = data[oIdx + 1];
        const uRe = oRe * tRe - oIm * tIm;
        const uIm = oRe * tIm + oIm * tRe;
        data[eIdx] = eRe + uRe;
        data[eIdx + 1] = eIm + uIm;
        data[oIdx] = eRe - uRe;
        data[oIdx + 1] = eIm - uIm;
        const nextTRe = tRe * wRe - tIm * wIm;
        const nextTIm = tRe * wIm + tIm * wRe;
        tRe = nextTRe;
        tIm = nextTIm;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n * 2; i++) data[i] /= n;
  }
}

const MAX_POW2_I32 = 0x40000000;

function _nextPow2(n: number): number {
  if (!Number.isInteger(n) || n <= 0 || n > MAX_POW2_I32) {
    throw new RangeError(
      `signal: FFT size ${n} is outside the supported range [1, ${MAX_POW2_I32}]`
    );
  }
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/**
 * The AS kernels `welch_psd_f64` and `bartlett_psd_f64` zero-pad every frame to the next power of
 * two, so a frame of any other length would get bins at k / nextPow2(frame), not at k / frame.
 * Only a power-of-two frame goes to the binary; any other frame takes the JS path (exact length).
 */
function _isPow2(n: number): boolean {
  return n > 0 && n <= MAX_POW2_I32 && Number.isInteger(n) && (n & (n - 1)) === 0;
}

/** JS fallback: Welch's PSD. */
export function welchPSDJS(
  samples: Float64Array,
  frameLength: number,
  overlap: number,
  windowType: number,
  options?: { coefficients: number[]; detrend: 'constant' | false }
): Float64Array {
  const n = samples.length;
  if (
    !Number.isInteger(frameLength) ||
    !Number.isInteger(overlap) ||
    n < frameLength ||
    frameLength < 2 ||
    overlap < 0 ||
    overlap >= frameLength
  ) {
    return new Float64Array(0);
  }

  const psdLen = Math.floor(frameLength / 2) + 1;
  const psd = new Float64Array(psdLen);
  const hop = frameLength - overlap;
  const fftLen = _nextPow2(frameLength);

  // Window coefficients
  const win = options?.coefficients ?? new Float64Array(frameLength).fill(1);
  if (win instanceof Float64Array) applyWindowJS(win, windowType);
  let winPower = 0;
  for (let i = 0; i < frameLength; i++) winPower += win[i] * win[i];
  if (!(winPower > 0) && options !== undefined) {
    throw new RangeError('welchPSD: window must have nonzero power');
  }
  winPower /= frameLength;

  // A power-of-two frame uses the radix-2 FFT. Any other frame needs the DFT of exactly
  // frameLength points (Bluestein, `fftExactFloat64`): zero-padding to fftLen would put bin k
  // at k / fftLen, not k / frameLength.
  const exact = fftLen !== frameLength;
  const frameRe = new Float64Array(exact ? frameLength : 0);
  const frameIm = new Float64Array(exact ? frameLength : 0);

  let numFrames = 0;
  let start = 0;
  const fftData = new Float64Array(fftLen * 2);

  while (start + frameLength <= n) {
    const offset = segmentOffset(samples, start, frameLength, options?.detrend ?? false);
    if (exact) {
      for (let i = 0; i < frameLength; i++) frameRe[i] = (samples[start + i] - offset) * win[i];
      const spectrum = fftExactFloat64(frameRe, frameIm, false);
      for (let k = 0; k < psdLen; k++) {
        const re = spectrum.real[k];
        const im = spectrum.imag[k];
        psd[k] += re * re + im * im;
      }
    } else {
      fftData.fill(0);
      for (let i = 0; i < frameLength; i++) {
        fftData[i * 2] = (samples[start + i] - offset) * win[i];
      }
      _fftInterleavedJS(fftData, fftLen, false);
      for (let k = 0; k < psdLen; k++) {
        const re = fftData[k * 2];
        const im = fftData[k * 2 + 1];
        psd[k] += re * re + im * im;
      }
    }
    numFrames++;
    start += hop;
  }

  if (numFrames === 0) return new Float64Array(0);

  const norm = numFrames * frameLength * winPower;
  for (let k = 0; k < psdLen; k++) psd[k] /= norm;
  // Double the one-sided bins. DC is never doubled. The last bin is the Nyquist bin, and so is
  // left single, only for an even frame; for an odd frame it lies below Nyquist and is doubled.
  const doubleEnd = frameLength % 2 === 0 ? psdLen - 1 : psdLen;
  for (let k = 1; k < doubleEnd; k++) psd[k] *= 2;
  return psd;
}

/** JS fallback: Bartlett's PSD (Welch with rectangular window, overlap=0). */
export function bartlettPSDJS(samples: Float64Array, frameLength: number): Float64Array {
  return welchPSDJS(samples, frameLength, 0, 3);
}

/** JS fallback: Chirp-Z Transform (Bluestein). */
export function chirpZTransformJS(
  samples: Float64Array,
  m: number,
  phiStartRe: number,
  phiStartIm: number,
  phiStepRe: number,
  phiStepIm: number
): { re: Float64Array; im: Float64Array } {
  const n = samples.length;
  if (!Number.isInteger(m) || m < 0) {
    throw new RangeError(
      `chirpZTransform: output length m must be a non-negative integer (got ${m})`
    );
  }
  if (n === 0 || m === 0) {
    return { re: new Float64Array(0), im: new Float64Array(0) };
  }

  const lMin = n + m - 1;
  const l = _nextPow2(lMin);
  const argW = Math.atan2(phiStepIm, phiStepRe);

  // Build yn
  const yn = new Float64Array(l * 2);
  const aNormSq = phiStartRe * phiStartRe + phiStartIm * phiStartIm;
  const aInvRe = aNormSq > 1e-300 ? phiStartRe / aNormSq : 0;
  const aInvIm = aNormSq > 1e-300 ? -phiStartIm / aNormSq : 0;
  let aPowRe = 1;
  let aPowIm = 0;

  for (let i = 0; i < n; i++) {
    const phase = argW * i * i * 0.5;
    const wHalfRe = Math.cos(phase);
    const wHalfIm = Math.sin(phase);
    const tmpRe = aPowRe * wHalfRe - aPowIm * wHalfIm;
    const tmpIm = aPowRe * wHalfIm + aPowIm * wHalfRe;
    yn[i * 2] = samples[i] * tmpRe;
    yn[i * 2 + 1] = samples[i] * tmpIm;
    const newARe = aPowRe * aInvRe - aPowIm * aInvIm;
    const newAIm = aPowRe * aInvIm + aPowIm * aInvRe;
    aPowRe = newARe;
    aPowIm = newAIm;
  }

  // Build hn
  const hn = new Float64Array(l * 2);
  for (let i = 0; i < m; i++) {
    const phase = -argW * i * i * 0.5;
    hn[i * 2] = Math.cos(phase);
    hn[i * 2 + 1] = Math.sin(phase);
  }
  for (let i = 1; i < n; i++) {
    const phase = -argW * i * i * 0.5;
    hn[(l - i) * 2] = Math.cos(phase);
    hn[(l - i) * 2 + 1] = Math.sin(phase);
  }

  _fftInterleavedJS(yn, l, false);
  _fftInterleavedJS(hn, l, false);

  const gz = new Float64Array(l * 2);
  for (let i = 0; i < l; i++) {
    gz[i * 2] = yn[i * 2] * hn[i * 2] - yn[i * 2 + 1] * hn[i * 2 + 1];
    gz[i * 2 + 1] = yn[i * 2] * hn[i * 2 + 1] + yn[i * 2 + 1] * hn[i * 2];
  }
  _fftInterleavedJS(gz, l, true);

  const outRe = new Float64Array(m);
  const outIm = new Float64Array(m);
  for (let k = 0; k < m; k++) {
    const phase = argW * k * k * 0.5;
    const wHalfRe = Math.cos(phase);
    const wHalfIm = Math.sin(phase);
    outRe[k] = gz[k * 2] * wHalfRe - gz[k * 2 + 1] * wHalfIm;
    outIm[k] = gz[k * 2] * wHalfIm + gz[k * 2 + 1] * wHalfRe;
  }
  return { re: outRe, im: outIm };
}

// ---------------------------------------------------------------------------
// WASM-dispatched public API
// ---------------------------------------------------------------------------

/**
 * Apply a window function to `samples` in-place.
 * Always runs (no threshold — small arrays benefit too).
 */
export function applyWindowDispatch(samples: Float64Array, windowName: string): void {
  const wt = windowTypeCode(windowName);
  const wasm = wasmPolicyAllows('apply_window_f64', samples.length) ? getWasm() : null;
  if (wasm && isAsWasm(wasm)) {
    try {
      // AS managed ABI: apply_window_f64(samples, wt) modifies the buffer in
      // place; read it back from the same header and copy into `samples`.
      const out = withAsF64(wasm, [samples], (mod, [h]) => {
        (mod['apply_window_f64'] as (a: number, b: number) => number)(h, wt);
        return asReadReturnedF64(mod, h);
      });
      if (out && out.length === samples.length) {
        samples.set(out);
        return;
      }
    } catch {
      // fall through
    }
  }
  applyWindowJS(samples, wt);
}

/**
 * Welch's PSD with WASM acceleration above threshold.
 *
 * Without `options` the result uses the legacy convention (symmetric window, no
 * detrending) and may run on the AS `welch_psd_f64` kernel when the policy allows it.
 * With `options` the result uses the given window coefficients and detrending, which
 * the kernel does not implement, so it runs on JS.
 */
export function welchPSDDispatch(
  samples: Float64Array,
  frameLength: number,
  overlap: number,
  windowName: string,
  options?: { coefficients: number[]; detrend: 'constant' | false }
): Float64Array {
  const n = samples.length;
  const wt = windowTypeCode(windowName);

  // The AS kernel applies a symmetric window and no detrending, so a call that asks
  // for window coefficients or segment detrending (the SciPy convention) stays on JS.
  if (
    options === undefined &&
    n >= WASM_SIGNAL_THRESHOLD &&
    Number.isInteger(frameLength) &&
    Number.isInteger(overlap) &&
    overlap >= 0 &&
    overlap < frameLength &&
    n >= frameLength &&
    _isPow2(frameLength) &&
    wasmPolicyAllows('welch_psd_f64', n)
  ) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: welch_psd_f64(samples, frameLength, overlap, wt) -> Float64Array.
        const out = withAsF64(wasm, [samples], (mod, [h]) =>
          asReadReturnedF64(
            mod,
            (mod['welch_psd_f64'] as (s: number, fl: number, ov: number, wt: number) => number)(
              h,
              frameLength,
              overlap,
              wt
            )
          )
        );
        if (out && out.length > 0) return out;
      } catch {
        // fall through
      }
    }
  }
  return welchPSDJS(samples, frameLength, overlap, wt, options);
}

/**
 * Bartlett's PSD with WASM acceleration above threshold.
 */
export function bartlettPSDDispatch(samples: Float64Array, frameLength: number): Float64Array {
  const n = samples.length;

  if (
    n >= WASM_SIGNAL_THRESHOLD &&
    n >= frameLength &&
    _isPow2(frameLength) &&
    wasmPolicyAllows('bartlett_psd_f64', n)
  ) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: bartlett_psd_f64(samples, frameLength) -> Float64Array.
        const out = withAsF64(wasm, [samples], (mod, [h]) =>
          asReadReturnedF64(
            mod,
            (mod['bartlett_psd_f64'] as (s: number, fl: number) => number)(h, frameLength)
          )
        );
        if (out && out.length > 0) return out;
      } catch {
        // fall through
      }
    }
  }
  return bartlettPSDJS(samples, frameLength);
}

/**
 * Goertzel single-bin DFT with WASM acceleration above threshold.
 */
export function goertzelDispatch(
  samples: Float64Array,
  targetFreq: number,
  sampleRate: number
): number {
  const n = samples.length;

  if (n >= WASM_SIGNAL_THRESHOLD && wasmPolicyAllows('goertzel_f64', n)) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: goertzel_f64(samples, targetFreq, sampleRate) -> f64.
        const r = withAsF64(wasm, [samples], (mod, [h]) =>
          (mod['goertzel_f64'] as (s: number, tf: number, sr: number) => number)(
            h,
            targetFreq,
            sampleRate
          )
        );
        if (r !== null) return r;
      } catch {
        // fall through
      }
    }
  }
  return goertzelJS(samples, targetFreq, sampleRate);
}

/**
 * Chirp-Z Transform with WASM acceleration above threshold.
 */
export function chirpZTransformDispatch(
  samples: Float64Array,
  m: number,
  phiStartRe: number,
  phiStartIm: number,
  phiStepRe: number,
  phiStepIm: number
): { re: Float64Array; im: Float64Array } {
  const n = samples.length;

  if (
    Number.isInteger(m) &&
    m > 0 &&
    n > 0 &&
    n + m - 1 <= MAX_POW2_I32 / 2 &&
    Math.max(n, m) >= WASM_SIGNAL_THRESHOLD &&
    wasmPolicyAllows('chirp_z_transform_f64', Math.max(n, m))
  ) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: chirp_z_transform_f64(samples, m, ...) -> interleaved [re0, im0, …].
        const interleaved = withAsF64(wasm, [samples], (mod, [h]) =>
          asReadReturnedF64(
            mod,
            (
              mod['chirp_z_transform_f64'] as (
                s: number,
                m: number,
                psr: number,
                psi: number,
                pwr: number,
                pwi: number
              ) => number
            )(h, m, phiStartRe, phiStartIm, phiStepRe, phiStepIm)
          )
        );
        if (interleaved && interleaved.length === 2 * m) {
          const re = new Float64Array(m);
          const im = new Float64Array(m);
          for (let i = 0; i < m; i++) {
            re[i] = interleaved[i * 2];
            im[i] = interleaved[i * 2 + 1];
          }
          return { re, im };
        }
      } catch {
        // fall through
      }
    }
  }
  return chirpZTransformJS(samples, m, phiStartRe, phiStartIm, phiStepRe, phiStepIm);
}
