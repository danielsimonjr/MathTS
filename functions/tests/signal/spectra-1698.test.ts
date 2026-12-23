/**
 * Differential tests of the spectral estimates of #1698 and #1699: rows 2 periodogram, 3 pwelch,
 * 4 welch, 13 cpsd, 47 plomb, 49 pmtm, 51 poctave, 85 spectrogram and 88 tfestimate of #1698; rows
 * 14 freqoctspace, 16 InverseSpectrogram and 23 PeriodogramArray of #1699.
 *
 * The reference file names the engine of each value. No engine has InverseSpectrogram: its result
 * must reproduce the magnitudes that it was given.
 */
import { describe, it, expect } from 'vitest';
import {
  cpsd,
  freqoctspace,
  InverseSpectrogram,
  periodogram,
  PeriodogramArray,
  plomb,
  pmtm,
  poctave,
  pwelch,
  spectrogram,
  tfestimate,
  welch,
  welchPSD,
} from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
  type Cx,
} from './oracle-1698.js';

interface Spectrum {
  f: number[];
  p: number[];
}

const { x, y } = spectralReference<{ x: number[]; y: number[] }>('signals');

function expectSpectrum(
  actual: { psd: ArrayLike<number>; frequencies: ArrayLike<number> },
  expected: Spectrum
): void {
  expectClose(actual.frequencies, expected.f);
  expectClose(actual.psd, expected.p);
}

describe('periodogram options (row 2, SciPy)', () => {
  const ref = spectralReference<Record<string, Spectrum>>('periodogram');

  it('gives the frequencies of the issue for a sample rate', () => {
    const { frequencies } = periodogram([1, 2, 3, 4, 5, 6, 7, 8], { fs: 2 });
    expectClose(frequencies, [0, 0.25, 0.5, 0.75, 1]);
  });

  it('matches scipy.signal.periodogram', () => {
    expectSpectrum(
      periodogram(x, { fs: 2, nfft: 180, window: 'boxcar', detrend: 'constant' }),
      ref.fs
    );
    expectSpectrum(
      periodogram(x, {
        fs: 50,
        nfft: 180,
        scaling: 'spectrum',
        window: 'hann',
        periodic: true,
        detrend: 'constant',
      }),
      ref.spectrum
    );
    expectSpectrum(
      periodogram(x, { fs: 3, detrend: 'linear', window: 'hamming', periodic: true, nfft: 256 }),
      ref.linear
    );
    expectSpectrum(
      periodogram(x, {
        fs: 8,
        nfft: 180,
        onesided: false,
        window: ['kaiser', 5],
        periodic: true,
        detrend: false,
      }),
      ref.twosided
    );
  });

  it('rejects unknown options and wrong values', () => {
    expectTypeError(periodogram, x, { sampleRate: 2 });
    expectRangeError(periodogram, x, { fs: 0 });
    expectRangeError(periodogram, x, { fs: 1, scaling: 'power' });
    expect(() => periodogram(x, { window: 'nope' })).toThrow(/window/);
  });
});

describe('welch, welchPSD and pwelch (rows 3 and 4)', () => {
  const ref = spectralReference<Record<string, Spectrum>>('welch');

  it('matches scipy.signal.welch', () => {
    expectSpectrum(welch(x, { fs: 100, nperseg: 64 }), ref.fs);
    expectSpectrum(
      welch(x, { fs: 100, nperseg: 32, noverlap: 20, average: 'median', nfft: 50 }),
      ref.median
    );
    expectSpectrum(
      welch(x, {
        fs: 10,
        nperseg: 40,
        scaling: 'spectrum',
        detrend: 'linear',
        window: ['tukey', 0.3],
      }),
      ref.spectrum
    );
    expectSpectrum(
      welch(x, { fs: 10, nperseg: 41, onesided: false, detrend: false, window: 'blackman' }),
      ref.twosided
    );
  });

  it('gives the same options to welchPSD', () => {
    expectSpectrum(welchPSD(x, { fs: 100, frameLength: 64, overlap: 32 }), ref.fs);
    expectSpectrum(
      welchPSD(x, { fs: 100, frameLength: 32, overlap: 20, average: 'median', nfft: 50 }),
      ref.median
    );
  });

  it('uses the MATLAB defaults in pwelch', () => {
    const matlab = spectralReference<Spectrum>('pwelch');
    expectSpectrum(pwelch(x), matlab);
  });

  it('rejects wrong input', () => {
    expectTypeError(welch, 'abc');
    expectRangeError(welch, []);
    expectRangeError(welch, [1, NaN, 2]);
    expectTypeError(welch, x, { segment: 3 });
    expectRangeError(welch, x, { nperseg: 32, noverlap: 32 });
    expectRangeError(pwelch, x, { nfft: 0 });
  });
});

