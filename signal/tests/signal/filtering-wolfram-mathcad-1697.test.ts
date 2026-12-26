/**
 * Differential tests of the Wolfram Language and Mathcad rows of #1697.
 *
 * There is no Wolfram kernel and no Mathcad to record values from. The generator
 * functions/tests/fixtures/signal-filters-1697/signal-filters-1697-ref.py writes the documented
 * definitions out again with NumPy 2.5.5, SciPy 1.18.1 (`remez`, `ndimage`, `lp2*_zpk`,
 * `bilinear_zpk`), mpmath 1.3.0 and PyWavelets 1.8.0. It shares no code with the package. Where
 * the documentation leaves a convention open, the doc comment of the function states the one in
 * use, and these tests pin it.
 */
import { describe, it, expect } from 'vitest';
import {
  besselap,
  BiquadraticFilterModel,
  buttap,
  cheb1ap,
  cheb2ap,
  cheby,
  CornerFilter,
  DifferentiatorFilter,
  EntropyFilter,
  EquirippleFilterKernel,
  FrequencySamplingFilterKernel,
  freqs,
  freqz,
  HilbertFilter,
  iirhigh,
  iirlow,
  iirpass,
  iirstop,
  KaiserBesselWindow,
  KuwaharaFilter,
  MaxFilter,
  MinFilter,
  RidgeFilter,
  WaveletFilterCoefficients,
  type BiquadraticGainType,
  type BiquadraticType,
} from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  readReference,
  type Ba,
  type Cx,
  type Zpk,
} from './oracle-1697.js';

interface MathcadRef {
  cheby: ({ n: number; eps: number; db: number } & Ba)[];
  designs: Record<
    'butter3' | 'cheby4' | 'cheby2_4' | 'bessel3',
    { proto: Zpk; tf: Ba; low: Ba; high: Ba; pass: Ba; stop: Ba }
  >;
}
interface WolframRef {
  biquad: {
    type: BiquadraticType | BiquadraticGainType;
    w0: number;
    q: number;
    gain: number;
    w: number[];
    h: Cx[];
  }[];
  equiripple: Record<'multiband' | 'differentiator' | 'hilbert', number[]>;
  freq_sampling: { amplitudes: number[]; kernels: Record<'1' | '2' | '3' | '4', number[]> };
  fir_filters: { x: number[]; image: number[][]; diff_2d: number[][] } & Record<
    'diff_9' | 'diff_8_kb' | 'hilbert_9' | 'hilbert_4' | 'diff_auto' | 'diff_auto_long',
    number[]
  >;
  kaiser_bessel: [number, number][];
  neighborhood: { image: number[][] } & Record<
    'min' | 'max' | 'entropy' | 'kuwahara',
    Record<string, number[][]>
  >;
  corner: Record<'image' | 'shi' | 'harris' | 'harmonic', number[][]>;
  ridge: { sigma: number; d2: number[][]; d1: number[] };
  wavelet: Record<string, { low: [number, number][]; high: [number, number][] }>;
}

const mathcad = readReference<MathcadRef>('mathcad');
const wolfram = readReference<WolframRef>('wolfram');

/** Multiply out a Mathcad section matrix; both polynomials have `order + 1` coefficients. */
function expandMatrix(matrix: readonly (readonly number[])[], order: number): Ba {
  const product = (offset: number): number[] => {
    let out = [1];
    for (let c = offset; c < matrix[0].length; c += 2) {
      const next = new Array<number>(out.length + 2).fill(0);
      out.forEach((u, i) => matrix.forEach((row, j) => (next[i + j] += u * row[c])));
      out = next;
    }
    return out;
  };
  return { b: product(0).slice(0, order + 1), a: product(1).slice(0, order + 1) };
}

/** Magnitude of the first value of a frequency response. */
function magnitude(h: unknown): number {
  const [first] = h as Cx[];
  return Math.hypot(first.re, first.im);
}

