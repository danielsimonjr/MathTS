/**
 * Coupled allpass, lattice and wave digital forms of #1701 and #1702.
 *
 * The allpass denominators of an odd-order classical filter are the alternate poles (Gaszi 1985),
 * which NumPy computes for SciPy designs. No free engine has the other forms; they are checked by
 * their definitions: power complementarity, the round trip, and the wave digital coefficients
 * `[a1]` and `[a2, a1 / (1 + a2)]` of sections of the orders 1 and 2.
 */
import { describe, expect, it } from 'vitest';
import {
  allpass2wdf,
  butter,
  ca2tf,
  cl2tf,
  ellip,
  iirpowcomp,
  tf2ca,
  tf2cl,
  wdf2allpass,
} from '../../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  gain,
  randomNumbers,
  reference,
} from '../oracle-1701.js';

const cases = reference<{ b: number[]; a: number[]; d: [number[], number[]] }[]>(
  'filters',
  'coupled'
);

describe('iirpowcomp', () => {
  it('is power complementary', () => {
    for (const { b, a } of cases) {
      const { bp, ap, c } = iirpowcomp(b, a);
      expectClose(ap, a);
      expect([c.re, c.im]).toEqual([1, 0]);
      for (let f = 0; f <= 1; f += 0.01) {
        const total = gain(b, a, f) ** 2 + gain(bp, ap, f) ** 2;
        expect(Math.abs(total - 1)).toBeLessThan(1e-9);
      }
    }
  });

  it('gives the highpass filter of a Butterworth lowpass filter', () => {
    for (const n of [3, 4]) {
      const low = butter(n, 0.35);
      const { bp } = iirpowcomp(low.b, low.a);
      expectClose(bp, butter(n, 0.35, { btype: 'highpass' }).b, 1e-9);
    }
  });

  it('rejects filters without a complement', () => {
    expectRangeError(iirpowcomp, [2, 2], [1, 0.5]);
    expectRangeError(iirpowcomp, [1, 0.5, 0.2], [1, 0, 0.1]);
    expectTypeError(iirpowcomp, 'b', [1]);
  });
});

describe('tf2ca and ca2tf', () => {
  it('tf2ca finds the alternate poles', () => {
    for (const { b, a, d } of cases) {
      const { d1, d2, beta } = tf2ca(b, a);
      const found = [d1, d2].sort((x, y) => y.length - x.length);
      expectClose(found[0], d[0], 1e-9);
      expectClose(found[1], d[1], 1e-9);
      expectClose(
        beta.map((v) => [v.re, v.im]),
        [
          [1, 0],
          [1, 0],
        ]
      );
    }
  });

  it('ca2tf returns the filter, for odd and for even orders', () => {
    const filters = [
      ...cases,
      ellip(4, 1, 40, 0.3),
      butter(6, 0.6, { btype: 'highpass' }),
      ellip(2, 0.5, 30, [0.2, 0.5], { btype: 'bandpass' }),
    ];
    for (const { b, a } of filters) {
      const { d1, d2, beta } = tf2ca(b, a);
      const back = ca2tf(d1, d2, beta);
      expectClose(back.b, b, 1e-9);
      expectClose(back.a, a, 1e-9);
      const complement = iirpowcomp(b, a).bp;
      expectClose(
        back.bp.map((v) => Math.abs(v as number)),
        complement.map(Math.abs),
        1e-8
      );
    }
  });

  it('ca2tf adds two allpass filters', () => {
    // (0.5 + z^-1) / (1 + 0.5 z^-1) and 1: the half sum by hand
    const { b, a, bp } = ca2tf([1, 0.5], [1]);
    expectClose(b, [0.75, 0.75]);
    expectClose(a, [1, 0.5]);
    expectClose(bp, [-0.25, 0.25]);
    expectRangeError(ca2tf, [0, 1], [1]);
  });
});

describe('lattice and wave digital forms', () => {
  it('tf2cl and cl2tf', () => {
    const { k1, k2 } = tf2cl(cases[0].b, cases[0].a);
    // Reflection coefficients of 1 + p z^-1 + q z^-2: [p / (1 + q), q]
    const { d1, d2 } = tf2ca(cases[0].b, cases[0].a);
    for (const [k, d] of [
      [k1, d1],
      [k2, d2],
    ] as [number[], number[]][]) {
      if (d.length === 3) expectClose(k, [d[1] / (1 + d[2]), d[2]]);
      expect(k).toHaveLength(d.length - 1);
    }
    for (const { b, a } of [...cases, ellip(4, 1, 40, 0.3)]) {
      const lattice = tf2cl(b, a);
      const back = cl2tf(lattice.k1, lattice.k2, lattice.beta);
      expectClose(back.b, b, 1e-9);
      expectClose(back.a, a, 1e-9);
    }
    expect(cl2tf([0.5], []).b).toEqual([0.75, 0.75]);
  });

  it('allpass2wdf and wdf2allpass', () => {
    // Order 1: the coefficient itself. Order 2: [a2, a1 / (1 + a2)].
    expectClose(allpass2wdf([0.5]), [0.5]);
    expectClose(allpass2wdf([0.3, 0.6]), [0.6, 0.3 / 1.6]);
    expectClose(wdf2allpass([0.6, 0.3 / 1.6]), [0.3, 0.6]);
    const random = randomNumbers(11);
    for (const n of [1, 2, 4]) {
      const w = Array.from({ length: n }, () => 1.9 * random() - 0.95);
      expectClose(allpass2wdf(wdf2allpass(w)), w, 1e-9);
    }
    const sections = [[0.3, 0.6], [0.5]];
    expectClose(wdf2allpass(allpass2wdf(sections)), sections);
    expectRangeError(allpass2wdf, [0.3, 1.2]);
    expectRangeError(wdf2allpass, [1]);
    expectRangeError(wdf2allpass, [0.1, 0.2, 0.3]);
    expectTypeError(allpass2wdf, 'a');
  });
});
