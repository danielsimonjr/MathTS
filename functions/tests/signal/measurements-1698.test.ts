/**
 * Tests of the measurement rows of #1698: 12 bandpower, 15 db, 16 db2pow, 20 dutycycle, 22 enbw,
 * 23 envelope, 24 falltime, 28 instbw, 29 instfreq, 37 meanfreq, 38 medfreq, 39 midcross, 40 obw,
 * 41 overshoot, 44 peak2rms, 55 pow2db, 56 powerbw, 58 pulseperiod, 59 pulsesep, 60 pulsewidth,
 * 68 risetime, 72 rssq, 75 settlingtime, 76 sfdr, 77 sinad, 78 slewrate, 79 snr, 80-84 spectral
 * shape, 86 statelevels, 89 thd and 90 toi; and of rows 1 undershoot and 31 vectorstrength of
 * #1699.
 *
 * Oracles: SciPy (`envelope`, `vectorstrength`), Octave (`statelevels`, decibels, `rssq`), NumPy
 * formulas in the generator (bands, spectral shape), and closed forms: the crossing times of a
 * trapezoid with known corners, and the powers of tones with known amplitudes.
 */
import { describe, it, expect } from 'vitest';
import {
  bandpassEnvelope,
  bandpower,
  db,
  db2pow,
  dutycycle,
  enbw,
  envelope,
  falltime,
  instbw,
  instfreq,
  meanfreq,
  medfreq,
  midcross,
  obw,
  overshoot,
  peak2rms,
  pow2db,
  powerbw,
  pulseperiod,
  pulsesep,
  pulsewidth,
  risetime,
  rssq,
  settlingtime,
  sfdr,
  sinad,
  slewrate,
  snr,
  spectralCrest,
  spectralEntropy,
  spectralFlatness,
  spectralKurtosis,
  spectralSkewness,
  statelevels,
  thd,
  toi,
  undershoot,
  vectorstrength,
} from '../../src/index.js';
import {
  callRaw,
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
  type Cx,
} from './oracle-1698.js';

const { x } = spectralReference<{ x: number[] }>('signals');
const level = spectralReference<
  Record<
    | 'pow2db'
    | 'db2pow'
    | 'rssq'
    | 'peak2rms'
    | 'levels'
    | 'hist'
    | 'bins'
    | 'levels_mean'
    | 'levels_bounds'
    | 'clean'
    | 'enbw',
    number[]
  > & {
    envelope: Record<'analytic' | 'rms' | 'fir' | 'upper' | 'lower', number[]> & { mean: number };
    bandpass: Record<string, { envelope: number[]; residual: number[] | Cx[] }>;
  }
>('levels');

describe('decibels and levels (rows 15, 16, 22, 44, 55, 72)', () => {
  it('matches Octave', () => {
    expectClose(pow2db([0.001, 0.5, 1, 20, 1e6]), level.pow2db);
    expectClose(db2pow([-30, 0, 3, 47]), level.db2pow);
    expectClose([rssq(x)], level.rssq);
    expectClose([peak2rms(x)], level.peak2rms);
  });

  it('converts voltages with db', () => {
    // MATLAB: 10 log10(|U|^2 / R), and 10 log10(P) for 'power'.
    expectClose(db([-10, 0.1]), [20, -20]);
    expectClose(db(10, 'voltage', 2), 10 * Math.log10(50));
    expectClose(db(10, 50), 10 * Math.log10(2));
    expectClose(db(100, 'power'), 20);
    expect(pow2db(0)).toBe(-Infinity);
    expectRangeError(pow2db, -1);
    expectRangeError(db, 1, 'current');
    expectTypeError(db2pow, 'a');
  });

  it('works along an axis of a matrix', () => {
    const m = [
      [3, 1],
      [4, 1],
    ];
    expectClose(callRaw(rssq, m), [5, Math.SQRT2]);
    expectClose(callRaw(rssq, m, { axis: 1 }), [Math.sqrt(10), Math.sqrt(17)]);
    expectClose(callRaw(peak2rms, m), [4 / Math.sqrt(12.5), 1]);
  });

  it('gives the equivalent noise bandwidth of a window', () => {
    const w = Array.from({ length: 33 }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / 32));
    expectClose([enbw(w), enbw(w, 1000)], level.enbw);
    expect(enbw([1, 1, 1])).toBe(1);
    expectRangeError(enbw, [1, -1]);
  });
});

