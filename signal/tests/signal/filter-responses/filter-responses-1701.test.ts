/**
 * Designs from the frequency response, #1701 and #1702.
 *
 * SciPy designs the same window, least-squares and classical filters, and Octave gives the
 * parameters of the Kaiser windows (`fixtures/signal-filters-1701/signal-filters-1701-ref.py`). MATLAB's half-band IIR,
 * fractional delay and parametric equalizer designs have no free engine; they are checked by the
 * specification: the response is measured on a dense grid.
 */
import { describe, expect, it } from 'vitest';
import {
  designBandpassFIR,
  designBandpassIIR,
  designBandstopFIR,
  designBandstopIIR,
  designFracDelayFIR,
  designHalfbandFIR,
  designHalfbandIIR,
  designHighpassFIR,
  designHighpassIIR,
  designLowpassFIR,
  designLowpassIIR,
  designMultirateFIR,
  designNotchPeakIIR,
  firhalfband,
  iircomb,
  iirlinphase,
  iirNotch,
  iirparameq,
  iirPeak,
  kaiserwin,
} from '../../../src/index.js';
import {
  deviation,
  evaluate,
  expectClose,
  expectRangeError,
  expectTypeError,
  gain,
  reference,
  type Ba,
} from '../oracle-1701.js';

const fir = reference<Record<string, number[]>>('filters', 'designs');
const iir = reference<Record<string, Ba & { n: number }>>('filters', 'designs');
const db = (g: number): number => 20 * Math.log10(g);

/** Compare transfer functions; the second-order sections of an odd order leave a last coefficient 0. */
function same(f: { b: readonly number[]; a: readonly number[] }, want: Ba, tol = 1e-10): void {
  const size = Math.max(f.a.length, want.a.length);
  const pad = (v: readonly number[]): number[] => Array.from({ length: size }, (_, i) => v[i] ?? 0);
  expectClose(pad(f.b), pad(want.b), tol);
  expectClose(pad(f.a), pad(want.a), tol);
}

