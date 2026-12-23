/**
 * Samplers and quasi-random sets of #1678. The Sobol and Halton points are those of SciPy
 * (`sobol-1678-ref.json`). The random samplers have no reference stream: their laws are tested by
 * moments and Kolmogorov distances with fixed seeds, against distribution functions that
 * `families-1678.test.ts` compares with SciPy.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as api from '../../src/analysis.js';
import {
  cdfByName,
  distributionByName,
  distributionNames,
  icdf,
  pdfByName,
  randomFromDist,
} from '../../src/named-distributions/by-name.js';
import { haltonset } from '../../src/matlab-procedures/halton-set.js';
import { fitgmdist } from '../../src/analysis.js';
import { relClose } from './compare.js';

const ref = JSON.parse(
  readFileSync(new URL('./reference-values/sobol-1678-ref.json', import.meta.url), 'utf8')
) as { graycode: number[][]; high: number[][]; halton: number[][] };

/** Kolmogorov distance of a sample from a distribution function. */
function distance(sample: number[], cdf: (x: number) => number): number {
  const s = sample.slice().sort((a, b) => a - b);
  return s.reduce((m, v, i) => {
    const c = cdf(v);
    return Math.max(m, c - i / s.length, (i + 1) / s.length - c);
  }, 0);
}

describe('sobolset', () => {
  it('Gray code order is SciPy, standard order is the same set by index', () => {
    const gray = api.sobolset(7, { pointOrder: 'graycode' });
    expect(gray.net(64)).toEqual(ref.graycode);
    const standard = api.sobolset(7).net(64);
    // Point i of the Gray code order has the index i ^ (i >> 1).
    ref.graycode.forEach((row, i) => expect(standard[i ^ (i >> 1)]).toEqual(row));
    // The first points in the MATLAB documentation of sobolset.
    expect(api.sobolset(3).net(4)).toEqual([
      [0, 0, 0],
      [0.5, 0.5, 0.5],
      [0.25, 0.75, 0.75],
      [0.75, 0.25, 0.25],
    ]);
    const high = api.sobolset(200, { pointOrder: 'graycode' }).net(16);
    expect(high.map((row) => row.slice(190))).toEqual(ref.high);
  });
  it('skip, leap and direct access', () => {
    const all = api.sobolset(4).net(40);
    const some = api.sobolset(4, { skip: 5, leap: 2 });
    expect(some.net(10)).toEqual(Array.from({ length: 10 }, (_, i) => all[5 + 3 * i]));
    expect(some.points(3)).toEqual(all[14]);
    expect(some.points([0, 2])).toEqual([all[5], all[11]]);
  });
  it('a scrambled set keeps the balance of the digits', () => {
    const p = api.sobolset(5).scramble('MatousekAffineOwen', { seed: 4 });
    expect(p.scrambleMethod).toBe('MatousekAffineOwen');
    const points = p.net(64);
    expect(points).toEqual(api.sobolset(5).scramble('MatousekAffineOwen', { seed: 4 }).net(64));
    for (let j = 0; j < 5; j++) {
      const cells = new Set(points.map((row) => Math.floor(row[j] * 64)));
      expect(cells.size).toBe(64);
    }
  });
  it('rejects bad input', () => {
    expect(() => api.sobolset(0)).toThrow(RangeError);
    expect(() => api.sobolset(2, { skip: -1 })).toThrow(RangeError);
    expect(() => api.sobolset(2, { pointOrder: 'random' as never })).toThrow(TypeError);
    expect(() => api.sobolset(2).points(-1)).toThrow(RangeError);
    expect(() => api.sobolset(2).points(2 ** 40)).toThrow(RangeError);
  });
});