describe('Mathcad IIR functions (rows 7, 28-31)', () => {
  it('cheby gives the analog Chebyshev prototype', () => {
    for (const c of mathcad.cheby) {
      const got = cheby(c.n, c.eps, { output: 'ba' });
      expectClose(got.b, c.b);
      expectClose(got.a, c.a);
      expectClose(cheby(c.n, c.db, { output: 'ba', rippleUnit: 'dB' }).a, c.a);
      const matrix = cheby(c.n, c.eps);
      expect(matrix).toHaveLength(3);
      // The product of the sections has a leading zero for each odd-order section.
      const { b, a } = expandMatrix(matrix, 2 * Math.ceil(c.n / 2));
      const pad = a.length - c.a.length;
      expectClose(a.slice(pad), c.a);
      expectClose(b.slice(b.length - c.b.length), c.b);
    }
    expect(cheby(2, 1)[2][0]).toBeCloseTo(0.5, 14);
    // The gain at the edge of the passband is 1 / sqrt(1 + e^2) for each order.
    const { b, a } = cheby(5, 0.3, { output: 'ba' });
    const { h } = freqs(b, a, [1]);
    expectClose(magnitude(h), 1 / Math.sqrt(1.09));
    expectRangeError(cheby, 0, 1);
    expectRangeError(cheby, 2, 0);
    expectRangeError(cheby, 2, 1, { rippleUnit: 'percent' });
    expectTypeError(cheby, '2', 1);
    expectTypeError(cheby, 2, '1');
  });

  it('iirlow, iirhigh, iirpass and iirstop match the SciPy transforms', () => {
    const protos = {
      butter3: buttap(3),
      cheby4: cheby(4, 0.5),
      cheby2_4: cheb2ap(4, 40),
      bessel3: besselap(3),
    };
    for (const [name, c] of Object.entries(mathcad.designs)) {
      const proto = protos[name as keyof typeof protos];
      const n = c.proto.p.length;
      for (const [got, want, order] of [
        [iirlow(proto, 0.12), c.low, n],
        [iirhigh(proto, 0.31), c.high, n],
        [iirpass(proto, 0.1, 0.22), c.pass, 2 * n],
        [iirstop(proto, 0.1, 0.22), c.stop, 2 * n],
      ] as const) {
        expect(got).toHaveLength(3);
        const tf = expandMatrix(got, order);
        // Multiplying out up to eight poles near the unit circle loses three digits.
        expectClose(tf.b, want.b, 1e-11);
        expectClose(tf.a, want.a, 1e-11);
      }
    }
  });

  it('take each prototype form and give each output form', () => {
    const { proto, tf } = mathcad.designs.butter3;
    const want = mathcad.designs.butter3.low;
    for (const form of [proto, tf, buttap(3)]) {
      const got = iirlow(form, 0.12, { output: 'ba' });
      expectClose(got.b, want.b, 1e-11);
      expectClose(got.a, want.a, 1e-11);
    }
    expect(iirlow(tf, 0.12, { output: 'sos' })).toHaveLength(2);
    expect(iirlow(tf, 0.12, { output: 'zpk' }).p).toHaveLength(3);
    // Prewarping puts the prototype's gain at 1 rad/s on the cutoff itself.
    const { b, a } = iirhigh(cheb1ap(3, 2), 0.2, { output: 'ba' });
    const { h } = freqz(b, a, [0.4 * Math.PI]);
    expectClose(20 * Math.log10(magnitude(h)), -2, 1e-11);
    expectRangeError(iirlow, tf, 0.5);
    expectRangeError(iirlow, tf, NaN);
    expectRangeError(iirpass, tf, 0.3, 0.2);
    expectRangeError(iirstop, tf, 0, 0.2);
    expectRangeError(iirlow, [[1, 2]], 0.1);
    expectRangeError(iirlow, tf, 0.1, { output: 'tf' });
    expectRangeError(iirhigh, { b: [1, 0], a: [1, 2, 1] }, 0.1);
    expectTypeError(iirhigh, tf, '0.1');
    expectTypeError(iirhigh, 3, 0.1);
  });
});

