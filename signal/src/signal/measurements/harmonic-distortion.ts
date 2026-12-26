/**
 * Tone measurements: `snr`, `sinad`, `thd`, `sfdr` and `toi` (MATLAB Signal Processing Toolbox).
 *
 * The method is the documented one: the mean of the signal is removed, its modified periodogram
 * is taken with a Kaiser window (`beta = 38`), and a tone is the peak near its frequency together
 * with the bins on which the spectrum falls away from the peak on both sides. The noise of the
 * bins that hold tones is estimated as the median of the other bins.
 *
 * @packageDocumentation
 */
import { averagedCrossSpectrum, planSegments } from '../spectral/averaged-spectrum.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { enbw } from './decibels.js';
import { densityOfObject, type Density, type SignalOrSpectrum } from './power-bands.js';

/** Options of the tone measurements. */
export interface ToneOptions {
  /** Sample rate in Hz (default 1). */
  fs?: number;
  /**
   * Resolution bandwidth of a power spectrum in Hz. It is needed for a spectrum object that comes
   * from `scaling: 'spectrum'`, and must be left out for a density.
   */
  rbw?: number;
}

/** Options for {@link snr} and {@link thd}. */
export interface HarmonicOptions extends ToneOptions {
  /** Number of harmonics, the fundamental included (default 6). */
  harmonics?: number;
  /** Also count harmonics that are aliased into `[0, fs/2]` (default `false`). */
  aliased?: boolean;
}

/** Options for {@link sfdr}. */
export interface SfdrOptions extends ToneOptions {
  /** Ignore spurs that are closer to the carrier than this distance in Hz (default 0). */
  minSpurDistance?: number;
}

/** Ratio and noise power of {@link snr}. */
export interface SnrResult {
  /** Signal-to-noise ratio in dBc. */
  snr: number;
  /** Total noise power in dB. */
  noisePower: number;
}

/** Ratio and total noise and distortion power of {@link sinad}. */
export interface SinadResult {
  /** Signal to noise and distortion ratio in dBc. */
  sinad: number;
  /** Total noise and distortion power in dB. */
  noiseDistortionPower: number;
}

/** Distortion and harmonics of {@link thd}. */
export interface ThdResult {
  /** Total harmonic distortion in dBc. */
  thd: number;
  /** Power of the fundamental and of each harmonic in dB (`NaN` when it is not in band). */
  harmonicPower: number[];
  /** Frequency of the fundamental and of each harmonic (`NaN` when it is not in band). */
  harmonicFrequency: number[];
}

/** Dynamic range and largest spur of {@link sfdr}. */
export interface SfdrResult {
  /** Spurious-free dynamic range in dB. */
  sfdr: number;
  /** Power of the largest spur in dB. */
  spurPower: number;
  /** Frequency of the largest spur. */
  spurFrequency: number;
}

/** Intercept point and tones of {@link toi}. */
export interface ToiResult {
  /** Output third-order intercept point in dB. */
  oip3: number;
  /** Power of the two fundamentals in dB. */
  fundamentalPower: [number, number];
  /** Frequency of the two fundamentals. */
  fundamentalFrequency: [number, number];
  /** Power of the products at `2 f1 - f2` and `2 f2 - f1` in dB. */
  intermodPower: [number, number];
  /** Frequency of the two products. */
  intermodFrequency: [number, number];
}

/** Density, its resolution bandwidth and its bin width. */
interface ToneSpectrum extends Density {
  rbw: number;
}

interface Tone {
  power: number;
  frequency: number;
  /** First and last bin of the tone. */
  left: number;
  right: number;
}

const toDb = (power: number): number => 10 * Math.log10(power);