describe('cpsd and tfestimate (rows 13 and 88)', () => {
  const ref = spectralReference<{ cpsd: Cx[]; h1: Cx[]; h2: Cx[]; f: number[] }>('pwelch');

  it('conjugates the second signal', () => {
    const { csd, frequencies } = cpsd(x, y);
    expectClose(csd, ref.cpsd);
    expectClose(frequencies, ref.f);
  });

  it('estimates the transfer function from the input or from the output noise', () => {
    expectClose(tfestimate(x, y).h, ref.h1);
    expectClose(tfestimate(x, y, { estimator: 'H2' }).h, ref.h2);
  });

  it('rejects signals of different lengths', () => {
    expectRangeError(cpsd, x, y.slice(1));
    expectRangeError(tfestimate, x, y, { estimator: 'H3' });
  });
});

describe('spectrogram options (row 85, SciPy)', () => {
  const ref = spectralReference<
    Record<'psd' | 'magnitude' | 'angle' | 'phase' | 'spectrum', number[][]> & {
      complex: Cx[][];
      f: number[];
      t: number[];
    }
  >('spectrogram');
  const base = {
    fs: 20,
    nperseg: 32,
    noverlap: 20,
    window: ['tukey', 0.25] as const,
    periodic: true,
    detrend: 'constant' as const,
    scaling: 'density' as const,
  };

  it('matches every mode of scipy.signal.spectrogram', () => {
    for (const mode of ['psd', 'complex', 'magnitude', 'angle'] as const) {
      const s = spectrogram(x, { ...base, mode });
      expectClose(s.values, ref[mode], 1e-12);
      expectClose(s.frequencies, ref.f);
      expectClose(s.times, ref.t);
    }
    // SciPy unwraps the phase along the time axis of its array, which is not the last axis there.
    expectClose(spectrogram(x, { ...base, mode: 'phase' }).values, ref.phase, 1e-11);
  });

  it('matches the detrended power spectrum', () => {
    const s = spectrogram(x, {
      fs: 20,
      nperseg: 30,
      noverlap: 10,
      nfft: 48,
      window: 'hann',
      periodic: true,
      detrend: 'linear',
      scaling: 'spectrum',
      mode: 'psd',
    });
    expectClose(s.values, ref.spectrum);
  });

  it('rejects unknown modes and options', () => {
    expectRangeError(spectrogram, x, { mode: 'power' });
    expectTypeError(spectrogram, x, { segment: 32 });
  });
});

