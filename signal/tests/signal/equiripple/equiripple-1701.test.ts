/**
 * Equiripple filters of #1701.
 *
 * The smallest possible ripples, and the smallest orders, come from linear programs that SciPy
 * (HiGHS) solves on a dense grid (`fixtures/signal-filters-1701/signal-filters-1701-ref.py`). A grid
 * misses a little of the ripple between its points, so the true ripple is larger by up to 1e-4 of it.
 * A filter that has the optimal ripple is the optimal filter, because that is unique.
 */
import { describe, expect, it } from 'vitest';
import {
  fircband,
  firceqrip,
  fireqint,
  firgr,
  firhalfband,
  firlp2hp,
  firlp2lp,
  firminphase,
  firnyquist,
  firpr2chfb,
  firpm,
  firpmord,
  firwin,
  ifir,
} from '../../../src/index.js';
import {
  deviation,
  expectClose,
  expectRangeError,
  expectTypeError,
  gain,
  reference,
} from '../oracle-1701.js';

const best = reference<Record<string, number>>('filters', 'equiripple');
const lowpass: [number[], number[]] = [
  [0, 0.4, 0.5, 1],
  [1, 1, 0, 0],
];

/** The ripple is that of the linear program, up to what the grid misses. */
function expectOptimal(ripple: number, optimum: number): void {
  expect(ripple).toBeGreaterThan(optimum * (1 - 1e-7));
  expect(ripple).toBeLessThan(optimum * (1 + 3e-3));
}

const flip = (h: readonly number[]): number[] => h.slice().reverse();
const convolve = (a: readonly number[], b: readonly number[]): number[] =>
  Array.from({ length: a.length + b.length - 1 }, (_, i) =>
    a.reduce((s, v, k) => s + v * (b[i - k] ?? 0), 0)
  );

describe('firgr', () => {
  it('has the smallest weighted ripple', () => {
    for (const [n, optimum] of [
      [30, best.firgr30],
      [31, best.firgr31],
    ]) {
      const { h, order, ripples } = firgr(n, ...lowpass, [1, 10]);
      expect(order).toBe(n);
      expectClose(h, flip(h));
      expectOptimal(ripples[0], optimum);
      expect(deviation(h, [1], 0, 0.4, 1)).toBeLessThan(ripples[0] * (1 + 1e-9));
      expect(deviation(h, [1], 0.5, 1, 0)).toBeLessThan((ripples[0] / 10) * (1 + 1e-9));
      expect(deviation(h, [1], 0.5, 1, 0)).toBeGreaterThan((ripples[0] / 10) * 0.999);
    }
  });

  it('designs more bands, sloped bands and Hilbert transformers', () => {
    const f = [0, 0.2, 0.3, 0.5, 0.6, 1];
    const multi = firgr(40, f, [0, 0, 1, 1, 0.5, 0.25], [10, 1, 5]);
    expectOptimal(multi.ripples[1], best.multi);
    const hilbert = firgr(24, [0.1, 0.9], [1, 1], [1], { type: 'hilbert' });
    expectOptimal(hilbert.ripples[0], best.hilbert);
    expectClose(
      hilbert.h,
      flip(hilbert.h).map((v) => -v)
    );
  });

  it('agrees with firpm on the same specification', () => {
    const classic = firpm(30, ...lowpass, [1, 10]);
    // `firpm` works on a grid of 16 points per tap.
    expectClose(firgr(30, ...lowpass, [1, 10]).h, Array.isArray(classic) ? classic : [], 1e-3);
  });

  it('finds the smallest order', () => {
    const [w, options] = [
      [0.01, 0.001],
      [1, 1.0000001],
    ];
    const smallest = firgr('minorder', ...lowpass, w);
    expect(smallest.order).toBe(best.minorder);
    smallest.ripples.forEach((r, i) => expect(r).toBeLessThan(w[i] * options[1]));
    expect(firgr('mineven', ...lowpass, w).order).toBe(best.mineven);
    expect(firgr('minodd', ...lowpass, w).order % 2).toBe(1);
  });

  it('meets single points and forced edges', () => {
    const point = firgr(42, [0, 0.2, 0.25, 0.3, 1], [1, 1, 0, 1, 1], undefined, {
      points: ['n', 'n', 's', 'n', 'n'],
    });
    expect(gain(point.h, [1], 0.25)).toBeCloseTo(point.ripples[1], 9);
    const forced = firgr(30, ...lowpass, undefined, { points: ['f', 'n', 'n', 'n'] });
    expect(gain(forced.h, [1], 0)).toBeCloseTo(1, 12);
    expect(forced.ripples[0]).toBeGreaterThan(firgr(30, ...lowpass).ripples[0]);
  });

  it('rejects wrong arguments', () => {
    expectRangeError(firgr, 31, [0, 0.4, 0.5, 1], [0, 0, 1, 1]);
    expectRangeError(firgr, 30, [0, 0.4, 0.3, 1], [1, 1, 0, 0]);
    expectRangeError(firgr, 30, [0, 0.4, 0.5, 1], [1, 1, 0]);
    expectRangeError(firgr, 0, ...lowpass);
    expectTypeError(firgr, 30, 'f', [1, 1, 0, 0]);
    expect(() => firgr(30, ...lowpass, [1, Number.NaN])).toThrow(RangeError);
  });
});

