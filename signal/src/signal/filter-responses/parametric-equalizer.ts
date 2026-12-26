/**
 * Parametric equalizer of any order (`iirparameq`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { DigitalFilter } from '../filters/filter-objects.js';
import { zpk2sosNearest } from '../filters/filter-transforms.js';
import { checkOptions, integerInRange, positiveNumber } from '../spectral/spectral-options.js';

/** Options for {@link iirparameq}. */
export interface ParametricEqOptions {
  /** Gain far from the center frequency in dB (default 0). */
  referenceGain?: number;
  /** Gain in dB at which the bandwidth is measured (default: midway between the two gains). */
  bandwidthGain?: number;
}

/**
 * Parametric equalizer: a peak or a cut of the gain `g` about the frequency `w0`, matching MATLAB
 * `iirparameq(n, g, w0, bw)`. The gain is flat about the center, like that of a Butterworth filter
 * (Orfanidis, *High-Order Digital Parametric Equalizer Design*, J. Audio Eng. Soc. 53, 2005).
 *
 * With `w0 = 0` or `w0 = 1` the filter is a shelving filter of the order `n / 2`, and `bw` is the
 * corner frequency, counted from that end of the frequency axis.
 *
 * @param n - Filter order, even
 * @param g - Gain at `w0` in dB
 * @param w0 - Center frequency as a fraction of the Nyquist frequency, in `[0, 1]`
 * @param bw - Bandwidth as a fraction of the Nyquist frequency, in `(0, 1)`
 * @param opts - {@link ParametricEqOptions}
 * @example
 * iirparameq(4, 6, 0.3, 0.1).b;
 */
export function iirparameq(
  n: number,
  g: number,
  w0: number,
  bw: number,
  opts?: ParametricEqOptions
): DigitalFilter {
  const fn = 'iirparameq';
  const o = checkOptions(fn, opts, ['referenceGain', 'bandwidthGain']);
  integerInRange(fn, 'n', n, 2, 100);
  if (n % 2 !== 0) throw new RangeError(`${fn}: the order n must be even (got ${n})`);
  const reference = o.referenceGain ?? 0;
  const edge = o.bandwidthGain ?? (g + reference) / 2;
  for (const [name, v] of [
    ['g', g],
    ['referenceGain', reference],
    ['bandwidthGain', edge],
    ['w0', w0],
  ] as const) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name} must be finite (got ${v})`);
  }
  if (!(w0 >= 0 && w0 <= 1)) throw new RangeError(`${fn}: w0 must be in [0, 1] (got ${w0})`);
  positiveNumber(fn, 'bw', bw);
  if (!(bw < 1)) throw new RangeError(`${fn}: bw must be below 1 (got ${bw})`);
  const filter = (sos: number[][]): DigitalFilter =>
    new DigitalFilter({ sos, responseType: 'parameq', designMethod: 'butter' });
  const [G0, G, GB] = [reference, g, edge].map((db) => 10 ** (db / 20));
  if (g === reference) return filter([[G, 0, 0, 1, 0, 0]]);
  if (!((edge > reference && edge < g) || (edge < reference && edge > g))) {
    throw new RangeError(`${fn}: bandwidthGain must be between the two gains`);
  }

  // Analog prototype |H|² = (G² + G0² ε² Ω^2N) / (1 + ε² Ω^2N) with Ω = 1 at the band edge
  const order = n / 2;
  const epsilon = Math.sqrt(((G - GB) * (G + GB)) / ((GB - G0) * (GB + G0)));
  const width = Math.tan((Math.PI * bw) / 2);
  const poleSize = width * epsilon ** (-1 / order);
  const zeroSize = poleSize * (G / G0) ** (1 / order);
  const c = w0 === 0 ? 1 : w0 === 1 ? -1 : Math.cos(Math.PI * w0);
  // s = (1 - 2 c z^-1 + z^-2) / (1 - z^-2) maps each root s0 to those of
  // (1 - s0) z² - 2 c z + (1 + s0); for c = ±1 one of them is z = ±1 and cancels.
  const image = (s0: Complex): Complex[] => {
    const lead = new Complex(1 - s0.re, -s0.im);
    if (Math.abs(c) === 1) return [new Complex(c * (1 + s0.re), c * s0.im).divide(lead)];
    const root = new Complex(c * c - 1, 0).add(s0.multiply(s0)).sqrt();
    return [root, root.neg()].map((r) => new Complex(c, 0).add(r).divide(lead));
  };
  const zeros: Complex[] = [];
  const poles: Complex[] = [];
  let gain = new Complex(G0, 0);
  for (let i = 0; i < order; i++) {
    const angle = (Math.PI * (order + 1 + 2 * i)) / (2 * order);
    const real = 2 * i + 1 === order;
    const at = (r: number): Complex =>
      new Complex(r * Math.cos(angle), real ? 0 : r * Math.sin(angle));
    const [zero, pole] = [at(zeroSize), at(poleSize)];
    zeros.push(...image(zero));
    poles.push(...image(pole));
    gain = gain
      .multiply(new Complex(1 - zero.re, -zero.im))
      .divide(new Complex(1 - pole.re, -pole.im));
  }
  // Conjugate prototype roots give conjugate images; make the pairs exact for the pairing.
  return filter(zpk2sosNearest(symmetrize(zeros), symmetrize(poles), gain.re));
}

/** Replace nearly conjugate roots by exact conjugate pairs, and nearly real roots by real ones. */
function symmetrize(roots: readonly Complex[]): Complex[] {
  const out: Complex[] = [];
  for (const z of roots) {
    if (Math.abs(z.im) <= 1e-13 * Math.max(1, Math.abs(z.re))) out.push(new Complex(z.re, 0));
    else if (z.im > 0) out.push(z, new Complex(z.re, -z.im));
  }
  return out;
}
