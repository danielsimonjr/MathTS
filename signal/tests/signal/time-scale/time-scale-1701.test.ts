/**
 * Wavelet and time-frequency transforms of #1701
 * (`fixtures/signal-time-scale-1701/signal-time-scale-1701-ref.py`).
 *
 * The generator checks its transcriptions against PyWavelets (`swt`) and ssqueezepy (Morse wavelets),
 * and takes the empirical wavelet filters from ewtpy. No free engine has the synchrosqueezed
 * transform in the normalization of MATLAB: it is checked by the reconstruction of its signal.
 */
import { describe, expect, it } from 'vitest';
import {
  cqt,
  cwt,
  ewt,
  modwpt,
  modwt,
  tfridge,
  tqwt,
  wcoherence,
  wsst,
} from '../../../src/index.js';
import { expectClose, expectRangeError, expectTypeError, reference } from '../oracle-1701.js';

interface Rows {
  re: number[][];
  im: number[][];
}
const energy = (rows: readonly (readonly number[])[]): number =>
  rows.reduce((s, r) => s + r.reduce((q, v) => q + v * v, 0), 0);
const total = (rows: readonly (readonly number[])[]): number[] =>
  rows[0].map((_, i) => rows.reduce((s, r) => s + r[i], 0));

describe('modwt and modwpt', () => {
  interface Case {
    x: 'x48' | 'x37';
    wavelet: string;
    level: number;
    rows: number[][];
  }
  const ref = reference<{ x48: number[]; x37: number[]; cases: Case[]; packets: Case[] }>(
    'timeScale',
    'modwt'
  );
  // The published table of the filter fk6 has an error of about 1e-8.
  const tolerance = (wavelet: string): number => (wavelet === 'fk6' ? 1e-7 : 1e-11);

  it('coefficients', () => {
    for (const { x, wavelet, level, rows } of ref.cases) {
      const w = modwt(ref[x], wavelet, { level });
      expectClose(w, rows, tolerance(wavelet));
      expectClose(energy(w), energy([ref[x]]), 1e-11);
    }
    expect(modwt(ref.x37)).toHaveLength(6);
    const mirrored = modwt(ref.x37, 'db2', { level: 2, boundary: 'reflection' });
    expectClose(
      mirrored,
      modwt([...ref.x37, ...ref.x37.slice().reverse()], 'db2', { level: 2 }),
      1e-14
    );
  });

  it('packets by increasing frequency', () => {
    for (const { x, wavelet, level, rows } of ref.packets) {
      const w = modwpt(ref[x], wavelet, { level });
      expectClose(w.packets, rows, tolerance(wavelet));
      expectClose(
        w.energy.reduce((s, v) => s + v, 0),
        energy([ref[x]]),
        1e-11
      );
      expect(w.frequencies[1]).toBe(1.5 / 2 ** (level + 1));
    }
    const tree = modwpt(ref.x37, 'fk18', { level: 3, fullTree: true });
    expect(tree.levels).toEqual([1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(tree.relativeEnergy.reduce((s, v) => s + v, 0)).toBeCloseTo(3, 12);
    // The packet with a sinusoid in the middle of its band has nearly all of the energy.
    const tone = Array.from({ length: 256 }, (_, i) => Math.cos(2 * Math.PI * (9 / 32) * i));
    const share = modwpt(tone, 'fk22', { level: 3 }).relativeEnergy;
    expect(share[4]).toBeGreaterThan(0.94);
  });

  it('takes filter pairs', () => {
    const lo = [Math.SQRT1_2, Math.SQRT1_2];
    const haar = modwt(ref.x37, { lo, hi: [Math.SQRT1_2, -Math.SQRT1_2] }, { level: 3 });
    expectClose(haar, modwt(ref.x37, 'haar', { level: 3 }));
    expectRangeError(modwt, ref.x37, { lo: [1, 1], hi: [1, -1] });
    expectRangeError(modwt, ref.x37, 'fk10');
    expectRangeError(modwt, ref.x37, 'bior2.2');
    expectRangeError(modwt, ref.x37, 'db2', { level: 6 });
    expectRangeError(modwt, [1]);
    expectRangeError(modwt, [1, Number.NaN, 2]);
    expectTypeError(modwt, 'abc');
    expectTypeError(modwpt, ref.x37, 'db2', { fullTree: 1 });
  });
});

describe('cwt with an analytic wavelet', () => {
  const ref = reference<
    Record<'morse' | 'morseExtended' | 'morseOther' | 'amor' | 'bump', Rows> & {
      x: number[];
      scales: number[];
      centre: Record<'morse' | 'amor' | 'bump', number>;
      spread: Record<'morse' | 'amor' | 'bump', number>;
    }
  >('timeScale', 'cwt');
  const { x, scales } = ref;

  it('coefficients', () => {
    const check = (got: Rows, want: Rows): void =>
      expectClose([got.re, got.im], [want.re, want.im]);
    check(cwt(x, { scales, extendSignal: false }), ref.morse);
    check(cwt(x, { scales }), ref.morseExtended);
    check(cwt(x, { scales, extendSignal: false, symmetry: 4, timeBandwidth: 24 }), ref.morseOther);
    check(cwt(x, { scales, extendSignal: false, wavelet: 'amor' }), ref.amor);
    check(cwt(x, { scales: scales.map((s) => 1.4 * s), wavelet: 'bump' }), ref.bump);
  });

  it('frequencies and the cone of influence', () => {
    for (const wavelet of ['morse', 'amor', 'bump'] as const) {
      const w = cwt(x, { scales, wavelet, samplingFrequency: 10 });
      expectClose(
        w.frequencies,
        scales.map((s) => (10 * ref.centre[wavelet]) / s)
      );
      const distance = Array.from(x, (_, i) => Math.min(i + 1, x.length - i));
      const coi = distance.map((d) =>
        Math.min(5, (10 * ref.centre[wavelet] * ref.spread[wavelet]) / d)
      );
      // The derivative of the bump wavelet is found by differences.
      expectClose(w.coi, coi, 1e-5);
    }
    const range = cwt(x, { frequencyLimits: [0.1, 0.4], voicesPerOctave: 8 });
    expect(range.frequencies).toHaveLength(17);
    expectClose(range.frequencies[0], 0.4);
    expectClose(range.frequencies[16], 0.1);
    const plain = cwt(x);
    expect(plain.frequencies[0] / plain.frequencies[10]).toBeCloseTo(2, 12);
  });

  it('keeps the classical forms', () => {
    expect(Array.isArray(cwt(x, [1, 2]))).toBe(true);
  });

  it('rejects wrong arguments', () => {
    expectTypeError(cwt, x, { wavelet: 'amor', symmetry: 3 });
    expectTypeError(cwt, x, { scales: [1], voicesPerOctave: 8 });
    expectRangeError(cwt, x, { scales: [0] });
    expectRangeError(cwt, x, { frequencyLimits: [0.1, 0.6] });
    expectRangeError(cwt, x, { wavelet: 'haar' });
    expectRangeError(cwt, [1, 2], {});
    expectRangeError(cwt, [1, 2, Number.NaN, 3], {});
  });
});

describe('wcoherence', () => {
  it('coherence and phase', () => {
    const ref = reference<Record<'coherence' | 'phase', number[][]> & Record<'x' | 'y', number[]>>(
      'timeScale',
      'wcoherence'
    );
    const got = wcoherence(ref.x, ref.y, {
      samplingFrequency: 50,
      voicesPerOctave: 6,
      frequencyLimits: [4, 20],
      scalesToSmooth: 5,
    });
    expectClose(got.coherence, ref.coherence, 1e-11);
    expectClose(got.phase, ref.phase, 1e-9);
    expectClose(
      got.frequencies,
      reference<{ frequencies: number[] }>('timeScale', 'wcoherence').frequencies
    );
    // The coherence of a signal with a multiple of itself is 1.
    const same = wcoherence(
      ref.x,
      ref.x.map((v) => -3 * v)
    );
    for (const row of same.coherence) for (const v of row) expect(v).toBeCloseTo(1, 10);
    expectRangeError(wcoherence, ref.x, ref.y.slice(1));
    expectRangeError(wcoherence, ref.x, ref.y, { scalesToSmooth: 0 });
    expectTypeError(wcoherence, ref.x, 'y');
  });
});

describe('wsst', () => {
  const n = 256;
  const tone = (cycles: number, a: number): number[] =>
    Array.from({ length: n }, (_, i) => a * Math.cos((2 * Math.PI * cycles * i) / n + 0.4));

  it('moves a sinusoid to one frequency and gives it back', () => {
    for (const wavelet of ['amor', 'bump'] as const) {
      const [slow, fast] = [tone(11, 1), tone(61, 0.5)];
      const { re, frequencies } = wsst(
        slow.map((v, i) => v + fast[i]),
        { wavelet, samplingFrequency: 100 }
      );
      const split = frequencies.findIndex((f) => f > 10);
      // The sum over the scales is a quadrature with 32 points per octave. Its error, computed in
      // NumPy, is up to 2e-3 for the bump wavelet; the measured error for 'amor' is 4.7e-6.
      const tol = wavelet === 'bump' ? 3e-3 : 1e-5;
      expectClose(
        total(re),
        slow.map((v, i) => v + fast[i]),
        tol
      );
      // Between the two sinusoids both contribute a little to each coefficient.
      expectClose(total(re.slice(0, split)), slow, 3e-3);
      expectClose(total(re.slice(split)), fast, 3e-3);
      const used = frequencies.filter((_, i) => energy([re[i]]) > 1e-4);
      // Two rows at most for each sinusoid, next to its frequency
      expect(used.length).toBeLessThanOrEqual(4);
      for (const f of used) {
        const nearest = Math.min(Math.abs(f / (1100 / 256) - 1), Math.abs(f / (6100 / 256) - 1));
        expect(nearest).toBeLessThan(0.02);
      }
    }
  });

  it('reconstructs noise-like signals with extended ends', () => {
    const x = Array.from({ length: n }, (_, i) => Math.sin(0.5 * i + 0.002 * i * i));
    const { re } = wsst(x, { extendSignal: true });
    const error = total(re).map((v, i) => Math.abs(v - x[i]));
    expect(Math.max(...error.slice(20, -20))).toBeLessThan(0.03);
    expectRangeError(wsst, [1, 2]);
    expectRangeError(wsst, x, { wavelet: 'morse' });
    expectTypeError(wsst, x, { samplingFrequency: '1' });
  });
});

describe('cqt', () => {
  it('coefficients are the sums over the bands', () => {
    const { x, cases } = reference<{
      x: number[];
      cases: (Rows & {
        frequencies: number[];
        bandwidths: number[];
        fs: number;
        bins: number;
        limits: [number, number];
        window: 'hann';
        sparse: boolean;
      })[];
    }>('timeScale', 'cqt');
    for (const c of cases) {
      const got = cqt(x, {
        samplingFrequency: c.fs,
        binsPerOctave: c.bins,
        frequencyLimits: c.limits,
        window: c.window,
        transformType: c.sparse ? 'sparse' : 'full',
      });
      expectClose(got.frequencies, c.frequencies);
      expectClose(got.bandwidths, c.bandwidths);
      expect(got.re.map((r) => r.length)).toEqual(c.re.map((r) => r.length));
      expectClose(got.re, c.re, 1e-11);
      expectClose(got.im, c.im, 1e-11);
    }
  });

  it('shows the amplitude of a sinusoid', () => {
    const x = Array.from({ length: 512 }, (_, i) => 3 * Math.cos((2 * Math.PI * 64 * i) / 512));
    const { re, im, frequencies } = cqt(x, { samplingFrequency: 512 });
    const row = frequencies.findIndex((f) => Math.abs(f - 64) < 1e-9);
    for (let i = 0; i < re[row].length; i++) {
      expect(Math.hypot(re[row][i], im[row][i])).toBeCloseTo(1.5, 10);
    }
    expectRangeError(cqt, [1, 2, 3]);
    expectRangeError(cqt, x, { frequencyLimits: [0.1, 0.6] });
    expectRangeError(cqt, x, { window: 'flat' });
    expectTypeError(cqt, 'x');
  });
});

describe('ewt', () => {
  const ref = reference<{
    x: number[];
    boundaries: number[];
    filters: number[][];
    cfs: number[][];
    peaks: number[];
  }>('timeScale', 'ewt');

  it('has the Meyer filter bank of the boundaries', () => {
    const got = ewt(ref.x, { boundaries: ref.boundaries });
    expectClose(got.filters, ref.filters, 1e-11);
    expectClose(got.cfs, ref.cfs, 1e-11);
    expectClose(total(got.mra), ref.x);
    expectClose(energy(got.cfs), energy([ref.x]));
  });

  it('finds the peaks of the spectrum', () => {
    const got = ewt(ref.x);
    expectClose(got.peakFrequencies, ref.peaks);
    expectClose(
      got.boundaries,
      ref.peaks.slice(1).map((v, i) => Math.sqrt(v * ref.peaks[i]))
    );
    // The last component is the sinusoid of amplitude 0.8 at 0.2, with some of the noise.
    const last = got.mra[got.mra.length - 1];
    expect(Math.abs(Math.sqrt((2 * energy([last])) / last.length) - 0.8)).toBeLessThan(0.1);
    const lowest = ewt(ref.x, { segmentMethod: 'localmin', maxNumPeaks: 2 });
    expect(lowest.boundaries).toHaveLength(1);
    expect(lowest.boundaries[0]).toBeGreaterThan(ref.peaks[0]);
    expect(lowest.boundaries[0]).toBeLessThan(ref.peaks[ref.peaks.length - 1]);
    const logs = ewt(ref.x, { logSpectrum: true, peakThresholdPercent: 30 });
    expect(logs.boundaries.length).toBeGreaterThanOrEqual(1);
    expectClose(total(logs.mra), ref.x);
  });

  it('handles constant signals and wrong arguments', () => {
    const flat = ewt([2, 2, 2, 2, 2]);
    expect(flat.boundaries).toEqual([]);
    expectClose(flat.mra, [[2, 2, 2, 2, 2]]);
    expectRangeError(ewt, ref.x, { boundaries: [0.3, 0.2] });
    expectRangeError(ewt, ref.x, { peakThresholdPercent: 100 });
    expectTypeError(ewt, ref.x, { boundaries: [0.2], tapers: 3 });
    expectTypeError(ewt, ref.x, { logSpectrum: 1 });
  });
});

describe('tqwt', () => {
  it('coefficients are those of the two-channel filter bank', () => {
    const { x, cases } = reference<{
      x: number[];
      cases: { q: number; r: number; level: number; rows: number[][] }[];
    }>('timeScale', 'tqwt');
    for (const { q, r, level, rows } of cases) {
      const got = tqwt(x, { qualityFactor: q, redundancy: r, level });
      expect(got.coefficients.map((c) => c.length)).toEqual(rows.map((c) => c.length));
      got.coefficients.forEach((c, i) => expectClose(c, rows[i], 1e-11));
      expectClose(energy(got.coefficients), energy([x]));
    }
    // Q = 1, r = 3: beta = 1, alpha = 2/3, and floor(log(128 / 8) / log(3/2)) = 6 levels
    const plain = tqwt(x);
    expect(plain.coefficients).toHaveLength(7);
    expectClose([plain.alpha, plain.beta], [2 / 3, 1]);
    expectClose(plain.centerFrequencies.slice(0, 2), [0.25, 1 / 6]);
    expectRangeError(tqwt, x.slice(1));
    expectRangeError(tqwt, x, { qualityFactor: 0.5 });
    expectRangeError(tqwt, x, { redundancy: 1 });
    expectRangeError(tqwt, x, { level: 9 });
    expectTypeError(tqwt, x, { qualityFactor: '1' });
  });
});

describe('tfridge', () => {
  it('finds the best of all paths', () => {
    const cases = reference<{ m: number[][]; penalty: number; path: number[] }[]>(
      'timeScale',
      'tfridge'
    );
    for (const { m, penalty, path } of cases) {
      const f = [0, 1, 2, 3, 4, 5].map((v) => 10 * v);
      const { indices, frequencies } = tfridge(m, f, penalty);
      expect(indices).toEqual([path]);
      expect(frequencies).toEqual([path.map((i) => 10 * i)]);
    }
  });

  it('finds more ridges', () => {
    const m = Array.from({ length: 30 }, (_, i) =>
      Array.from(
        { length: 12 },
        (__, t) => Math.exp(-((i - 5) ** 2)) + 0.6 * Math.exp(-((i - 18 - t / 6) ** 2)) + 1e-6
      )
    );
    const { indices } = tfridge(
      m,
      m.map((_, i) => i),
      0.1,
      { numRidges: 2 }
    );
    expect(indices[0]).toEqual(new Array(12).fill(5));
    indices[1].forEach((i, t) => expect(Math.abs(i - 18 - t / 6)).toBeLessThanOrEqual(0.51));
    const zero = m.map((r) => r.map(() => 0));
    expect(
      tfridge(
        { re: m, im: zero },
        m.map((_, i) => i)
      ).indices[0]
    ).toEqual(new Array(12).fill(5));
    expectRangeError(tfridge, m, [1, 2]);
    expectRangeError(
      tfridge,
      m,
      m.map((_, i) => i),
      -1
    );
    expectRangeError(
      tfridge,
      m,
      m.map((_, i) => i),
      0,
      { numRidges: 10, numFrequencyBins: 6 }
    );
    expectRangeError(tfridge, [[1], [1, 2]], [1, 2]);
    expectTypeError(tfridge, 5, [1]);
  });
});
