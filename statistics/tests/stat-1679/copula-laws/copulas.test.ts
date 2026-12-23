/**
 * The copula functions and copula distributions of issue #1679 against mpmath
 * (copula-1679-ref.py) and the statistics package of Octave (copula-1679-octave.m).
 */
import { describe, it, expect } from 'vitest';
import oracle from './copula-1679-ref.json' with { type: 'json' };
import octave from './copula-1679-octave.json' with { type: 'json' };
import {
  copulacdf,
  copulaDist,
  type CopulaFamily,
  type CopulaKernelSpec,
  copulaparam,
  copulapdf,
  copularnd,
  copulastat,
  exponentialDist,
  multivariateNormal,
  normalDist,
  poissonDist,
  uniformDist,
} from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  meanOf,
  uniformStream,
  wrongType,
} from '../../stat-1677/oracle-helpers.js';

/** Spearman's rho of the normal copula at 0.5: 6 / pi asin(1 / 4). */
const RHO_HALF = 0.4825837395309975;

type Archimedean = 'Clayton' | 'Frank' | 'Gumbel';

describe('copulacdf and copulapdf', () => {
  it.each(oracle.archimedean.map((c) => [`${c.family} ${c.param}, ${c.u[0].length}`, c] as const))(
    '%s',
    (_, c) => {
      const family = c.family as Archimedean;
      const cdf = copulacdf(family, c.u, c.param);
      const pdf = copulapdf(family, c.u, c.param);
      c.u.forEach((u, i) => {
        // The Clayton density has the factor S^-(d + 1/theta), so a rounding of u counts 32 times.
        expectNear(cdf[i], c.cdf[i], 1e-13, `cdf(${u})`);
        expectNear(pdf[i], c.pdf[i], 1e-11, `pdf(${u})`);
      });
    }
  );

  it.each(oracle.elliptical.map((c) => [`rho ${c.rho}, nu ${c.nu}`, c] as const))(
    'elliptical, %s',
    (_, c) => {
      const family: CopulaFamily = c.nu === null ? 'Gaussian' : 't';
      const cdf = copulacdf(family, c.u, c.rho, c.nu ?? undefined);
      const pdf = copulapdf(family, c.u, c.rho, c.nu ?? undefined);
      c.u.forEach((u, i) => {
        // Absolute accuracy of the bivariate rectangle functions: 1e-15 normal, 1e-12 for t.
        expectNear(cdf[i], c.cdf[i], 1e-11, `cdf(${u})`, c.nu === null ? 1e-15 : 1e-12);
        expectNear(pdf[i], c.pdf[i], 1e-11, `pdf(${u})`);
      });
    }
  );

  it('has the parameter conventions of MATLAB', () => {
    for (const family of ['Clayton', 'Frank', 'Gumbel'] as const) {
      expectAllNear(copulacdf(family, octave.u, octave[family].param), octave[family].cdf, 1e-12);
    }
    expectAllNear(copulapdf('Clayton', octave.u, 2), octave.Clayton.pdf, 1e-12);
    expectAllNear(copulapdf('Frank', octave.u, 5), octave.Frank.pdf, 1e-12);
    expectAllNear(copulacdf('Gaussian', octave.u, 0.6), octave.Gaussian.cdf, 1e-7);
    expectAllNear(copulacdf('t', octave.u, 0.6, 3), octave.t.cdf, 1e-7);
  });

  it('handles the boundary, independence and names in any case', () => {
    expect(
      copulacdf(
        'Frank',
        [
          [0, 0.5],
          [1, 0.4],
          [1, 1],
          [-1, 0.5],
          [2, 0.4],
          [NaN, 1],
        ],
        3
      )
    ).toEqual([0, expect.closeTo(0.4, 15), expect.closeTo(1, 15), 0, expect.closeTo(0.4, 15), NaN]);
    expect(
      copulacdf(
        'Gumbel',
        [
          [1, 0.4],
          [1, 1],
        ],
        3
      )
    ).toEqual([expect.closeTo(0.4, 15), 1]);
    expect(
      copulacdf(
        'Clayton',
        [
          [1, 0.4],
          [1, 1],
        ],
        3
      )
    ).toEqual([expect.closeTo(0.4, 15), 1]);
    expect(
      copulapdf(
        'Clayton',
        [
          [0, 0.5],
          [1, 0.4],
          [NaN, 0.1],
        ],
        3
      )
    ).toEqual([0, 0, NaN]);
    for (const [family, parameter] of [
      ['clayton', 0],
      ['frank', 0],
      ['GUMBEL', 1],
    ] as const) {
      expectNear(copulacdf(family as CopulaFamily, [[0.3, 0.4, 0.5]], parameter)[0], 0.06, 1e-15);
      expect(copulapdf(family as CopulaFamily, [[0.3, 0.4]], parameter)).toEqual([1]);
    }
    expect(copulacdf('Gaussian', [], 0.5)).toEqual([]);
  });

  it('takes correlation matrices of any size', () => {
    const R = [
      [1, 0.5, 0.2],
      [0.5, 1, -0.3],
      [0.2, -0.3, 1],
    ];
    // The probability that three coordinates are below their medians is known.
    const orthant = 1 / 8 + (Math.asin(0.5) + Math.asin(0.2) + Math.asin(-0.3)) / (4 * Math.PI);
    expectNear(copulacdf('Gaussian', [[0.5, 0.5, 0.5]], R)[0], orthant, 1e-12);
    expectNear(copulacdf('t', [[0.5, 0.5, 0.5]], R, 4)[0], orthant, 1e-11);
    expectNear(copulacdf('t', [[0.5, 0.5, 0.5]], R, Infinity)[0], orthant, 1e-12);
    const x = [0.1, -0.7, 1.2];
    const N = normalDist(0, 1);
    const density = multivariateNormal([0, 0, 0], R).pdf(x) / x.reduce((p, v) => p * N.pdf(v), 1);
    expectNear(copulapdf('Gaussian', [x.map(N.cdf)], R)[0], density, 1e-12);
  });

  it('keeps extreme Frank parameters', () => {
    // For theta -> Infinity the copula is min(u, v), and for theta -> -Infinity max(0, u + v - 1).
    expectNear(copulacdf('Frank', [[0.3, 0.8]], 1e5)[0], 0.3, 1e-12);
    expectNear(copulacdf('Frank', [[0.6, 0.8]], -1e5)[0], 0.4, 1e-12);
    expect(copulacdf('Frank', [[0.1, 0.2]], -1e5)[0]).toBeLessThan(1e-300);
    expectNear(copulapdf('Frank', [[0.5, 0.5]], 1e4)[0], 1e4 / 4, 1e-10);
  });
});

