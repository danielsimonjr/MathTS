/**
 * Conventions of the reference systems (#1712): the option or the name that gives the result of
 * MATLAB, Mathcad, Mathematica, NumPy or SciPy where the default of MathTS is another one.
 *
 * The values in `conventions-1712-ref.json` come from `conventions-1712-ref.py` and
 * `conventions-1712-ref.m` (NumPy, SciPy, SymPy, mpmath, NetworkX and GNU Octave; the versions are
 * in the file). There is no Mathcad or Wolfram kernel here: the oracle of their rows is the
 * SciPy / SymPy function with the same definition. Rows 2, 4 and 21 (extreme-value law, geometric
 * law of failures, Hadamard orderings) are in the tests of #1677 and #1620, and row 8 (spectral
 * defaults) is in the tests of #1698.
 *
 * Each group also pins the default of MathTS, because these options must not change it.
 */

import { describe, it, expect } from 'vitest';
import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import * as m from '../../src/index.js';
import ref from './conventions-1712-ref.json';

function expectClose(actual: unknown, expected: unknown, rel = 1e-12): void {
  const got = [actual].flat(3) as number[];
  const want = [expected].flat(3) as number[];
  expect(got.length).toBe(want.length);
  want.forEach((w, i) => {
    expect(Math.abs(got[i] - w)).toBeLessThanOrEqual(rel * Math.max(1, Math.abs(w)));
  });
}

const x5 = [1, 2, 3, 4, 10];
const { matlab } = ref;

describe('scalar conventions (#1712 rows 1, 6, 12, 13, 14)', () => {
  it('atan2xy has the argument order of Mathcad', () => {
    const { points, angles } = ref.atan2xy;
    points.forEach(([x, y], i) => {
      expectClose(m.atan2xy(x, y), angles[i]);
      expect(m.atan2xy(x, y)).toBe(m.atan2(y, x));
    });
    expectClose(m.atan2xy([1, -1], [2, 2]), angles.slice(0, 2));
    expect(m.atan2(1, 2)).toBeCloseTo(0.4636476090008061, 15);
    expect(m.atan2xy(NaN, 1)).toBeNaN();
    // A mixed collection exchanges the operands too, and a type error names atan2xy.
    expect(m.atan2xy([1, -1], 2)).toEqual(m.atan2(2, [1, -1]));
    expect(m.atan2xy(m.bignumber(1), 2)).toEqual(m.atan2(2, m.bignumber(1)));
    expect(() => (m.atan2xy as (x: number) => unknown)(1)).toThrow(/atan2xy/);
    expect(() => m.atan2xy('a' as never, {} as never)).toThrow(TypeError);
  });

  it('rem has the sign of the dividend, mod the sign of the divisor', () => {
    expect(m.rem([-5, 5, -5, 5.5], [3, -3, -3, 2])).toEqual(matlab.rem);
    expect(m.mod(-5, 3)).toBe(1);
  });

  it('rint and around round half to even, round half away from zero', () => {
    const { x, rint, around1 } = ref.rint;
    expect(m.rint(x)).toEqual(rint);
    expectClose(m.around([0.25, 0.35, 1.45], 1), around1);
    expect(m.round(2.5)).toBe(3);
  });

  it('sinc has the option normalized', () => {
    const { x, unnormalized, normalized } = ref.sinc;
    expectClose(m.sinc(x, { normalized: false }), unnormalized);
    expectClose(m.sinc(x), normalized);
    expectClose(m.sinc(x, { normalized: true }), normalized);
    expect(m.sinc(0, { normalized: false })).toBe(1);
    // An index as the second argument, as `Array.prototype.map` passes it, is not an option.
    expectClose(
      x.map((v, i) => m.sinc(v, i as never)),
      normalized
    );
    expect(() => m.sinc(1, { normalised: false } as never)).toThrow(TypeError);
    expect(() => m.sinc(1, { normalized: 0 } as never)).toThrow(TypeError);
    expect(() => m.sinc(1, 0.5)).toThrow(TypeError);
    expect(m.sinc(1, NaN)).toBeNaN();
  });

  it('gammaincc is the regularized upper function, gammaUpper the integral', () => {
    const { args, regularized, integral } = ref.gammaUpper;
    args.forEach(([a, x], i) => {
      expect(Math.abs(m.gammaincc(a, x) / regularized[i] - 1)).toBeLessThan(1e-12);
      expect(Math.abs(m.gammaUpper(a, x) / integral[i] - 1)).toBeLessThan(1e-12);
      expectClose((m.gammainc(a, x) as number) + (m.gammaincc(a, x) as number), 1);
    });
  });
});

