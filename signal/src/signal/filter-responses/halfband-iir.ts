/**
 * Half-band IIR filters as the sum of two allpass filters: `designHalfbandIIR` and `iirlinphase`.
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  solveDenseLinear,
  solveLeastSquaresQR,
} from '../../numeric/splines-and-interpolation/helpers.js';
import { refinedMaxima } from '../equiripple/amplitude-minimax.js';
import { DigitalFilter } from '../filters/filter-objects.js';
import { realPolyMul } from '../filters/filter-transforms.js';
import {
  checkOptions,
  integerInRange,
  oneOf,
  positiveNumber,
} from '../spectral/spectral-options.js';

/** Options for {@link designHalfbandIIR}. */
export interface HalfbandIirOptions {
  /** `'ellip'` (default), `'butter'`, or `'quasilinphase'` for a nearly linear phase. */
  designMethod?: 'ellip' | 'butter' | 'quasilinphase';
  /**
   * Filter order: odd, and of the form `4 k - 1` for `'quasilinphase'`. Without it the smallest order
   * for `stopbandAttenuation` is found.
   */
  filterOrder?: number;
  /** Width of the transition about half the Nyquist frequency, as a fraction of the latter. */
  transitionWidth?: number;
  /** Attenuation of the stopband in dB (default 80; without `filterOrder` only). */
  stopbandAttenuation?: number;
  /** Highpass filter (default `false`). */
  high?: boolean;
}

/** A half-band filter `H(z) = (A0(z²) ± z^-1 A1(z²)) / 2`. */
export interface HalfbandIir {
  /** The transfer function. */
  filter: DigitalFilter;
  /** Denominator of the allpass filter `A0` in powers of its variable. */
  a0: number[];
  /** Denominator of the allpass filter `A1` in powers of its variable. */
  a1: number[];
}

/** `q = exp(-π K(k') / K(k))` from the arithmetic-geometric mean. */
function nome(k: number): number {
  const agm = (b: number): number => {
    let [x, y] = [1, b];
    for (let i = 0; i < 40 && Math.abs(x - y) > 1e-16; i++)
      [x, y] = [(x + y) / 2, Math.sqrt(x * y)];
    return x;
  };
  return Math.exp((-Math.PI * agm(Math.sqrt((1 - k) * (1 + k)))) / agm(k));
}

/** Coefficients of the sections `(c + z^-2) / (1 + c z^-2)` of an elliptic filter (Valenzuela 1983). */
function ellipticSections(k: number, q: number, order: number): number[] {
  return Array.from({ length: (order - 1) / 2 }, (_, i) => {
    const u = ((i + 1) * Math.PI) / order;
    let top = 0;
    let bottom = 0.5;
    for (let m = 0, power = 1; m < 60 && power > 1e-20; m++, power = q ** (m * m)) {
      const sign = m % 2 === 0 ? 1 : -1;
      top += sign * q ** (m * (m + 1)) * Math.sin((2 * m + 1) * u);
      if (m > 0) bottom += sign * power * Math.cos(2 * m * u);
    }
    const w = (Math.sqrt(Math.sqrt(q)) * top) / bottom;
    const r = Math.sqrt((1 - w * w * k) * (1 - (w * w) / k)) / (1 + w * w);
    return (1 - r) / (1 + r);
  });
}

/**
 * Allpass filter of the order `n` whose phase follows a delay of `n - 1/2` samples on `[0, band]`
 * with an equiripple error. Returns the denominator and the largest phase error.
 */