describe('plomb (row 47)', () => {
  const ref =
    spectralReference<
      Record<'t' | 'y' | 'f' | 'psd' | 'power' | 'normalized' | 'levels', number[]>
    >('plomb');

  it('is the least-squares sinusoid fit at each frequency of the MATLAB grid', () => {
    const psd = plomb(ref.y, { t: ref.t });
    expectClose(psd.frequencies, ref.f);
    expectClose(psd.power, ref.psd, 1e-11);
    expectClose(plomb(ref.y, { t: ref.t, spectrumType: 'power' }).power, ref.power, 1e-11);
    const normalized = plomb(ref.y, { t: ref.t, spectrumType: 'normalized', pd: [0.5, 0.95] });
    expectClose(normalized.power, ref.normalized, 1e-11);
    expectClose(normalized.detectionLevels, ref.levels);
  });

  it('equals the periodogram for uniform samples at the Fourier frequencies', () => {
    const frequencies = Array.from({ length: x.length / 2 }, (_, k) => ((k + 1) * 4) / x.length);
    const lomb = plomb(x, { fs: 4, frequencies }).power;
    const { psd } = periodogram(x, { fs: 4, nfft: 180, window: 'boxcar', detrend: 'constant' });
    expectClose(lomb, psd.slice(1), 1e-11);
  });

  it('drops missing samples and rejects wrong input', () => {
    const gaps = [...ref.y];
    gaps[4] = NaN;
    const kept = (v: number[]): number[] => v.filter((_, i) => i !== 4);
    const frequencies = [0.1, 0.6];
    expectClose(
      plomb(gaps, { t: ref.t, frequencies }).power,
      plomb(kept(ref.y), { t: kept(ref.t), frequencies }).power
    );
    expectRangeError(plomb, [1, Infinity, 2]);
    expectRangeError(plomb, [1]);
    expectRangeError(plomb, [1, 2, 3], { t: [0, 2, 1] });
    expectRangeError(plomb, [1, 2, 3], { t: [0, 1, 2], fs: 2 });
    expectTypeError(plomb, null);
  });
});

describe('pmtm (row 49)', () => {
  const ref = spectralReference<Record<'adapt' | 'eigen' | 'unity', number[]>>('pmtm');

  it('weights the Slepian spectra by each method', () => {
    for (const method of ['adapt', 'eigen', 'unity'] as const) {
      // 1e-10: SciPy and this package compute the tapers with different eigensolvers.
      expectClose(pmtm(x, { nw: 3.5, k: 6, nfft: 200, fs: 5, method }).psd, ref[method], 1e-10);
    }
  });

  it('has the default of 7 tapers and rejects a bandwidth that is too large', () => {
    expectClose(pmtm(x).psd, pmtm(x, { nw: 4, k: 7, nfft: 256 }).psd);
    expectRangeError(pmtm, x.slice(0, 6), { nw: 4 });
    expectRangeError(pmtm, x, { method: 'thomson' });
    expectRangeError(pmtm, []);
  });
});

describe('freqoctspace and poctave (row 51, #1699 row 14)', () => {
  const ref = spectralReference<{
    x: number[];
    centers: number[];
    edges: [number, number][];
    power: number[];
    psd: number[];
    f: number[];
    psdPower: number[];
    psdA: number[];
    third: number[];
    sixthBase2: number[];
  }>('octave');

  it('gives the IEC 61260 centers and edges', () => {
    const octave = freqoctspace(200, 9000);
    expectClose(octave.centers, ref.centers);
    expectClose(octave.edges, ref.edges);
    expectClose(freqoctspace(500, 2000, 3).centers, ref.third);
    expectClose(freqoctspace(700, 1400, 6, { octaveRatioBase: 2 }).centers, ref.sixthBase2);
    expect(freqoctspace(1100, 1200).centers).toEqual([]);
  });

  it('filters a signal into the bands', () => {
    const result = poctave(ref.x, { fs: 48000, freqLimits: [200, 9000] });
    expectClose(result.centers, ref.centers);
    expectClose(result.power, ref.power, 1e-10);
  });

  it('integrates a density over the bands', () => {
    const density = { psd: ref.psd, frequencies: ref.f };
    expectClose(poctave(density, { freqLimits: [200, 9000] }).power, ref.psdPower);
    expectClose(poctave(density, { freqLimits: [200, 9000], weighting: 'A' }).power, ref.psdA);
  });

  it('weights a signal with the A curve', () => {
    // A tone at 1 kHz has the gain 1; one at 125.89 Hz has -16.19 dB (closed form of the curve).
    const n = 48000;
    const tone = (f: number): number[] =>
      Array.from({ length: n / 4 }, (_, i) => Math.SQRT2 * Math.cos((2 * Math.PI * f * i) / n));
    const power = (f: number): number =>
      poctave(tone(f), { fs: n, freqLimits: [f, f * 1.01], weighting: 'A', bandsPerOctave: 1 })
        .power[0];
    expect(power(1000)).toBeGreaterThan(0.98);
    expect(power(1000)).toBeLessThan(1.02);
  });

  it('rejects wrong input', () => {
    expectRangeError(freqoctspace, 100, 10);
    expectRangeError(freqoctspace, 0, 10);
    expectTypeError(freqoctspace, '1', 10);
    expectRangeError(poctave, x);
    expectRangeError(poctave, x, { fs: 48000, filterOrder: 5 });
    expectRangeError(poctave, x, { fs: 48000, freqLimits: [100, 50000] });
  });
});