describe('distributions (#1712 rows 3, 7, 22)', () => {
  it('the gamma law takes a scale or a rate, and the fit returns the one that is asked for', () => {
    const g = ref.gamma;
    expectClose(m.gammaDist(2, { scale: 3 }).pdf(1.5), g.pdfScale);
    expectClose(m.gammaDist(2, { rate: 3 }).pdf(1.5), g.pdfRate);
    expect(m.gammaDist(2, 3).mean).toBeCloseTo(2 / 3, 15);

    // SciPy finds the shape with a root finder (tolerance 1e-12 on the shape, measured 5e-10).
    const scale = m.fitDistribution('gamma', g.data);
    expectClose([scale.params.shape, scale.params.scale], [g.shape, g.scale], 1e-8);
    expectClose(scale.logLikelihood, g.logLik, 1e-9);
    const rate = m.fitDistribution('gamma', g.data, { parameterization: 'shape-rate' });
    expect(Object.keys(rate.params).sort()).toEqual(['rate', 'shape']);
    expectClose(rate.params.rate * scale.params.scale, 1);
    expect(rate.logLikelihood).toBe(scale.logLikelihood);
    const explicit = m.fitDistribution('gamma', g.data, { parameterization: 'shape-scale' });
    expect(explicit).toEqual(scale);
  });

  it('the normal fit has the unbiased sigma of normfit as an option', () => {
    const fit = m.fitDistribution('normal', x5, { unbiased: true });
    expectClose([fit.params.mean, fit.params.std], matlab.normfit);
    expectClose(fit.logLikelihood, ref.normalUnbiasedLogLik);
    expect(m.fitDistribution('normal', x5).params.std).toBeCloseTo(Math.sqrt(10), 14);
    const log = m.fitDistribution('lognormal', ref.gamma.data, { unbiased: true });
    expectClose(Object.values(log.params), ref.lognormal);
  });

  it('rejects options that do not apply', () => {
    const fit = m.fitDistribution as (n: string, d: number[], o: unknown) => unknown;
    expect(() => fit('gamma', [1, 2, 3], { unbiased: true })).toThrow(TypeError);
    expect(() => fit('normal', [1, 2, 3], { parameterization: 'shape-rate' })).toThrow(TypeError);
    expect(() => fit('gamma', [1, 2, 3], { parameterization: 'rate' })).toThrow();
    expect(() => fit('normal', [1, 2, 3], { ddof: 1 })).toThrow(TypeError);
    expect(() => fit('normal', [1, 2, 3], null)).toThrow(TypeError);
  });

  it('the hypergeometric functions have the order (m, a, b, n) of Mathcad', () => {
    const h = ref.hypergeometric;
    expectClose(m.dhypergeom(h.m, 7, 13, 12), h.pmf);
    expectClose(m.phypergeom(h.m, 7, 13, 12), h.cdf);
    expect(m.qhypergeom(h.p, 7, 13, 12)).toEqual(h.quantile);
    expect(m.dhypergeom(3, 7, 13, 12)).toBe(m.hypergeometricDist(20, 7, 12).pdf(3));

    const n = 20000;
    const sample = m.rhypergeom(n, 7, 13, 12, { seed: 5 });
    expect(sample).toEqual(m.rhypergeom(n, 7, 13, 12, { seed: 5 }));
    const mean = sample.reduce((s, v) => s + v, 0) / n;
    // Five standard errors
    expect(Math.abs(mean - h.mean)).toBeLessThan(5 * Math.sqrt(h.variance / n));
    expect(m.rhypergeom(0, 7, 13, 12)).toEqual([]);

    for (const f of [m.dhypergeom, m.phypergeom, m.qhypergeom]) {
      expect([f(NaN, 7, 13, 12), f(0.5, NaN, 13, 12), f(0.5, 7, 13, NaN)]).toEqual([NaN, NaN, NaN]);
    }
    expect(() => m.dhypergeom(3, 7, 13, 21)).toThrow(RangeError);
    expect(() => m.dhypergeom(3, -7, 13, 2)).toThrow(RangeError);
    expect(() => m.dhypergeom('3' as never, 7, 13, 12)).toThrow(TypeError);
    expect(() => m.qhypergeom(1.5, 7, 13, 12)).toThrow(RangeError);
    expect(() => m.rhypergeom(-1, 7, 13, 12)).toThrow(RangeError);
    expect(() => m.rhypergeom(1, 7, 13, 12, { sed: 1 } as never)).toThrow(TypeError);
  });
});