describe('copulastat and copulaparam', () => {
  it.each(oracle.rank.map((c) => [`${c.family} ${c.param}`, c] as const))('%s', (_, c) => {
    const family = c.family as Archimedean;
    const kendall = copulastat(family, c.param);
    const spearman = copulastat(family, c.param, { type: 'Spearman' });
    expectNear(kendall, c.kendall, 1e-13, 'kendall');
    // The two-dimensional reference integral has about 11 digits.
    expectNear(spearman, c.spearman, 1e-10, 'spearman');
    expectNear(copulaparam(family, kendall), c.param, 1e-10, 'from kendall');
    expectNear(copulaparam(family, spearman, { type: 'Spearman' }), c.param, 1e-9, 'from spearman');
  });

  it.each(oracle.studentSpearman.map((c) => [`rho ${c.rho}, nu ${c.nu}`, c] as const))(
    't copula, %s',
    (_, c) => {
      const spearman = copulastat('t', c.rho, c.nu, { type: 'Spearman' });
      expectNear(spearman, c.spearman, 1e-10);
      expectNear(copulaparam('t', spearman, c.nu, { type: 'Spearman' }), c.rho, 1e-10);
    }
  );

  it('has the closed forms of the elliptical copulas', () => {
    expectNear(copulastat('Gaussian', 0.5), 1 / 3, 1e-15);
    expectNear(copulastat('t', 0.5, 3), 1 / 3, 1e-15);
    expectNear(copulastat('Gaussian', 0.5, { type: 'Spearman' }), RHO_HALF, 1e-14);
    expectNear(copulastat('t', 0.5, 1e12, { type: 'Spearman' }), RHO_HALF, 1e-9);
    expectNear(copulaparam('Gaussian', 1 / 3), 0.5, 1e-15);
    expectNear(copulaparam('t', 1 / 3, 7), 0.5, 1e-15);
    expectNear(copulaparam('Gaussian', RHO_HALF, { type: 'Spearman' }), 0.5, 1e-14);
    const R = [
      [1, 0.5],
      [0.5, 1],
    ];
    expectAllNear(
      copulastat('Gaussian', R),
      [
        [1, 1 / 3],
        [1 / 3, 1],
      ],
      1e-15
    );
    expectAllNear(copulaparam('t', copulastat('t', R, 4), 4), R, 1e-15);
  });

  it('handles the ends of the parameter ranges', () => {
    expect(copulastat('Clayton', 0, { type: 'Spearman' })).toBe(0);
    expect(copulastat('Gumbel', 1)).toBe(0);
    expectNear(copulastat('Gumbel', 1, { type: 'Spearman' }), 0, 0, '', 1e-13);
    expect(copulastat('Frank', 0)).toBe(0);
    expect(copulaparam('Frank', -1)).toBe(-Infinity);
    expect(copulaparam('Clayton', 0)).toBe(0);
    expect(copulaparam('Gumbel', 1)).toBe(Infinity);
    expectNear(copulastat('Frank', 1e-9, { type: 'Spearman' }), 1e-9 / 6, 1e-12);
  });
});

