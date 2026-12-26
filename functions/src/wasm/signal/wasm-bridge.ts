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

import { getWasm, isAsWasm, withAsF64, asReadReturnedF64 } from '../bridges/common.js';
import { wasmPolicyAllows } from '../policy.js';

// ---------------------------------------------------------------------------
// Threshold
// ---------------------------------------------------------------------------

/** Minimum sample count for WASM acceleration. */
export const WASM_SIGNAL_THRESHOLD = 4096;

import {
  windowTypeCode,
  applyWindowJS,
  goertzelJS,
  welchPSDJS,
  bartlettPSDJS,
  chirpZTransformJS,
  MAX_POW2_I32,
  _isPow2,
} from '@danielsimonjr/mathts-signal/internal';
export {
  windowTypeCode,
  applyWindowJS,
  goertzelJS,
  welchPSDJS,
  bartlettPSDJS,
  chirpZTransformJS,
  MAX_POW2_I32,
  _isPow2,
} from '@danielsimonjr/mathts-signal/internal';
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
