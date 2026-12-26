/** Reference data and helpers of the #1701 and #1702 differential tests. */
import { readFileSync } from 'node:fs';

export {
  callRaw,
  expectClose,
  expectRangeError,
  expectRootSet,
  expectTypeError,
  type Ba,
  type Cx,
} from './oracle-1697.js';

const files = {
  filters: '../../../functions/tests/fixtures/signal-filters-1701/signal-filters-1701-ref.json',
  timeScale:
    '../../../functions/tests/fixtures/signal-time-scale-1701/signal-time-scale-1701-ref.json',
  vibration:
    '../../../functions/tests/fixtures/signal-vibration-1701/signal-vibration-1701-ref.json',
};

/** One section of a reference file. */
export function reference<T>(file: keyof typeof files, section: string): T {
  return JSON.parse(readFileSync(new URL(files[file], import.meta.url), 'utf8'))[section] as T;
}

/** Complex numbers as pairs, the form of the reference files. */
export function pairs(z: readonly { re: number; im: number }[]): number[][] {
  return z.map((v) => [v.re, v.im]);
}

/** Value of `Σ c_k z^-k` on the unit circle at the fraction `f` of the Nyquist frequency. */
export function evaluate(
  c: readonly (number | { re: number; im: number })[],
  f: number
): [number, number] {
  let [re, im] = [0, 0];
  c.forEach((v, k) => {
    const [a, b] = typeof v === 'number' ? [v, 0] : [v.re, v.im];
    const [cos, sin] = [Math.cos(Math.PI * f * k), -Math.sin(Math.PI * f * k)];
    re += a * cos - b * sin;
    im += a * sin + b * cos;
  });
  return [re, im];
}

/** Magnitude of the frequency response at the fraction `f` of the Nyquist frequency. */
export function gain(
  b: readonly (number | { re: number; im: number })[],
  a: readonly (number | { re: number; im: number })[],
  f: number
): number {
  return Math.hypot(...evaluate(b, f)) / Math.hypot(...evaluate(a, f));
}

/** Largest `|gain - d|` on `[from, to]`. */
export function deviation(
  b: readonly number[],
  a: readonly number[],
  from: number,
  to: number,
  d: number
): number {
  let worst = 0;
  for (let i = 0; i <= 2000; i++) {
    worst = Math.max(worst, Math.abs(gain(b, a, from + ((to - from) * i) / 2000) - d));
  }
  return worst;
}

/** Pseudo-random numbers in `(0, 1)` from a fixed seed. */
export function randomNumbers(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