describe('qrandstream', () => {
  it('continues, resets, and reads any point set', () => {
    const q = api.qrandstream('halton', 3);
    const got = [...q.qrand(5), ...q.qrand(), ...q.qrand(6)];
    got.forEach((row, i) => row.forEach((v, j) => relClose(v, ref.halton[i][j], 1e-14, 'point')));
    expect(q.state).toBe(12);
    q.reset(4);
    expect(q.qrand(2)).toEqual(got.slice(4, 6));
    q.reset();
    expect(q.qrand(3)).toEqual(got.slice(0, 3));
    const s = api.qrandstream('sobol', 2, { skip: 3 });
    expect(s.qrand(4)).toEqual(api.sobolset(2).net(7).slice(3));
    const set = haltonset(2, { skip: 7, leap: 1 });
    expect(api.qrandstream(set).qrand(5)).toEqual(set.net(5));
    expect(() => api.qrandstream('faure' as never, 2)).toThrow(TypeError);
    expect(() => api.qrandstream('sobol')).toThrow(TypeError);
    expect(() => q.qrand(-1)).toThrow(RangeError);
  });
});

describe('randsample', () => {
  it('without replacement: every subset of two is equally likely', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const r = api.randsample(4, 2, { seed: i });
      const key = r.sort((a, b) => a - b).join('');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['12', '13', '14', '23', '24', '34']);
    const chi2 = [...counts.values()].reduce((s, c) => s + (c - 1000) ** 2 / 1000, 0);
    // The 0.1 % point of chi-square with 5 degrees of freedom.
    expect(chi2).toBeLessThan(20.5);
    expect(api.randsample(['a', 'b', 'c'], 3, { seed: 1 }).sort()).toEqual(['a', 'b', 'c']);
  });
  it('with weights', () => {
    const r = api.randsample([10, 20, 30], 9000, {
      replacement: true,
      weights: [1, 0, 3],
      seed: 2,
    });
    expect(r.includes(20)).toBe(false);
    expect(Math.abs(r.filter((v) => v === 30).length / 9000 - 0.75)).toBeLessThan(0.018);
  });
  it('rejects bad input', () => {
    expect(() => api.randsample(3, 4)).toThrow(RangeError);
    expect(() => api.randsample(3, 2, { weights: [1, 1, 1] })).toThrow();
    expect(() => api.randsample(2.5, 1)).toThrow(RangeError);
    expect(() => api.randsample(3, 2, { replacement: true, weights: [1, 1] })).toThrow(RangeError);
    expect(api.randsample(5, 0)).toEqual([]);
  });
});

describe('mhsample and slicesample', () => {
  const law = api.gammaDist(3, { scale: 2 });
  it('mhsample: symmetric walk on a gamma target', () => {
    const r = api.mhsample(5, 4000, {
      logpdf: ([x]) => law.logpdf(x),
      proprnd: ([x], uniform) => [x + 12 * uniform() - 6],
      symmetric: true,
      burnin: 200,
      thin: 10,
      seed: 9,
    });
    // Thinned by 10 the draws are nearly independent.
    expect(
      distance(
        r.samples.map((v) => v[0]),
        law.cdf
      )
    ).toBeLessThan(2.4 / Math.sqrt(4000));
    expect(r.acceptanceRate).toBeGreaterThan(0.4);
    expect(r.acceptanceRate).toBeLessThan(0.8);
  });
  it('mhsample: independence proposal that is not symmetric', () => {
    const q = api.exponentialDist(1 / 8);
    const r = api.mhsample(5, 4000, {
      pdf: ([x]) => law.pdf(x),
      proprnd: (_x, uniform) => [-8 * Math.log(1 - uniform())],
      proppdf: ([to]) => q.pdf(to),
      thin: 5,
      seed: 10,
    });
    expect(
      distance(
        r.samples.map((v) => v[0]),
        law.cdf
      )
    ).toBeLessThan(2.4 / Math.sqrt(4000));
  });
  it('slicesample in one and two dimensions', () => {
    const one = api.slicesample(1, 4000, { pdf: ([x]) => law.pdf(x), thin: 5, seed: 3 });
    expect(
      distance(
        one.samples.map((v) => v[0]),
        law.cdf
      )
    ).toBeLessThan(2.4 / Math.sqrt(4000));
    expect(one.evaluationsPerSample).toBeGreaterThan(1);
    // Correlated normal: the correlation of the samples is 0.7.
    const two = api.slicesample([0, 0], 3000, {
      logpdf: ([x, y]) => -(x * x - 1.4 * x * y + y * y) / (2 * 0.51),
      width: 3,
      thin: 5,
      seed: 4,
    });
    const m = two.samples.reduce((s, [x, y]) => s + x * y, 0) / 3000;
    expect(Math.abs(m - 0.7)).toBeLessThan(0.08);
  });
  it('rejects bad input', () => {
    const proprnd = ([x]: number[]) => [x];
    expect(() => api.mhsample(0, 5, { pdf: () => 1, proprnd })).toThrow(TypeError);
    expect(() => api.mhsample(0, 5, { proprnd, symmetric: true })).toThrow(TypeError);
    expect(() => api.mhsample(0, 5, { pdf: () => 0, proprnd, symmetric: true })).toThrow(
      RangeError
    );
    expect(() => api.slicesample(0, -1, { pdf: () => 1 })).toThrow(RangeError);
    // A constant density has no slice that ends.
    expect(() => api.slicesample(0, 1, { pdf: () => 1, seed: 1 })).toThrow(RangeError);
  });
});