describe('design…FIR', () => {
  it('window designs are those of firwin', () => {
    expectClose(
      designLowpassFIR({ filterOrder: 30, cutoffFrequency: 0.4, window: 'hann' }),
      fir.firLow
    );
    expectClose(designHighpassFIR({ filterOrder: 40, cutoffFrequency: 0.6 }), fir.firHigh);
    expectClose(designBandpassFIR({ filterOrder: 40, cutoffFrequency: [0.3, 0.6] }), fir.firBand);
    expectClose(designBandstopFIR({ filterOrder: 40, cutoffFrequency: [0.3, 0.6] }), fir.firStop);
    expectClose(
      designBandpassFIR({ filterOrder: 50, cutoffFrequency: [100, 200], sampleRate: 1000 }),
      fir.firBandHz
    );
  });

  it('least squares design is that of firls', () => {
    const h = designBandpassFIR({
      filterOrder: 40,
      passbandFrequency: [0.4, 0.5],
      stopbandFrequency: [0.3, 0.6],
      designMethod: 'ls',
    });
    // The weights differ by a factor of 300, and SciPy solves the normal equations.
    expectClose(h, fir.ls, 1e-9);
  });

  it('smallest orders meet the ripples', () => {
    const pass = (10 ** (1 / 20) - 1) / (10 ** (1 / 20) + 1);
    const low = { passbandFrequency: 0.4, stopbandFrequency: 0.5, stopbandAttenuation: 50 };
    for (const designMethod of ['equiripple', 'kaiserwin'] as const) {
      const h = designLowpassFIR({ ...low, designMethod });
      const top = deviation(h, [1], 0, 0.4, 1);
      expect(top).toBeLessThan(1.2 * pass);
      expect(deviation(h, [1], 0.5, 1, 0)).toBeLessThan(10 ** (-50 / 20) * (1 + 1e-6));
    }
    const short = designLowpassFIR(low).length;
    expect(short).toBeLessThan(designLowpassFIR({ ...low, designMethod: 'kaiserwin' }).length);
    const fixed = designLowpassFIR({ ...low, filterOrder: short - 1 });
    expect(deviation(fixed, [1], 0.5, 1, 0)).toBeLessThan(10 ** (-50 / 20) * (1 + 1e-6));
    const high = designHighpassFIR({ passbandFrequency: 0.5, stopbandFrequency: 0.4 });
    expect(high.length % 2).toBe(1);
    expect(deviation(high, [1], 0, 0.4, 0)).toBeLessThan(1e-3 * (1 + 1e-6));
    const stop = designBandstopFIR({
      passbandFrequency: [0.2, 0.7],
      stopbandFrequency: [0.3, 0.6],
      stopbandAttenuation: 40,
    });
    expect(deviation(stop, [1], 0.3, 0.6, 0)).toBeLessThan(0.01 * (1 + 1e-6));
  });

  it('kaiserwin is the design of kaiserord and fir1', () => {
    const [low, band, high] = reference<{ kaiserwin: number[][] }>('filters', 'designs').kaiserwin;
    const cases: [number[], number[][]][] = [
      [
        low,
        [
          [0.3, 0.4],
          [1, 0],
          [0.01, 0.001],
        ],
      ],
      [
        band,
        [
          [0.2, 0.3, 0.6, 0.7],
          [0, 1, 0],
          [0.001, 0.01, 0.001],
        ],
      ],
      [
        high,
        [
          [0.3, 0.4],
          [0, 1],
          [0.01, 0.01],
        ],
      ],
    ];
    for (const [want, [f, a, dev]] of cases) {
      const h = kaiserwin(f, a, dev);
      // The estimate of the order can be too small; then the order grows until the ripples are met.
      expect(h.length).toBeGreaterThanOrEqual(want.length);
      expect(h.length).toBeLessThanOrEqual(want.length + 4);
      if (h.length === want.length) expectClose(h, want, 1e-10);
      const edges = [0, ...f, 1];
      a.forEach((g, i) =>
        expect(deviation(h, [1], edges[2 * i], edges[2 * i + 1], g)).toBeLessThan(
          dev[i] * (1 + 1e-3)
        )
      );
    }
  });

  it('rejects wrong options', () => {
    expectTypeError(designLowpassFIR, 5);
    expectTypeError(designLowpassFIR, { passbandFrequency: 0.4 });
    expectRangeError(designLowpassFIR, { passbandFrequency: 0.5, stopbandFrequency: 0.4 });
    expectRangeError(designHighpassFIR, { filterOrder: 31, cutoffFrequency: 0.4 });
    expectRangeError(designBandpassFIR, { filterOrder: 30, cutoffFrequency: [0.5, 0.4] });
    expectRangeError(designLowpassFIR, { filterOrder: 30, cutoffFrequency: 1.4 });
    expectTypeError(kaiserwin, 'f', [1, 0], [0.1, 0.1]);
  });
});

describe('design…IIR', () => {
  it('designs of a given order are those of SciPy', () => {
    same(designLowpassIIR({ filterOrder: 5, halfPowerFrequency: 0.3 }), iir.butterLow);
    same(designHighpassIIR({ filterOrder: 4, halfPowerFrequency: 0.3 }), iir.butterHigh);
    same(
      designBandpassIIR({ filterOrder: 6, halfPowerFrequency: [100, 200], sampleRate: 1000 }),
      iir.butterBand
    );
    same(designBandstopIIR({ filterOrder: 6, halfPowerFrequency: [0.2, 0.5] }), iir.butterStop);
    same(
      designHighpassIIR({ filterOrder: 5, passbandFrequency: 0.4, designMethod: 'cheby1' }),
      iir.cheby1High
    );
    same(
      designBandstopIIR({ filterOrder: 6, stopbandFrequency: [0.3, 0.5], designMethod: 'cheby2' }),
      iir.cheby2Stop
    );
  });

  it('smallest orders are those of ellipord and cheb2ord', () => {
    const low = designLowpassIIR({ passbandFrequency: 0.3, stopbandFrequency: 0.4 });
    expect(low.filterOrder).toBe(iir.ellipLow.n);
    same(low, iir.ellipLow, 1e-9);
    const band = designBandpassIIR({
      passbandFrequency: [0.35, 0.5],
      stopbandFrequency: [0.25, 0.6],
    });
    expect(band.filterOrder).toBe(iir.ellipBand.n);
    same(band, iir.ellipBand, 1e-9);
    const second = designLowpassIIR({
      passbandFrequency: 0.3,
      stopbandFrequency: 0.4,
      designMethod: 'cheby2',
    });
    expect(second.filterOrder).toBe(iir.cheby2Low.n);
    expect(gain(second.b, second.a, 0.3)).toBeGreaterThan(10 ** (-1 / 20) - 1e-9);
    expect(deviation(second.b, second.a, 0.4, 1, 0)).toBeLessThan(1e-3 * (1 + 1e-6));
  });

  it('rejects wrong options', () => {
    expectTypeError(designLowpassIIR, {});
    expectRangeError(designBandpassIIR, { filterOrder: 5, halfPowerFrequency: [0.2, 0.4] });
    expectRangeError(designLowpassIIR, { filterOrder: 5, halfPowerFrequency: 1 });
    expectRangeError(designLowpassIIR, {
      filterOrder: 5,
      halfPowerFrequency: 0.3,
      designMethod: 'bessel',
    });
    expect(() =>
      designLowpassIIR({ filterOrder: 5, halfPowerFrequency: 0.3, passbandRipple: 1 })
    ).toThrow(TypeError);
  });
});