describe('descriptive statistics (#1712 rows 5, 10, 15, 26, 27)', () => {
  it('kurtosis, skewness and zscore have the option of the other convention', () => {
    expectClose(m.kurtosis(x5, { fisher: false }), matlab.kurtosis);
    expectClose(m.kurtosis(x5), matlab.kurtosis - 3);
    const { x, skewness, kurtosis, standardize } = ref.moments;
    expectClose(m.skewness(x, { bias: false }), skewness);
    expectClose(m.kurtosis(x, { bias: false }), kurtosis);
    expectClose(m.zscore(x5, { ddof: 1 }), matlab.zscore);
    expectClose(m.zscore(x5), matlab.zscorePopulation);
    expectClose(m.standardize(x), standardize);
  });

  it('quantile takes the Hyndman-Fan types 1 to 9', () => {
    const { x, q, types } = ref.quantile;
    types.forEach((expected, i) => {
      const method = (i + 1) as m.HyndmanFanType;
      expectClose(m.quantile(x, q, { method }), expected);
      expectClose(m.quantile(x, q[3], { method }), expected[3]);
    });
    expectClose(m.quantile(x, q), types[6]);
    // MATLAB and Octave give the types the same numbers.
    matlab.quantiles.forEach((expected, i) => {
      const method = (i + 1) as m.HyndmanFanType;
      expectClose(m.quantile(x5, [0.1, 0.3, 0.5, 0.77], { method }), expected);
    });
    for (const method of [0, 10, 2.5, NaN]) {
      expect(() => m.quantile(x, 0.5, { method: method as never })).toThrow(RangeError);
    }
  });

  it('prctile, Quartiles and InterquartileRange take the types too', () => {
    const { x, types } = ref.quantile;
    expectClose(m.prctile(x, [25, 50], { method: 6 }), [types[5][2], types[5][4]]);
    const [q1, , q3] = m.Quartiles(x, { method: 1 });
    expectClose(m.InterquartileRange(x, { method: 1 }), q3 - q1);
    expectClose(q1, types[0][2]);
  });
});

describe('polynomials and integers (#1712 rows 9, 19, 20)', () => {
  it('polyfit, polyval and polyder have the descending order of MATLAB', () => {
    const order = 'descending' as const;
    const p = m.polyfit([0, 1, 2, 3], [1, 6, 17, 40], 2, { order });
    expectClose(p, matlab.polyfit, 1e-11);
    expectClose(
      [-1, 0.5, 4].map((v) => m.polyval(matlab.polyfit, v, { order })),
      matlab.polyval
    );
    expectClose(m.polyder([3, 0, -2, 5], { order }), matlab.polyder);
    expectClose(m.polyfit([0, 1, 2, 3], [1, 6, 17, 40], 2), [...matlab.polyfit].reverse(), 1e-11);
  });

  it('DivisorSigma has the order (k, n)', () => {
    for (const [k, n, expected] of ref.divisorSigma) {
      expect(m.DivisorSigma(k, n)).toBe(expected);
      expect(m.DivisorSigma(BigInt(k), BigInt(n))).toBe(BigInt(expected));
      expect(m.divisorSigma(n, k)).toBe(expected);
    }
    expect(m.DivisorSigma(NaN, 6)).toBeNaN();
    expect(() => m.DivisorSigma(1, 0)).toThrow();
    expect(() => m.DivisorSigma(1, 2.5)).toThrow();
    expect(() => m.DivisorSigma({} as never, 2)).toThrow(TypeError);
  });

  it('factorInteger returns [prime, exponent] pairs', () => {
    for (const [n, expected] of ref.factorInteger as [number, [number, number][]][]) {
      expect(m.factorInteger(n)).toEqual(expected);
      expect(m.factorInteger(BigInt(n))).toEqual(expected.map(([p, e]) => [BigInt(p), e]));
    }
    // Wolfram: FactorInteger[0], [1], [-1], [-12], [-3/8]
    expect(m.factorInteger(0)).toEqual([[0, 1]]);
    expect(m.factorInteger(1)).toEqual([[1, 1]]);
    expect(m.factorInteger(-1)).toEqual([[-1, 1]]);
    expect(m.factorInteger(-12)).toEqual([
      [-1, 1],
      [2, 2],
      [3, 1],
    ]);
    expect(m.factorInteger(m.fraction(-3, 8) as Fraction)).toEqual([
      [-1n, 1],
      [2n, -3],
      [3n, 1],
    ]);
    const big = m.factorInteger(m.bignumber('1000000007000000049000000') as BigNumber);
    const product = big.reduce((s, [p, e]) => s * p ** BigInt(e), 1n);
    expect(product).toBe(1000000007000000049000000n);
    for (const bad of [1.5, NaN, Infinity, 2 ** 53]) {
      expect(() => m.factorInteger(bad)).toThrow(RangeError);
    }
    expect(() => m.factorInteger('12' as never)).toThrow(TypeError);
  });
});

