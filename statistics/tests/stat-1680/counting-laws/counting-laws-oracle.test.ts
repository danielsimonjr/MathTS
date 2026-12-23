/**
 * Every law on integers of #1680 and #1681 against `oracle-values/counting-laws-ref.json`: sums
 * of the documented mass function in 36-digit arithmetic (see the generator).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildLaw,
  num,
  relClose,
  scaledDistance,
  uniformStream,
  type RefNumber,
} from '../compare.js';

interface Law {
  name: string;
  args: unknown[];
  /** `[k, ln pmf, cdf, sf]`. */
  rows: [number, RefNumber, RefNumber, RefNumber][];
  mean?: RefNumber;
  variance?: RefNumber;
  skewness?: RefNumber;
  kurtosis?: RefNumber;
  entropy?: RefNumber;
}

const { laws } = JSON.parse(
  readFileSync(new URL('../oracle-values/counting-laws-ref.json', import.meta.url), 'utf8')
) as { laws: Law[] };

const TOL = 1e-12;

describe.each(laws.map((law) => [`${law.name}(${JSON.stringify(law.args).slice(1, -1)})`, law]))(
  '%s',
  (_label, ref) => {
    const law = buildLaw(ref.name, ref.args);

    it('has the mass function and both tails', () => {
      expect(law.kind).toBe('discrete');
      for (const [k, l0, F0, S0] of ref.rows) {
        const [l, F, S] = [num(l0), num(F0), num(S0)];
        relClose(law.logpmf(k), l, TOL, `logpmf(${k})`, TOL);
        relClose(law.pmf(k), Math.exp(l), 10 * TOL, `pmf(${k})`);
        relClose(law.cdf(k), F, TOL, `cdf(${k})`);
        relClose(law.cdf(k + 0.5), F, TOL, `cdf(${k} + 0.5)`);
        relClose(law.sf(k), S, 5 * TOL, `sf(${k})`);
        relClose(law.logcdf(k), Math.log(F), TOL, `logcdf(${k})`, TOL);
        relClose(law.logsf(k), Math.log(S), TOL, `logsf(${k})`, 5 * TOL);
        expect(law.pmf(k + 0.5)).toBe(0);
      }
    });

    it('inverts both tails to the least integer', () => {
      for (const [k, , F0, S0] of ref.rows) {
        const [F, S] = [num(F0), num(S0)];
        const [a, b] = law.support();
        if (F < 0.999) {
          expect(law.quantile(F * (1 - 1e-9))).toBe(k);
          expect(law.quantile(F * (1 + 1e-9))).toBe(Math.min(b, k + 1));
        }
        if (S > 0 && S < 0.999) {
          expect(law.isf(S * (1 + 1e-9))).toBe(k);
          expect(law.isf(S * (1 - 1e-9))).toBe(k + 1);
        }
        expect([law.quantile(0) <= a, law.quantile(1), law.isf(0)]).toEqual([true, b, b]);
      }
    });

    it('has the moments and the entropy', () => {
      const fields = ['mean', 'variance', 'skewness', 'kurtosis'] as const;
      for (const key of fields) {
        const expected = ref[key];
        // A moment that the reference leaves out does not exist.
        if (expected === undefined) expect(Number.isFinite(law[key]), key).toBe(false);
        else relClose(law[key], num(expected), 1e-10, key, 1e-10);
      }
      if (ref.entropy !== undefined) relClose(law.entropy(), num(ref.entropy), 1e-9, 'entropy');
    });

    it('draws from the law', () => {
      const sample = law.sampleWith?.(uniformStream(1681), 5000) ?? [];
      expect(sample.length).toBe(5000);
      for (const k of sample) expect(Number.isInteger(k)).toBe(true);
      expect(scaledDistance(sample, law)).toBeLessThan(1.95);
    });

    it('propagates NaN and is 0 or 1 outside the support', () => {
      for (const f of [law.pmf, law.logpmf, law.cdf, law.sf, law.quantile, law.isf]) {
        expect(f(NaN)).toBeNaN();
      }
      expect([law.cdf(-Infinity), law.cdf(Infinity)]).toEqual([0, 1]);
      expect([law.sf(-Infinity), law.sf(Infinity)]).toEqual([1, 0]);
      expect([law.pmf(-Infinity), law.pmf(Infinity)]).toEqual([0, 0]);
      const [a, b] = law.support();
      if (a > -Infinity) expect([law.pmf(a - 1), law.cdf(a - 1), law.sf(a - 1)]).toEqual([0, 0, 1]);
      if (b < Infinity) expect([law.pmf(b + 1), law.cdf(b + 1), law.sf(b + 1)]).toEqual([0, 1, 0]);
    });
  }
);