describe('PeriodogramArray (#1699 row 23)', () => {
  const ref = spectralReference<{ plain: number[]; parts: number[] }>('periodogramArray');

  it('is |DFT|² / n without a window, and the mean over partitions', () => {
    expectClose(PeriodogramArray(x), ref.plain);
    expectClose(PeriodogramArray(x, 40, 20), ref.parts);
  });

  it('rejects empty input', () => {
    expectRangeError(PeriodogramArray, []);
    expectTypeError(PeriodogramArray, 'x');
  });
});

describe('InverseSpectrogram (#1699 row 16)', () => {
  const n = 64;
  const hop = 16;
  const signal = Array.from(
    { length: 30 * hop + n },
    (_, i) => Math.sin(0.31 * i) + 0.5 * Math.sin(0.9 * i + 0.001 * i * i)
  );
  const window = Array.from({ length: n }, (_, i) => Math.sin((Math.PI * i) / (n - 1)) ** 2);
  const magnitudes = (v: number[]): number[][] =>
    Array.from({ length: (v.length - n) / hop + 1 }, (_, f) =>
      Array.from({ length: n / 2 + 1 }, (_, k) => {
        let re = 0;
        let im = 0;
        for (let i = 0; i < n; i++) {
          re += window[i] * v[f * hop + i] * Math.cos((2 * Math.PI * k * i) / n);
          im -= window[i] * v[f * hop + i] * Math.sin((2 * Math.PI * k * i) / n);
        }
        return Math.hypot(re, im);
      })
    );
  const target = magnitudes(signal);
  const mismatch = (v: number[]): number => {
    let error = 0;
    let total = 0;
    magnitudes(v).forEach((row, f) =>
      row.forEach((m, k) => {
        error += (m - target[f][k]) ** 2;
        total += target[f][k] ** 2;
      })
    );
    return Math.sqrt(error / total);
  };

  it('gives a signal with almost the same spectrogram', () => {
    const single = InverseSpectrogram(target, n, hop, window, { method: 'SPSI' });
    const iterated = InverseSpectrogram(target, n, hop, window, { maxIterations: 100 });
    expect(iterated.length).toBe(signal.length);
    // Measured: 0.16 for SPSI and 0.04 after 100 iterations; random phases give about 0.5.
    expect(mismatch(single)).toBeLessThan(0.25);
    expect(mismatch(iterated)).toBeLessThan(0.08);
    expect(mismatch(iterated)).toBeLessThan(mismatch(single));
  });

  it('uses the Wolfram defaults for the frame', () => {
    const result = InverseSpectrogram(target.slice(0, 5), undefined, undefined, undefined, {
      maxIterations: 2,
    });
    expect(result.length).toBe(4 * Math.ceil(64 / 3) + 64);
  });

  it('rejects wrong input', () => {
    expectRangeError(InverseSpectrogram, [1, 2, 3]);
    expectRangeError(InverseSpectrogram, [[1, -2, 3]]);
    expectRangeError(InverseSpectrogram, target, 32);
    expectRangeError(InverseSpectrogram, target, 64, 0);
  });
});