function halfSampleAllpass(fn: string, n: number, band: number): { a: number[]; error: number } {
  // Start: the linear least-squares problem for tan(arg D) at Chebyshev points
  const start = Array.from(
    { length: 4 * n },
    (_, i) => band * Math.sin(((i + 0.5) * Math.PI) / (8 * n))
  );
  let a = [
    1,
    ...solveLeastSquaresQR(
      start.map((w) => Array.from({ length: n }, (_, k) => Math.sin((k + 0.75) * w))),
      start.map((w) => Math.sin(w / 4)),
      fn
    ),
  ];
  const phaseError = (w: number): number => {
    let [re, im] = [0, 0];
    a.forEach((v, k) => {
      re += v * Math.cos(k * w - w / 4);
      im -= v * Math.sin(k * w - w / 4);
    });
    return 2 * Math.atan2(im, re);
  };
  const step = band / (16 * (n + 1));
  // The error is 0 at w = 0 and has n + 1 extrema of alternating sign, the last one at the band end.
  const nodes = (): { w: number; e: number }[] => {
    const inner = [1, -1].flatMap((s) => refinedMaxima((w) => s * phaseError(w), 0, band, step));
    return [...inner, band].sort((p, q) => p - q).map((w) => ({ w, e: phaseError(w) }));
  };
  const first = nodes();
  let points = first.map((p) => p.w);
  if (points.length !== n + 1) {
    points = Array.from(
      { length: n + 1 },
      (_, i) => band * Math.sin(((i + 1) * Math.PI) / (2 * n + 2))
    );
  }
  let error = first.reduce((s, p) => s + Math.abs(p.e), 0) / first.length;
  const lastSign = Math.sign(phaseError(band)) || 1;
  for (let round = 0; round < 50; round++) {
    const signs = points.map((_, i) => ((n - i) % 2 === 0 ? lastSign : -lastSign));
    // Newton iteration for the coefficients and the error at the given points
    for (let i = 0; i < 40; i++) {
      const matrix: number[][] = [];
      const rhs: number[] = [];
      points.forEach((w, p) => {
        const angle = -w / 4 + (signs[p] * error) / 2;
        let f = 0;
        let slope = 0;
        a.forEach((v, k) => {
          f += v * Math.sin(k * w + angle);
          slope += (v * Math.cos(k * w + angle) * signs[p]) / 2;
        });
        matrix.push([...a.slice(1).map((_, k) => Math.sin((k + 1) * w + angle)), slope]);
        rhs.push(-f);
      });
      const change = solveDenseLinear(matrix, rhs, fn);
      a = a.map((v, k) => (k === 0 ? 1 : v + change[k - 1]));
      error += change[n];
      if (Math.max(...change.map(Math.abs)) < 1e-15) break;
    }
    const found = nodes();
    const largest = Math.max(...found.map((p) => Math.abs(p.e)));
    if (largest - Math.abs(error) < 1e-12 * largest + 1e-15) return { a, error: largest };
    if (found.length !== n + 1) break;
    points = found.map((p) => p.w);
  }
  throw new NumericError(`${fn}: the phase approximation of the order ${n} did not converge`);
}

/** Transfer function of `(A0(z²) ± z^-1 A1(z²)) / 2`. */
function combine(a0: number[], a1: number[], high: boolean, method: string): HalfbandIir {
  const stretch = (p: readonly number[]): number[] => p.flatMap((v, i) => (i === 0 ? [v] : [0, v]));
  const [d0, d1] = [stretch(a0), stretch(a1)];
  const first = realPolyMul(d0.slice().reverse(), d1);
  const second = realPolyMul(d1.slice().reverse(), d0);
  const b = new Array<number>(first.length + 1).fill(0);
  first.forEach((v, i) => (b[i] += v / 2));
  second.forEach((v, i) => (b[i + 1] += (high ? -v : v) / 2));
  const a = realPolyMul(d0, d1);
  return {
    filter: new DigitalFilter({
      b,
      a,
      responseType: high ? 'highpassiir' : 'lowpassiir',
      designMethod: method,
    }),
    a0,
    a1,
  };
}

/**
 * Half-band IIR filter as the sum of two allpass filters, matching MATLAB `designHalfbandIIR(Name =
 * Value)`. The low and the high output are power complementary: `|H(f)|² + |H(1 - f)|² = 1`.
 *
 * `'ellip'` has the steepest transition, `'butter'` the flattest bands, and `'quasilinphase'` makes
 * `A1` a pure delay, so that the phase is linear up to the small error in the passband.
 *
 * @param opts - {@link HalfbandIirOptions}: `transitionWidth` with `filterOrder` or
 *   `stopbandAttenuation`; a Butterworth filter of a given order needs neither
 * @example
 * const { filter, a0, a1 } = designHalfbandIIR({ transitionWidth: 0.1, stopbandAttenuation: 80 });
 */
export function designHalfbandIIR(opts: HalfbandIirOptions): HalfbandIir {
  return halfband('designHalfbandIIR', opts);
}