describe('fircband', () => {
  it('keeps the constrained ripple and minimizes the other', () => {
    const { h, ripples } = fircband(30, [0, 0.4, 0.55, 1], [1, 1, 0, 0], [0.01, 1], ['c', 'w']);
    expect(ripples[0]).toBeLessThan(0.01 * (1 + 1e-9));
    expectOptimal(ripples[1], best.constrained);
    expect(deviation(h, [1], 0, 0.4, 1)).toBeLessThan(0.01 * (1 + 1e-9));
    expectRangeError(fircband, 30, ...lowpass, [0.01, 1], ['c']);
    expect(() => fircband(6, ...lowpass, [0.01, 0.001], ['c', 'c'])).toThrow(/firc/);
  });
});

describe('Nyquist, half-band and interpolation filters', () => {
  it('firnyquist', () => {
    const h = firnyquist(38, 4, 0.25);
    expect(h).toHaveLength(39);
    h.forEach((v, i) => {
      if ((i - 19) % 4 === 0) expect(v).toBe(i === 19 ? 0.25 : 0);
    });
    expectOptimal(deviation(h, [1], 1.25 / 4, 1, 0), best.nyquist);
    const positive = firnyquist(38, 4, 0.25, { nonnegative: true });
    expectOptimal(deviation(positive, [1], 1.25 / 4, 1, 0), best.nyquistPositive);
    expect(positive[19]).toBeCloseTo(0.25, 12);
    const smallest = firnyquist('minorder', 4, 0.25, { ripple: 0.005 });
    expect(deviation(smallest, [1], 1.25 / 4, 1, 0)).toBeLessThan(0.005 * (1 + 1e-9));
    const sloped = firnyquist(38, 4, 0.25, { decay: 40 });
    expect(deviation(sloped, [1], 0.9, 1, 0)).toBeLessThan(deviation(h, [1], 0.9, 1, 0) / 3);
  });

  it('firnyquist has a minimum-phase factor', () => {
    const h = firnyquist(19, 4, 0.25, { minphase: true });
    expect(h).toHaveLength(20);
    const product = convolve(h, flip(h));
    product.forEach((v, i) => {
      if ((i - 19) % 4 === 0) expect(v).toBeCloseTo(i === 19 ? 0.25 : 0, 11);
    });
    expectRangeError(firnyquist, 37, 4, 0.25);
    expectRangeError(firnyquist, 38, 1, 0.25);
    expectRangeError(firnyquist, 38, 4, 1);
    expectTypeError(firnyquist, 'minorder', 4, 0.25);
  });

  it('firhalfband', () => {
    const h = firhalfband(30, { passband: 0.4 });
    expectOptimal(deviation(h, [1], 0.6, 1, 0), best.halfband);
    expect(h.filter((v, i) => i % 2 === 1 && i !== 15 && v !== 0)).toEqual([]);
    expect(h[15]).toBe(0.5);
    expect(firhalfband('minorder', { passband: 0.4, ripple: 0.001 })).toHaveLength(
      best.halfbandOrder + 1
    );
    // The widest passband for a ripple
    const wide = firhalfband(30, { ripple: 0.001 });
    let edge = 0.5;
    while (gain(wide, [1], edge) > 0.001) edge += 1e-5;
    expect(deviation(wide, [1], edge, 1, 0)).toBeLessThan(0.001 * (1 + 1e-6));
    expect(deviation(firhalfband(30, { passband: 1 - edge }), [1], edge, 1, 0)).toBeCloseTo(
      0.001,
      5
    );
    // The window design of `firwin`, scaled for the gain 1 at zero with the centre tap 1/2
    const plain = firwin(31, 0.5, { window: 'hamming' }).filter((_, i) => i % 2 === 0);
    const sum = plain.reduce((s, v) => s + v, 0);
    expectClose(
      firhalfband(30, { window: 'hamming' }).filter((_, i) => i % 2 === 0),
      plain.map((v) => (0.5 * v) / sum)
    );
    const high = firhalfband(30, { passband: 0.4, high: true });
    for (const f of [0, 0.2, 0.7]) {
      expect(gain(high, [1], f)).toBeCloseTo(gain(h, [1], 1 - f), 12);
    }
    const factor = firhalfband(15, { passband: 0.4, minphase: true });
    for (const f of [0, 0.3, 0.6]) {
      const power = gain(factor, [1], f) ** 2 + gain(factor, [1], 1 - f) ** 2;
      expect(power).toBeCloseTo(1, 11);
    }
    expectRangeError(firhalfband, 32, { passband: 0.4 });
    expectRangeError(firhalfband, 30, { passband: 0.6 });
    expectTypeError(firhalfband, 30, {});
  });

  it('fireqint', () => {
    const { h, ripples } = fireqint(35, 4, 0.8);
    expectOptimal(Math.max(...ripples), best.interpolator);
    expect(deviation(h, [1], 0, 0.2, 4)).toBeLessThan(Math.max(...ripples) * (1 + 1e-9));
    const small = fireqint('minorder', 4, 0.8, { w: [0.01, 0.001, 0.001] });
    expect(small.ripples[2]).toBeLessThan(0.001 * (1 + 1e-9));
    expectRangeError(fireqint, 35, 4, 1.2);
    expectRangeError(fireqint, 35, 4, 0.8, { w: [1] });
    expectTypeError(fireqint, 'minorder', 4, 0.8);
  });

  it('firpr2chfb reconstructs its input', () => {
    for (const { h0, h1, g0, g1 } of [firpr2chfb(19, 0.45), firpr2chfb('minorder', 0.4, 0.01)]) {
      const n = h0.length - 1;
      const signal = Array.from({ length: 64 }, (_, i) => Math.sin(i * i * 0.07) + (i % 5));
      const branch = (h: number[], g: number[]): number[] =>
        convolve(
          convolve(signal, h).map((v, i) => (i % 2 === 0 ? v : 0)),
          g
        );
      const [low, high] = [branch(h0, g0), branch(h1, g1)];
      const output = low.map((v, i) => v + high[i]);
      expectClose(output.slice(n, n + 64), signal, 1e-10);
      expect(deviation(h0, [1], 1 - (n === 19 ? 0.45 : 0.4), 1, 0)).toBeLessThan(0.15);
    }
    expect(deviation(firpr2chfb('minorder', 0.4, 0.01).h0, [1], 0.6, 1, 0)).toBeLessThan(0.010001);
    expectRangeError(firpr2chfb, 18, 0.45);
    expectRangeError(firpr2chfb, 19, 0.5);
  });
});

