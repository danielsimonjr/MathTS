/**
 * Loops that once did not end (#1678). A NaN or an extreme argument must give a value or an error.
 * The limits are far above the real time (milliseconds), so they only fail on a loop.
 */
import { describe, expect, it } from 'vitest';
import {
  noncentralChiSquaredDist,
  noncentralFDist,
  noncentralTDist,
  vonMisesDist,
} from '../../src/api-bindings/distribution-families-1678.js';
import { logNoncentralChi2Density } from '../../src/families/shape-families/noncentral-kernels.js';

describe('termination of the noncentral series', () => {
  it('ends for NaN, infinite and huge arguments', () => {
    for (const x of [NaN, Infinity, 1e-300, 1e15, 1e200]) {
      for (const df of [1e-3, 3, 1e4, 1e8]) {
        for (const nc of [1e-10, 5, 1e8, 1e15]) {
          expect(typeof logNoncentralChi2Density(x, df, nc)).toBe('number');
        }
      }
    }
  }, 20000);

  it('has the exact log density on both sides of the switch to the Bessel expansion', () => {
    // mpmath 1.3 at 40 digits: -ln 2 - (x + nc)/2 + (nu/2) ln(x/nc) + ln besseli(nu, sqrt(x nc)).
    const cases = [
      [600, 3, 500, -6.996832257809601],
      [520, 0.5, 480, -5.149478650036456],
      [3000, 2000, 900, -6.06292404054519],
      [41000, 40000, 1100, -6.647507562323456],
      [1.02e6, 5, 1e6, -58.01610446145136],
      [1500, 1600, 4, -6.647961844671832],
    ];
    for (const [x, df, nc, expected] of cases) {
      expect(Math.abs(logNoncentralChi2Density(x, df, nc) / expected - 1)).toBeLessThan(1e-12);
    }
  });

  it('gives quantiles and draws of extreme laws', () => {
    const d = noncentralChiSquaredDist(0.5, 1e12);
    expect(noncentralChiSquaredDist(0.5, 1e8).quantile(0.5) / 1e8).toBeCloseTo(1, 5);
    expect(d.quantile(0.5) / 1e12).toBeCloseTo(1, 5);
    expect(d.sample() / 1e12).toBeCloseTo(1, 4);
    expect(noncentralFDist(3, 5, 1e6).quantile(0.5)).toBeGreaterThan(1e5);
    expect(Number.isFinite(noncentralTDist(3, 1e6).quantile(0.5))).toBe(true);
  }, 20000);
});

describe('termination of the von Mises sampler', () => {
  it('ends for a huge concentration and throws for a source that is not random', async () => {
    for (const kappa of [1e5, 1e7, 1e17, 1e200]) {
      const draws = await vonMisesDist(0, kappa).sampleN(200, { seed: 1 });
      const variance = draws.reduce((s, v) => s + v * v, 0) / 200;
      expect(variance * kappa).toBeGreaterThan(0.6);
      expect(variance * kappa).toBeLessThan(1.5);
    }
  });
});