/** Kaiser (`beta = 38`) periodogram density of the signal without its mean. */
function toneSpectrum(fn: string, x: unknown, opts: Partial<ToneOptions>): ToneSpectrum {
  const given = densityOfObject(fn, x);
  if (given !== undefined) {
    if (opts.fs !== undefined) throw new RangeError(`${fn}: fs applies to a signal input only`);
    const { psd, f } = given;
    const spacing = (f[f.length - 1] - f[0]) / (f.length - 1);
    if (opts.rbw === undefined) return { psd: psd.slice(), f, rbw: spacing };
    const rbw = positiveNumber(fn, 'rbw', opts.rbw);
    // A power spectrum is the density times the resolution bandwidth.
    return { psd: psd.map((v) => v / rbw), f, rbw };
  }
  if (opts.rbw !== undefined) throw new RangeError(`${fn}: rbw applies to a spectrum input only`);
  const samples = finiteSignal(fn, x, 'x', 4);
  const fs = positiveNumber(fn, 'fs', opts.fs ?? 1);
  const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
  const centered = samples.map((v) => v - mean);
  const plan = planSegments(
    fn,
    samples.length,
    { fs },
    {
      nperseg: samples.length,
      noverlap: () => 0,
      window: ['kaiser', 38],
      periodic: false,
      detrend: false,
    }
  );
  const { re, frequencies } = averagedCrossSpectrum(fn, centered, centered, plan);
  return { psd: re, f: frequencies, rbw: enbw(plan.win, fs) };
}

/**
 * Tone at `target`, or the strongest one. The peak is the largest of the bin nearest to `target`
 * and its two neighbours; the tone goes on while the density falls on each side. The power is the
 * integral over these bins, at least the peak density times the resolution bandwidth.
 */
function findTone(s: ToneSpectrum, target?: number): Tone | undefined {
  const { psd, f, rbw } = s;
  const n = psd.length;
  let peak: number;
  if (target === undefined) {
    peak = psd.indexOf(Math.max(...psd));
  } else {
    if (target < f[0] || target > f[n - 1]) return undefined;
    let nearest = 0;
    f.forEach((v, i) => {
      if (Math.abs(v - target) < Math.abs(f[nearest] - target)) nearest = i;
    });
    peak = nearest;
    for (const i of [nearest - 1, nearest + 1]) {
      if (i >= 0 && i < n && psd[i] > psd[peak]) peak = i;
    }
  }
  let left = peak;
  while (left > 0 && psd[left - 1] <= psd[left]) left--;
  let right = peak;
  while (right < n - 1 && psd[right + 1] <= psd[right]) right++;
  let sum = 0;
  let moment = 0;
  let power = 0;
  const mean = (f[n - 1] - f[0]) / (n - 1);
  for (let i = left; i <= right; i++) {
    sum += psd[i];
    moment += psd[i] * f[i];
    power += psd[i] * (i + 1 < n ? f[i + 1] - f[i] : mean);
  }
  return {
    power: Math.max(power, rbw * psd[peak]),
    frequency: sum === 0 ? f[peak] : moment / sum,
    left,
    right,
  };
}

/** Remove the DC peak: the density falls away from bin 0 as long as it is a tone at DC. */
function clearDc(s: ToneSpectrum): void {
  // The one-sided density counts bin 0 once and its neighbours twice.
  const doubled = s.psd.slice();
  if (s.f[0] === 0) doubled[0] *= 2;
  const dc = findTone({ ...s, psd: doubled }, s.f[0]);
  if (dc === undefined) return;
  for (let i = dc.left; i <= dc.right; i++) s.psd[i] = 0;
}

function clearTone(s: ToneSpectrum, tone: Tone): void {
  for (let i = tone.left; i <= tone.right; i++) s.psd[i] = 0;
}

/** Total power of the density by the rectangle rule. */
function totalPower({ psd, f }: Density): number {
  const n = f.length;
  const mean = (f[n - 1] - f[0]) / (n - 1);
  return psd.reduce((s, v, i) => s + v * (i + 1 < n ? f[i + 1] - f[i] : mean), 0);
}

/**
 * Noise power after the tones are cleared: the cleared bins get the median of the others, but
 * never more than they had before.
 */
function noisePower(cleared: ToneSpectrum, original: readonly number[]): number {
  const rest = cleared.psd.filter((v) => v > 0).sort((a, b) => a - b);
  const mid = rest.length >> 1;
  const floor =
    rest.length === 0 ? 0 : rest.length % 2 === 1 ? rest[mid] : (rest[mid - 1] + rest[mid]) / 2;
  const psd = cleared.psd.map((v, i) => Math.min(v === 0 ? floor : v, original[i]));
  return totalPower({ psd, f: cleared.f });
}

