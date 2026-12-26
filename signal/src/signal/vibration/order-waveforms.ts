/**
 * Extraction of order waveforms with the second-generation Vold-Kalman filter (`orderwaveform`).
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { readRotation, shaftAngle } from './rotation-speed.js';

/** Options of the Vold-Kalman filter. */
export interface VoldKalmanOptions {
  /** Half-power bandwidth in Hz (default `fs / 100`). */
  bandwidth?: number;
  /** Number of poles of the filter: 1 (default) or 2 for a steeper one. */
  filterOrder?: 1 | 2;
  /** Estimate all orders together, which separates orders that are close or cross (default `false`). */
  decouple?: boolean;
}

/** Complex envelope `a` of an order, whose waveform is `2 Re(a exp(jθ))`. */
export interface OrderEnvelope {
  re: Float64Array;
  im: Float64Array;
  /** Phase θ of the order in rad. */
  phase: Float64Array;
}

/**
 * Solve the Hermitian positive definite band system in place by the factorization `L D L^H`.
 * `re[i * (b + 1) + k]` is the element in the row `i` and the column `i - k`.
 */
function solveHermitianBand(
  fn: string,
  re: Float64Array,
  im: Float64Array,
  b: number,
  xr: Float64Array,
  xi: Float64Array
): void {
  const n = xr.length;
  const w = b + 1;
  for (let i = 0; i < n; i++) {
    // The row i first receives v_ij = l_ij d_j = a_ij - Σ_(m<j) v_im conj(l_jm).
    for (let j = Math.max(0, i - b); j < i; j++) {
      let sr = re[i * w + i - j];
      let si = im[i * w + i - j];
      for (let m = Math.max(0, i - b); m < j; m++) {
        const [vr, vi] = [re[i * w + i - m], im[i * w + i - m]];
        const [lr, li] = [re[j * w + j - m], im[j * w + j - m]];
        sr -= vr * lr + vi * li;
        si -= vi * lr - vr * li;
      }
      re[i * w + i - j] = sr;
      im[i * w + i - j] = si;
    }
    for (let m = Math.max(0, i - b); m < i; m++) {
      const [vr, vi, d] = [re[i * w + i - m], im[i * w + i - m], re[m * w]];
      re[i * w] -= (vr * vr + vi * vi) / d;
      re[i * w + i - m] = vr / d;
      im[i * w + i - m] = vi / d;
    }
    if (!(re[i * w] > 0)) throw new NumericError(`${fn}: the orders are not independent`);
  }
  for (let i = 0; i < n; i++) {
    for (let k = 1; k <= Math.min(b, i); k++) {
      const [lr, li] = [re[i * w + k], im[i * w + k]];
      xr[i] -= lr * xr[i - k] - li * xi[i - k];
      xi[i] -= lr * xi[i - k] + li * xr[i - k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    xr[i] /= re[i * w];
    xi[i] /= re[i * w];
    for (let k = 1; k <= Math.min(b, n - 1 - i); k++) {
      const [lr, li] = [re[(i + k) * w + k], im[(i + k) * w + k]];
      xr[i] -= lr * xr[i + k] + li * xi[i + k];
      xi[i] -= lr * xi[i + k] - li * xr[i + k];
    }
  }
}

/** Envelopes of the orders that minimize `Σ |x - Σ a_k e^(jθ_k)|² + r² Σ |∇^p a_k|²`. */
export function orderEnvelopes(
  fn: string,
  x: readonly number[],
  speed: readonly number[],
  fs: number,
  orders: readonly number[],
  opts: VoldKalmanOptions | undefined
): OrderEnvelope[] {
  const o = checkOptions(fn, opts, ['bandwidth', 'filterOrder', 'decouple']);
  const n = x.length;
  const bandwidth = positiveNumber(fn, 'bandwidth', o.bandwidth ?? fs / 100);
  if (!(bandwidth < fs / 2)) throw new RangeError(`${fn}: bandwidth must be below ${fs / 2}`);
  const p = Number(oneOf(fn, 'filterOrder', String(o.filterOrder ?? 1), ['1', '2']));
  const decouple = o.decouple ?? false;
  if (typeof decouple !== 'boolean') throw new TypeError(`${fn}: decouple must be a boolean`);
  if (n <= p) throw new RangeError(`${fn}: x must have more than ${p} samples`);
  const top = speed.reduce((m, v) => Math.max(m, v), 0) / 60;
  const bad = orders.find((v) => !(v > 0) || !(v * top < fs / 2));
  if (bad !== undefined) {
    throw new RangeError(
      `${fn}: the order ${bad} must be positive and below half the sampling rate`
    );
  }
  if (new Set(orders).size !== orders.length) throw new RangeError(`${fn}: the orders must differ`);
  const angle = shaftAngle(speed, fs);
  // r² |1 - e^(jω)|^2p = sqrt(2) - 1 at half the bandwidth
  const r2 = (Math.SQRT2 - 1) / (2 * Math.sin((Math.PI * bandwidth) / (2 * fs))) ** (2 * p);
  // Rows of r² ∇ᵖ' ∇ᵖ: autocorrelation of the difference, shorter at the ends
  const difference = p === 1 ? [-1, 1] : [1, -2, 1];
  const smoothness = (i: number, k: number): number => {
    let s = 0;
    for (let row = Math.max(0, i - p); row <= Math.min(n - p - 1, i - k); row++) {
      s += difference[i - row] * difference[i - k - row];
    }
    return r2 * s;
  };
  const groups = decouple ? [orders] : orders.map((v) => [v]);
  return groups.flatMap((group) => {
    const m = group.length;
    const b = Math.max(m * p, m - 1);
    assertAllocSize(fn, [n, m, b + 1]);
    assertLoopOrder(fn, 'filter work', n * m * b * b, 2 ** 34);
    const phase = group.map((v) => Float64Array.from(angle, (a) => 2 * Math.PI * v * a));
    const re = new Float64Array(n * m * (b + 1));
    const im = new Float64Array(n * m * (b + 1));
    const [xr, xi] = [new Float64Array(n * m), new Float64Array(n * m)];
    for (let t = 0; t < n; t++) {
      for (let i = 0; i < m; i++) {
        const row = t * m + i;
        for (let k = 0; k <= Math.min(p, t); k++) re[row * (b + 1) + k * m] += smoothness(t, k);
        for (let j = 0; j <= i; j++) {
          const d = phase[i][t] - phase[j][t];
          re[row * (b + 1) + i - j] += Math.cos(d);
          im[row * (b + 1) + i - j] -= Math.sin(d);
        }
        xr[row] = x[t] * Math.cos(phase[i][t]);
        xi[row] = -x[t] * Math.sin(phase[i][t]);
      }
    }
    solveHermitianBand(fn, re, im, b, xr, xi);
    return group.map((_, i) => ({
      re: Float64Array.from({ length: n }, (__, t) => xr[t * m + i]),
      im: Float64Array.from({ length: n }, (__, t) => xi[t * m + i]),
      phase: phase[i],
    }));
  });
}

/**
 * Time-domain waveforms of single orders of a vibration signal, matching MATLAB `xrec =
 * orderwaveform(x, fs, rpm, orderlist)`: the second-generation Vold-Kalman filter (Tůma 2005).
 *
 * The filter finds the envelope of each order that is smooth and explains the signal best. A narrow
 * bandwidth separates close orders, a wide one follows fast changes of the amplitude.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param rpm - Speed in revolutions per minute at each sample, or one constant speed
 * @param orders - Orders to extract
 * @param opts - {@link VoldKalmanOptions}
 * @returns One waveform per order
 */
export function orderwaveform(
  x: SignalInput,
  fs: number,
  rpm: SignalInput | number,
  orders: SignalInput,
  opts?: VoldKalmanOptions
): number[][] {
  const fn = 'orderwaveform';
  const input = readRotation(fn, x, fs, rpm);
  const wanted = finiteSignal(fn, orders, 'orders');
  return orderEnvelopes(fn, input.signal, input.speed, fs, wanted, opts).map(({ re, im, phase }) =>
    Array.from(re, (v, i) => 2 * (v * Math.cos(phase[i]) - im[i] * Math.sin(phase[i])))
  );
}
