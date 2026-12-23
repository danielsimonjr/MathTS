/**
 * Laws made from other laws (#1680, #1681) against `oracle-values/composed-laws-ref.json`, which
 * integrates the defining formulas in 30-digit arithmetic (see the generator).
 */
import { readFileSync } from 'node:fs';
import { Unit } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  exponentialDist,
  gammaDist,
  normalDist,
  orderDist,
  parameterMixtureDist,
  poissonDist,
  probabilityDist,
  quantityDist,
  splicedDist,
  standbyDist,
  survivalDist,
  uniformDist,
} from '../../../src/analysis.js';
import { type Distribution } from '../../../src/families/types.js';
import { relClose, scaledDistance, uniformStream } from '../compare.js';

interface Reference {
  /** `[x, pdf, cdf, sf]`. */
  rows: [number, number, number, number][];
  mean: number;
  variance: number;
  skewness: number;
  kurtosis: number;
}

const { laws } = JSON.parse(
  readFileSync(new URL('../oracle-values/composed-laws-ref.json', import.meta.url), 'utf8')
) as { laws: Record<string, Reference> };

const builders: Record<string, () => Distribution> = {
  'order-uniform': () => orderDist([uniformDist(0, 1), 5], 2),
  'order-normal-max': () => orderDist([normalDist(0, 1), 10], 10),
  'order-mixed': () => orderDist([normalDist(0, 1), exponentialDist(1), uniformDist(0, 2)], 2),
  'order-poisson-min': () => orderDist([poissonDist(3), 4], 1),
  spliced: () =>
    splicedDist([9, 1], [-Infinity, 1, Infinity], [normalDist(0, 1), exponentialDist(2)]),
  'mixture-poisson-gamma': () => parameterMixtureDist((r) => poissonDist(r), gammaDist(3, 1)),
  'mixture-normal-gamma': () =>
    parameterMixtureDist((v) => normalDist(0, 1 / Math.sqrt(v)), gammaDist(2.5, 2.5)),
  'mixture-normal-poisson': () => parameterMixtureDist((n) => normalDist(n, 1), poissonDist(2)),
  'user-pdf': () => probabilityDist({ pdf: (x) => x * x, support: [0, 1], normalize: true }),
  'user-weibull': () => probabilityDist({ hazard: (x) => 2 * x, support: [0, Infinity] }),
  'user-lattice': () =>
    probabilityDist({ pdf: (x) => 4 ** -x, support: [0.5, Infinity], step: 0.5 }),
  'standby-gamma': () => standbyDist(exponentialDist(1), [exponentialDist(1)]),
  'standby-switch-probability': () =>
    standbyDist(exponentialDist(1), [exponentialDist(2), gammaDist(2, 3)], { switch: 0.9 }),
  'standby-switch-lifetime': () =>
    standbyDist(exponentialDist(1), [exponentialDist(1)], { switch: exponentialDist(0.1) }),
};

it('has a builder for every reference law', () => {
  expect(Object.keys(builders).sort()).toEqual(Object.keys(laws).sort());
});

describe.each(Object.entries(laws))('%s', (key, ref) => {
  const law = builders[key]();
  // The tables of convolutions and the integrals over a parameter have an error of about 1e-10.
  const tol = 1e-9;

  it('has the density, the tails and their inverses', () => {
    for (const [x, f, F, S] of ref.rows) {
      relClose(law.kind === 'discrete' ? law.pmf(x) : law.pdf(x), f, tol, `pdf(${x})`, 1e-14);
      relClose(law.cdf(x), F, tol, `cdf(${x})`, 1e-14);
      relClose(law.sf(x), S, tol, `sf(${x})`, 1e-14);
      if (law.kind === 'discrete') {
        expect(law.quantile(F * (1 - 1e-7))).toBe(x);
      } else {
        if (F > 0 && F < 0.99)
          relClose(law.quantile(F), x, 1e-8, `quantile(${F})`, 1e-8 * (1 + F / f));
        if (S > 1e-9 && S < 0.99) relClose(law.isf(S), x, 1e-8, `isf(${S})`, 1e-8 * (1 + S / f));
      }
    }
  });

  it('has the moments', () => {
    for (const name of ['mean', 'variance', 'skewness', 'kurtosis'] as const) {
      relClose(law[name], ref[name], 1e-8, name, 1e-8);
    }
  });

  it('draws from the law', () => {
    const sample = law.sampleWith?.(uniformStream(1681), 4000) ?? [];
    expect(sample.length).toBe(4000);
    expect(scaledDistance(sample, law)).toBeLessThan(1.95);
  });

  it('propagates NaN', () => {
    for (const f of [law.pdf, law.logpdf, law.cdf, law.sf, law.quantile, law.isf]) {
      expect(f(NaN)).toBeNaN();
    }
    expect([law.cdf(-Infinity), law.cdf(Infinity), law.sf(-Infinity), law.sf(Infinity)]).toEqual([
      0, 1, 1, 0,
    ]);
  });
});

