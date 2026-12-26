import { signalVectorFunction } from '@danielsimonjr/mathts-geometry/internal';
import { resolvePsdFrameLength } from './helpers.js';
import { windowFunctionCore } from '../../signal/spectral/spectral-segments.js';
import {
  averagedCrossSpectrum,
  planSegments,
  type AveragedSpectrumOptions,
} from '../../signal/spectral/averaged-spectrum.js';
import { checkOptions } from '../../signal/spectral/spectral-options.js';
import { assertAllocSize } from '../../shared/limits.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  bartlettPSDDispatch,
  chirpZTransformDispatch,
  goertzelDispatch,
  welchPSDDispatch,
  windowTypeCode,
} from '../../wasm/signal/wasm-bridge.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

/** Window names that the Welch dispatch knows. */
const CLASSIC_WINDOWS = [
  'hamming',
  'hann',
  'hanning',
  'blackman',
  'bartlett',
  'rectangular',
  'rect',
] as const;

// =============================================================================
// Slice 5.6 — Spectral windowing WASM dispatch
// =============================================================================

function assertPsdFrameLength(
  signalLength: i32,
  frameLength: i32,
  name: 'welchPSD' | 'bartlettPSD'
): void {
  if (signalLength === 0) return;
  if (signalLength < frameLength) {
    throw new RangeError(
      `${name}: signal length (${signalLength}) is shorter than frameLength (${frameLength})`
    );
  }
  if (frameLength < 2) {
    throw new RangeError(
      `${name}: frameLength must be at least 2 (got ${frameLength}); a defaulted frameLength is min(256, signal length)`
    );
  }
}

/**
 * Pack a one-sided PSD array and normalized frequency grid for Welch/Bartlett exports.
 *
 * @param signal - Input samples (coerced to Float64Array by callers)
 * @param frameLength - FFT frame length used as the frequency normalizer
 * @param compute - Kernel that returns the PSD buffer for the given samples and frame
 */
function packPsd(
  signal: Float64Array,
  frameLength: i32,
  compute: (samples: Float64Array, frameLen: i32) => Float64Array
): { psd: number[]; frequencies: number[]; frameLength: number } {
  const psdArr = compute(signal, frameLength);
  const nfft = frameLength;
  const psd = Array.from(psdArr);
  const frequencies = Array.from({ length: psdArr.length }, (_, i) => i / nfft);
  return { psd, frequencies, frameLength };
}

/**
 * Welch's overlapped-segment-averaging Power Spectral Density.
 *
 * Every option combination goes through `welchPSDDispatch`. Welch PSD measures slower
 * on WASM than JS (`functions/src/wasm/policy.ts` header), so `wasmPolicyAllows` keeps
 * welch/bartlett on JS; the AS kernel also implements only the legacy convention
 * (symmetric window, no detrending), so the default SciPy convention runs on JS.
 *
 * Uses a periodic window and subtracts the mean from each segment by default, as SciPy does.
 * Pass `{ periodic: false, detrend: false }` for the previous convention.
 *
 * `fs`, `nfft`, `scaling`, `average: 'median'`, `onesided: false`, `detrend: 'linear'` and a
 * window tuple or window samples work as in `welch`, which is the same estimate under the option
 * names of SciPy.
 *
 * @param signal - Input signal samples
 * @param opts - {@link WelchPsdOptions}
 * @returns `{ psd: number[], frequencies: number[], frameLength: number }`
 * @throws RangeError if the frame is shorter than 2, longer than the signal, or the window has zero power
 */
export const welchPSD = /* @__PURE__ */ signalVectorFunction(
  'welchPSD',
  ['any', 'any, Object | undefined'],
  welchPSDArray
);

/** Options for {@link welchPSD}. */
export interface WelchPsdOptions extends Omit<AveragedSpectrumOptions, 'nperseg' | 'noverlap'> {
  /** Segment length (`nperseg` of SciPy; default 256, or the length of a shorter signal). */
  frameLength?: i32;
  /** Samples of overlap (`noverlap` of SciPy; default half the segment). */
  overlap?: i32;
}

