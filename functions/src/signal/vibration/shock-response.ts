/**
 * Shock response spectrum (`srs`).
 *
 * @packageDocumentation
 */
import { assertLoopOrder } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Options for {@link srs}. */
export interface SrsOptions {
  /** Damping ratio of the oscillators, in `[0, 1)` (default 0.05, a quality factor of 10). */
  damping?: number;
  /**
   * Response: the absolute acceleration (default), the acceleration, velocity or displacement
   * relative to the base, or the pseudo velocity `ω d` or pseudo acceleration `ω² d` from the relative
   * displacement `d`.
   */
  response?:
    | 'absolute-acceleration'
    | 'relative-acceleration'
    | 'relative-velocity'
    | 'relative-displacement'
    | 'pseudo-velocity'
    | 'pseudo-acceleration';
  /** Largest magnitude (default), largest or smallest value, or root mean square. */
  peak?: 'abs' | 'positive' | 'negative' | 'rms';
  /**
   * Time of the peak: during the shock and one period of the lowest frequency after it (`'total'`,
   * default), during the shock only (`'primary'`), or after it only (`'residual'`).
   */
  time?: 'total' | 'primary' | 'residual';
}

/**
 * Exact step of the oscillator `u'' + 2 ζ ω u' + ω² u = f` over the time `h` for a force that is
 * linear in time: the coefficients of `u, u', f0, f1` for the new `u` and `u'`.
 */
function oscillatorStep(w: number, zeta: number, h: number): [number[], number[]] {
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * w * h);
  const c = decay * Math.cos(wd * h);
  const s = (decay * Math.sin(wd * h)) / wd;
  const damp = 2 * zeta * w;
  // g(t) is the impulse response: p0 = ∫ g over the step, and p1 = ∫ p0
  let [p0, p1] = [0, 0];
  if (w * h < 0.5) {
    // Taylor series g = Σ g_k t^k / k! with g_(k+2) = -2 ζ ω g_(k+1) - ω² g_k
    let [a, b] = [0, 1];
    let power = h;
    for (let k = 0; k < 24; k++) {
      p0 += a * power;
      p1 += (a * power * h) / (k + 2);
      power *= h / (k + 2);
      [a, b] = [b, -damp * b - w * w * a];
    }
  } else {
    p0 = (1 - c - zeta * w * s) / (w * w);
    p1 = (h - s - damp * p0) / (w * w);
  }
  // u = ∫ g(h - t) (f0 + (f1 - f0) t / h) dt, whose ramp part is p1 / h
  const u = [c + zeta * w * s, s, p0 - p1 / h, p1 / h];
  const v = [-w * w * s, c - zeta * w * s, s - p0 / h, p0 / h];
  return [u, v];
}

/**
 * Shock response spectrum: the peak response of damped oscillators with the natural frequencies `f`
 * to the acceleration `x` of their base, matching MATLAB `srs`.
 *
 * The acceleration is linear between the samples, and the response at the samples is exact for it
 * (the ramp-invariant method of Smallwood 1981 and ISO 18431-4). Sample at least 10 times faster than
 * the highest frequency, or a peak between two samples is missed. The oscillators are at rest one
 * sample before the start.
 *
 * @param x - Acceleration of the base
 * @param fs - Sampling frequency in Hz
 * @param f - Natural frequencies in Hz
 * @param opts - {@link SrsOptions}
 * @returns Peak response at each frequency
 */
export function srs(x: SignalInput, fs: number, f: SignalInput, opts?: SrsOptions): number[] {
  const fn = 'srs';
  const o = checkOptions(fn, opts, ['damping', 'response', 'peak', 'time']);
  const signal = finiteSignal(fn, x);
  positiveNumber(fn, 'fs', fs);
  const frequencies = finiteSignal(fn, f, 'f');
  if (frequencies.some((v) => !(v > 0))) throw new RangeError(`${fn}: f must be positive`);
  const zeta = o.damping ?? 0.05;
  if (typeof zeta !== 'number') throw new TypeError(`${fn}: damping must be a number`);
  if (!(zeta >= 0 && zeta < 1))
    throw new RangeError(`${fn}: damping must be in [0, 1) (got ${zeta})`);
  const response = oneOf(fn, 'response', o.response ?? 'absolute-acceleration', [
    'absolute-acceleration',
    'relative-acceleration',
    'relative-velocity',
    'relative-displacement',
    'pseudo-velocity',
    'pseudo-acceleration',
  ]);
  const peak = oneOf(fn, 'peak', o.peak ?? 'abs', ['abs', 'positive', 'negative', 'rms']);
  const time = oneOf(fn, 'time', o.time ?? 'total', ['total', 'primary', 'residual']);
  const n = signal.length;
  const lowest = frequencies.reduce((m, v) => Math.min(m, v), Infinity);
  const after = time === 'primary' ? 0 : Math.ceil(fs / lowest);
  assertLoopOrder(fn, 'oscillator steps', (n + after) * frequencies.length, 2 ** 32);
  const first = time === 'residual' ? n : 0;
  return frequencies.map((v) => {
    const w = 2 * Math.PI * v;
    const [cu, cv] = oscillatorStep(w, zeta, 1 / fs);
    let [d, s, before] = [0, 0, 0];
    let [high, low, square] = [-Infinity, Infinity, 0];
    for (let i = 0; i < n + after; i++) {
      const force = i < n ? -signal[i] : 0;
      [d, s] = [
        cu[0] * d + cu[1] * s + cu[2] * before + cu[3] * force,
        cv[0] * d + cv[1] * s + cv[2] * before + cv[3] * force,
      ];
      before = force;
      if (i < first) continue;
      let y = d;
      if (response === 'relative-velocity') y = s;
      else if (response === 'pseudo-velocity') y = w * d;
      else if (response === 'pseudo-acceleration') y = w * w * d;
      else if (response !== 'relative-displacement') {
        y = -2 * zeta * w * s - w * w * d;
        if (response === 'relative-acceleration') y += force;
      }
      if (y > high) high = y;
      if (y < low) low = y;
      square += y * y;
    }
    if (peak === 'rms') return Math.sqrt(square / (n + after - first));
    if (peak === 'positive') return high;
    return peak === 'negative' ? low : Math.max(high, -low);
  });
}