function requireTone(fn: string, tone: Tone | undefined): Tone {
  if (tone === undefined || !(tone.power > 0)) {
    throw new RangeError(`${fn}: the input has no tone; it is constant or all zeros`);
  }
  return tone;
}

/** Frequency of harmonic `h`, folded into `[0, fs/2]` when `aliased`, or `undefined`. */
function harmonicTarget(
  s: Density,
  fundamental: number,
  h: number,
  aliased: boolean
): number | undefined {
  const nyquist = s.f[s.f.length - 1];
  const target = h * fundamental;
  if (target <= nyquist) return target;
  if (!aliased) return undefined;
  const folded = target % (2 * nyquist);
  return folded > nyquist ? 2 * nyquist - folded : folded;
}

/**
 * Signal-to-noise ratio in dBc — MATLAB `snr`.
 *
 * With one input the signal is the strongest tone; DC, the tone and its harmonics are not noise.
 * With a noise vector `y` the ratio is that of the root sums of squares, `20 log10(rssq(x) /
 * rssq(y))`.
 *
 * @param x - Real signal, or a one-sided spectrum object `{ psd, frequencies }`
 * @param opts - {@link HarmonicOptions}, or the noise vector `y`
 * @returns `{ snr, noisePower }`
 */
export function snr(x: SignalOrSpectrum, opts?: HarmonicOptions | SignalInput): SnrResult {
  const fn = 'snr';
  if (opts !== undefined && isVectorLike(opts)) {
    const signal = finiteSignal(fn, x);
    const noise = finiteSignal(fn, opts, 'y');
    if (signal.length !== noise.length) {
      throw new RangeError(`${fn}: x and y must have the same length`);
    }
    const power = (v: readonly number[]): number => v.reduce((s, e) => s + e * e, 0);
    return {
      snr: toDb(power(signal) / power(noise)),
      noisePower: toDb(power(noise) / noise.length),
    };
  }
  const o = checkOptions(fn, opts, ['fs', 'rbw', 'harmonics', 'aliased']);
  const count = integerInRange(fn, 'harmonics', o.harmonics ?? 6, 1);
  const s = toneSpectrum(fn, x, o);
  const original = s.psd.slice();
  clearDc(s);
  const tone = requireTone(fn, findTone(s));
  clearTone(s, tone);
  for (let h = 2; h <= count; h++) {
    const target = harmonicTarget(s, tone.frequency, h, o.aliased ?? false);
    const harmonic = target === undefined ? undefined : findTone(s, target);
    if (harmonic !== undefined) clearTone(s, harmonic);
  }
  const noise = noisePower(s, original);
  return { snr: toDb(tone.power / noise), noisePower: toDb(noise) };
}

/** Whether the second argument of {@link snr} is a vector and not an options object. */
function isVectorLike(v: HarmonicOptions | SignalInput): v is SignalInput {
  return Array.isArray(v) || ArrayBuffer.isView(v) || 'toArray' in v;
}

/**
 * Signal to noise and distortion ratio in dBc — MATLAB `sinad`: everything except DC and the
 * strongest tone is noise or distortion.
 *
 * @param x - Real signal, or a one-sided spectrum object
 * @param opts - {@link ToneOptions}
 * @returns `{ sinad, noiseDistortionPower }`
 */
export function sinad(x: SignalOrSpectrum, opts?: ToneOptions): SinadResult {
  const o = checkOptions('sinad', opts, ['fs', 'rbw']);
  const s = toneSpectrum('sinad', x, o);
  const original = s.psd.slice();
  clearDc(s);
  const tone = requireTone('sinad', findTone(s));
  clearTone(s, tone);
  const noise = noisePower(s, original);
  return { sinad: toDb(tone.power / noise), noiseDistortionPower: toDb(noise) };
}

/**
 * Total harmonic distortion in dBc — MATLAB `thd`: the power of the harmonics 2 to `harmonics`
 * relative to the strongest tone.
 *
 * @param x - Real signal, or a one-sided spectrum object
 * @param opts - {@link HarmonicOptions}
 * @returns `{ thd, harmonicPower, harmonicFrequency }`
 */
