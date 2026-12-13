/**
 * Steady-state initial conditions (`lfilterZi`) and zero-phase filtering (`filtfilt`).
 * They solve with the factory `inv`, so they sit in the composite layer; the filter
 * kernels they share live in `native/signal/filter-design.ts`.
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { binaryVectorTransform, unaryVectorTransform } from '../shared/vector-transform.js';
import { numberVector } from '@danielsimonjr/mathts-arithmetic/internal';
import { inv } from '../factories/index.js';
import { companion } from './linalg-extra.js';
import {
  butter,
  filterTransform,
  lfilterState,
  padCoeffs,
  type Vec,
} from '../native/signal/filter-design.js';

function isNumberRows(value: unknown): value is number[][] {
  return (
    Array.isArray(value) &&
    value.every((row) => Array.isArray(row) && row.every((v) => typeof v === 'number'))
  );
}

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
    inverse = inv(M);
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

/**
 * Zero-phase forward–backward filtering (`scipy.signal.filtfilt`), with odd
 * reflection padding (default pad length `3·max(len a, len b)`). The squared
 * magnitude response is applied with no phase distortion.
 */
export const filtfilt = /* @__PURE__ */ filterTransform('filtfilt', filtfiltValue);

function filtfiltValue(b: Vec, a: Vec, x: Vec): number[] {
  const bb = numberVector('filtfilt', b);
  const aa = numberVector('filtfilt', a);
  const xx = numberVector('filtfilt', x);
  const n = xx.length;
  const ntaps = Math.max(aa.length, bb.length);
  const pad = 3 * ntaps; // scipy default padlen = 3·max(len a, len b)
  if (pad >= n) throw new Error(`filtfilt: signal length ${n} must exceed padlen ${pad}`);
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
 * take every `q`-th sample — `scipy.signal.decimate` (IIR mode).
 *
 * @param x - Input signal
 * @param q - Downsampling factor (positive integer)
 * @returns Downsampled signal, length `ceil(x.length / q)`
 */
export const decimate = /* @__PURE__ */ unaryVectorTransform('decimate', decimateValue, 'number');

function decimateValue(x: readonly number[], q: number): number[] {
  if (!Number.isInteger(q) || q < 1) {
    throw new Error('decimate: q must be a positive integer');
  }
  if (q === 1) return x.slice();

  const order = 4;
  const wn = Math.min(0.8 / q, 0.99);
  const { b, a } = butter(order, wn);
  const filtered = filtfilt(b, a, x);

  const out: number[] = [];
  for (let i = 0; i < filtered.length; i += q) out.push(filtered[i]);
  return out;
}