/** Kendall's tau of a sample. */
function sampleTau(points: readonly (readonly number[])[]): number {
  let sum = 0;
  points.forEach(([x, y], i) => {
    for (let j = 0; j < i; j++) sum += Math.sign((x - points[j][0]) * (y - points[j][1]));
  });
  return (2 * sum) / (points.length * (points.length - 1));
}

describe('copularnd', () => {
  const n = 1500;
  const bound = 5 / Math.sqrt(n);

  it.each([
    ['Clayton', 2],
    ['Frank', 5],
    ['Frank', -5],
    ['Frank', 800],
    ['Gumbel', 3],
    ['Gaussian', -0.7],
  ] as const)('%s %d', (family, parameter) => {
    const points = copularnd(family, parameter, n, { seed: 7 });
    expect(points).toHaveLength(n);
    for (const i of [0, 1]) {
      expect(
        ksDistance(
          points.map((p) => p[i]),
          (u) => u
        )
      ).toBeLessThan(ksBound(n));
    }
    expect(Math.abs(sampleTau(points) - copulastat(family, parameter))).toBeLessThan(bound);
    expect(copularnd(family, parameter, 3, { seed: 7 })).toEqual(points.slice(0, 3));
  });

  it('draws more than two coordinates', () => {
    for (const family of ['Clayton', 'Frank', 'Gumbel'] as const) {
      const points = copularnd(family, 2, n, { seed: 3, dimension: 4 });
      const expected = copulacdf(family, [[0.5, 0.4, 0.6, 0.5]], 2)[0];
      const inside = points.filter(([a, b, c, d]) => a < 0.5 && b < 0.4 && c < 0.6 && d < 0.5);
      expect(Math.abs(inside.length / n - expected)).toBeLessThan(5 * Math.sqrt(expected / n));
      expect(points[0]).toHaveLength(4);
    }
    const student = copularnd('t', 0.5, 3, n, { seed: 3 });
    expect(Math.abs(sampleTau(student) - 1 / 3)).toBeLessThan(bound);
  });

  it('checks its arguments', () => {
    expect(() => copularnd('Clayton', -1, 2)).toThrow(RangeError);
    expect(() => copularnd('Gumbel', 0.5, 2)).toThrow(RangeError);
    expect(() => copularnd('Frank', -1, 2, { dimension: 3 })).toThrow(RangeError);
    expect(() => copularnd('Gaussian', 0.5, 2, wrongType({ dimension: 3 }))).toThrow(TypeError);
    expect(() => copularnd('Gaussian', 1.5, 2)).toThrow(RangeError);
    expect(() => copularnd('t', 0.5, wrongType(undefined), 2)).toThrow(TypeError);
    expect(() => copularnd('Clayton', 1, -1)).toThrow(RangeError);
    expect(() => copularnd(wrongType('Joe'), 1, 1)).toThrow(RangeError);
    expect(() => copulacdf('Clayton', wrongType([0.5, 0.5]), 1)).toThrow(TypeError);
    expect(() => copulacdf('Gaussian', [[0.5, 0.5, 0.5]], 0.5)).toThrow(RangeError);
    expect(() =>
      copulapdf(
        'Gaussian',
        [[0.5, 0.5]],
        [
          [1, 0.5],
          [0.4, 1],
        ]
      )
    ).toThrow(RangeError);
    expect(() => copulastat('Clayton', 1, wrongType({ type: 'Pearson' }))).toThrow(RangeError);
    expect(() => copulastat('Clayton', 1, wrongType({ kind: 1 }))).toThrow(TypeError);
    expect(() => copulaparam('Clayton', -0.5)).toThrow(RangeError);
    expect(() => copulaparam('Gaussian', 2)).toThrow(RangeError);
  });
});

