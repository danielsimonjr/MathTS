/**
 * Differential tests of the continuous families of #1678 against `families-1678-ref.json`
 * (mpmath quadrature of the textbook density at 40 digits, SciPy 1.18.1 quantiles).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as families from '../../src/api-bindings/distribution-families-1678.js';
import { type Distribution } from '../../src/families/types.js';
import { num, relClose } from './compare.js';

interface FamilyRecord {
  name: string;
  args: (number | string)[];
  points: { x: number; logpdf: number; cdf: number; sf: number; logcdf: number; logsf: number }[];
  mean?: number;
  variance?: number;
  skewness?: number;
  kurtosis?: number;
  entropy?: number;
  quantiles?: [number, number][];
}

const ref = JSON.parse(
  readFileSync(new URL('./reference-values/families-1678-ref.json', import.meta.url), 'utf8')
) as { families: Record<string, FamilyRecord> };

const exported: Record<string, unknown> = { ...families };
const create = (name: string, args: number[]): Distribution =>
  (exported[name] as (...a: number[]) => Distribution)(...args);

describe('families of #1678 against mpmath and SciPy', () => {
  for (const [label, record] of Object.entries(ref.families)) {
    const dist = create(record.name, record.args.map(num));

    it(`${label}: density and both tails`, () => {
      for (const p of record.points) {
        relClose(dist.logpdf(p.x), p.logpdf, 1e-12, `logpdf(${p.x})`, 1e-12);
        relClose(dist.pdf(p.x), Math.exp(p.logpdf), 1e-11, `pdf(${p.x})`);
        relClose(dist.cdf(p.x), p.cdf, 1e-11, `cdf(${p.x})`);
        relClose(dist.sf(p.x), p.sf, 1e-11, `sf(${p.x})`);
        relClose(dist.logcdf(p.x), num(p.logcdf), 1e-11, `logcdf(${p.x})`, 1e-12);
        relClose(dist.logsf(p.x), num(p.logsf), 1e-11, `logsf(${p.x})`, 1e-12);
      }
    });

    it(`${label}: moments and entropy`, () => {
      const scale = Math.sqrt(record.variance ?? 1);
      if (record.mean !== undefined) relClose(dist.mean, record.mean, 1e-12, 'mean', 1e-12 * scale);
      if (record.variance !== undefined)
        relClose(dist.variance, record.variance, 1e-11, 'variance');
      if (record.skewness !== undefined)
        relClose(dist.skewness, record.skewness, 1e-9, 'skewness', 1e-9);
      if (record.kurtosis !== undefined)
        relClose(dist.kurtosis, record.kurtosis, 1e-9, 'kurtosis', 1e-9);
      if (record.entropy !== undefined)
        relClose(dist.entropy(), record.entropy, 1e-9, 'entropy', 1e-9);
    });

    it(`${label}: quantiles invert both tails`, () => {
      for (const [p, q] of record.quantiles ?? []) {
        relClose(dist.quantile(p), q, 1e-9, `quantile(${p})`, 1e-9);
      }
      for (const p of [1e-12, 0.03, 0.5, 0.97]) {
        const x = dist.quantile(p);
        const slope = dist.pdf(x) * Math.abs(x);
        relClose(dist.cdf(x), p, 1e-11, `cdf(quantile(${p}))`, 1e-15 * slope);
        const y = dist.isf(p);
        relClose(dist.sf(y), p, 1e-11, `sf(isf(${p}))`, 1e-15 * dist.pdf(y) * Math.abs(y));
      }
      expect(dist.quantile(0)).toBe(dist.support()[0]);
      expect(dist.quantile(1)).toBe(dist.support()[1]);
    });

    it(`${label}: mode, edges and sampler`, () => {
      const top = dist.logpdf(dist.mode);
      if (Number.isFinite(top)) {
        const h = 0.02 * dist.interval(0.5)[1] - 0.02 * dist.interval(0.5)[0];
        expect(top).toBeGreaterThanOrEqual(dist.logpdf(dist.mode + h));
        expect(top).toBeGreaterThanOrEqual(dist.logpdf(dist.mode - h));
      }
      expect(dist.pdf(NaN)).toBeNaN();
      expect(dist.cdf(NaN)).toBeNaN();
      expect(dist.quantile(NaN)).toBeNaN();
      expect(dist.cdf(Infinity)).toBe(1);
      expect(dist.sf(-Infinity)).toBe(1);
      expect(dist.pdf(Infinity)).toBe(0);
      // Kolmogorov distance of n seeded draws: 1.95 / sqrt(n) is the 0.1% point. The distribution
      // functions of the noncentral laws are series, so those laws get fewer draws.
      const n = record.name.startsWith('noncentral') ? 800 : 4000;
      let state = 20261223;
      const draws = dist.sampleWith!(() => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
      }, n).sort();
      let distance = 0;
      draws.forEach((x, i) => {
        const c = dist.cdf(x);
        distance = Math.max(distance, c - i / n, (i + 1) / n - c);
      });
      expect(distance).toBeLessThan(1.95 / Math.sqrt(n));
    });
  }
});