describe('notch and peak filters', () => {
  it('iirNotch and iirPeak take a quality factor or a bandwidth', () => {
    same(iirNotch(0.3, 30), iir.notch, 1e-12);
    same(iirPeak(0.3, 30), iir.peak, 1e-12);
    same(iirNotch(0.3, 0.05, { bandwidth: true }), iir.notchWide, 1e-12);
    same(iirPeak(0.3, 0.05, { bandwidth: true }), iir.peakWide, 1e-12);
    for (const [make, peak] of [
      [iirNotch, false],
      [iirPeak, true],
    ] as const) {
      const f = make(0.3, 0.05, { bandwidth: true, ab: 10 });
      // The two frequencies with an attenuation of 10 dB are 0.05 apart.
      const inside = (w: number): boolean => gain(f.b, f.a, w) > 10 ** -0.5 === peak;
      const edge = (dir: 1 | -1): number => {
        let [lo, hi] = [0, 0.2];
        for (let i = 0; i < 60; i++) {
          const mid = (lo + hi) / 2;
          if (inside(0.3 + dir * mid)) lo = mid;
          else hi = mid;
        }
        return lo;
      };
      expect(edge(1) + edge(-1)).toBeCloseTo(0.05, 12);
      expect(gain(f.b, f.a, 0.3)).toBeCloseTo(peak ? 1 : 0, 12);
      expectRangeError(make, 0.3, 1.2, { bandwidth: true });
      expectRangeError(make, 0.3, 30, { ab: 0 });
      expectTypeError(make, 0.3, 30, { bandwidth: 1 });
    }
  });

  it('iircomb measures the bandwidth at the attenuation ab', () => {
    for (const ftype of ['notch', 'peak'] as const) {
      const f = iircomb(0.25, 10, { ftype, ab: 6 });
      // The first peak is between the first two notches.
      const centre = ftype === 'notch' ? 0.25 : 0.125;
      const g = gain(f.b, f.a, centre + 0.0125);
      const h = gain(f.b, f.a, centre - 0.0125);
      expect(db(g)).toBeCloseTo(-6, 10);
      expect(db(h)).toBeCloseTo(-6, 10);
    }
    expectRangeError(iircomb, 0.25, 10, { ab: -1 });
  });

  it('designNotchPeakIIR', () => {
    same(designNotchPeakIIR({ centerFrequency: 0.3, qualityFactor: 30 }), iir.notch);
    same(designNotchPeakIIR({ centerFrequency: 0.3, bandwidth: 0.05 }), iir.notchWide);
    const spec = { centerFrequency: 0.3, bandwidth: 0.05, filterOrder: 4 };
    same(designNotchPeakIIR(spec), iir.notch4);
    same(designNotchPeakIIR({ ...spec, response: 'peak' }), iir.peak4);
    const hertz = { ...spec, centerFrequency: 300, bandwidth: 50, sampleRate: 2000 };
    same(designNotchPeakIIR(hertz), iir.notch4);
    const flat = designNotchPeakIIR({ ...spec, stopbandAttenuation: 40 });
    expect(gain(flat.b, flat.a, 0.3)).toBeLessThan(0.0100001);
    expectTypeError(designNotchPeakIIR, { centerFrequency: 0.3 });
    expectRangeError(designNotchPeakIIR, { ...spec, filterOrder: 3 });
    expectRangeError(designNotchPeakIIR, { ...spec, centerFrequency: 1.2 });
  });

  it('iirparameq has the gains at the centre, the band edges and far away', () => {
    for (const [n, g, w0, bw, opts] of [
      [2, 6, 0.3, 0.1, {}],
      [4, -9, 0.6, 0.2, {}],
      [8, 12, 0.4, 0.15, { referenceGain: 2, bandwidthGain: 9 }],
    ] as const) {
      const f = iirparameq(n, g, w0, bw, opts);
      const base = 'referenceGain' in opts ? opts.referenceGain : 0;
      const level = 'bandwidthGain' in opts ? opts.bandwidthGain : g / 2;
      const at = (w: number): number => db(gain(f.b, f.a, w));
      expect(at(w0)).toBeCloseTo(g, 8);
      expect(at(0)).toBeCloseTo(base, 8);
      expect(at(1)).toBeCloseTo(base, 8);
      const [t0, tb] = [Math.tan((Math.PI * w0) / 2), Math.tan((Math.PI * bw) / 2)];
      const upper = ((1 + t0 * t0) * tb) / 2 + Math.hypot(((1 + t0 * t0) * tb) / 2, t0);
      const w2 = (2 * Math.atan(upper)) / Math.PI;
      expect(at(w2)).toBeCloseTo(level, 8);
      expect(at(w2 - bw)).toBeCloseTo(level, 8);
    }
    const shelf = iirparameq(4, 6, 0, 0.2);
    expect(db(gain(shelf.b, shelf.a, 0))).toBeCloseTo(6, 9);
    expect(db(gain(shelf.b, shelf.a, 0.2))).toBeCloseTo(3, 9);
    const flat = iirparameq(4, 0, 0.3, 0.1);
    expect(gain(flat.b, flat.a, 0.3)).toBeCloseTo(1, 12);
    expectRangeError(iirparameq, 3, 6, 0.3, 0.1);
    expectRangeError(iirparameq, 4, 6, 0.3, 1.1);
    expectRangeError(iirparameq, 4, 6, 0.3, 0.1, { bandwidthGain: 7 });
    expectTypeError(iirparameq, 4, '6', 0.3, 0.1);
  });
});

