/**
 * Steady-state initial conditions (`lfilterZi`) and zero-phase filtering (`filtfilt`).
 * They use the arithmetic inverse and the filter kernels in `signal/filters/filter-design.ts`.
 */
import { isNumberRows } from '../shared/is.js';
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { binaryVectorTransform, signalVectorFunction } from '../shared/vector-transform.js';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { arithmeticFactories } from '@danielsimonjr/mathts-arithmetic/internal';
import { companion } from '../numeric/linalg-extra.js';
import {
  butter,
  filterTransform,
  lfilterState,
  padCoeffs,
  type Vec,
} from './filters/filter-design.js';

/**
 * Steady-state initial conditions for `lfilter` so a constant input is unchanged at
 * the boundary — `scipy.signal.lfilter_zi`. Solves `(I − Aᵀ) zi = B` where `A` is the
 * companion matrix of `a` and `B = b[1:] − a[1:]·b[0]`. Reuses `companion` + `inv`.
 */
export const lfilterZi = /* @__PURE__ */ binaryVectorTransform('lfilterZi', lfilterZiValue);

function lfilterZiValue(b: Vec, a: Vec): number[] {
  const { b: bb, a: aa, n } = padCoeffs(numberVector('lfilterZi', b), numberVector('lfilterZi', a));
  if (n < 2) return [];
  const C = companion(aa); // (n−1)×(n−1) companion of the (monic) denominator
  const M = Array.from({ length: n - 1 }, (_, i) =>
    Array.from({ length: n - 1 }, (_, j) => (i === j ? 1 : 0) - C[j][i])
  ); // I − Aᵀ
  const B = Array.from({ length: n - 1 }, (_, i) => bb[i + 1] - aa[i + 1] * bb[0]);
  let inverse: unknown;
  try {
    inverse = arithmeticFactories.inverse(M);
  } catch {
    // (I − Aᵀ) is singular ⇔ the denominator has a root at z = 1 (a pure integrator /
    // marginally-stable filter); the steady state is undefined. Fail with a clear message
    // instead of leaking inv's cryptic "determinant is zero".
    throw new NumericError({
      reason: 'singular',
      fn: 'lfilterZi',
      message:
        'lfilterZi: filter has a pole at z=1 (singular I − Aᵀ); steady-state zi is undefined',
    });
  }
  // Checked after the try, so this error is not reported as the singular case above.
  if (!isNumberRows(inverse)) throw new TypeError('lfilterZi: inv returned a non-numeric matrix');
  const zi = inverse.map((row) => row.reduce((s, v, k) => s + v * B[k], 0));
  if (zi.some((v) => !Number.isFinite(v)))
    throw new Error('lfilterZi: non-finite steady state (unstable or marginally-stable filter)');
  return zi;
}

/** Options for {@link filtfilt} and {@link decimate}. */
export interface PadlenOptions {
  /**
   * Number of odd-reflection padding samples added at each end before filtering.
   * Default `3·max(len a, len b)`; `0` means no padding. Must be an integer with
   * `0 ≤ padlen < x.length`, as for the `padlen` argument of `scipy.signal.filtfilt`.
   */
  padlen?: number;
}

/**
 * Zero-phase forward–backward filtering (`scipy.signal.filtfilt`), with odd
 * reflection padding (default pad length `3·max(len a, len b)`). The squared
 * magnitude response is applied with no phase distortion.
 *
 * The signal must be longer than the pad length: with the default padding it needs
 * at least `3·max(len a, len b) + 1` samples, as in SciPy. Pass `{ padlen }` to use a
 * shorter padding on a short signal.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients
 * @param x - Input signal
 * @param opts - `{ padlen? }`
 */
export const filtfilt = /* @__PURE__ */ filterTransform<PadlenOptions>(
  'filtfilt',
  filtfiltValue,
  true
);

function filtfiltValue(b: Vec, a: Vec, x: Vec, opts?: PadlenOptions): number[] {
  const bb = numberVector('filtfilt', b);
  const aa = numberVector('filtfilt', a);
  const xx = numberVector('filtfilt', x);
  const n = xx.length;
  const ntaps = Math.max(aa.length, bb.length);
  let pad = 3 * ntaps; // scipy default padlen = 3·max(len a, len b)
  if (opts?.padlen === undefined) {
    if (pad >= n) throw new Error(`filtfilt: signal length ${n} must exceed padlen ${pad}`);
  } else {
    pad = opts.padlen;
    if (!Number.isInteger(pad) || pad < 0 || pad >= n) {
      throw new RangeError(`filtfilt: padlen must be an integer in [0, ${n}), got ${pad}`);
    }
  }
  // odd reflection padding at both ends: 2·x[edge] − x[edge∓k]
  const left: number[] = [];
  for (let k = pad; k >= 1; k--) left.push(2 * xx[0] - xx[k]);
  const right: number[] = [];
  for (let k = 1; k <= pad; k++) right.push(2 * xx[n - 1] - xx[n - 1 - k]);
  const ext = [...left, ...xx, ...right];
  const zi = lfilterZi(bb, aa);
  // forward pass seeded with steady state for ext[0]
  const fwd = lfilterState(
    bb,
    aa,
    ext,
    zi.map((v) => v * ext[0])
  ).y;
  // backward pass seeded with steady state for the (reversed) first sample
  const rev = fwd.slice().reverse();
  const back = lfilterState(
    bb,
    aa,
    rev,
    zi.map((v) => v * rev[0])
  ).y.reverse();
  return back.slice(pad, pad + n);
}

// =============================================================================
// Decimation (anti-aliased downsampling)
// =============================================================================

/**
 * Downsample `x` by an integer factor `q`: apply a Butterworth anti-alias lowpass
 * (order 4, cutoff `min(0.8/q, 0.99)` of Nyquist) with zero-phase `filtfilt`, then
 * take every `q`-th sample. This is the IIR mode of `scipy.signal.decimate`, which
 * uses a Chebyshev type I filter of order 8 with 0.05 dB ripple by default.
 *
 * With the default padding the signal needs at least 16 samples (`3·5` taps `+ 1`),
 * as `filtfilt` requires. Pass `{ padlen }` (an integer `0 ≤ padlen < x.length`) to
 * decimate a shorter signal with a shorter odd-reflection padding.
 *
 * @param x - Input signal
 * @param q - Downsampling factor (positive integer)
 * @param opts - `{ padlen? }`, passed to `filtfilt`
 * @returns Downsampled signal, length `ceil(x.length / q)`
 */
export const decimate = /* @__PURE__ */ signalVectorFunction(
  'decimate',
  ['any, number', 'any, number, Object | undefined'],
  decimateValue
);

function decimateValue(x: readonly number[], q: number, opts?: PadlenOptions): number[] {
  if (!Number.isInteger(q) || q < 1) {
    throw new Error('decimate: q must be a positive integer');
  }
  if (q === 1) return x.slice();

  const order = 4;
  const wn = Math.min(0.8 / q, 0.99);
  const { b, a } = butter(order, wn);
  const filtered = filtfiltValue(b, a, x, opts);

  const out: number[] = [];
  for (let i = 0; i < filtered.length; i += q) out.push(filtered[i]);
  return out;
}