describe('copulaDist', () => {
  const [X, Y] = [exponentialDist(1), exponentialDist(2)];

  it('joins the marginals with the kernel', () => {
    const d = copulaDist(['Clayton', 2], [X, Y]);
    const u = [X.cdf(0.7), Y.cdf(0.4)];
    expectNear(d.cdf([0.7, 0.4]), copulacdf('Clayton', [u], 2)[0], 1e-14);
    expectNear(d.pdf([0.7, 0.4]), copulapdf('Clayton', [u], 2)[0] * X.pdf(0.7) * Y.pdf(0.4), 1e-13);
    expect(d.mean).toEqual([1, 0.5]);
    expectNear(d.cov[0][1], oracle.claytonExponentialCovariance, 1e-8);
    expect(d.cov[1][0]).toBe(d.cov[0][1]);
    expect(d.marginal(1)).toBe(Y);
    expect([d.cdf([-1, 2]), d.pdf([-1, 2]), d.cdf([Infinity, Infinity])]).toEqual([0, 0, 1]);
    expect(d.cdf([NaN, 1])).toBeNaN();
  });

  it('gives a multivariate normal law', () => {
    const cov = [
      [4, 1.2],
      [1.2, 1],
    ];
    const joint = multivariateNormal([1, 0], cov);
    const margins = [normalDist(1, 2), normalDist(0, 1)];
    for (const kernel of [
      ['Binormal', 0.6],
      ['Multinormal', cov],
    ] as const) {
      const d = copulaDist(kernel, margins);
      expectNear(d.pdf([2.5, -0.3]), joint.pdf([2.5, -0.3]), 1e-13);
      expectNear(d.cov[0][1], 1.2, 1e-8);
    }
    const student = copulaDist(
      [
        'MultivariateT',
        [
          [1, 0.6],
          [0.6, 1],
        ],
        3,
      ],
      margins
    );
    const u = [normalDist(1, 2).cdf(2), normalDist(0, 1).cdf(0.5)];
    expectNear(student.cdf([2, 0.5]), copulacdf('t', [u], 0.6, 3)[0], 1e-12);
  });

  it('has the covariances that are known', () => {
    const pair = [X, Y];
    const cov = (kernel: CopulaKernelSpec): number => copulaDist(kernel, pair).cov[0][1];
    expectNear(cov('Product'), 0, 0, '', 1e-12);
    // X and Y are monotone functions of one uniform variable.
    expectNear(cov('Maximal'), 1 / 2, 1e-8);
    expectNear(cov('Minimal'), (1 - Math.PI ** 2 / 6) / 2, 1e-8);
    // int F (1 - F) dx = 1 / (2 rate) for each marginal.
    expectNear(cov(['FGM', 0.8]), 0.8 / 8, 1e-8);
    const uniform = [uniformDist(0, 1), uniformDist(0, 1)];
    const rho = copulastat('Gumbel', 2, { type: 'Spearman' });
    expectNear(copulaDist(['GumbelHougaard', 2], uniform).cov[0][1], rho / 12, 1e-8);
    // Spearman's rho of the Ali-Mikhail-Haq copula at alpha = 1 is 12 (pi^2 / 6) - 19... = 4 pi^2 - 39.
    expectNear(copulaDist(['AMH', 1], uniform).cov[0][1], (4 * Math.PI ** 2 - 39) / 12, 1e-7);
  });

  it('has densities that are derivatives of the distribution functions', () => {
    const uniform = [uniformDist(0, 1), uniformDist(0, 1)];
    const h = 1e-4;
    for (const kernel of [
      ['AMH', 0.7],
      ['AMH', -1],
      ['FGM', -0.6],
      ['Frank', -3],
    ] as const) {
      const d = copulaDist(kernel, uniform);
      const [x, y] = [0.3, 0.6];
      const slope =
        (d.cdf([x + h, y + h]) -
          d.cdf([x - h, y + h]) -
          d.cdf([x + h, y - h]) +
          d.cdf([x - h, y - h])) /
        (4 * h * h);
      expectNear(d.pdf([x, y]), slope, 1e-6, JSON.stringify(kernel));
    }
  });

  it('takes integer marginals', () => {
    const d = copulaDist(['Binormal', 0.5], [poissonDist(2), poissonDist(3)]);
    for (const [i, j, p] of oracle.poissonGaussian) {
      expectNear(d.pdf([i, j]), p, 1e-10, `P(${i}, ${j})`, 1e-15);
    }
    let [sum, product] = [0, 0];
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 30; j++) {
        const p = d.pdf([i, j]);
        sum += p;
        product += i * j * p;
      }
    }
    expectNear(sum, 1, 1e-12);
    expectNear(d.cov[0][1], product - 6, 1e-9);
    expect(d.pdf([0.5, 1])).toBe(0);
  });

  it('samples each kernel', () => {
    const n = 3000;
    const kernels: [CopulaKernelSpec, number][] = [
      ['Product', 2],
      ['Maximal', 3],
      ['Minimal', 2],
      [['Frank', 4], 3],
      [['Clayton', 1.5], 2],
      [['GumbelHougaard', 2], 2],
      [['FGM', 0.9], 2],
      [['AMH', 0.9], 2],
      [['AMH', -0.8], 2],
      [['Binormal', -0.4], 2],
    ];
    for (const [kernel, d] of kernels) {
      const law = copulaDist(
        kernel,
        Array.from({ length: d }, () => X)
      );
      const points = law.sampleWith(uniformStream(5), n);
      const label = JSON.stringify(kernel);
      const last = points.map((p) => p[d - 1]);
      expect(ksDistance(last, X.cdf), label).toBeLessThan(ksBound(n));
      const at = Array.from({ length: d }, (_, i) => 0.5 + 0.3 * i);
      const inside = meanOf(points.map((p) => (p.every((v, i) => v <= at[i]) ? 1 : 0)));
      expect(Math.abs(inside - law.cdf(at)), label).toBeLessThan(ksBound(n));
    }
  });

  it('checks its arguments', () => {
    const two = [X, Y];
    expect(() => copulaDist('Maximal', two).pdf([1, 1])).toThrow(RangeError);
    expect(() => copulaDist('Minimal', [X, X, X])).toThrow(RangeError);
    expect(() => copulaDist(['FGM', 2], two)).toThrow(RangeError);
    expect(() => copulaDist(['Frank', -1], [X, X, X])).toThrow(RangeError);
    expect(() => copulaDist(wrongType(['Joe', 1]), two)).toThrow(TypeError);
    expect(() => copulaDist(wrongType(['Frank']), two)).toThrow(TypeError);
    expect(() => copulaDist('Product', [X])).toThrow(RangeError);
    expect(() => copulaDist('Product', [X, poissonDist(1)])).toThrow(RangeError);
    expect(() => copulaDist('Product', wrongType([1, 2]))).toThrow(TypeError);
    expect(() => copulaDist(['Multinormal', [[1]]], two)).toThrow(RangeError);
    expect(() => copulaDist('Product', two).cdf([1])).toThrow(RangeError);
  });
});