function halfband(fn: string, opts: HalfbandIirOptions): HalfbandIir {
  const o = checkOptions(fn, opts, [
    'designMethod',
    'filterOrder',
    'transitionWidth',
    'stopbandAttenuation',
    'high',
  ]);
  const method = oneOf(fn, 'designMethod', o.designMethod ?? 'ellip', [
    'ellip',
    'butter',
    'quasilinphase',
  ]);
  const high = o.high ?? false;
  if (typeof high !== 'boolean') throw new TypeError(`${fn}: high must be a boolean`);
  const given = o.filterOrder;
  if (given !== undefined) {
    integerInRange(fn, 'filterOrder', given, method === 'quasilinphase' ? 3 : 1, 199);
    if (method === 'quasilinphase' ? given % 4 !== 3 : given % 2 !== 1) {
      const form = method === 'quasilinphase' ? '4 k - 1' : '2 k + 1';
      throw new RangeError(`${fn}: filterOrder must have the form ${form} (got ${given})`);
    }
    if (o.stopbandAttenuation !== undefined) {
      throw new TypeError(`${fn}: stopbandAttenuation does not apply to a given filterOrder`);
    }
  }
  const free = method === 'butter' && given !== undefined;
  if (free && o.transitionWidth !== undefined) {
    throw new TypeError(
      `${fn}: transitionWidth does not apply to a Butterworth filter of given order`
    );
  }
  const tw = free ? 0.5 : positiveNumber(fn, 'transitionWidth', o.transitionWidth);
  if (!(tw < 1)) throw new RangeError(`${fn}: transitionWidth must be below 1 (got ${tw})`);
  const attenuation = positiveNumber(fn, 'stopbandAttenuation', o.stopbandAttenuation ?? 80);
  const power = 10 ** (-attenuation / 10);
  const passband = (Math.PI / 2) * (1 - tw);
  const split = (c: readonly number[]): [number[], number[]] => {
    const branch = (parity: number): number[] =>
      c.filter((_, i) => i % 2 === parity).reduce((p, v) => realPolyMul(p, [1, v]), [1]);
    return [branch(0), branch(1)];
  };

  if (method === 'quasilinphase') {
    const design = (k: number): { a: number[]; error: number } =>
      halfSampleAllpass(fn, k, 2 * passband);
    let k = given === undefined ? 1 : (given + 1) / 4;
    let result = design(k);
    // The stopband amplitude is the sine of half the phase error.
    while (given === undefined && Math.sin(result.error / 2) ** 2 > power) {
      k++;
      if (k > 50) throw new NumericError(`${fn}: the filter needs an order above 199`);
      result = design(k);
    }
    return combine(result.a, [1, ...new Array<number>(k - 1).fill(0)], high, method);
  }
  if (method === 'butter') {
    const ratio = Math.log(1 / power - 1) / (-2 * Math.log(Math.tan(passband / 2)));
    const order = given ?? 2 * Math.ceil((ratio - 1) / 2) + 1;
    if (order > 199) throw new NumericError(`${fn}: the filter needs an order above 199`);
    const c = Array.from(
      { length: (order - 1) / 2 },
      (_, i) => Math.tan((Math.PI * (i + 1)) / (2 * order)) ** 2
    );
    return combine(...split(c), high, method);
  }
  const k = Math.tan(passband / 2) ** 2;
  const q = nome(k);
  const odds = power / (1 - power);
  const order =
    given ?? Math.max(3, 2 * Math.ceil((Math.log((odds * odds) / 16) / Math.log(q) - 1) / 2) + 1);
  if (order > 199) throw new NumericError(`${fn}: the filter needs an order above 199`);
  return combine(...split(ellipticSections(k, q, order)), high, method);
}

/**
 * Half-band IIR filter with a nearly linear phase, the design method `'iirlinphase'` of MATLAB: the
 * method `'quasilinphase'` of {@link designHalfbandIIR}.
 *
 * @param opts - {@link HalfbandIirOptions} without `designMethod`
 */
export function iirlinphase(opts: Omit<HalfbandIirOptions, 'designMethod'>): HalfbandIir {
  const o = checkOptions('iirlinphase', opts, [
    'filterOrder',
    'transitionWidth',
    'stopbandAttenuation',
    'high',
  ]);
  return halfband('iirlinphase', { ...o, designMethod: 'quasilinphase' });
}
