import { describe, it, expect } from 'vitest';
import oracle from './oracle-data/stat-1676-oracle-ref.json' with { type: 'json' };
import {
  normalDist,
  exponentialDist,
  uniformDist,
  rvContinuous,
  rvDiscrete,
  rvHistogram,
  mixtureDist,
  transformedDist,
  truncatedDist,
  censoredDist,
  smoothKernelDistribution,
} from '../../src/analysis.js';

function expectClose(actual: number, expected: number, relTol = 1e-7, absTol = 1e-9): void {
  const diff = Math.abs(actual - expected);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * Math.abs(expected)));
}

describe('STAT-1 (#1676): Custom and derived distributions (rvContinuous, rvDiscrete, rvHistogram)', () => {
  it('rvContinuous builds a complete distribution from pdf + support alone', async () => {
    // Triangular-like Beta(2, 1): f(x) = 2x on [0, 1], F(x) = x^2, Q(p) = sqrt(p)
    const d = rvContinuous({
      pdf: (x) => (x >= 0 && x <= 1 ? 2 * x : 0),
      support: [0, 1],
    });
    expect(d.kind).toBe('continuous');
    expectClose(d.pdf(0.4), 0.8, 1e-12);
    expectClose(d.cdf(0.5), 0.25, 1e-7);
    expectClose(d.sf(0.5), 0.75, 1e-7);
    expectClose(d.quantile(0.25), 0.5, 1e-6);
    expectClose(d.isf(0.75), 0.5, 1e-6);
    expectClose(d.mean, 2 / 3, 1e-7);
    expectClose(d.variance, 1 / 18, 1e-7);
    expectClose(d.entropy(), 0.5 - Math.log(2), 1e-6);
    expect(d.support()).toEqual([0, 1]);
    const draws = await d.sampleN(50, { seed: 42 });
    expect(draws.length).toBe(50);
    for (const v of draws) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('rvContinuous also works from cdf-only specification', () => {
    const d = rvContinuous({
      cdf: (x) => (x <= 0 ? 0 : 1 - Math.exp(-2 * x)),
      support: [0, Infinity],
    });
    expectClose(d.pdf(0.5), 2 * Math.exp(-1), 1e-5);
    expectClose(d.cdf(0.5), 1 - Math.exp(-1), 1e-12);
    expectClose(d.quantile(0.5), Math.LN2 / 2, 1e-6);
    expectClose(d.mean, 0.5, 1e-5);
  });

  it('rvDiscrete matches SciPy 1.18.1 rv_discrete for finite support', async () => {
    const ref = oracle.rvDiscrete;
    const d = rvDiscrete({ values: ref.values, probs: ref.probs });
    expect(d.kind).toBe('discrete');
    expectClose(d.mean, Number(ref.mean), 1e-12);
    expectClose(d.variance, Number(ref.variance), 1e-12);
    expectClose(d.skewness, Number(ref.skewness), 1e-12);
    expectClose(d.kurtosis, Number(ref.kurtosis), 1e-12);
    expectClose(d.entropy(), Number(ref.entropy), 1e-12);
    expect(d.mode).toBe(3);

    const ks = [-3, -2, 0, 2, 3, 7, 9];
    for (let i = 0; i < ks.length; i++) {
      expectClose(d.cdf(ks[i]), Number(ref.cdf[i]), 1e-12);
      expectClose(d.sf(ks[i]), Number(ref.sf[i]), 1e-12);
    }
    const ps = [0.05, 0.1, 0.4, 0.7, 0.95];
    for (let i = 0; i < ps.length; i++) {
      expect(d.quantile(ps[i])).toBe(Number(ref.quantile[i]));
    }
    expect(d.pmf(3)).toBe(0.4);
    expect(d.pmf(1)).toBe(0);
    expect(d.logpmf(1)).toBe(-Infinity);
    const s = await d.sampleN(20, { seed: 7 });
    for (const v of s) expect(ref.values).toContain(v);
  });

  it('rvDiscrete supports custom pmf on infinite discrete support', () => {
    // Geometric(0.5) on {1, 2, ...}
    const d = rvDiscrete({
      pmf: (k) => (Number.isInteger(k) && k >= 1 ? Math.pow(0.5, k) : 0),
      support: [1, Infinity],
    });
    expectClose(d.mean, 2, 1e-8);
    expectClose(d.variance, 2, 1e-7);
    expectClose(d.cdf(3), 0.875, 1e-12);
    expectClose(d.sf(3), 0.125, 1e-10);
    expect(d.quantile(0.5)).toBe(1);
    expect(d.quantile(0.75)).toBe(2);
  });

  it('rvHistogram matches SciPy 1.18.1 rv_histogram', () => {
    const ref = oracle.rvHistogram;
    const d = rvHistogram({ counts: ref.counts, edges: ref.edges });
    const dTuple = rvHistogram([ref.counts, ref.edges]);
    expectClose(d.mean, Number(ref.mean), 1e-12);
    expectClose(d.variance, Number(ref.variance), 1e-12);
    expectClose(d.entropy(), Number(ref.entropy), 1e-12);
    expectClose(dTuple.mean, Number(ref.mean), 1e-12);
    expect(d.support()).toEqual([0, 4]);

    for (let i = 0; i < ref.xs.length; i++) {
      expectClose(d.pdf(ref.xs[i]), Number(ref.pdf[i]), 1e-12);
      expectClose(d.cdf(ref.xs[i]), Number(ref.cdf[i]), 1e-12);
      expectClose(d.sf(ref.xs[i]), Number(ref.sf[i]), 1e-12);
    }
    for (let i = 0; i < ref.ps.length; i++) {
      expectClose(d.quantile(ref.ps[i]), Number(ref.quantile[i]), 1e-11);
    }
    expect(d.pdf(-0.1)).toBe(0);
    expect(d.pdf(4.1)).toBe(0);
  });
});

describe('STAT-1 (#1676): Composite & nonparametric distributions', () => {
  it('mixtureDist computes exact mixture density, tail, mean, variance, and quantiles', async () => {
    const m = mixtureDist([normalDist(0, 1), normalDist(4, 2)], [0.3, 0.7]);
    expectClose(m.mean, 2.8, 1e-12);
    // Law of total variance: E[Var] + Var(E) = (0.3*1 + 0.7*4) + (0.3*(0-2.8)^2 + 0.7*(4-2.8)^2)
    const expectedVar = 0.3 * 1 + 0.7 * 4 + 0.3 * 2.8 * 2.8 + 0.7 * 1.2 * 1.2;
    expectClose(m.variance, expectedVar, 1e-12);
    expectClose(m.pdf(2), 0.3 * normalDist(0, 1).pdf(2) + 0.7 * normalDist(4, 2).pdf(2), 1e-12);
    expectClose(m.sf(10), 0.3 * normalDist(0, 1).sf(10) + 0.7 * normalDist(4, 2).sf(10), 1e-10);
    const q50 = m.quantile(0.5);
    expectClose(m.cdf(q50), 0.5, 1e-8);
    expectClose(m.isf(0.1), m.quantile(0.9), 1e-7);
    expect((await m.sampleN(30, { seed: 123 })).length).toBe(30);
  });

  it('transformedDist handles strictly increasing and strictly decreasing maps', () => {
    // Y = exp(X) with X ~ Normal(0.3, 0.7) => LogNormal(0.3, 0.7)
    const ln = transformedDist(normalDist(0.3, 0.7), {
      forward: Math.exp,
      inverse: Math.log,
      inverseDerivative: (y) => 1 / y,
      support: [0, Infinity],
    });
    const ref = normalDist(0.3, 0.7);
    expectClose(ln.pdf(1.5), ref.pdf(Math.log(1.5)) / 1.5, 1e-12);
    expectClose(ln.cdf(1.5), ref.cdf(Math.log(1.5)), 1e-12);
    expectClose(ln.sf(1.5), ref.sf(Math.log(1.5)), 1e-12);
    expectClose(ln.quantile(0.8), Math.exp(ref.quantile(0.8)), 1e-11);

    // Decreasing: Y = 1 - U with U ~ Uniform(0, 1) => Uniform(0, 1)
    const flipped = transformedDist(uniformDist(0, 1), {
      forward: (x) => 1 - x,
      inverse: (y) => 1 - y,
      inverseDerivative: () => -1,
      monotonic: 'decreasing',
      support: [0, 1],
    });
    expectClose(flipped.pdf(0.3), 1, 1e-12);
    expectClose(flipped.cdf(0.3), 0.3, 1e-12);
    expectClose(flipped.sf(0.3), 0.7, 1e-12);
    expectClose(flipped.quantile(0.25), 0.25, 1e-12);
  });

  it('truncatedDist matches SciPy 1.18.1 truncnorm', () => {
    const ref = oracle.truncatedNormal;
    const tn = truncatedDist(normalDist(0, 1), -1, 2);
    expect(tn.support()).toEqual([-1, 2]);
    expectClose(tn.mean, Number(ref.mean), 1e-7);
    expectClose(tn.variance, Number(ref.variance), 1e-6);
    expectClose(tn.entropy(), Number(ref.entropy), 1e-6);
    for (let i = 0; i < ref.xs.length; i++) {
      expectClose(tn.pdf(ref.xs[i]), Number(ref.pdf[i]), 1e-10);
      expectClose(tn.cdf(ref.xs[i]), Number(ref.cdf[i]), 1e-10);
      expectClose(tn.sf(ref.xs[i]), Number(ref.sf[i]), 1e-10);
    }
    const ps = [0.1, 0.5, 0.9];
    for (let i = 0; i < ps.length; i++) {
      expectClose(tn.quantile(ps[i]), Number(ref.quantile[i]), 1e-8);
    }
    expect(tn.pdf(-1.5)).toBe(0);
    expect(tn.pdf(2.5)).toBe(0);
  });

  it('censoredDist clamps distribution mass onto [low, high]', async () => {
    const c = censoredDist(exponentialDist(1), 0, 2);
    expect(c.support()).toEqual([0, 2]);
    expectClose(c.cdf(1), exponentialDist(1).cdf(1), 1e-12);
    expect(c.cdf(2)).toBe(1);
    expect(c.sf(2)).toBe(0);
    expectClose(c.quantile(0.99), 2, 1e-12);
    // E[min(X, 2)] for Exp(1) = 1 - e^{-2}
    expectClose(c.mean, 1 - Math.exp(-2), 1e-6);
    const draws = await c.sampleN(40, { seed: 5 });
    for (const v of draws) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(2);
    }
  });

  it('smoothKernelDistribution supports all 6 kernels and InterpolationPoints / MaxExtraBandwidths / MaxMixtureKernels', () => {
    const data = [-1.8, -1.2, -0.7, -0.3, 0.0, 0.2, 0.5, 0.9, 1.3, 1.9, 2.4];
    const kde = smoothKernelDistribution(data, {
      kernel: 'gaussian',
      interpolationPoints: 128,
      maxExtraBandwidths: 4,
      maxMixtureKernels: 8,
    });
    expect(kde.interpolationPoints).toBe(128);
    expect(kde.maxExtraBandwidths).toBe(4);
    expect(kde.maxMixtureKernels).toBe(8);
    expect(kde.kernel).toBe('gaussian');
    expect(kde.bandwidth).toBeGreaterThan(0);
    expect(kde.pdf(0.2)).toBeGreaterThan(0);
    expectClose(kde.cdf(-100), 0, 1e-12);
    expectClose(kde.cdf(100), 1, 1e-12);
    expectClose(kde.cdf(kde.quantile(0.5)), 0.5, 1e-5);
    expectClose(kde.mean, data.reduce((a, b) => a + b, 0) / data.length, 0.05);

    // Exercise every kernel family
    for (const kernel of ['epanechnikov', 'triangular', 'uniform', 'biweight', 'cosine'] as const) {
      const kDist = smoothKernelDistribution(data, { kernel, bandwidth: 0.8 });
      expect(kDist.pdf(0.2)).toBeGreaterThan(0);
      expectClose(kDist.cdf(0.2) + kDist.sf(0.2), 1, 1e-12);
    }
  });
});