describe('signals (#1712 row 11)', () => {
  const s = [1, 2, 4, 3, 5, 9, 1, 0, 2, 3, 4, 4, 1, 7, 8, 2, 5, 3];
  const b = [0.2, 0.3, 0.1];
  const a = [1, -0.4];

  it('filtfilt has the padding of MATLAB with padlen = 3 (max(len) - 1)', () => {
    expectClose(m.filtfilt(b, a, s, { padlen: 6 }), matlab.filtfilt);
    const f = ref.filtfilt;
    expectClose(m.filtfilt(b, a, s, { padtype: 'even' }), f.even);
    expectClose(m.filtfilt(b, a, s, { padtype: 'constant', padlen: 5 }), f.constant);
    expectClose(m.filtfilt(b, a, s, { padtype: null }), f.none);
    expectClose(m.filtfilt(b, a, s, { method: 'gust' }), f.gust, 1e-9);
  });

  it('resample has the polyphase method with an anti-alias filter', () => {
    expectClose(m.resample(s, 3, 2, { method: 'poly' }), ref.resamplePoly);
    // Octave applies the gain of the filter as it is; SciPy multiplies the taps by `up`.
    const taps = [1, 2, 3, 2, 1].map((v) => v / 9);
    expectClose(m.resample(s, 3, 2, { method: 'poly', window: taps }), matlab.resample);
  });
});

describe('arrays, sets, graphs and random integers (#1712 rows 16, 17, 18, 23, 24, 25)', () => {
  it('betweennessCentrality without the normalization', async () => {
    const { adjacency, raw, normalized } = ref.betweenness;
    const values = async (o?: { normalized: boolean }): Promise<number[]> =>
      Array.from((await m.betweennessCentrality(adjacency, o)).centrality);
    expectClose(await values({ normalized: false }), raw);
    expectClose(await values(), normalized);
  });

  it('deleteDuplicates keeps the order, union1d sorts', () => {
    expect(m.deleteDuplicates([3, 1, 3, 2, 1])).toEqual([3, 1, 2]);
    expect(m.setDistinct([3, 1, 3, 2, 1])).toEqual([1, 2, 3]);
    expect(m.union1d([3, 1, 2, 3], [2, 5, 4])).toEqual(ref.numpy.union1d);
  });

  it('the NumPy forms of diag, resize, interp and cov', () => {
    expect(m.diagflat([1, 2], 1)).toEqual(ref.numpy.diagflat);
    expect(m.resizeArray([1, 2, 3], [2, 4])).toEqual(ref.numpy.resize);
    expect(m.interp([-1, 0.5, 9], [0, 1, 2], [0, 2, 3])).toEqual(ref.numpy.interp);
    const rows = [
      [1, 2, 3],
      [4, 5, 7],
    ];
    expectClose(m.cov(rows, { rowvar: true }), ref.numpy.cov);
  });

  it('randi includes the upper bound', () => {
    const draws = m.randi([1, 3], 1, 200) as number[][];
    expect([...new Set(draws.flat())].sort()).toEqual([1, 2, 3]);
    expect(new Set((m.randi(2, 1, 100) as number[][]).flat())).toEqual(new Set([1, 2]));
  });

  it('range has the inclusive end as the third argument', () => {
    expect((m.range(1, 3, true) as { valueOf(): unknown }).valueOf()).toEqual([1, 2, 3]);
    expect((m.range(1, 3) as { valueOf(): unknown }).valueOf()).toEqual([1, 2]);
  });
});
