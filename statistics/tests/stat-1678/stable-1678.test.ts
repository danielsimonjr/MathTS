/**
 * `stableDist` against Fourier inversion of the characteristic function (mpmath), SciPy 1.18.1
 * `levy_stable`, and the closed forms (Levy, Cauchy, normal).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stableDist } from '../../src/families/shape-families/stable.js';
import { normalDist } from '../../src/families/normal.js';
import { normalSfStd } from '../../src/families/family-core/tail-math.js';
import { relClose } from './compare.js';

const ref = JSON.parse(
  readFileSync(new URL('./reference-values/stable-1678-ref.json', import.meta.url), 'utf8')
) as {
  cases: { alpha: number; beta: number; x: number; pdf: number; cdf: number; sf: number }[];
  quantiles: { alpha: number; beta: number; p: number; q: number }[];
  s1: { alpha: number; beta: number; gamma: number; delta: number; x: number; cdf: number }[];
};

describe('stableDist', () => {
  it('matches Fourier inversion of the characteristic function', () => {
    for (const c of ref.cases) {
      const d = stableDist(c.alpha, c.beta);
      const label = `alpha=${c.alpha} beta=${c.beta} x=${c.x}`;
      // Next to alpha = 1 the rounding error is about 1e-16 / |alpha - 1| (see the doc comment).
      const tol = c.alpha === 1.001 ? 1e-11 : 1e-12;
      // The reference itself has an absolute error of about 1e-16 after conversion.
      relClose(d.pdf(c.x), c.pdf, tol, `pdf ${label}`, 1e-15);
      relClose(d.cdf(c.x), c.cdf, tol, `cdf ${label}`, 1e-15);
      relClose(d.sf(c.x), c.sf, tol, `sf ${label}`, 1e-15);
    }
  });

  it('matches SciPy quantiles and the S1 parameterization', () => {
    for (const c of ref.quantiles) {
      // SciPy inverts its own CDF to about 1e-8.
      relClose(stableDist(c.alpha, c.beta).quantile(c.p), c.q, 1e-7, `quantile ${c.alpha}`);
    }
    for (const c of ref.s1) {
      const d = stableDist(c.alpha, c.beta, c.gamma, c.delta, 'S1');
      relClose(d.cdf(c.x), c.cdf, 1e-9, `S1 cdf ${c.alpha}`);
    }
  });

  it('reduces to the Levy, Cauchy and normal laws', () => {
    // Levy: alpha = 1/2, beta = 1. In S0 the support starts at -tan(pi / 4) = -1.
    const levy = stableDist(0.5, 1);
    expect(levy.support()[0]).toBeCloseTo(-1, 14);
    for (const y of [0.02, 0.5, 1, 30, 1e6]) {
      const pdf = (Math.exp(-0.5 / y) * Math.pow(y, -1.5)) / Math.sqrt(2 * Math.PI);
      relClose(levy.pdf(y - 1), pdf, 1e-10, `Levy pdf ${y}`);
      relClose(levy.cdf(y - 1), 2 * normalSfStd(1 / Math.sqrt(y)), 1e-10, `Levy cdf ${y}`);
    }
    // Far tail: sf ~ sqrt(2 / (pi y)).
    relClose(levy.sf(1e14), Math.sqrt(2 / (Math.PI * 1e14)), 1e-12, 'Levy tail');
    const cauchy = stableDist(1, 0, 2, 1);
    relClose(cauchy.cdf(3), 0.75, 1e-15, 'Cauchy');
    relClose(cauchy.sf(1e8), 2 / (Math.PI * (1e8 - 1)), 1e-13, 'Cauchy tail');
    const normal = stableDist(2, 0.3, 2, 1);
    relClose(normal.cdf(0), normalDist(1, 2 * Math.SQRT2).cdf(0), 1e-15, 'normal');
  });

  it('mirrors in beta, has the known mean, and samples its own law', () => {
    const d = stableDist(1.5, 0.5);
    const m = stableDist(1.5, -0.5);
    relClose(d.sf(2), m.cdf(-2), 1e-13, 'mirror');
    relClose(d.mean, 0.5, 1e-14, 'mean'); // -beta tan(3 pi / 4) = beta
    expect(d.variance).toBe(Infinity);
    expect(stableDist(0.8, 0).mean).toBeNaN();
    for (const [a, b] of [
      [1.5, 0.5],
      [0.7, -1],
      [1, 0.6],
    ]) {
      const law = stableDist(a, b);
      let s = 7;
      const draws = law.sampleWith!(() => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 2 ** 32;
      }, 1500).sort();
      let distance = 0;
      draws.forEach((x, i) => {
        const c = law.cdf(x);
        distance = Math.max(distance, c - i / 1500, (i + 1) / 1500 - c);
      });
      expect(distance).toBeLessThan(1.95 / Math.sqrt(1500));
      expect(law.logpdf(law.mode)).toBeGreaterThan(law.logpdf(law.mode + 0.05));
      expect(law.logpdf(law.mode)).toBeGreaterThan(law.logpdf(law.mode - 0.05));
    }
  });

  it('rejects bad parameters', () => {
    expect(() => stableDist(2.1, 0)).toThrow(/alpha/);
    expect(() => stableDist(1, 1.5)).toThrow(/beta/);
    expect(() => stableDist(1, 0, 0)).toThrow(/gamma/);
    expect(() => stableDist('a' as never, 0)).toThrow(TypeError);
    expect(() => stableDist(1, 0, 1, 0, 'S2' as 'S0')).toThrow(RangeError);
  });

  it('has the same density from the center rule and from the angle integral', () => {
    // The derivative of the distribution function comes from the angle integral only.
    for (const alpha of [1.2, 1.3, 1.6, 1.97]) {
      for (const beta of [-1, 0, 0.4, 1]) {
        const d = stableDist(alpha, beta);
        for (const x of [-7.9, -2.1, -0.3, 0, 0.8, 3.3, 7.9]) {
          const h = 0.02;
          const slope = (s: number): number => (d.cdf(x + s) - d.cdf(x - s)) / (2 * s);
          const [a, b, c] = [slope(h), slope(h / 2), slope(h / 4)];
          const want = (16 * (4 * c - b)) / 45 - (4 * b - a) / 45;
          // Rounding of the differences: about 1e-14 / h.
          expect(Math.abs(d.pdf(x) - want)).toBeLessThan(2e-11);
        }
      }
    }
  });
});