describe('firceqrip and ifir', () => {
  it('meets both ripples and the frequency', () => {
    for (const n of [30, 31]) {
      const h = firceqrip(n, 0.4, [0.02, 0.005]);
      expect(h).toHaveLength(n + 1);
      expect(gain(h, [1], 0.4)).toBeCloseTo(0.5, 11);
      let [pass, stop] = [0.4, 0.4];
      while (gain(h, [1], pass) < 0.98) pass -= 1e-4;
      while (gain(h, [1], stop) > 0.005) stop += 1e-4;
      expect(deviation(h, [1], 0, pass, 1)).toBeCloseTo(0.02, 4);
      expect(deviation(h, [1], stop, 1, 0)).toBeCloseTo(0.005, 5);
      // The transition is the narrowest: a minimax filter with the same edges has these ripples.
      const optimum = firgr(n, [0, pass, stop, 1], [1, 1, 0, 0], [1, 4]);
      expect(optimum.ripples[0]).toBeCloseTo(0.02, 3);
    }
  });

  it('takes band edges, slopes, droop compensation and highpass filters', () => {
    const passEdge = firceqrip(30, 0.4, [0.02, 0.005], { edge: 'passedge' });
    expect(gain(passEdge, [1], 0.4)).toBeCloseTo(0.98, 10);
    const stopEdge = firceqrip(30, 0.5, [0.02, 0.005], { edge: 'stopedge' });
    expect(gain(stopEdge, [1], 0.5)).toBeCloseTo(0.005, 10);
    const sloped = firceqrip(30, 0.5, [0.02, 0.005], { edge: 'stopedge', slope: 30 });
    for (let f = 0.5; f <= 1; f += 0.005) {
      expect(gain(sloped, [1], f)).toBeLessThan(0.005 * 10 ** ((-30 * (f - 0.5)) / 20) + 1e-9);
    }
    const compensate = firceqrip(30, 0.4, [0.02, 0.005], { edge: 'passedge', invsinc: [0.5, 3] });
    for (let f = 0.01; f <= 0.4; f += 0.01) {
      const x = 0.5 * Math.PI * f;
      // The ripple is relative to the desired amplitude.
      const ratio = gain(compensate, [1], f) * (Math.sin(x) / x) ** 3;
      expect(Math.abs(ratio - 1)).toBeLessThan(0.02 * (1 + 1e-9));
    }
    const high = firceqrip(30, 0.6, [0.02, 0.005], { high: true });
    expect(gain(high, [1], 0.6)).toBeCloseTo(0.5, 11);
    expect(deviation(high, [1], 0, 0.4, 0)).toBeLessThan(0.005001);
    const minimum = firceqrip(20, 0.4, [0.02, 0.005], { minphase: true, edge: 'passedge' });
    expect(minimum).toHaveLength(21);
    expect(deviation(minimum, [1], 0, 0.4, 1)).toBeLessThan(0.0201);
    expectRangeError(firceqrip, 31, 0.4, [0.02, 0.005], { high: true });
    expectRangeError(firceqrip, 30, 1.4, [0.02, 0.005]);
    expectRangeError(firceqrip, 30, 0.4, [0.02]);
    expectRangeError(firceqrip, 30, 0.4, [0.02, -1]);
  });

  it('ifir', () => {
    const { h, g } = ifir(6, 'low', [0.12, 0.14], [0.01, 0.001]);
    const both = convolve(h, g);
    expect(deviation(both, [1], 0, 0.12, 1)).toBeLessThan(0.0101);
    expect(deviation(both, [1], 0.14, 1, 0)).toBeLessThan(0.00101);
    expect(h.every((v, i) => i % 6 === 0 || v === 0)).toBe(true);
    const direct = firpmord([0.12, 0.14], [1, 0], [0.01, 0.001]).n;
    expect(h.filter((v) => v !== 0).length + g.length).toBeLessThan(direct / 2);
    const high = ifir(5, 'high', [0.8, 0.84], [0.01, 0.001]);
    const cascade = convolve(high.h, high.g);
    expect(deviation(cascade, [1], 0, 0.8, 0)).toBeLessThan(0.00101);
    expect(deviation(cascade, [1], 0.84, 1, 1)).toBeLessThan(0.0101);
    expectRangeError(ifir, 8, 'low', [0.12, 0.14], [0.01, 0.001]);
    expectRangeError(ifir, 6, 'band', [0.12, 0.14], [0.01, 0.001]);
  });
});