export function thd(x: SignalOrSpectrum, opts?: HarmonicOptions): ThdResult {
  const o = checkOptions('thd', opts, ['fs', 'rbw', 'harmonics', 'aliased']);
  const count = integerInRange('thd', 'harmonics', o.harmonics ?? 6, 2);
  const s = toneSpectrum('thd', x, o);
  clearDc(s);
  const tone = requireTone('thd', findTone(s));
  const powers = [tone.power];
  const frequencies = [tone.frequency];
  for (let h = 2; h <= count; h++) {
    const target = harmonicTarget(s, tone.frequency, h, o.aliased ?? false);
    const harmonic = target === undefined ? undefined : findTone(s, target);
    powers.push(harmonic?.power ?? NaN);
    frequencies.push(harmonic?.frequency ?? NaN);
  }
  const distortion = powers.slice(1).reduce((sum, p) => sum + (Number.isNaN(p) ? 0 : p), 0);
  return {
    thd: toDb(distortion / tone.power),
    harmonicPower: powers.map(toDb),
    harmonicFrequency: frequencies,
  };
}

/**
 * Spurious-free dynamic range in dB — MATLAB `sfdr`: the power of the strongest tone relative to
 * the strongest other component of the spectrum, DC not included.
 *
 * @param x - Real signal, or a one-sided spectrum object
 * @param opts - {@link SfdrOptions}
 * @returns `{ sfdr, spurPower, spurFrequency }`
 */
export function sfdr(x: SignalOrSpectrum, opts?: SfdrOptions): SfdrResult {
  const o = checkOptions('sfdr', opts, ['fs', 'rbw', 'minSpurDistance']);
  const distance = o.minSpurDistance ?? 0;
  if (typeof distance !== 'number' || !(distance >= 0) || !Number.isFinite(distance)) {
    throw new RangeError('sfdr: minSpurDistance must be a finite number >= 0');
  }
  const s = toneSpectrum('sfdr', x, o);
  clearDc(s);
  const tone = requireTone('sfdr', findTone(s));
  clearTone(s, tone);
  s.f.forEach((f, i) => {
    if (Math.abs(f - tone.frequency) < distance) s.psd[i] = 0;
  });
  const at = s.psd.indexOf(Math.max(...s.psd));
  const spur = requireTone('sfdr', findTone(s, s.f[at]));
  return {
    sfdr: toDb(tone.power / spur.power),
    spurPower: toDb(spur.power),
    spurFrequency: spur.frequency,
  };
}

/**
 * Output third-order intercept point of a two-tone signal in dB — MATLAB `toi`:
 * `P + (P - P3) / 2` with the mean powers of the two strongest tones and of the products at
 * `2 f1 - f2` and `2 f2 - f1`.
 *
 * @param x - Real two-tone signal, or its one-sided spectrum object
 * @param opts - {@link ToneOptions}
 * @returns Intercept point, and the powers and frequencies of the four tones. The intercept is
 *   `NaN` when a product is outside `[0, fs/2]`
 */
export function toi(x: SignalOrSpectrum, opts?: ToneOptions): ToiResult {
  const o = checkOptions('toi', opts, ['fs', 'rbw']);
  const s = toneSpectrum('toi', x, o);
  clearDc(s);
  const strongest = requireTone('toi', findTone(s));
  clearTone(s, strongest);
  const second = requireTone('toi', findTone(s));
  clearTone(s, second);
  const [a, b] =
    strongest.frequency <= second.frequency ? [strongest, second] : [second, strongest];
  const low = findTone(s, 2 * a.frequency - b.frequency);
  const high = findTone(s, 2 * b.frequency - a.frequency);
  const fundamentalPower: [number, number] = [toDb(a.power), toDb(b.power)];
  const intermodPower: [number, number] = [toDb(low?.power ?? NaN), toDb(high?.power ?? NaN)];
  const p1 = (fundamentalPower[0] + fundamentalPower[1]) / 2;
  const p3 = (intermodPower[0] + intermodPower[1]) / 2;
  return {
    oip3: p1 + (p1 - p3) / 2,
    fundamentalPower,
    fundamentalFrequency: [a.frequency, b.frequency],
    intermodPower,
    intermodFrequency: [low?.frequency ?? NaN, high?.frequency ?? NaN],
  };
}