function welchPSDArray(
  signal: number[] | Float64Array,
  options?: WelchPsdOptions
): { psd: number[]; frequencies: number[]; frameLength: number } {
  const {
    frameLength: requested,
    overlap: requestedOverlap,
    ...spectrum
  } = checkOptions('welchPSD', options, [
    'frameLength',
    'overlap',
    'window',
    'periodic',
    'detrend',
    'fs',
    'nfft',
    'scaling',
    'average',
    'onesided',
  ]);
  const samples = toSamples('welchPSD', signal);
  const sampled = spectrum.window !== undefined && typeof spectrum.window !== 'string';
  const frameLength: i32 = resolvePsdFrameLength(
    samples.length,
    requested ??
      (sampled && typeof spectrum.window?.[0] === 'number' ? spectrum.window.length : undefined)
  );
  const overlap: i32 = requestedOverlap ?? Math.floor(frameLength / 2);

  assertPsdFrameLength(samples.length, frameLength, 'welchPSD');
  if (samples.length > 0 && overlap >= frameLength) {
    throw new RangeError(
      `welchPSD: overlap (${overlap}) must be less than frameLength (${frameLength})`
    );
  }
  const periodic = spectrum.periodic ?? true;
  const detrend = spectrum.detrend ?? 'constant';
  const { window: windowOption = 'hann' } = spectrum;
  const extended =
    spectrum.fs !== undefined ||
    spectrum.nfft !== undefined ||
    spectrum.scaling !== undefined ||
    spectrum.average !== undefined ||
    spectrum.onesided !== undefined;
  const window = CLASSIC_WINDOWS.find((name) => name === windowOption);
  if (samples.length > 0 && (extended || window === undefined || detrend === 'linear')) {
    const plan = planSegments(
      'welchPSD',
      samples.length,
      { ...spectrum, nperseg: frameLength, noverlap: overlap },
      { nperseg: frameLength, window: 'hann', periodic: true, detrend: 'constant' }
    );
    const { re, frequencies } = averagedCrossSpectrum('welchPSD', samples, samples, plan);
    return { psd: re, frequencies, frameLength };
  }
  // An empty signal returns the empty PSD of the dispatch below.
  if (window === undefined || detrend === 'linear')
    return { psd: [], frequencies: [], frameLength };
  if (samples.length > 0 && !periodic && frameLength === 2 && windowTypeCode(window) === 0) {
    throw new RangeError(
      "welchPSD: a 'hann' window of length 2 is all zeros; use another window, a periodic window or a longer frame"
    );
  }
  // The legacy convention (symmetric window, no detrending) passes no options.
  const legacy = !periodic && detrend === false;
  return packPsd(samples, frameLength, (s, fl) =>
    welchPSDDispatch(
      s,
      fl,
      overlap,
      window,
      legacy
        ? undefined
        : { coefficients: windowFunctionCore(frameLength, window, periodic), detrend }
    )
  );
}

/**
 * Bartlett's non-overlapped segment-averaging Power Spectral Density.
 *
 * Special case of Welch with overlap=0 and rectangular window.
 *
 * @param signal - Input signal samples
 * @param opts - { frameLength }
 * @returns `{ psd: number[], frequencies: number[], frameLength: number }`
 */
export const bartlettPSD = /* @__PURE__ */ signalVectorFunction(
  'bartlettPSD',
  ['any', 'any, Object | undefined'],
  bartlettPSDArray
);

function bartlettPSDArray(
  signal: number[] | Float64Array,
  opts?: { frameLength?: i32 }
): { psd: number[]; frequencies: number[]; frameLength: number } {
  const samples = toSamples('bartlettPSD', signal);
  const frameLength: i32 = resolvePsdFrameLength(samples.length, opts?.frameLength);

  assertPsdFrameLength(samples.length, frameLength, 'bartlettPSD');
  return packPsd(samples, frameLength, (s, fl) => bartlettPSDDispatch(s, fl));
}

/**
 * Multi-taper Power Spectral Density (Thomson's method, order K=5).
 *
 * Uses K discrete prolate spheroidal sequences (DPSS, approximated here
 * as Slepian windows via cos-sum) to reduce spectral leakage. The final
 * PSD is the mean of the K individual tapered periodograms.
 *
 * For large inputs, each tapered periodogram uses the Welch dispatch (JS path per
 * `wasmPolicyAllows`; see `functions/src/wasm/policy.ts`).
 *
 * When `nfft` is larger than the signal, each taper is zero-padded to `nfft`, so bin `i` is at
 * the frequency `i / nfft` and the PSD is the periodogram `|X|^2 / n` of the `n` samples.
 *
 * When `nfft` is smaller than the signal, each tapered signal is cut into `floor(n / nfft)`
 * frames of `nfft` samples with no overlap, and a tail shorter than `nfft` is dropped. The
 * per-taper PSD is then the mean of the periodograms of these frames (Welch's method with a
 * rectangular window), and bin `i` is at the frequency `i / nfft`.
 *
 * @param signal - Input signal samples
 * @param opts - { nfft, K } (K = number of tapers, default 5)
 * @returns `{ psd: number[], frequencies: number[] }`; empty for an empty signal
 * @throws RangeError if the signal has exactly one sample, or if `nfft` or `K` is not a positive integer
 */
export const multiTaperPSD = /* @__PURE__ */ signalVectorFunction(
  'multiTaperPSD',
  ['any', 'any, Object | undefined'],
  multiTaperPSDArray
);

