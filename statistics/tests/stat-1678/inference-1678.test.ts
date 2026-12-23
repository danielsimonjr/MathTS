/**
 * Tests, multiple comparisons, effect sizes and sample sizes of #1678 against
 * `inference-1678-ref.json` (SciPy 1.18.1, statsmodels) and `matlab-1678-ref.json` (Octave 8.4
 * with statistics 1.6.3). Three facts about the Octave package: its `vartest` returns the lower
 * tail for a right-tailed test, its one-sided `ztest` stops on an error (the script writes the
 * formulas out), and it swaps the samples in `ranksum` when the first is larger.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  kstest,
  lillietest,
  meanEffectSize,
  multcompare,
  ranksum,
  sampsizepwr,
  vartest,
  ztest,
  type EffectSizeName,
  type KstestTail,
  type GroupComparison,
} from '../../src/api-bindings/distribution-families-1678.js';
import { normalDist } from '../../src/families/normal.js';
import { relClose } from './compare.js';

type Num = number | string | null;
interface Tail3<T> {
  both: T;
  right: T;
  left: T;
}
const load = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./reference-values/${name}.json`, import.meta.url), 'utf8'));

const scipy = load('inference-1678-ref') as {
  ks: { x: number[]; tail: KstestTail; statistic: number; p: number }[];
  ks_critical: Record<KstestTail, number>;
  lilliefors: {
    x: number[];
    distribution: 'normal' | 'exponential';
    statistic: number;
    p: number;
  }[];
  lilliefors_ev: { x: number[]; statistic: number };
  groups: number[][];
  tukey: { pair: [number, number]; lower: number; upper: number; p: number }[];
  sidak: { lower: number; upper: number; p: number }[];
  dunnett: { lower: number; upper: number; p: number }[];
  effect: { x: number[]; y: number[] } & Record<string, { value: number; ci?: [number, number] }>;
  ranksum: { x: number[]; y: number[]; p: Tail3<number> };
  var_power: Tail3<number>;
  t2_power: number;
};
const octave = load('matlab-1678-ref') as {
  x: number[];
  y: number[];
  ztest: Tail3<{ p: number; ci: [Num, Num]; z: number }>;
  vartest: Tail3<{ p: number; ci: [Num, Num]; stat: number; df: number }>;
  ranksum_approx: Tail3<{ p: number; z: number; ranksum: number }>;
  ranksum_ties: Tail3<{ p: number; ranksum: number }>;
  ranksum_swap: Tail3<{ p: number; ranksum: number }>;
  anova: { means: number[]; n: number[]; df: number; s: number };
  multcompare: Record<'bonferroni' | 'scheffe' | 'lsd', number[][]>;
  kruskal: { meanranks: number[]; n: number[]; sumt: number };
  multcompare_kruskal: number[][];
  sampsizepwr: number[];
  sampsizepwr_power: number[];
  sampsizepwr_p1: number[];
};
const TAILS = ['both', 'right', 'left'] as const;

describe('ztest and vartest', () => {
  for (const tail of TAILS) {
    it(`ztest, tail ${tail}`, () => {
      const r = ztest(octave.x, 5.4, 0.7, { tail, alpha: 0.1 });
      const e = octave.ztest[tail];
      relClose(r.statistic, e.z, 1e-13, 'z');
      relClose(r.pValue, e.p, 1e-12, 'p');
      relClose(r.confidenceInterval[0], e.ci[0] ?? -Infinity, 1e-12, 'lower');
      relClose(r.confidenceInterval[1], e.ci[1] ?? Infinity, 1e-12, 'upper');
      expect(r.h).toBe(e.p <= 0.1);
    });
    it(`vartest, tail ${tail}`, () => {
      const r = vartest(octave.x, 0.2, { tail, alpha: 0.1 });
      const e = octave.vartest[tail];
      relClose(r.statistic, e.stat, 1e-13, 'chi2');
      expect(r.degreesOfFreedom).toBe(e.df);
      relClose(r.pValue, tail === 'right' ? 1 - e.p : e.p, 1e-12, 'p', 1e-15);
      relClose(r.confidenceInterval[0], e.ci[0] ?? -Infinity, 1e-11, 'lower');
      relClose(r.confidenceInterval[1], e.ci[1] ?? Infinity, 1e-11, 'upper');
    });
  }
  it('leaves NaN out and rejects bad input', () => {
    expect(ztest([1, NaN, 3], 2, 1).pValue).toBe(1);
    expect(() => ztest([1], 0, 0)).toThrow(RangeError);
    expect(() => ztest('ab' as never, 0, 1)).toThrow(TypeError);
    expect(() => vartest([1], 1)).toThrow(RangeError);
    expect(() => vartest([1, 2], -1)).toThrow(RangeError);
    expect(() => ztest([1, 2], 0, 1, { alpha: 2 })).toThrow(RangeError);
    expect(() => ztest([1, 2], 0, 1, { side: 1 } as never)).toThrow(TypeError);
  });
});

describe('kstest', () => {
  scipy.ks.forEach((e) => {
    it(`n = ${e.x.length}, tail ${e.tail}`, () => {
      const r = kstest(e.x, { tail: e.tail });
      relClose(r.statistic, e.statistic, 1e-12, 'statistic');
      relClose(r.pValue, e.p, 1e-9, 'p');
      if (e.x.length === 9) {
        relClose(r.criticalValue, scipy.ks_critical[e.tail], 1e-9, 'critical value');
      }
      expect(r.h).toBe(e.p <= 0.05);
    });
  });
  it('takes an object, a function and a table', () => {
    const { x } = scipy.ks[0];
    const byObject = kstest(x, { cdf: normalDist(1, 2) });
    const byFunction = kstest(x, { cdf: (v) => normalDist(0, 1).cdf((v - 1) / 2) });
    relClose(byObject.pValue, byFunction.pValue, 1e-12, 'p');
    const table = x.map((v): [number, number] => [v, normalDist(1, 2).cdf(v)]);
    relClose(kstest(x, { cdf: table }).statistic, byObject.statistic, 1e-12, 'table');
    expect(() => kstest([])).toThrow(RangeError);
    expect(() => kstest([1], { cdf: 3 as never })).toThrow(TypeError);
    expect(() => kstest([1], { cdf: () => 2 })).toThrow(RangeError);
    expect(() => kstest([1], { tail: 'both' as never })).toThrow(TypeError);
  });
});

describe('lillietest', () => {
  scipy.lilliefors.forEach((e) => {
    it(`${e.distribution}, n = ${e.x.length}`, () => {
      const r = lillietest(e.x, { distribution: e.distribution });
      relClose(r.statistic, e.statistic, 1e-12, 'statistic');
      // Both p-values are simulated. The bound is five standard errors of the 200000 (reference)
      // and at least 40000 (table) replicates, and 2 % for the interpolation in the table.
      const sampling = 5 * Math.sqrt(e.p * (1 - e.p) * (1 / 200000 + 1 / 40000));
      relClose(r.pValue, Math.max(e.p, 0.001), 0.02, 'p', sampling);
      expect(r.h).toBe(r.statistic >= r.criticalValue);
    });
  });
  it('extreme value family: SciPy fit, and the table against a simulation', () => {
    const { x, statistic } = scipy.lilliefors_ev;
    const table = lillietest(x, { distribution: 'extreme value' });
    // SciPy stops its fit at about 1e-8.
    relClose(table.statistic, statistic, 1e-7, 'statistic');
    const simulated = lillietest(x, { distribution: 'extreme value', replicates: 4000, seed: 3 });
    const bound = 4 * Math.sqrt((table.pValue * (1 - table.pValue)) / 4000);
    expect(Math.abs(simulated.pValue - table.pValue)).toBeLessThan(bound);
    expect(Math.abs(simulated.criticalValue - table.criticalValue)).toBeLessThan(0.006);
  });
  it('rejects bad input', () => {
    expect(() => lillietest([1, 2, 3])).toThrow(RangeError);
    expect(() => lillietest([1, 1, 1, 1])).toThrow(RangeError);
    expect(() => lillietest([-1, 1, 2, 3], { distribution: 'exponential' })).toThrow(RangeError);
    expect(() => lillietest([1, 2, 3, 4], { distribution: 'gamma' as never })).toThrow(TypeError);
    expect(() => lillietest([1, 2, 3, 4], { replicates: 0 })).toThrow(RangeError);
  });
});

describe('ranksum', () => {
  for (const tail of TAILS) {
    it(`tail ${tail}`, () => {
      const exact = ranksum(scipy.ranksum.x, scipy.ranksum.y, { tail });
      relClose(exact.pValue, scipy.ranksum.p[tail], 1e-12, 'exact p');
      expect(exact.zValue).toBeUndefined();
      const ties = ranksum([1.5, 2, 2, 4, 7], [2, 3, 5, 5], { tail });
      relClose(ties.pValue, octave.ranksum_ties[tail].p, 1e-12, 'p with ties');
      expect(ties.rankSum).toBe(octave.ranksum_ties[tail].ranksum);
      const swapped = ranksum([1.5, 2.1, 9, 4, 7, 8], [2.5, 3, 5], { tail });
      relClose(swapped.pValue, octave.ranksum_swap[tail].p, 1e-12, 'p of the swap');
      const e = octave.ranksum_approx[tail];
      const approx = ranksum(octave.x, octave.y, { tail, method: 'approximate' });
      relClose(approx.pValue, e.p, 1e-12, 'approximate p');
      relClose(approx.zValue ?? NaN, e.z, 1e-12, 'z');
    });
  }
  it('rejects bad input', () => {
    expect(() => ranksum([], [1])).toThrow(RangeError);
    expect(() => ranksum([1], [1], { method: 'fast' as never })).toThrow(TypeError);
    expect(() =>
      ranksum(new Array(400).fill(0).map(Math.random), [1, 2, 3].concat(new Array(400).fill(5)), {
        method: 'exact',
      })
    ).toThrow(RangeError);
  });
});

describe('multcompare', () => {
  const pairs: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  const check = (
    rows: GroupComparison[],
    e: { lower: number; upper: number; p: number }[],
    rel: number
  ): void => {
    expect(rows.length).toBe(e.length);
    rows.forEach((r, i) => {
      relClose(r.lower, e[i].lower, rel, `lower ${i}`, rel);
      relClose(r.upper, e[i].upper, rel, `upper ${i}`, rel);
      relClose(r.pValue, e[i].p, rel, `p ${i}`, rel);
    });
  };
  it('Tukey-Kramer against scipy.stats.tukey_hsd', () => {
    const r = multcompare(scipy.groups);
    expect(r.comparisons.map((c) => c.groups)).toEqual(pairs);
    check(r.comparisons, scipy.tukey, 1e-9);
    expect(multcompare(scipy.groups, { criticalValueType: 'hsd' })).toEqual(r);
  });
  it('Dunn-Sidak against the formula, Dunnett against quadrature', () => {
    check(
      multcompare(scipy.groups, { criticalValueType: 'dunn-sidak' }).comparisons,
      scipy.sidak,
      1e-11
    );
    const d = multcompare(scipy.groups, { criticalValueType: 'dunnett' });
    expect(d.comparisons.map((c) => c.groups)).toEqual([
      [1, 0],
      [2, 0],
    ]);
    check(d.comparisons, scipy.dunnett, 1e-9);
  });
  for (const type of ['bonferroni', 'scheffe', 'lsd'] as const) {
    it(`${type} against Octave, from groups and from the ANOVA summary`, () => {
      const e = octave.multcompare[type].map((r) => ({ lower: r[2], upper: r[4], p: r[5] }));
      const options = { criticalValueType: type, alpha: 0.1 };
      check(multcompare([...scipy.groups], options).comparisons, e, 1e-11);
      const { means, n, df, s } = octave.anova;
      check(multcompare({ means, n, df, s }, options).comparisons, e, 1e-11);
    });
  }
  it('mean ranks of a Kruskal-Wallis test', () => {
    const { meanranks, n, sumt } = octave.kruskal;
    const r = multcompare(
      { meanRanks: meanranks, n, sumTies: sumt },
      { criticalValueType: 'bonferroni' }
    );
    check(
      r.comparisons,
      octave.multcompare_kruskal.map((v) => ({ lower: v[2], upper: v[4], p: v[5] })),
      1e-10
    );
  });
  it('rejects bad input', () => {
    expect(() => multcompare([[1, 2]])).toThrow(RangeError);
    expect(() => multcompare(scipy.groups, { criticalValueType: 'duncan' as never })).toThrow(
      TypeError
    );
    expect(() => multcompare(scipy.groups, { controlGroup: 3 })).toThrow(RangeError);
    expect(() => multcompare({ means: [1, 2], n: [1], df: 3, s: 1 })).toThrow(RangeError);
  });
});

describe('meanEffectSize', () => {
  const { x, y } = scipy.effect;
  const near = (name: string, effect: EffectSizeName, options: object = {}, a = x, b = y): void => {
    const [r] = meanEffectSize(a, b, { effect, seed: 1, numBootstraps: 20, ...options });
    const e = scipy.effect[name];
    // The winsorized standard deviation of the normal law is stored with seven digits.
    relClose(r.value, e.value, effect === 'robustcohen' ? 1e-6 : 1e-12, `${name} value`);
    if (e.ci) {
      relClose(r.confidenceInterval[0], e.ci[0], 1e-9, `${name} lower`);
      relClose(r.confidenceInterval[1], e.ci[1], 1e-9, `${name} upper`);
    }
  };
  it('values and exact intervals against SciPy', () => {
    near('meandiff', 'meandiff');
    near('meandiff_unequal', 'meandiff', { varianceType: 'unequal' });
    near('meandiff_paired', 'meandiff', { paired: true }, x.slice(0, 8));
    near('cohen', 'cohen');
    near('cohen_paired', 'cohen', { paired: true }, x.slice(0, 8));
    near('glass', 'glass');
    for (const name of ['robustcohen', 'mediandiff', 'cliff', 'kstest'] as const) near(name, name);
  });
  it('bootstrap intervals agree with the exact one, and the seed fixes them', () => {
    const options = { confidenceIntervalType: 'bootstrap', numBootstraps: 4000, seed: 5 } as const;
    const [r] = meanEffectSize(x, y, options);
    const [lo, hi] = scipy.effect.meandiff.ci!;
    // The percentile interval has no t quantile and no factor n/(n-1), so it is a little shorter.
    expect(Math.abs(r.confidenceInterval[0] - lo)).toBeLessThan(0.15 * (hi - lo));
    expect(Math.abs(r.confidenceInterval[1] - hi)).toBeLessThan(0.15 * (hi - lo));
    expect(meanEffectSize(x, y, options)).toEqual([r]);
  });
  it('several effects, one sample, no interval', () => {
    const r = meanEffectSize(x, y, {
      effect: ['cliff', 'meandiff'],
      confidenceIntervalType: 'none',
    });
    expect(r.map((v) => v.effect)).toEqual(['cliff', 'meandiff']);
    expect(r[1].confidenceInterval).toEqual([NaN, NaN]);
    const [one] = meanEffectSize(x, undefined, { mean: 5 });
    relClose(one.value, 0.64, 1e-13, 'one sample');
  });
  it('rejects bad input', () => {
    expect(() => meanEffectSize([1], [2, 3])).toThrow(RangeError);
    expect(() => meanEffectSize(x, y, { effect: 'eta' as never })).toThrow(TypeError);
    expect(() => meanEffectSize(x, y, { paired: true })).toThrow(RangeError);
    expect(() => meanEffectSize(x, undefined, { effect: 'cliff' })).toThrow(TypeError);
    expect(() =>
      meanEffectSize(x, y, { effect: 'cliff', confidenceIntervalType: 'exact' })
    ).toThrow(TypeError);
  });
});

describe('sampsizepwr', () => {
  it('sizes against Octave', () => {
    const got = [
      sampsizepwr('z', [100, 5], 102, 0.8),
      sampsizepwr('t', [100, 5], 102, 0.8),
      sampsizepwr('t', [100, 5], 98, 0.9, null, { tail: 'left' }),
      sampsizepwr('t2', [100, 5], 102, 0.8),
      sampsizepwr('p', 0.3, 0.36, 0.8),
      sampsizepwr('p', 0.3, 0.45, 0.8, null, { tail: 'right' }),
    ];
    expect(got).toEqual(octave.sampsizepwr);
  });
  it('power against Octave and SciPy', () => {
    const e = octave.sampsizepwr_power;
    relClose(sampsizepwr('z', [100, 5], 102, null, 30), e[0], 1e-11, 'z');
    relClose(sampsizepwr('t', [100, 5], 102, null, 60), e[1], 1e-9, 't');
    relClose(sampsizepwr('t2', [100, 5], 103, null, 40), e[2], 1e-9, 't2');
    relClose(sampsizepwr('p', 0.3, 0.4, null, 90), e[3], 1e-9, 'p');
    relClose(sampsizepwr('var', 4, 2, null, 20, { tail: 'left' }), e[4], 1e-11, 'var, left');
    const v = scipy.var_power;
    relClose(sampsizepwr('var', 4, 8, null, 25, { tail: 'right' }), v.right, 1e-11, 'var, right');
    relClose(sampsizepwr('var', 4, 2, null, 25, { tail: 'left' }), v.left, 1e-11, 'var, left');
    relClose(sampsizepwr('var', 4, 8, null, 25), v.both, 1e-11, 'var, both');
    relClose(
      sampsizepwr('t2', [100, 5], 103, null, 20, { ratio: 2 }),
      scipy.t2_power,
      1e-10,
      'ratio'
    );
  });
  it('alternative with a given power', () => {
    const e = octave.sampsizepwr_p1;
    // Octave stops its root search at about 1e-7.
    relClose(sampsizepwr('z', [100, 5], null, 0.8, 40, { tail: 'right' }), e[0], 1e-7, 'z');
    relClose(sampsizepwr('t', [100, 5], null, 0.8, 40), e[1], 1e-7, 't');
    relClose(sampsizepwr('p', 0.3, null, 0.8, 60), e[2], 1e-6, 'p');
  });
  it('rejects bad input', () => {
    expect(() => sampsizepwr('q' as never, 1, 2, 0.8)).toThrow(TypeError);
    expect(() => sampsizepwr('z', [0, 1], 0, 0.8)).toThrow(RangeError);
    expect(() => sampsizepwr('z', [0, -1], 1, 0.8)).toThrow(RangeError);
    expect(() => sampsizepwr('z', [0, 1], 1, 1.5)).toThrow(RangeError);
    expect(() => sampsizepwr('p', 0.3, 1.2, 0.8)).toThrow(RangeError);
    expect(() => sampsizepwr('z', [0, 1], 1, 0.8, 10)).toThrow(TypeError);
  });
});
