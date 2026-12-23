/**
 * Multinomial, multivariate t and the MATLAB `mvn*`, `mvt*`, `mn*` functions against SciPy 1.18.1
 * (densities, masses, entropies) and mpmath integrals of conditional laws (distribution functions).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { multinomialDist } from '../../src/families/multivariate-families/multinomial.js';
import { multivariateTDist } from '../../src/families/multivariate-families/multivariate-t.js';
import {
  mnpdf,
  mnrnd,
  mvncdf,
  mvtcdf,
  mvtpdf,
  mvtrnd,
} from '../../src/families/multivariate-families/matlab-multivariate.js';
import { multivariateNormal } from '../../src/families/multivariate-normal.js';
import { relClose } from './compare.js';

interface Equicorrelated {
  d: number;
  r: number;
  b: number[];
  nu: number;
  p: number;
}
const ref = JSON.parse(
  readFileSync(new URL('./reference-values/multivariate-1678-ref.json', import.meta.url), 'utf8')
) as {
  mvn2: { mu: number[]; sigma: number[][]; cases: { x: number[]; p: number }[] };
  mvn_eq: Omit<Equicorrelated, 'nu'>[];
  mvt2: { x: number[]; r: number; nu: number; p: number }[];
  mvt_eq: Equicorrelated[];
  mvt_pdf: {
    loc: number[];
    shape: number[][];
    cases: { nu: number; x: number[]; pdf: number; corr: number; entropy: number }[];
  };
  multinomial: {
    n: number;
    p: number[];
    x: number[][];
    pmf: number[];
    cov: number[][];
    entropy: number;
  }[];
};
const equal = (d: number, r: number): number[][] =>
  Array.from({ length: d }, (_, i) => Array.from({ length: d }, (__, j) => (i === j ? 1 : r)));

describe('mvncdf', () => {
  it('matches mpmath in two and more dimensions', () => {
    const { mu, sigma, cases } = ref.mvn2;
    const all = mvncdf(
      cases.map((c) => c.x),
      mu,
      sigma
    ) as number[];
    cases.forEach((c, i) => relClose(all[i], c.p, 1e-12, `mvncdf ${c.x}`));
    const law = multivariateNormal(mu, sigma);
    relClose(law.cdf(cases[1].x), cases[1].p, 1e-12, 'object cdf');
    for (const c of ref.mvn_eq) {
      const value = mvncdf(c.b, 0, equal(c.d, c.r), { absTol: 1e-5 }) as number;
      // From four dimensions on the method is a lattice estimate with the requested absolute error.
      if (c.d <= 3) relClose(value, c.p, 1e-11, `d=${c.d}`);
      else expect(Math.abs(value - c.p)).toBeLessThan(1e-5);
    }
  });

  it('handles rectangles, defaults, variances and infinite limits', () => {
    // Independent coordinates: a product of one-dimensional probabilities.
    const side = 0.6826894921370859;
    relClose(mvncdf([-1, -1], [1, 1], [0, 0], equal(2, 0)) as number, side ** 2, 1e-14, 'square');
    relClose(
      mvncdf([1, 1], [0, 0], equal(2, 0), { lower: [-1, -1] }) as number,
      side ** 2,
      1e-14,
      'lower'
    );
    relClose(mvncdf([-2, -1], [2, 1], 0, [4, 1]) as number, side ** 2, 1e-14, 'variances');
    relClose(mvncdf([0, 0]) as number, 0.25, 1e-15, 'standard');
    expect(mvncdf([Infinity, Infinity])).toBe(1);
    expect(mvncdf([-Infinity, 0])).toBe(0);
    expect(mvncdf([NaN, 0])).toBeNaN();
    expect(mvncdf([])).toEqual([]);
    expect(() => mvncdf([0, 0], [0, 0], equal(3, 0))).toThrow(RangeError);
    expect(() =>
      mvncdf(
        [0, 0],
        [0, 0],
        [
          [1, 2],
          [2, 1],
        ]
      )
    ).toThrow();
    expect(() =>
      mvncdf(
        [0, 0],
        [0, 0],
        [
          [1, 0.5],
          [0, 1],
        ]
      )
    ).toThrow(/symmetric/);
    expect(() => mvncdf('a' as never)).toThrow(TypeError);
  });
});

describe('multivariate t', () => {
  it('has the density, covariance and entropy of SciPy', () => {
    const { loc, shape, cases } = ref.mvt_pdf;
    for (const c of cases) {
      const law = multivariateTDist(loc, shape, c.nu);
      relClose(law.pdf(c.x), c.pdf, 1e-12, `pdf ${c.nu}`);
      relClose(law.entropy(), c.entropy, 1e-12, `entropy ${c.nu}`);
      // mvtpdf rescales the matrix to a correlation matrix.
      relClose(mvtpdf(c.x, shape, c.nu) as number, c.corr, 1e-12, `mvtpdf ${c.nu}`);
    }
    const all = mvtpdf(
      cases.map((c) => c.x),
      shape,
      cases.map((c) => c.nu)
    ) as number[];
    cases.forEach((c, i) => relClose(all[i], c.corr, 1e-12, `row ${i}`));
    expect(multivariateTDist(loc, shape, 4).cov[0][0]).toBe(4);
    expect(multivariateTDist(loc, shape, 1).mean[0]).toBeNaN();
    relClose(
      multivariateTDist(loc, shape, Infinity).pdf([0, 0, 0]),
      multivariateNormal(loc, shape).pdf([0, 0, 0]),
      1e-15,
      'normal limit'
    );
  });

  it('has the distribution function of mpmath', () => {
    for (const c of ref.mvt2) {
      relClose(mvtcdf(c.x, equal(2, c.r), c.nu) as number, c.p, 1e-11, `mvt2 ${c.x} ${c.nu}`);
    }
    for (const c of ref.mvt_eq) {
      const value = mvtcdf(c.b, equal(c.d, c.r), c.nu) as number;
      if (c.d <= 3) relClose(value, c.p, 1e-10, `d=${c.d}`);
      else expect(Math.abs(value - c.p)).toBeLessThan(1e-5);
    }
    // One active limit is the univariate law: P(T_1 < 1) = 3/4.
    relClose(mvtcdf([1, Infinity], equal(2, 0.5), 1) as number, 0.75, 1e-15, 'marginal');
    // Orthant symmetry: P(-inf < X <= 0) = 1/4 + asin(r) / (2 pi) for every df.
    relClose(
      mvtcdf([-Infinity, -Infinity], [0, 0], equal(2, 0.5), 3) as number,
      1 / 3,
      1e-13,
      'orthant'
    );
    expect(() => mvtcdf([0, 0], equal(2, 0.5), -1)).toThrow(RangeError);
    expect(() => (mvtcdf as (x: number[]) => number)([0, 0])).toThrow(TypeError);
  });

  it('samples the law', () => {
    const rows = mvtrnd(equal(2, 0.8), 5, 4000, { seed: 3 });
    expect(rows).toHaveLength(4000);
    expect(mvtrnd(equal(2, 0.8), 5, 2, { seed: 3 })).toEqual(rows.slice(0, 2));
    const share = rows.filter((r) => r[0] <= 0.5 && r[1] <= 0.5).length / 4000;
    const p = mvtcdf([0.5, 0.5], equal(2, 0.8), 5) as number;
    expect(Math.abs(share - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / 4000));
    expect(mvtrnd(equal(2, 0.8), [3, 4, 5])).toHaveLength(3);
    expect(() => mvtrnd(equal(2, 0.8), 5, -1)).toThrow(RangeError);
  });
});

describe('multinomial', () => {
  it('matches SciPy', () => {
    for (const c of ref.multinomial) {
      const law = multinomialDist(c.n, c.p);
      c.x.forEach((x, i) => relClose(law.pmf(x), c.pmf[i], 1e-12, `pmf ${x}`));
      c.cov.forEach((row, i) => row.forEach((v, j) => relClose(law.cov[i][j], v, 1e-14, 'cov')));
      relClose(law.entropy(), c.entropy, 1e-10, 'entropy');
      c.x.forEach((x, i) => {
        if (x.reduce((s, v) => s + v, 0) === c.n) {
          relClose(mnpdf(x, c.p) as number, c.pmf[i], 1e-12, `mnpdf ${x}`);
        }
      });
    }
    const law = multinomialDist(8, [0.3, 0.2, 0.5]);
    expect(law.mean[2]).toBe(4);
    relClose(law.marginal(1).mean, 1.6, 1e-15, 'marginal');
  });

  it('mnpdf takes rows, and mnrnd draws them', () => {
    const p = [0.3, 0.2, 0.5];
    const both = mnpdf(
      [
        [1, 3, 4],
        [1, 0, 0],
      ],
      [p, [0.2, 0.8, 0]]
    ) as number[];
    relClose(both[0], 0.042, 1e-13, 'row 0');
    relClose(both[1], 0.2, 1e-15, 'row 1');
    expect(mnpdf([0.5, 0.5, 0], p)).toBe(0);
    expect(mnpdf([NaN, 1, 0], p)).toBeNaN();
    const draws = mnrnd(1000, p, 200, { seed: 5 });
    expect(draws.every((r) => r.reduce((s, v) => s + v, 0) === 1000)).toBe(true);
    const mean = draws.reduce((s, r) => s + r[1], 0) / 200;
    expect(Math.abs(mean - 200)).toBeLessThan((4 * Math.sqrt(160)) / Math.sqrt(200));
    expect(mnrnd([3, 0], p).map((r) => r.reduce((s, v) => s + v, 0))).toEqual([3, 0]);
    expect(() => mnrnd(2.5, p)).toThrow(RangeError);
    expect(() => mnpdf([1, 0], [0.5, 0.4])).toThrow(/sum to 1/);
    expect(() => mnpdf([1, 0], p)).toThrow(RangeError);
    expect(() => multinomialDist('3' as never, p)).toThrow(TypeError);
  });

  it('gives NaN for a NaN matrix entry or df, and rejects a diagonal that is not positive', () => {
    expect(mvtpdf(0.5, NaN, 2)).toBeNaN();
    expect(mvtpdf(0.5, 2, NaN)).toBeNaN();
    expect(mvtpdf([[0], [0]], 1, [2, NaN])).toEqual([mvtpdf(0, 1, 2), NaN]);
    expect(mvtcdf(0.5, NaN, 2)).toBeNaN();
    expect(mvtcdf(0.5, 2, NaN)).toBeNaN();
    expect(mvtrnd([[NaN]], 3, 1)).toEqual([[NaN]]);
    expect(mvtrnd([[1]], NaN, 1)).toEqual([[NaN]]);
    expect(() => mvtpdf(0.5, -1, 2)).toThrow(RangeError);
  });
});