describe('Wolfram filter design (rows 5, 16, 18, 22, 26, 36)', () => {
  it('BiquadraticFilterModel has the transfer function of each type', () => {
    for (const c of wolfram.biquad) {
      const model =
        c.type === 'Peaking' || c.type === 'LowShelf' || c.type === 'HighShelf'
          ? BiquadraticFilterModel([c.type, [c.w0, c.q], c.gain])
          : BiquadraticFilterModel([c.type, [c.w0, c.q]]);
      expectClose(freqs(model.b, model.a, c.w).h, c.h);
      expect(model.p).toHaveLength(2);
      expect(model.z).toHaveLength(model.b.length - 1);
    }
    expect(BiquadraticFilterModel([2, 0.5])).toMatchObject({ b: [4], a: [1, 4, 4], k: 4 });
    expectRangeError(BiquadraticFilterModel, [0, 1]);
    expectRangeError(BiquadraticFilterModel, ['Notch', [1, 1]]);
    expectRangeError(BiquadraticFilterModel, ['Lowpass', [1, 1], 2]);
    expectTypeError(BiquadraticFilterModel, ['Peaking', [1, 1]]);
    expectTypeError(BiquadraticFilterModel, ['Lowpass', 1]);
    expectTypeError(BiquadraticFilterModel, 3);
  });

  it('EquirippleFilterKernel matches remez for each type', () => {
    const e = wolfram.equiripple;
    const spec = [
      [
        [0, 1],
        [1.5, Math.PI],
      ],
      [1, 0],
      [1, 5],
    ] as const;
    expectClose(EquirippleFilterKernel(spec, 21), e.multiband, 1e-9);
    expectClose(EquirippleFilterKernel(['Multiband', spec], 21), e.multiband, 1e-9);
    expectClose(
      EquirippleFilterKernel(['Differentiator', [[[0, 3]], [0.5]]], 20),
      e.differentiator,
      1e-9
    );
    expectClose(EquirippleFilterKernel(['Hilbert', [[[0.3, 2.8]], [1]]], 19), e.hilbert, 1e-9);
    // Slope of the differentiator: the response at w is close to i 0.5 w times a delay.
    const { h } = freqz(
      EquirippleFilterKernel(['Differentiator', [[[0, 3]], [0.5]]], 20),
      [1],
      [1]
    );
    expect(magnitude(h)).toBeCloseTo(0.5, 2);
    expectRangeError(EquirippleFilterKernel, [[[0, 4]], [1]], 21);
    expectRangeError(EquirippleFilterKernel, [[[0, 1]], [1, 0]], 21);
    expectRangeError(EquirippleFilterKernel, [[[0, 1]], [1], [0]], 21);
    expectRangeError(EquirippleFilterKernel, ['Notch', [[[0, 1]], [1]]], 21);
    expectTypeError(EquirippleFilterKernel, [[[0, 1]], ['1']], 21);
    expectTypeError(EquirippleFilterKernel, 'Multiband', 21);
  });

  it('FrequencySamplingFilterKernel takes the amplitudes at the sampled frequencies', () => {
    const { amplitudes, kernels } = wolfram.freq_sampling;
    for (const type of [1, 2, 3, 4] as const) {
      const kernel = FrequencySamplingFilterKernel(amplitudes, type);
      expectClose(kernel, kernels[type]);
      const n = kernel.length;
      const grid = amplitudes.map((_, s) => (2 * Math.PI * (type >= 3 ? s + 1 : s)) / n);
      const { h } = freqz(kernel, [1], grid);
      expectClose(
        (h as Cx[]).map((v) => Math.hypot(v.re, v.im)),
        amplitudes
      );
    }
    expect(FrequencySamplingFilterKernel([2])).toEqual([2]);
    expectRangeError(FrequencySamplingFilterKernel, []);
    expectRangeError(FrequencySamplingFilterKernel, [1], 5);
    expectRangeError(FrequencySamplingFilterKernel, [NaN]);
    expectTypeError(FrequencySamplingFilterKernel, ['1']);
  });

  it('DifferentiatorFilter and HilbertFilter match the windowed ideal kernels', () => {
    const f = wolfram.fir_filters;
    expectClose(DifferentiatorFilter(f.x, 1.2, 9), f.diff_9);
    expectClose(DifferentiatorFilter(f.x, 1.2, 8, KaiserBesselWindow), f.diff_8_kb);
    expectClose(HilbertFilter(f.x, 2, 9), f.hilbert_9);
    expectClose(HilbertFilter(f.x, Math.PI, 4), f.hilbert_4);
    expectClose(DifferentiatorFilter(f.image, [1.5, 0.7], 5), f.diff_2d);
    expectClose(DifferentiatorFilter(f.x, 1.2), f.diff_auto);
    const squares = Array.from({ length: 40 }, (_, i) => i * i);
    expectClose(DifferentiatorFilter(squares, 3), f.diff_auto_long);
  });

  it('DifferentiatorFilter differentiates and HilbertFilter turns a cosine into a sine', () => {
    const n = 400;
    const wave = Array.from({ length: n }, (_, i) => Math.cos(0.5 * i));
    const slope = DifferentiatorFilter(wave, 2, 101);
    const shifted = HilbertFilter(wave, 3, 101);
    for (let i = 100; i < 300; i++) {
      expect(slope[i]).toBeCloseTo(-0.5 * Math.sin(0.5 * i), 2);
      expect(shifted[i]).toBeCloseTo(Math.sin(0.5 * i), 2);
    }
    for (const fn of [DifferentiatorFilter, HilbertFilter]) {
      expect(fn([], 1)).toEqual([]);
      expectRangeError(fn, [1, 2, 3], 0);
      expectRangeError(fn, [1, 2, 3], 4);
      expectRangeError(fn, [1, 2, 3], [1, 1]);
      expectRangeError(fn, [1, 2, 3], 1, 0);
      expectRangeError(fn, [1, 2, 3], 1, 3, [1, 1]);
      expectTypeError(fn, ['1'], 1);
      expectTypeError(fn, [1, 2, 3], '1');
    }
  });

  it('KaiserBesselWindow matches its formula', () => {
    for (const [t, want] of wolfram.kaiser_bessel) {
      expect(Math.abs(KaiserBesselWindow(t) - want)).toBeLessThan(1e-15);
    }
    expect(KaiserBesselWindow([-0.6, 0, 0.51])).toEqual([0, 1, 0]);
    expect(KaiserBesselWindow(NaN)).toBeNaN();
    expect(KaiserBesselWindow(Infinity)).toBe(0);
    expectTypeError(KaiserBesselWindow, '0');
  });
});