describe('vectorstrength (#1699 row 31, SciPy)', () => {
  const ref = spectralReference<{
    events: number[];
    one: [number, number];
    many: [number[], number[]];
  }>('vectorstrength');

  it('matches scipy.signal.vectorstrength', () => {
    const one = vectorstrength(ref.events, 1.1);
    expectClose([one.strength, one.phase], ref.one);
    const many = vectorstrength(ref.events, [1.1, 0.7, 2]);
    expectClose(many.strength, ref.many[0]);
    expectClose(many.phase, ref.many[1]);
    expectRangeError(vectorstrength, ref.events, 0);
    expectRangeError(vectorstrength, [], 1);
  });
});

describe('envelope and bandpassEnvelope (row 23)', () => {
  it('gives the analytic, FIR, RMS and peak envelopes', () => {
    const { mean, analytic, rms, fir, upper, lower } = level.envelope;
    const pairs = [
      [envelope(x), analytic],
      [envelope(x, { method: 'fir', length: 31 }), fir],
      [envelope(x, { method: 'rms', length: 8 }), rms],
    ] as const;
    for (const [actual, magnitude] of pairs) {
      expectClose(
        actual.upper,
        magnitude.map((v) => mean + v)
      );
      expectClose(
        actual.lower,
        magnitude.map((v) => mean - v)
      );
    }
    const peak = envelope(x, { method: 'peak', length: 11 });
    expectClose(peak.upper, upper, 1e-10);
    expectClose(peak.lower, lower, 1e-10);
  });

  it('matches scipy.signal.envelope', () => {
    const s = x.slice(0, 60);
    const z = spectralReference<{ z: Cx[] }>('subspace')
      .z.slice(0, 60)
      .map((v) => ({ re: v.re - 0.3, im: v.im }));
    const cases = {
      default: bandpassEnvelope(s),
      band: bandpassEnvelope(s, { band: [5, 22], residual: 'all' }),
      resampled: bandpassEnvelope(s, { band: [3, 25], nOut: 80 }),
      shorter: bandpassEnvelope(s, { band: [3, 17], nOut: 40, residual: 'all' }),
      squared: bandpassEnvelope(s, { band: [4, 20], squared: true, residual: null }),
      complex: callRaw(bandpassEnvelope, z, { band: [-10, 12], residual: 'all' }),
      complexUp: callRaw(bandpassEnvelope, z, { band: [-20, null], nOut: 90 }),
    };
    for (const [name, value] of Object.entries(cases)) {
      const actual = value as { envelope: number[]; residual?: unknown };
      expectClose(actual.envelope, level.bandpass[name].envelope, 1e-11);
      if (name === 'squared') expect(actual.residual).toBeUndefined();
      else expectClose(actual.residual, level.bandpass[name].residual, 1e-11);
    }
  });

  it('rejects wrong input', () => {
    expectTypeError(envelope, x, { method: 'rms' });
    expectRangeError(envelope, []);
    expectRangeError(envelope, x, { method: 'spline', length: 3 });
    expectRangeError(bandpassEnvelope, x, { band: [5, 5] });
    expectTypeError(bandpassEnvelope, x, { bpIn: [1, 5] });
  });
});

describe('statelevels (row 86, Octave)', () => {
  it('matches the histogram and the levels', () => {
    const r = statelevels(level.clean);
    expectClose(r.levels, level.levels);
    expect(r.histogram).toEqual(level.hist);
    expectClose(r.binLevels, level.bins);
    expectClose(statelevels(level.clean, { bins: 40, method: 'mean' }).levels, level.levels_mean);
    expectClose(
      statelevels(level.clean, { bins: 50, bounds: [-1, 6] }).levels,
      level.levels_bounds
    );
    expectRangeError(statelevels, [1]);
    expectRangeError(statelevels, level.clean, { bins: 1 });
    expectRangeError(statelevels, level.clean, { bounds: [2, 1] });
  });
});

