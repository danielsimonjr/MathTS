/**
 * `learnDistribution` against `oracle-values/named-and-learned-ref.json`: SciPy, scikit-learn and
 * a second implementation of the density tree.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { learnDistribution, type LearnDistributionMethod } from '../../../src/analysis.js';
import { relClose, uniformStream } from '../compare.js';

const { learned: ref } = JSON.parse(
  readFileSync(new URL('../oracle-values/named-and-learned-ref.json', import.meta.url), 'utf8')
) as {
  learned: {
    data: number[][];
    points: number[][];
    normal: number[];
    normalEntropy: number;
    rarer: number[];
    bandwidth: number;
    kernel: number[];
    one: number[];
    oneAt: number[];
    silverman: number[];
    silvermanWidth: number;
    table: number[];
    blobs: number[][];
    blobPoints: number[][];
    mixture: number[];
    leaves: number;
    tree: number[];
  };
};

const METHODS: LearnDistributionMethod[] = [
  'multinormal',
  'gaussianMixture',
  'kernelDensity',
  'decisionTree',
  'contingencyTable',
];

describe('learnDistribution', () => {
  it('fits a normal law', () => {
    const d = learnDistribution(ref.data, { method: 'multinormal' });
    ref.points.forEach((x, i) => relClose(d.pdf(x), ref.normal[i], 1e-11, `pdf ${i}`));
    expect([d.method, d.dimension, d.sampleCount]).toEqual(['multinormal', 2, 60]);
    // The entropy is a mean over 10,000 draws, whose standard deviation is 1 for two variables.
    expect(Math.abs(d.entropy() - ref.normalEntropy)).toBeLessThan(0.045);
    ref.points.forEach((x, i) => {
      const p = d.rarerProbability(x, { samples: 4000, seed: 2 });
      const limit = 4.5 * Math.sqrt((ref.rarer[i] * (1 - ref.rarer[i])) / 4000) + 1e-3;
      expect(Math.abs(p - ref.rarer[i])).toBeLessThan(limit);
    });
  });

  it('puts a kernel on every example', () => {
    const d = learnDistribution(ref.data, { method: 'kernelDensity', bandwidth: ref.bandwidth });
    ref.points.forEach((x, i) => relClose(d.pdf(x), ref.kernel[i], 1e-11, `pdf ${i}`));
    const one = learnDistribution(ref.one, { method: 'kernelDensity' });
    ref.oneAt.forEach((x, i) => relClose(one.pdf([x]), ref.silverman[i], 1e-11, `pdf(${x})`));
    relClose((one.details.bandwidth as number[])[0], ref.silvermanWidth, 1e-13, 'bandwidth');
  });

  it('counts the examples of equal bins', () => {
    const d = learnDistribution(ref.data, { method: 'contingencyTable', bins: 4, smoothing: 0.5 });
    ref.points.forEach((x, i) => relClose(d.pdf(x), ref.table[i], 1e-12, `pdf ${i}`));
    expect(d.pdf([100, 0])).toBe(0);
  });

  it('grows a density tree', () => {
    const d = learnDistribution(ref.blobs, { method: 'decisionTree', minLeaf: 5 });
    expect(d.details.leaves).toBe(ref.leaves);
    ref.blobPoints.forEach((x, i) => relClose(d.pdf(x), ref.tree[i], 1e-12, `pdf ${i}`));
  });

  it('fits a mixture', () => {
    const d = learnDistribution(ref.blobs, { method: 'gaussianMixture', components: 2 });
    // Two EM iterations that stop at different points: the tolerance of the likelihood is 1e-6.
    ref.blobPoints.forEach((x, i) => relClose(d.pdf(x), ref.mixture[i], 1e-4, `pdf ${i}`));
    expect(learnDistribution(ref.blobs, { method: 'gaussianMixture' }).details.components).toBe(2);
  });

  it.each(METHODS)('%s has a density, moments and a sampler that agree', (method) => {
    const d = learnDistribution(ref.blobs, { method });
    // Midpoint sums over a box that holds the law; the density of a tree and a table has jumps.
    const smooth = method !== 'decisionTree' && method !== 'contingencyTable';
    const [n, a, b] = [smooth ? 240 : 1200, [-16, -13], [22, 18]];
    const h = a.map((v, i) => (b[i] - v) / n);
    let [total, first, cross] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = [a[0] + (i + 0.5) * h[0], a[1] + (j + 0.5) * h[1]];
        const f = d.pdf(x) * h[0] * h[1];
        total += f;
        first += f * x[0];
        cross += f * (x[0] - d.mean[0]) * (x[1] - d.mean[1]);
      }
    }
    const tol = smooth ? 1e-5 : 0.03;
    relClose(total, 1, tol, 'mass');
    relClose(first, d.mean[0], tol, 'mean', tol);
    relClose(cross, d.cov[0][1], 3 * tol, 'covariance', 3 * tol);
    const size = 4000;
    const sample = d.sampleWith(uniformStream(21), size) as number[][];
    for (const j of [0, 1]) {
      const mean = sample.reduce((s, x) => s + x[j] / size, 0);
      expect(Math.abs(mean - d.mean[j])).toBeLessThan(4.5 * Math.sqrt(d.cov[j][j] / size));
    }
    relClose(
      d.meanLogLikelihood,
      ref.blobs.reduce((s, x) => s + d.logpdf(x) / 80, 0),
      1e-12,
      'likelihood'
    );
  });

  it('selects a method by cross-validation', () => {
    // Points of one normal law, and points of two.
    expect(learnDistribution(ref.data).method).toBe('multinormal');
    const d = learnDistribution(ref.blobs);
    expect(d.method).not.toBe('multinormal');
    expect(learnDistribution(ref.blobs)).toMatchObject({ method: d.method, mean: d.mean });
    expect(learnDistribution([1, 2]).method).toBe('multinormal');
  });

  it('checks its arguments', () => {
    expect(() => learnDistribution([])).toThrow(TypeError);
    expect(() => learnDistribution([1])).toThrow(RangeError);
    expect(() => learnDistribution([1, Infinity])).toThrow(RangeError);
    expect(() => learnDistribution([[1, 2], [3]])).toThrow();
    expect(() => learnDistribution([1, 2, 3], { method: 'x' as 'multinormal' })).toThrow(TypeError);
    expect(() => learnDistribution([1, 2, 3], { bandwidth: -1 })).toThrow();
    expect(() => learnDistribution([1, 2, 3], { components: 9 })).toThrow(RangeError);
    expect(() => learnDistribution([1, 2, 3], { size: 1 } as object)).toThrow();
    expect(learnDistribution([1, 2, 4]).logpdf([NaN])).toBeNaN();
    // Constant examples do not have a singular covariance.
    expect(learnDistribution([2, 2, 2, 2], { method: 'multinormal' }).pdf([2])).toBeGreaterThan(0);
  });
});