describe('half-band, multirate and delay filters', () => {
  it('designHalfbandIIR', () => {
    const butter = designHalfbandIIR({ designMethod: 'butter', filterOrder: 7 });
    same(butter.filter, iir.halfbandButter, 1e-11);
    for (const designMethod of ['ellip', 'butter', 'quasilinphase'] as const) {
      const { filter, a0, a1 } = designHalfbandIIR({
        designMethod,
        transitionWidth: 0.2,
        stopbandAttenuation: 60,
      });
      expect(deviation(filter.b, filter.a, 0.6, 1, 0)).toBeLessThan(1e-3 * (1 + 1e-6));
      const high = designHalfbandIIR({
        designMethod,
        transitionWidth: 0.2,
        stopbandAttenuation: 60,
        high: true,
      }).filter;
      const allpass = (d: number[], f: number): [number, number] => {
        const [nr, ni] = evaluate(d.slice().reverse(), 2 * f);
        const [dr, di] = evaluate(d, 2 * f);
        const size = dr * dr + di * di;
        return [(nr * dr + ni * di) / size, (ni * dr - nr * di) / size];
      };
      for (const f of [0.1, 0.35, 0.5, 0.8]) {
        const [low, top] = [gain(filter.b, filter.a, f), gain(high.b, high.a, f)];
        expect(low * low + top * top).toBeCloseTo(1, 9);
        expect(top).toBeCloseTo(gain(filter.b, filter.a, 1 - f), 9);
        // H = (A0(z^2) + z^-1 A1(z^2)) / 2
        const [p, q] = [allpass(a0, f), allpass(a1, f)];
        const [c, s] = [Math.cos(Math.PI * f), -Math.sin(Math.PI * f)];
        const sum = [p[0] + c * q[0] - s * q[1], p[1] + c * q[1] + s * q[0]];
        expect(Math.hypot(...sum) / 2).toBeCloseTo(low, 9);
      }
    }
  });

  it('iirlinphase has a nearly linear phase', () => {
    const { filter } = iirlinphase({ transitionWidth: 0.2, stopbandAttenuation: 60 });
    const order = filter.filterOrder;
    expect(order % 4).toBe(3);
    // The delay is half the order; the phase error is at most twice the stopband amplitude.
    for (let f = 0.02; f <= 0.4; f += 0.02) {
      const [br, bi] = evaluate(filter.b, f);
      const [ar, ai] = evaluate(filter.a, f);
      const angle = (Math.PI * f * (order - 1)) / 2;
      const [re, im] = [br * ar + bi * ai, bi * ar - br * ai];
      const phase = Math.atan2(
        im * Math.cos(angle) + re * Math.sin(angle),
        re * Math.cos(angle) - im * Math.sin(angle)
      );
      expect(Math.abs(phase)).toBeLessThan(2.1e-3);
    }
    expectRangeError(iirlinphase, { filterOrder: 9, transitionWidth: 0.2 });
    expectTypeError(designHalfbandIIR, { filterOrder: 9 });
    expectTypeError(designHalfbandIIR, {
      filterOrder: 9,
      transitionWidth: 0.2,
      stopbandAttenuation: 60,
    });
    expectRangeError(designHalfbandIIR, { filterOrder: 8, transitionWidth: 0.2 });
  });

  it('designMultirateFIR is a Kaiser-windowed sinc', () => {
    const cases = reference<{ l: number; m: number; p: number; db: number; h: number[] }[]>(
      'filters',
      'nyquistKaiser'
    );
    for (const { l, m, p, db: stopbandAttenuation, h } of cases) {
      expectClose(designMultirateFIR(l, m, { halfPolyphaseLength: p, stopbandAttenuation }), h);
    }
    expect(designMultirateFIR(3, 3)).toEqual([1]);
    expectRangeError(designMultirateFIR, 0);
    expectRangeError(designMultirateFIR, 2, 1, { halfPolyphaseLength: 0 });
  });

  it('designHalfbandFIR', () => {
    const h = designHalfbandFIR({ transitionWidth: 0.2, stopbandAttenuation: 60 });
    expect(h).toHaveLength(
      reference<{ halfbandOrder: number }>('filters', 'equiripple').halfbandOrder + 1
    );
    expect(deviation(h, [1], 0.6, 1, 0)).toBeLessThan(1e-3 * (1 + 1e-6));
    expectClose(
      designHalfbandFIR({ filterOrder: 30, transitionWidth: 0.2 }),
      firhalfband(30, { passband: 0.4 })
    );
    const kaiser = designHalfbandFIR({
      filterOrder: 62,
      stopbandAttenuation: 60,
      designMethod: 'kaiser',
      passband: 'highpass',
    });
    expect(deviation(kaiser, [1], 0, 0.42, 0)).toBeLessThan(1.1e-3);
    expect(deviation(designHalfbandFIR(), [1], 0.55, 1, 0)).toBeLessThan(1e-4 * (1 + 1e-6));
    expectRangeError(designHalfbandFIR, { filterOrder: 32, transitionWidth: 0.2 });
    expectTypeError(designHalfbandFIR, {
      filterOrder: 30,
      transitionWidth: 0.2,
      stopbandAttenuation: 60,
    });
  });

  it('designFracDelayFIR', () => {
    const error = (h: number[], d: number, f: number): number => {
      const [re, im] = evaluate(h, f);
      return Math.hypot(re - Math.cos(Math.PI * d * f), im + Math.sin(Math.PI * d * f));
    };
    for (const delay of [0.1, 0.5, 0.83]) {
      const { h, latency, bandwidth } = designFracDelayFIR(delay, { filterLength: 40 });
      expect(h).toHaveLength(40);
      expect(latency).toBe(19);
      expect(bandwidth).toBeGreaterThan(0.8);
      for (let f = 0; f <= bandwidth; f += 0.001) {
        expect(error(h, latency + delay, f)).toBeLessThan(1e-3 * (1 + 1e-6));
      }
      expect(error(h, latency + delay, bandwidth + 0.005)).toBeGreaterThan(1e-3);
    }
    const wide = designFracDelayFIR(0.3, { bandwidth: 0.9 });
    expect(wide.bandwidth).toBeGreaterThanOrEqual(0.9);
    const shorter = designFracDelayFIR(0.3, { filterLength: wide.h.length - 2 });
    expect(shorter.bandwidth).toBeLessThan(0.9);
    expect(designFracDelayFIR(0, { filterLength: 5 }).h).toEqual([0, 0, 1, 0, 0]);
    expectRangeError(designFracDelayFIR, 1);
    expectRangeError(designFracDelayFIR, 0.5, { bandwidth: 1 });
    expectTypeError(designFracDelayFIR, 0.5, { bandwidth: 0.9, filterLength: 40 });
  });
});
