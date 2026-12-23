/**
 * Every continuous law of #1680 and #1681 against `oracle-values/continuous-laws-ref.json`:
 * integrals of the documented density in 30-digit arithmetic (see the generator).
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
  /** `[x, ln pdf, cdf, sf]`. */
  rows: [RefNumber, RefNumber, RefNumber, RefNumber][];
  mean?: RefNumber;
  variance?: RefNumber;
  skewness?: RefNumber;
  kurtosis?: RefNumber;
  entropy?: RefNumber;
}

const { laws } = JSON.parse(
  readFileSync(new URL('../oracle-values/continuous-laws-ref.json', import.meta.url), 'utf8')
) as { laws: Law[] };

const TOLERANCE = 1e-12;

describe.each(laws.map((law) => [`${law.name}(${JSON.stringify(law.args).slice(1, -1)})`, law]))(
  '%s',
  (_label, ref) => {
    const law = buildLaw(ref.name, ref.args);
    const tol = TOLERANCE;

    it('has the density and both tails', () => {
      for (const [x0, l0, F0, S0] of ref.rows) {
        const [x, l, F, S] = [num(x0), num(l0), num(F0), num(S0)];
        // Next to a support end the rounding of `x` (some units in the last place) moves the tail.
        const moved = 1e-15 * Math.abs(x) * Math.exp(l);
        relClose(law.logpdf(x), l, tol, `logpdf(${x})`, tol);
        relClose(law.pdf(x), Math.exp(l), 10 * tol, `pdf(${x})`);
        relClose(law.cdf(x), F, tol, `cdf(${x})`, moved);
        relClose(law.sf(x), S, tol, `sf(${x})`, moved);
        relClose(law.logcdf(x), Math.log(F), tol, `logcdf(${x})`, tol + moved / F);
        relClose(law.logsf(x), Math.log(S), tol, `logsf(${x})`, tol + moved / S);
      }
    });

    it('inverts both tails', () => {
      for (const [x0, l0, F0, S0] of ref.rows) {
        const [x, l, F, S] = [num(x0), num(l0), num(F0), num(S0)];
        // The error of an inverse is that of the tail over the density.
        const slack = (tail: number): number => (20 * tol * tail) / Math.exp(l);
        const near = 1e-14 * Math.max(Math.abs(x), Math.abs(law.loc), law.scale);
        if (F > 1e-300 && F < 0.9)
          relClose(law.quantile(F), x, 0, `quantile(${F})`, slack(F) + near);
        if (S > 1e-300 && S < 0.9) relClose(law.isf(S), x, 0, `isf(${S})`, slack(S) + near);
      }
    });

    it('has the moments and the entropy', () => {
      const spread = ref.variance === undefined ? 1 : Math.sqrt(num(ref.variance));
      const fields = ['mean', 'variance', 'skewness', 'kurtosis'] as const;
      for (const key of fields) {
        const expected = ref[key];
        if (expected === undefined) continue;
        // Differences of raw moments lose digits, so the higher ones have an absolute part.
        const abs = key === 'mean' ? tol * spread : key === 'variance' ? 0 : 1e-9;
        relClose(law[key], num(expected), 1e-10, key, abs);
      }
      if (ref.entropy !== undefined)
        relClose(law.entropy(), num(ref.entropy), 1e-9, 'entropy', 1e-9);
    });

    it('has its largest density at the mode', () => {
      const [a, b] = law.support();
      // A law with two equal peaks has the mode NaN.
      const peak = law.logpdf(law.mode);
      const h = 1e-4 * (Number.isFinite(law.std) ? law.std : law.scale);
      for (const x of [law.mode - h, law.mode + h, ...ref.rows.map((r) => num(r[0]))]) {
        if (x > a && x < b && !Number.isNaN(peak))
          expect(law.logpdf(x)).toBeLessThanOrEqual(peak + 1e-12);
      }
    });

    it('draws from the law', () => {
      const sample = law.sampleWith?.(uniformStream(20261223), 5_000);
      expect(sample).toBeDefined();
      expect(scaledDistance(sample ?? [], law)).toBeLessThan(1.95);
    });

    it('propagates NaN and is 0 or 1 outside the support', () => {
      for (const f of [law.pdf, law.logpdf, law.cdf, law.sf, law.quantile, law.isf]) {
        expect(f(NaN)).toBeNaN();
      }
      // `+ 0` makes a zero end positive: the sign of a zero does not matter here.
      const [a, b] = law.support().map((v) => v + 0);
      expect([law.isf(-0.1), law.isf(1.1)]).toEqual([NaN, NaN]);
      // The older families, which some of these laws shift and scale, give the support end.
      const [below, above] = [law.quantile(-0.1), law.quantile(1.1)];
      expect([Number.isNaN(below) ? a : below, Number.isNaN(above) ? b : above]).toEqual([a, b]);
      expect([law.quantile(0), law.quantile(1)]).toEqual([a, b]);
      expect([law.cdf(-Infinity), law.cdf(Infinity)]).toEqual([0, 1]);
      expect([law.sf(-Infinity), law.sf(Infinity)]).toEqual([1, 0]);
      expect([law.pdf(-Infinity), law.pdf(Infinity)]).toEqual([0, 0]);
      if (a > -Infinity) expect([law.pdf(a - 1), law.cdf(a - 1), law.sf(a - 1)]).toEqual([0, 0, 1]);
      if (b < Infinity) expect([law.pdf(b + 1), law.cdf(b + 1), law.sf(b + 1)]).toEqual([0, 1, 0]);
    });
  }
);