describe('Wolfram neighborhood filters (rows 10, 17, 37, 44, 45, 50)', () => {
  const { image, min, max, entropy, kuwahara } = wolfram.neighborhood;
  const noise = wolfram.fir_filters.image;

  it('MinFilter, MaxFilter and EntropyFilter match for each radius', () => {
    for (const [name, r] of [
      ['1', 1],
      ['2x1', [2, 1]],
      ['3', 3],
    ] as const) {
      expect(MinFilter(image, r)).toEqual(min[name]);
      expect(MaxFilter(image, r)).toEqual(max[name]);
      expectClose(EntropyFilter(image, r), entropy[name]);
    }
    expect(MinFilter([1, 5, 2, 8, 3], 1)).toEqual([1, 1, 2, 2, 3]);
    expect(MaxFilter([1, 5, 2, 8, 3], 1)).toEqual([5, 5, 8, 8, 8]);
    expect(MaxFilter([-1, -5, -2], 0)).toEqual([-1, -5, -2]);
    expect(MinFilter([1, NaN, 2, 8, 3], 1)).toEqual([NaN, NaN, NaN, 2, 3]);
    expect(MaxFilter([1, -Infinity, 2], 1)).toEqual([1, 2, 2]);
    for (const fn of [MinFilter, MaxFilter, EntropyFilter]) {
      expect(fn([], 1)).toEqual([]);
      expectRangeError(fn, [1, 2], -1);
      expectRangeError(fn, [1, 2], 1.5);
      expectRangeError(fn, [1, 2], [1, 1]);
      expectTypeError(fn, [1, 2], '1');
      expectTypeError(fn, ['1', 2], 1);
    }
  });

  it('KuwaharaFilter matches and keeps a step edge', () => {
    expectClose(KuwaharaFilter(noise, 1), kuwahara['1']);
    expectClose(KuwaharaFilter(noise, 2), kuwahara['2']);
    expect(KuwaharaFilter([0, 0, 0, 9, 9, 9], 2)).toEqual([0, 0, 0, 9, 9, 9]);
    expect(KuwaharaFilter([0, 0, 1, 9, 9], 1)).toEqual([0, 0, 0.5, 9, 9]);
    expect(KuwaharaFilter([], 1)).toEqual([]);
    expectRangeError(KuwaharaFilter, [1, NaN], 1);
    expectRangeError(KuwaharaFilter, [1, 2], -1);
    expectTypeError(KuwaharaFilter, ['1'], 1);
  });

  it('CornerFilter matches each measure and peaks at a corner', () => {
    const c = wolfram.corner;
    expectClose(CornerFilter(c.image), c.shi);
    expectClose(CornerFilter(c.image, 2, { method: 'HarrisStephens', k: 0.06 }), c.harris);
    expectClose(CornerFilter(c.image, 2, { method: 'HarmonicMean' }), c.harmonic, 1e-11);
    const out = CornerFilter(c.image);
    const best = Math.max(...out.flat());
    const row = out.findIndex((r) => r.includes(best));
    expect(Math.abs(row - 3)).toBeLessThanOrEqual(1);
    expect(Math.abs(out[row].indexOf(best) - 4)).toBeLessThanOrEqual(1);
    expectRangeError(CornerFilter, [1, 2, 3]);
    expectRangeError(CornerFilter, [[1, NaN]]);
    expectRangeError(CornerFilter, c.image, 2, { method: 'FAST' });
    expectTypeError(CornerFilter, c.image, 2, { k: '1' });
  });

  it('RidgeFilter matches and responds to bright lines only', () => {
    const r = wolfram.ridge;
    expectClose(RidgeFilter(noise, r.sigma), r.d2);
    expectClose(RidgeFilter(wolfram.fir_filters.x, r.sigma), r.d1);
    const line = Array.from({ length: 11 }, () =>
      Array.from({ length: 11 }, (_, j) => (j === 5 ? 1 : 0))
    );
    const bright = RidgeFilter(line, 1);
    expect(bright[5].indexOf(Math.max(...bright[5]))).toBe(5);
    expect(RidgeFilter(line.map((v) => v.map((t) => -t)))[5][5]).toBe(0);
    expectRangeError(RidgeFilter, [1, 2], 0);
    expectRangeError(RidgeFilter, [1, Infinity], 1);
    expectTypeError(RidgeFilter, [1, 2], '1');
  });
});

