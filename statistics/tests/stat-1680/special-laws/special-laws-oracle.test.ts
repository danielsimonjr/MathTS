/**
 * Kolmogorov-Smirnov, Tracy-Widom, studentized range and Marchenko-Pastur laws, and Pearson laws from
 * coefficients, against `oracle-values/special-laws-ref.json`.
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
  args: number[];
  /** `[x, ln pdf, cdf, sf]`. */
  rows: [number, RefNumber, number, number][];
  mean?: number;
  variance?: number;
  skewness?: number;
  kurtosis?: number;
  atom?: number;
  support?: [number, number] | null;
}

const { laws } = JSON.parse(
  readFileSync(new URL('../oracle-values/special-laws-ref.json', import.meta.url), 'utf8')
) as { laws: Law[] };

/** Relative tolerances of the density, of the two tails, and the absolute one of the tails. */
const TOLERANCES: Record<string, [number, number, number]> = {
  default: [1e-11, 1e-11, 0],
  // A Fredholm determinant in double precision has an absolute error (measured: 9e-15).
  tracyWidomDist: [1e-11, 1e-11, 2e-14],
};

describe.each(laws.map((law) => [`${law.name}(${law.args.join(', ')})`, law]))(
  '%s',
  (_label, ref) => {
    const law = buildLaw(ref.name, ref.args);
    const [tolPdf, tol, abs] = TOLERANCES[ref.name] ?? TOLERANCES.default;

    it('has the density and both tails', () => {
      for (const [x, l, F, S] of ref.rows) {
        relClose(law.pdf(x), Math.exp(num(l)), tolPdf, `pdf(${x})`);
        relClose(law.cdf(x), F, tol, `cdf(${x})`, abs);
        relClose(law.sf(x), S, tol, `sf(${x})`, abs);
      }
    });

    it('inverts both tails', () => {
      for (const [x, l, F, S] of ref.rows) {
        const slack = (tail: number): number =>
          (20 * (tol * tail + abs)) / Math.exp(num(l)) + 1e-13 * Math.abs(x);
        if (F > 0 && F < 0.9) relClose(law.quantile(F), x, 0, `quantile(${F})`, slack(F));
        if (S < 0.9) relClose(law.isf(S), x, 0, `isf(${S})`, slack(S));
      }
      if (ref.atom !== undefined) {
        relClose(law.cdf(0), ref.atom, 1e-14, 'atom');
        expect(law.quantile(ref.atom / 2)).toBe(0);
      }
      if (ref.support)
        ref.support.forEach((v, i) => relClose(law.support()[i], v, 1e-14, 'end', 1e-14));
    });

    it('has the moments', () => {
      for (const key of ['mean', 'variance', 'skewness', 'kurtosis'] as const) {
        const expected = ref[key];
        if (expected !== undefined) relClose(law[key], expected, 1e-9, key, 1e-9);
      }
    });

    it('draws a sample of the law', () => {
      const sample = law.sampleWith?.(uniformStream(77), 300) ?? [];
      expect(scaledDistance(sample, law, 40)).toBeLessThan(2.2);
    });
  }
);