describe('posterior', () => {
  it('is Bayes rule for the fitted mixture', () => {
    const X = [[0], [0.2], [0.1], [0.4], [5], [5.1], [5.6], [4.7]];
    const gm = fitgmdist(X, 2, { seed: 1 });
    const at = [[0.3], [2.5], [5]];
    const p = api.posterior(gm, at);
    at.forEach(([x], i) => {
      const w = [0, 1].map((k) => {
        const s2 = (gm.covariances[k] as number[][])[0][0];
        return (
          (gm.weights[k] * Math.exp((-((x - gm.means[k][0]) ** 2) / s2) * 0.5)) / Math.sqrt(s2)
        );
      });
      relClose(p[i][0], w[0] / (w[0] + w[1]), 1e-9, `posterior ${x}`, 1e-12);
      relClose(p[i][0] + p[i][1], 1, 1e-14, 'sum');
    });
    expect(() => api.posterior({} as never, at)).toThrow(TypeError);
  });
});

describe('generic functions by name', () => {
  it('know the families of #1678', () => {
    const cases: [string, number[], ReturnType<typeof api.riceDist>][] = [
      ['tLocationScale', [1, 2, 5], api.tLocationScaleDist(1, 2, 5)],
      ['Rician', [2, 1], api.riceDist(2, 1)],
      ['Nakagami', [1.5, 2], api.nakagamiDist(1.5, 2)],
      ['Logistic', [1, 2], api.logisticDist(1, 2)],
      ['Stable', [1.5, 0.5, 1, 0], api.stableDist(1.5, 0.5, 1, 0)],
      ['Noncentral F', [5, 20, 10], api.noncentralFDist(5, 20, 10)],
      ['Pearson', [0, 1, 0.5, 4], api.pearsonDist(0, 1, 0.5, 4)],
    ];
    for (const [name, params, d] of cases) {
      const x = [0.7, 2.4];
      expect(pdfByName(name, x, params)).toEqual(x.map(d.pdf));
      expect(cdfByName(name, x, params)).toEqual(x.map(d.cdf));
      expect(icdf(name, 0.4, ...params)).toBe(d.quantile(0.4));
      const r = (randomFromDist as (...a: unknown[]) => number[][])(name, ...params, 2, 2);
      expect([r.length, r[0].length]).toEqual([2, 2]);
      expect(distributionByName(name, ...params).pdf(0.7)).toBe(d.pdf(0.7));
    }
    for (const name of ['Laplace', 'Loglogistic', 'Loguniform', 'VonMises', 'SkewNormal']) {
      expect(distributionNames()).toContain(name);
    }
    expect(pdfByName('Rician', 1, [-1, 1])).toBeNaN();
  });
});