describe('transition and pulse metrics (rows 20, 24, 39, 41, 58-60, 68, 75, 78; #1699 row 1)', () => {
  // Trapezoid of period 100: 0 until 10, a ramp to 1 at 20, 1 until 40, a ramp to 0 at 50.
  const at = (t: number): number => {
    const u = t % 100;
    if (u <= 10) return 0;
    if (u < 20) return (u - 10) / 10;
    if (u <= 40) return 1;
    return u < 50 ? (50 - u) / 10 : 0;
  };
  const pulse = Array.from({ length: 200 }, (_, t) => at(t));
  const levels = { stateLevels: [0, 1] as const };

  it('gives the crossing times of a trapezoid', () => {
    const rise = risetime(pulse, levels);
    expectClose(rise.duration, [8, 8]);
    expectClose(rise.lowerCross, [11, 111]);
    expectClose(rise.upperCross, [19, 119]);
    const fall = falltime(pulse, { ...levels, percentReferenceLevels: [20, 80] });
    expectClose(fall.duration, [6, 6]);
    expectClose(fall.upperCross, [42, 142]);
    expectClose(fall.lowerCross, [48, 148]);
    expectClose(slewrate(pulse, levels).rate, [0.1, -0.1, 0.1, -0.1]);
    expectClose(midcross(pulse, levels).crossings, [15, 45, 115, 145]);
    expectClose(midcross(pulse, { ...levels, midPercent: 30 }).crossings, [13, 47, 113, 147]);
  });

  it('uses the sample rate or the sample times', () => {
    expectClose(risetime(pulse, { ...levels, fs: 4 }).duration, [2, 2]);
    const times = pulse.map((_, i) => 5 + i / 10);
    expectClose(midcross(pulse, { ...levels, times }).crossings, [6.5, 9.5, 16.5, 19.5]);
  });

  it('measures the pulses', () => {
    expectClose(pulsewidth(pulse, levels).values, [30, 30]);
    expectClose(pulseperiod(pulse, levels).values, [100]);
    expectClose(pulsesep(pulse, levels).values, [70]);
    expectClose(dutycycle(pulse, levels).values, [0.3]);
    expectClose(pulsewidth(pulse, { ...levels, polarity: 'negative' }).values, [70]);
    expectClose(dutycycle(2e-6, 5e4), 0.1);
    expect(dutycycle(NaN, 5e4)).toBeNaN();
    expect(dutycycle(2e-6, NaN)).toBeNaN();
    expect(() => dutycycle(Infinity, 0)).toThrow(RangeError);
  });

  it('measures the aberrations and the settling time', () => {
    const ringing = pulse.slice(0, 60);
    ringing[22] = 1.15;
    ringing[25] = 0.93;
    ringing[7] = -0.04;
    expectClose(overshoot(ringing.slice(0, 40), levels).percent, [15]);
    expectClose(undershoot(ringing.slice(0, 40), levels).percent, [7]);
    const before = { ...levels, region: 'preshoot' } as const;
    expectClose(undershoot(ringing.slice(0, 40), before).percent, [4]);
    expectClose(overshoot(ringing.slice(0, 40), before).percent, [0]);
    // The last entry into 1 -+ 0.02 is on the line from 0.93 at 25 to 1 at 26.
    const settled = settlingtime(ringing, { ...levels, duration: 20 });
    expectClose(settled.instants[0], 25 + 0.05 / 0.07);
    expectClose(settled.duration[0], 10 + 0.05 / 0.07);
    expect(settlingtime(ringing.slice(0, 30), { ...levels, duration: 50 }).duration).toEqual([NaN]);
  });

  it('estimates the state levels when none are given', () => {
    // Octave statelevels gives 0.005 and 0.995 for the trapezoid: the bin centres.
    expectClose(risetime(pulse).duration, [0.8 * 9.9, 0.8 * 9.9], 1e-9);
  });

  it('gives empty results without a transition and rejects wrong input', () => {
    expect(risetime([0, 0, 1, 1], { stateLevels: [5, 9] }).duration).toEqual([]);
    expectRangeError(risetime, []);
    expectRangeError(risetime, pulse, { stateLevels: [1, 0] });
    expectRangeError(risetime, pulse, { percentReferenceLevels: [90, 10] });
    expectRangeError(midcross, pulse, { fs: 2, times: [1] });
    expectTypeError(settlingtime, pulse, {});
    expectRangeError(settlingtime, pulse, { duration: 0 });
    expectRangeError(pulsewidth, pulse, { polarity: 'up' });
    expectTypeError(slewrate, pulse, { Fs: 2 });
  });
});

