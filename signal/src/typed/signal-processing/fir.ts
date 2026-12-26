import { signalVectorFunction } from '@danielsimonjr/mathts-geometry/internal';
import { assertAllocSize } from '../../shared/limits.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// FIR Filters
// =============================================================================

/**
 * Apply a lowpass FIR filter using windowed sinc.
 *
 * @param x - Input signal
 * @param cutoff - Normalized cutoff frequency (0 to 0.5)
 * @param order - Filter order (default 31)
 * @returns Filtered signal
 */
export const lowpassFilter = /* @__PURE__ */ signalVectorFunction(
  'lowpassFilter',
  ['any, number', 'any, number, number | undefined'],
  lowpassFilterArray
);

function lowpassFilterArray(x: number[], cutoff: f64, order: i32 = 31): number[] {
  const h = _sincFilter('lowpassFilter', order, cutoff, 'lowpass');
  return _convolve(x, h);
}

/**
 * Apply a highpass FIR filter using windowed sinc.
 *
 * @param x - Input signal
 * @param cutoff - Normalized cutoff frequency (0 to 0.5)
 * @param order - Filter order (default 31)
 * @returns Filtered signal
 */
export const highpassFilter = /* @__PURE__ */ signalVectorFunction(
  'highpassFilter',
  ['any, number', 'any, number, number | undefined'],
  highpassFilterArray
);

function highpassFilterArray(x: number[], cutoff: f64, order: i32 = 31): number[] {
  const h = _sincFilter('highpassFilter', order, cutoff, 'highpass');
  return _convolve(x, h);
}

/**
 * Apply a bandpass FIR filter.
 *
 * @param x - Input signal
 * @param low - Low cutoff frequency (normalized, 0 to 0.5)
 * @param high - High cutoff frequency (normalized, 0 to 0.5)
 * @param order - Filter order (default 31)
 * @returns Filtered signal
 */
export const bandpassFilter = /* @__PURE__ */ signalVectorFunction(
  'bandpassFilter',
  ['any, number, number', 'any, number, number, number | undefined'],
  bandpassFilterArray
);

function bandpassFilterArray(x: number[], low: f64, high: f64, order: i32 = 31): number[] {
  const hLow = _sincFilter('bandpassFilter', order, low, 'highpass');
  const hHigh = _sincFilter('bandpassFilter', order, high, 'lowpass');
  // Combine: bandpass = lowpass(high) * highpass(low) via convolution
  const mid = _convolve(x, hHigh);
  return _convolve(mid, hLow);
}

/** Create windowed sinc FIR filter coefficients */
function _sincFilter(fn: string, order: i32, cutoff: f64, type: 'lowpass' | 'highpass'): number[] {
  assertAllocSize(fn, [order]);
  if (order % 2 === 0) order += 1;
  const mid: i32 = Math.floor(order / 2);
  const h: number[] = new Array(order);
  const omega: f64 = 2 * Math.PI * cutoff;

  for (let i: i32 = 0; i < order; i++) {
    const n: i32 = i - mid;
    if (n === 0) {
      h[i] = 2 * cutoff;
    } else {
      h[i] = Math.sin(omega * n) / (Math.PI * n);
    }
    // Hamming window
    h[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (order - 1));
  }

  if (type === 'highpass') {
    // Spectral inversion
    for (let i: i32 = 0; i < order; i++) h[i] = -h[i];
    h[mid] += 1;
  }

  return h;
}

/** Direct convolution (same length output) */
function _convolve(x: number[], h: number[]): number[] {
  const n: i32 = x.length;
  const m: i32 = h.length;

  const offset: i32 = Math.floor(m / 2);
  const result: number[] = new Array(n).fill(0);

  for (let i: i32 = 0; i < n; i++) {
    let sum: f64 = 0;
    for (let j: i32 = 0; j < m; j++) {
      const idx: i32 = i - offset + j;
      if (idx >= 0 && idx < n) {
        sum += x[idx] * h[j];
      }
    }
    result[i] = sum;
  }

  return result;
}
