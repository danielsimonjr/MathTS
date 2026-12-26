/**
 * Multirate rows of #1701 against SciPy, GNU Octave and NumPy
 * (`fixtures/signal-filters-1701/signal-filters-1701-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import {
  decimate,
  downsample,
  euclidfactors,
  fillgaps,
  interpolateSignal,
  iscola,
  resample,
  resamplePoly,
  upfirdn,
  upsample,
  type UpfirdnMode,
} from '../../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  pairs,
  reference,
} from '../oracle-1701.js';

type Pair = [number, number];
const complex = (v: Pair[]): { re: number; im: number }[] => v.map(([re, im]) => ({ re, im }));

describe('upfirdn (scipy.signal.upfirdn)', () => {
  const ref = reference<{
    h: number[];
    x: number[];
    plain: { up: number; down: number; y: number[] }[];
    modes: Record<UpfirdnMode, number[]>;
    hc: Pair[];
    xc: Pair[];
    complex: Pair[];
    x2: number[][];
    axis0: number[][];
    axis1: number[][];
  }>('filters', 'upfirdn');

  it('upsamples, filters and downsamples', () => {
    for (const { up, down, y } of ref.plain) expectClose(upfirdn(ref.h, ref.x, up, down), y);
  });

  it('extends the signal in every mode', () => {
    for (const [mode, y] of Object.entries(ref.modes) as [UpfirdnMode, number[]][]) {
      const cval = mode === 'constant' ? 0.7 : undefined;
      expectClose(upfirdn(ref.h, ref.x, 3, 2, { mode, cval }), y);
    }
  });

  it('filters complex data and one axis of a matrix', () => {
    const y = upfirdn(complex(ref.hc), complex(ref.xc), 2, 3) as { re: number; im: number }[];
    expectClose(pairs(y), ref.complex);
    expectClose(upfirdn(ref.h, ref.x2, 2, 1, { axis: 0 }), ref.axis0);
    expectClose(upfirdn(ref.h, ref.x2, 2, 1, { axis: 1 }), ref.axis1);
  });

  it('rejects wrong arguments', () => {
    expectRangeError(upfirdn, [], [1, 2]);
    expectRangeError(upfirdn, [1], [1, 2], 0);
    expectRangeError(upfirdn, [1], [1, 2], 1, 1.5);
    expectRangeError(upfirdn, [1], [1, 2], 1, 1, { mode: 'mirror' });
    expectTypeError(upfirdn, 'a', [1, 2]);
    expectTypeError(upfirdn, [1], [1, 2], 1, 1, { cval: 'x' });
  });
});

describe('sample rate changes', () => {
  const ref = reference<Record<string, number[]>>('filters', 'octave_rates');

  it('decimate has the filters of MATLAB and Octave', () => {
    // Octave filters with `filtfilt`, whose start values are those of a different edge rule, so
    // the comparison of the recursive filters leaves out the ends.
    const middle = (v: number[]): number[] => v.slice(8, -8);
    expectClose(middle(decimate(ref.x, 4, { ftype: 'iir' })), middle(ref.iir4), 1e-3);
    expectClose(middle(decimate(ref.x, 3, { ftype: 'iir', n: 5 })), middle(ref.iir3_5), 1e-3);
    const fir = (q: number, n: number): number[] =>
      decimate(ref.x, q, { ftype: 'fir', n, zeroPhase: false });
    // `fir1` of Octave samples the ideal response on a grid, `firwin` integrates it.
    expectClose(fir(4, 30), ref.fir4, 1e-3);
    expectClose(fir(5, 12), ref.fir5_12, 1e-2);
  });

  it('downsample and upsample take a phase', () => {
    expect(downsample(ref.x, 7)).toEqual(ref.down7);
    expect(downsample(ref.x, 7, 3)).toEqual(ref.down7_3);
    expect(downsample(['a', 'b', 'c'], 2)).toEqual(['a', 'c']);
    expect(upsample(ref.x.slice(0, 5), 3)).toEqual(ref.up3);
    expect(downsample([], 2)).toEqual([]);
    expectRangeError(downsample, [1, 2], 0);
    expectRangeError(downsample, [1, 2], 2, 2);
    expectTypeError(downsample, 5, 2);
  });

  it('resamplePoly takes the filter size and shape of MATLAB resample(x, p, q, n, beta)', () => {
    const cases = reference<{ p: number; q: number; n: number; beta: number; y: number[] }[]>(
      'filters',
      'resample'
    );
    for (const { p, q, n, beta, y } of cases) {
      expectClose(resamplePoly(ref.x, p, q, { n, beta }), y);
      expectClose(resample(ref.x, p, q, { method: 'poly', n, beta }), y);
    }
    expectClose(resamplePoly(ref.x, 3, 2), cases[0].y);
    expect(resamplePoly([1, 2, 3], 2, 1, { n: 0 })).toEqual([1, 2, 2, 3, 3, 0]);
    expectRangeError(resamplePoly, ref.x, 3, 2, { n: 1.5 });
    expectRangeError(resamplePoly, ref.x, 3, 2, { beta: -1 });
    expectRangeError(resamplePoly, ref.x, 3, 2, { n: 4, window: 'hann' });
  });

  it('interpolateSignal is the least-squares interpolator of MATLAB interp', () => {
    const cases = reference<{ r: number; n: number; cutoff: number; y: number[] }[]>(
      'filters',
      'interp'
    );
    for (const { r, n, cutoff, y } of cases) {
      const x = ref.x.slice(0, 30);
      const actual = interpolateSignal(x, r, { n, cutoff });
      // The weights solve a system with a condition number up to 1e8.
      expectClose(actual, y, 1e-8);
      expect(downsample(actual, r)).toEqual(x);
    }
    expectRangeError(interpolateSignal, [1, 2, 3], 2);
    expectRangeError(interpolateSignal, ref.x, 2, { cutoff: 1.5 });
    expectTypeError(interpolateSignal, ref.x, '2');
  });
});

describe('fillgaps', () => {
  // A sum of undamped sinusoids is an exact autoregressive process, so the gap has one right value.
  const clean = Array.from({ length: 400 }, (_, i) => Math.sin(0.2 * i) + 0.5 * Math.cos(0.53 * i));

  it('restores sinusoids in the middle and at the ends', () => {
    const holes = clean.map((v, i) =>
      (i >= 190 && i < 205) || i < 4 || i >= 395 ? Number.NaN : v
    );
    const filled = fillgaps(holes, { order: 40 });
    // The Burg estimate of a finite record is not exact.
    filled.forEach((v, i) => expect(Math.abs(v - clean[i])).toBeLessThan(0.02));
    filled.forEach((v, i) => {
      if (!Number.isNaN(holes[i])) expect(v).toBe(holes[i]);
    });
  });

  it('handles signals without samples', () => {
    expect(fillgaps([1, 2, 3])).toEqual([1, 2, 3]);
    expectRangeError(fillgaps, [Number.NaN, Number.NaN]);
    expectRangeError(fillgaps, [1, Infinity, Number.NaN]);
    expectTypeError(fillgaps, 'abc');
  });
});

describe('iscola and euclidfactors', () => {
  it('iscola measures the overlap-add sum', () => {
    type Sum = { median: number; deviation: number };
    const cases = reference<
      { window: number[]; noverlap: number; ola: Sum; wola: Sum; scipy: boolean }[]
    >('filters', 'cola');
    for (const { window, noverlap, ola, wola, scipy } of cases) {
      const r = iscola(window, noverlap);
      expect(r.isCola).toBe(scipy);
      expectClose(r.median, ola.median);
      expect(Math.abs(r.maxDeviation - ola.deviation)).toBeLessThan(1e-14);
      const s = iscola(window, noverlap, 'wola');
      expectClose(s.median, wola.median);
      expect(Math.abs(s.maxDeviation - wola.deviation)).toBeLessThan(1e-14);
    }
    expectRangeError(iscola, [1, 1], 2);
    expectRangeError(iscola, [1, 1], 0, 'sum');
    expectRangeError(iscola, [], 0);
  });

  it('euclidfactors returns the smallest solution (brute force)', () => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    for (let l = 1; l <= 12; l++) {
      for (let m = 1; m <= 12; m++) {
        if (gcd(l, m) !== 1) {
          expectRangeError(euclidfactors, l, m);
          continue;
        }
        let l0 = 0;
        while ((l0 * l + 1) % m !== 0) l0++;
        expect(euclidfactors(l, m)).toEqual({ l0, m0: (l0 * l + 1) / m });
      }
    }
    expectRangeError(euclidfactors, 0, 3);
    expectTypeError(euclidfactors, '3', 5);
  });
});