describe('power bands (rows 12, 37, 38, 40, 56)', () => {
  const ref = spectralReference<
    Record<
      | 'power'
      | 'bandpower'
      | 'meanfreq'
      | 'total'
      | 'meanfreqBand'
      | 'medfreq'
      | 'medfreqBand'
      | 'gauss3dB'
      | 'gauss10dB',
      number
    > &
      Record<'obw' | 'obw80' | 'gaussF' | 'gaussP', number[]>
  >('bands');
  const fs = 100;

  it('integrates the periodogram', () => {
    expectClose(bandpower(x), ref.power);
    expectClose(bandpower(x, { fs, freqRange: [10, 25] }), ref.bandpower);
    const mean = meanfreq(x, { fs });
    expectClose([mean.frequency, mean.power], [ref.meanfreq, ref.total]);
    expectClose(meanfreq(x, { fs, freqRange: [10, 25] }).frequency, ref.meanfreqBand);
    expectClose(medfreq(x, { fs }).frequency, ref.medfreq);
    expectClose(medfreq(x, { fs, freqRange: [10, 25] }).frequency, ref.medfreqBand);
  });

  it('finds the occupied bandwidth', () => {
    const wide = obw(x, { fs });
    expectClose([wide.lo, wide.hi], ref.obw);
    expectClose(wide.bandwidth, ref.obw[1] - ref.obw[0]);
    const narrow = obw(x, { fs, percent: 80 });
    expectClose([narrow.lo, narrow.hi], ref.obw80);
  });

  it('finds the half-power width of a Gaussian density', () => {
    const density = { psd: ref.gaussP, frequencies: ref.gaussF };
    // 3e-4: the crossing is interpolated on a grid of 0.2 Hz (measured 2.3e-4).
    expectClose(powerbw(density).bandwidth, ref.gauss3dB, 3e-4);
    expectClose(powerbw(density, { dropDb: 10 }).bandwidth, ref.gauss10dB, 3e-4);
  });

  it('rejects wrong input', () => {
    expectRangeError(bandpower, [], { fs });
    expectRangeError(bandpower, x, { fs, freqRange: [10, 60] });
    expectRangeError(obw, x, { percent: 101 });
    expectRangeError(powerbw, x, { dropDb: -3 });
    expectTypeError(meanfreq, 'abc');
  });
});

describe('tone metrics (rows 76, 77, 79, 89, 90)', () => {
  // Coherent tones, so each power is A^2 / 2 to the accuracy of the Kaiser window (about 1e-9).
  const n = 2000;
  const fs = 1000;
  const tones = (...parts: [number, number][]): number[] =>
    Array.from({ length: n }, (_, i) =>
      parts.reduce((s, [a, f]) => s + a * Math.cos((2 * Math.PI * f * i) / fs + f), 0.3)
    );
  const decibel = (a: number): number => 20 * Math.log10(a / Math.SQRT2);

  it('gives the harmonic distortion', () => {
    const signal = tones([2, 50], [0.02, 100], [0.01, 150]);
    const r = thd(signal, { fs, harmonics: 3 });
    expectClose(r.thd, 10 * Math.log10((0.02 ** 2 + 0.01 ** 2) / 4), 1e-6);
    expectClose(r.harmonicPower, [decibel(2), decibel(0.02), decibel(0.01)], 1e-6);
    expectClose(r.harmonicFrequency, [50, 100, 150], 1e-6);
  });

  it('folds an aliased harmonic', () => {
    // The second harmonic of 300 Hz is 600 Hz, which folds to 400 Hz.
    const signal = tones([1, 300], [0.1, 400]);
    expect(thd(signal, { fs, harmonics: 2 }).harmonicPower[1]).toBeNaN();
    expectClose(thd(signal, { fs, harmonics: 2, aliased: true }).thd, -20, 1e-6);
  });

  it('gives the spurious-free range and the distance limit', () => {
    const signal = tones([1, 100], [0.05, 130], [0.01, 210]);
    const r = sfdr(signal, { fs });
    expectClose(r.sfdr, 20 * Math.log10(20), 1e-6);
    expectClose(r.spurFrequency, 130, 1e-6);
    expectClose(sfdr(signal, { fs, minSpurDistance: 60 }).sfdr, 40, 1e-6);
  });

  it('separates the noise from the distortion', () => {
    // Alternating +-s has all its power s^2 at the Nyquist frequency.
    const signal = tones([1, 90], [0.1, 180]).map((v, i) => v + (i % 2 === 0 ? 0.01 : -0.01));
    expectClose(snr(signal, { fs }).snr, 10 * Math.log10(0.5 / 1e-4), 1e-5);
    expectClose(sinad(signal, { fs }).sinad, 10 * Math.log10(0.5 / (0.005 + 1e-4)), 1e-5);
    // Two-input form: the ratio of the sums of squares.
    expectClose(snr([3, 4], [1, 2]).snr, 10 * Math.log10(5));
  });

  it('gives the third-order intercept', () => {
    const r = toi(tones([1, 100], [1, 120], [0.01, 80], [0.01, 140]), { fs });
    expectClose(r.intermodFrequency, [80, 140], 1e-6);
    // P = -3.01 dB, P3 = -43.01 dB: P + (P - P3) / 2.
    expectClose(r.oip3, decibel(1) + 20, 1e-6);
  });

  it('rejects wrong input', () => {
    expectRangeError(thd, [0, 0, 0, 0]);
    expectRangeError(snr, [1, 2], [1]);
    expectRangeError(sfdr, tones([1, 100]), { minSpurDistance: -1 });
    expectRangeError(sinad, [1, NaN, 2, 3]);
    expectTypeError(toi, 'abc');
  });
});