describe('firminphase and the lowpass conversions', () => {
  it('firminphase finds the zeros inside the unit circle', () => {
    const { r, h } = reference<{ r: number[]; h: number[] }>('filters', 'minphase');
    expectClose(firminphase(r), h, 1e-11);
    // Double zeros on the unit circle: (1 + z^-1)^2 (1 - 0.5 z^-1)
    const factor = [1, 1.5, 0, -0.5];
    expectClose(firminphase(convolve(factor, flip(factor))), factor, 1e-7);
    const nyquist = firnyquist(38, 4, 0.25, { nonnegative: true });
    const root = firminphase(nyquist);
    expectClose(convolve(root, flip(root)), nyquist, 1e-10);
    expectRangeError(firminphase, [1, 2, 3]);
    expectRangeError(firminphase, [1, 0, 1]);
    expectTypeError(firminphase, 'b');
  });

  it('firlp2lp and firlp2hp', () => {
    const { h } = firgr(30, [0, 0.2, 0.3, 1], [1, 1, 0, 0]);
    const amplitude = (b: number[], f: number): number =>
      b.reduce((s, v, k) => s + v * Math.cos(Math.PI * (k - 15) * f), 0);
    for (let f = 0; f <= 1; f += 0.05) {
      expect(amplitude(firlp2lp(h), f)).toBeCloseTo(1 - amplitude(h, 1 - f), 12);
      expect(amplitude(firlp2hp(h), f)).toBeCloseTo(amplitude(h, 1 - f), 12);
      expect(amplitude(firlp2hp(h, 'wide'), f)).toBeCloseTo(1 - amplitude(h, f), 12);
    }
    expectRangeError(firlp2lp, [1, 1]);
    expectRangeError(firlp2hp, [1, 2, 1], 'all');
  });
});