describe('WaveletFilterCoefficients (row 57)', () => {
  const split = (pairs: readonly (readonly [number, number])[]): [number[], number[]] => [
    pairs.map(([n]) => n),
    pairs.map(([, v]) => v),
  ];

  it('matches PyWavelets filters in the Wolfram normalization', () => {
    for (const [name, want] of Object.entries(wolfram.wavelet)) {
      for (const [filter, pairs] of [
        ['PrimalLowpass', want.low],
        ['DualLowpass', want.low],
        ['PrimalHighpass', want.high],
        ['DualHighpass', want.high],
      ] as const) {
        const [index, value] = split(WaveletFilterCoefficients(name, filter));
        const [wantIndex, wantValue] = split(pairs);
        expect(index).toEqual(wantIndex);
        expectClose(value, wantValue);
      }
    }
  });

  it('takes family names and rejects unknown ones', () => {
    expect(WaveletFilterCoefficients('Daubechies')).toEqual(WaveletFilterCoefficients('db2'));
    expect(WaveletFilterCoefficients(['Symlet', 3])).toEqual(WaveletFilterCoefficients('sym3'));
    // The first moment of the coiflet scaling filter is zero.
    const moment = WaveletFilterCoefficients(['Coiflet', 1]).reduce((s, [n, v]) => s + n * v, 0);
    expect(Math.abs(moment)).toBeLessThan(1e-9);
    expectRangeError(WaveletFilterCoefficients, 'db99');
    expectRangeError(WaveletFilterCoefficients, ['Haar', 2]);
    expectRangeError(WaveletFilterCoefficients, 'haar', 'Lowpass');
    expectTypeError(WaveletFilterCoefficients, 3);
    expectTypeError(WaveletFilterCoefficients, ['Daubechies', '2']);
  });
});