function multiTaperPSDArray(
  signal: number[] | Float64Array,
  opts?: { nfft?: i32; K?: i32 }
): { psd: number[]; frequencies: number[] } {
  const samples = toSamples('multiTaperPSD', signal);
  const n: i32 = samples.length;
  if (n === 0) return { psd: [], frequencies: [] };
  if (n === 1) {
    throw new RangeError('multiTaperPSD: signal must have at least 2 samples (got 1)');
  }
  const nfft: i32 = opts?.nfft ?? (Math.pow(2, Math.ceil(Math.log2(n))) as i32);
  const K: i32 = opts?.K ?? 5;
  if (!(Number.isInteger(nfft) && nfft >= 1)) {
    throw new RangeError(`multiTaperPSD: nfft must be a positive integer (got ${nfft})`);
  }
  if (!(Number.isInteger(K) && K >= 1)) {
    throw new RangeError(`multiTaperPSD: K must be a positive integer (got ${K})`);
  }

  // Approximate Slepian tapers via discrete cosine windows.
  // Taper k: w_k[n] = sin((k+1) * pi * n / (N+1)) — a sine-family taper.
  const psdLen: i32 = Math.floor(nfft / 2) + 1;
  const accumPsd = new Float64Array(psdLen);

  // An nfft above n zero-pads each taper to nfft (the tail of this buffer stays zero), so the
  // frame has nfft samples and bin i is at i / nfft. A frame of n samples would put bin i at i / n.
  const tapered = new Float64Array(nfft > n ? nfft : n);

  for (let k: i32 = 0; k < K; k++) {
    // Build taper k and apply to signal
    for (let j: i32 = 0; j < n; j++) {
      const w: f64 = Math.sin(((k + 1) * Math.PI * (j + 1)) / (n + 1));
      tapered[j] = samples[j] * w;
    }

    // Per-taper PSD via Welch: frames of nfft samples, no overlap (one frame when nfft >= n)
    // Legacy convention (rectangular window, no detrending), through the same dispatch.
    const taperPsd = welchPSDDispatch(tapered, nfft, 0, 'rect');

    for (let i: i32 = 0; i < psdLen && i < taperPsd.length; i++) {
      accumPsd[i] += taperPsd[i];
    }
  }

  // Average over tapers. The kernel divides by its frame length (nfft); the periodogram of the
  // n samples divides by n, so a padded frame is scaled by nfft / n.
  const padScale: f64 = nfft > n ? nfft / n : 1;
  const psd: number[] = [];
  const frequencies: number[] = [];
  for (let i: i32 = 0; i < psdLen; i++) {
    psd.push((accumPsd[i] / K) * padScale);
    frequencies.push(i / nfft);
  }
  return { psd, frequencies };
}

/**
 * Goertzel algorithm: compute the power |X[k]|² at a single frequency.
 *
 * Goertzel measures slower on WASM (`functions/src/wasm/policy.ts`); JS runs after the bridge check.
 *
 * @param signal - Input signal samples
 * @param targetFreq - Target frequency in Hz
 * @param sampleRate - Sample rate in Hz
 * @returns |X[k]|² (unnormalized power at the target frequency)
 */
export const goertzel = /* @__PURE__ */ signalVectorFunction(
  'goertzel',
  ['any, number, number'],
  goertzelArray
);

function goertzelArray(signal: number[] | Float64Array, targetFreq: f64, sampleRate: f64): f64 {
  const samples = toSamples('goertzel', signal);
  return goertzelDispatch(samples, targetFreq, sampleRate);
}

/**
 * Chirp-Z Transform (Bluestein algorithm).
 *
 * Computes M points of the z-transform along a chirp contour in the
 * z-plane. The contour is defined by:
 *   A = exp(2πi·phiStart)  — starting point
 *   W = exp(2πi·phiStep)   — angular step
 *
 * Chirp-Z measures slower on WASM (`functions/src/wasm/policy.ts`); JS runs after the bridge check.
 *
 * @param signal - Input signal samples (real)
 * @param m - Number of output points
 * @param phiStart - Start angle in turns (e.g. 0 = DC, 0.5 = Nyquist)
 * @param phiStep - Step angle in turns (negative for standard DFT)
 * @returns `{ re: Float64Array, im: Float64Array }` — M complex output values
 */
export const chirpZTransform = /* @__PURE__ */ signalVectorFunction(
  'chirpZTransform',
  [
    'any, number',
    'any, number, number | undefined',
    'any, number, number | undefined, number | undefined',
  ],
  chirpZTransformArray
);

function chirpZTransformArray(
  signal: number[] | Float64Array,
  m: i32,
  phiStart: f64 = 0,
  phiStep: f64 = -1 / (signal instanceof Float64Array ? signal.length : signal.length)
): { re: Float64Array; im: Float64Array } {
  const samples = toSamples('chirpZTransform', signal);
  assertAllocSize('chirpZTransform', [m]);
  // Convert turns to complex exponentials
  const twoPi = 2 * Math.PI;
  const phiStartRe: f64 = Math.cos(twoPi * phiStart);
  const phiStartIm: f64 = Math.sin(twoPi * phiStart);
  const phiStepRe: f64 = Math.cos(twoPi * phiStep);
  const phiStepIm: f64 = Math.sin(twoPi * phiStep);

  return chirpZTransformDispatch(samples, m, phiStartRe, phiStartIm, phiStepRe, phiStepIm);
}