describe('probabilityDist', () => {
  it('takes a distribution function or a survival function', () => {
    for (const law of [
      probabilityDist({ cdf: (x) => -Math.expm1(-x * x), support: [0, Infinity] }),
      probabilityDist({ sf: (x) => Math.exp(-x * x), support: [0, Infinity] }),
    ]) {
      for (const [x, f, F, S] of laws['user-weibull'].rows) {
        // The density is a difference quotient, and the first form has only 1 - cdf in the tail.
        relClose(law.pdf(x), f, 1e-7, `pdf(${x})`);
        relClose(law.cdf(x), F, 1e-7, `cdf(${x})`);
        relClose(law.sf(x), S, 1e-7, `sf(${x})`);
      }
      relClose(law.mean, laws['user-weibull'].mean, 1e-8, 'mean');
    }
  });

  it('makes a joint law from a density on a box', () => {
    // f(x, y) = x + y on the unit square: E x = 7/12, E x y = 1/3, Var x = 11/144.
    const law = probabilityDist({
      pdf: ([x, y]) => x + y,
      support: [
        [0, 1],
        [0, 1],
      ],
    });
    relClose(law.mean[0], 7 / 12, 1e-9, 'mean');
    relClose(law.cov[0][0], 11 / 144, 1e-9, 'variance');
    relClose(law.cov[0][1], 1 / 3 - 49 / 144, 1e-9, 'covariance');
    expect([law.pdf([0.25, 0.5]), law.pdf([2, 0.5])]).toEqual([0.75, 0]);
    expect(law.pdf([NaN, 0.5])).toBeNaN();
  });

  it('checks the total and the arguments', () => {
    expect(() => probabilityDist({ pdf: (x) => x, support: [0, 1] })).toThrow(/total/);
    expect(() => probabilityDist({ pdf: () => -1, support: [0, 1] })).toThrow(RangeError);
    expect(() => probabilityDist({ support: [0, 1] })).toThrow(TypeError);
    expect(() => probabilityDist({ hazard: () => 0, support: [0, Infinity] })).toThrow(RangeError);
    expect(() => probabilityDist({ pdf: () => 1, support: [1, 0] })).toThrow(RangeError);
  });
});

describe('quantityDist', () => {
  const height = quantityDist(normalDist(170, 10), 'cm');

  it('converts units of the same dimension', () => {
    // Phi(1) = 0.8413447460685429.
    relClose(height.cdf(new Unit(1.8, 'm')), 0.8413447460685429, 1e-12, 'cdf');
    relClose(height.sf(new Unit(180, 'cm')), 1 - 0.8413447460685429, 1e-12, 'sf');
    relClose(Number(height.mean.toNumeric('m')), 1.7, 1e-14, 'mean');
    relClose(Number(height.quantile(0.5).toNumeric('cm')), 170, 1e-14, 'quantile');
    expect(() => height.cdf(new Unit(1, 's'))).toThrow();
    expect(() => quantityDist(normalDist(0, 1), 'notaunit')).toThrow();
  });
});

describe('survivalDist', () => {
  it('is the product-limit estimate', () => {
    // At risk 5, 3, 2 at the events 1, 3, 4: 4/5, (4/5)(2/3), (4/5)(2/3)(1/2).
    const law = survivalDist([1, 2, 3, 4, 5], { censoring: [0, 1, 0, 0, 1] });
    const tail = [0.8, 0.8, 8 / 15, 4 / 15];
    tail.forEach((s, i) => relClose(law.sf(i + 1), s, 1e-14, `sf(${i + 1})`));
    relClose(law.residual, 4 / 15, 1e-14, 'residual');
    // The rule of Efron puts the rest of the mass at the last time.
    relClose(law.mean, 0.2 + (4 / 15) * (3 + 4 + 5), 1e-13, 'mean');
    expect(survivalDist([2, 5], { event: [1, 1] }).residual).toBe(0);
  });

  it('rejects wrong data', () => {
    expect(() => survivalDist([])).toThrow();
    expect(() => survivalDist([-1, 2])).toThrow(RangeError);
    expect(() => survivalDist([1, 2], { censoring: [1] })).toThrow();
  });
});

describe('invalid arguments', () => {
  const n = normalDist(0, 1);
  it.each<[string, () => unknown]>([
    ['orderDist rank', () => orderDist([n, 3], 4)],
    ['orderDist count', () => orderDist([n, 1.5], 1)],
    ['orderDist kinds', () => orderDist([n, poissonDist(1)], 1)],
    ['splicedDist lengths', () => splicedDist([1], [0, 1, 2], [n])],
    ['splicedDist boundaries', () => splicedDist([1], [1, 0], [n])],
    ['splicedDist weights', () => splicedDist([-1], [0, 1], [n])],
    ['standbyDist negative lifetime', () => standbyDist(n, [exponentialDist(1)])],
    [
      'standbyDist switch',
      () => standbyDist(exponentialDist(1), [exponentialDist(1)], { switch: 2 }),
    ],
  ])('%s', (_name, make) => {
    expect(make).toThrow();
  });
});