describe('spectral shape (rows 80-84) and instantaneous frequency (rows 28, 29)', () => {
  const ref = spectralReference<
    Record<
      | 'crest'
      | 'entropy'
      | 'flatness'
      | 'kurtosis'
      | 'skewness'
      | 'centroid'
      | 'spread'
      | 'hilbert'
      | 'tfF'
      | 'tfMean'
      | 'tfWidth',
      number[]
    > & { tf: number[][] }
  >('shape');

  it('uses a 30 ms Hamming window every 10 ms', () => {
    expectClose(spectralCrest(x, 1000).crest, ref.crest);
    expectClose(spectralEntropy(x, 1000), ref.entropy);
    expectClose(spectralFlatness(x, 1000).flatness, ref.flatness);
    const k = spectralKurtosis(x, 1000);
    expectClose(k.kurtosis, ref.kurtosis);
    expectClose(k.centroid, ref.centroid);
    expectClose(k.spread, ref.spread);
    expectClose(spectralSkewness(x, 1000).skewness, ref.skewness);
  });

  it('gives the moments of a time-frequency distribution', () => {
    const tf = { power: ref.tf, frequencies: ref.tfF, times: [0, 1, 2, 3] };
    const f = instfreq(tf);
    expectClose(f.frequency, ref.tfMean);
    expect(f.times).toEqual([0, 1, 2, 3]);
    expectClose(instbw(tf).bandwidth, ref.tfWidth);
    expectClose(
      instbw(tf, { scaleFactor: 2 }).bandwidth,
      ref.tfWidth.map((v) => 2 * v)
    );
  });

  it('differentiates the phase of the analytic signal', () => {
    expectClose(instfreq(x, { fs: 100, method: 'hilbert' }).frequency, ref.hilbert, 1e-11);
    const tone = Array.from({ length: 400 }, (_, i) => Math.cos(2 * Math.PI * 0.12 * i));
    const { frequency } = instfreq(tone);
    // The moment of a windowed tone is its frequency to the leakage of the window.
    for (const v of frequency) expect(Math.abs(v - 0.12)).toBeLessThan(2e-3);
  });

  it('rejects wrong input', () => {
    expectRangeError(spectralCrest, x, 0);
    expectRangeError(spectralEntropy, [], 1000);
    expectRangeError(spectralFlatness, [[1, 2]], [0, 1, 2]);
    expectRangeError(spectralKurtosis, x, 1000, { noverlap: 30 });
    expectRangeError(instfreq, x, { method: 'zero' });
    expectTypeError(instbw, 'abc');
  });
});
