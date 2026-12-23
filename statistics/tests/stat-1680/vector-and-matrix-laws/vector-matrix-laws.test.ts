/**
 * Joint and matrix laws of #1680 and #1681 against SciPy and mpmath values of
 * `oracle-values/vector-matrix-laws-ref.json`, and samples against the exact moments.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as api from '../../../src/analysis.js';
import { buildLaw, relClose, uniformStream } from '../compare.js';

type Nested = number | Nested[];
interface Reference {
  args: unknown[];
  points: [Nested, number][];
  mean?: Nested;
  mode?: Nested;
  cov?: Nested;
  variance?: Nested;
  entropy?: number;
}
/** What the vector and matrix laws have in common. */
interface AnyLaw {
  logpdf?: (x: Nested) => number;
  pdf?: (x: Nested) => number;
  logpmf?: (x: Nested) => number;
  pmf?: (x: Nested) => number;
  mean: Nested;
  mode?: Nested;
  cov?: Nested;
  variance?: Nested;
  entropy?: () => number;
  sampleWith: (rng: () => number, n: number) => Nested[];
}

const { laws } = JSON.parse(
  readFileSync(new URL('../oracle-values/vector-matrix-laws-ref.json', import.meta.url), 'utf8')
) as { laws: Record<string, Reference> };
const flat = (v: Nested): number[] => (typeof v === 'number' ? [v] : v.flatMap(flat));

function closeAll(actual: Nested | undefined, expected: Nested, tol: number, label: string): void {
  const [a, e] = [flat(actual ?? []), flat(expected)];
  expect(a.length, label).toBe(e.length);
  a.forEach((v, i) => relClose(v, e[i], tol, `${label}[${i}]`, tol));
}

describe.each(Object.entries(laws))('%s', (key, ref) => {
  const law = buildLaw<AnyLaw>(key.split('-')[0], ref.args);
  const logDensity = law.logpdf ?? law.logpmf;
  const density = law.pdf ?? law.pmf;

  it('has the density', () => {
    for (const [x, expected] of ref.points) {
      relClose(logDensity?.(x) ?? NaN, expected, 1e-11, 'log density', 1e-11);
      relClose(density?.(x) ?? NaN, Math.exp(expected), 1e-10, 'density');
    }
  });

  it('has the moments and the entropy', () => {
    if (ref.mean !== undefined) closeAll(law.mean, ref.mean, 1e-12, 'mean');
    if (ref.mode !== undefined) closeAll(law.mode, ref.mode, 1e-12, 'mode');
    if (ref.cov !== undefined) closeAll(law.cov, ref.cov, 1e-11, 'cov');
    if (ref.variance !== undefined) closeAll(law.variance, ref.variance, 1e-11, 'variance');
    if (ref.entropy !== undefined) relClose(law.entropy?.() ?? NaN, ref.entropy, 1e-10, 'entropy');
  });

  it('draws samples with the mean and the variances of the law', () => {
    const n = 6000;
    const draws = law.sampleWith(uniformStream(7), n).map(flat);
    const mean = flat(law.mean);
    mean.forEach((m, i) => {
      const own = draws.map((d) => d[i]);
      const at = own.reduce((s, v) => s + v / n, 0);
      const spread = own.reduce((s, v) => s + (v - at) ** 2 / n, 0);
      // Four standard errors.
      expect(Math.abs(at - m), `mean ${i}`).toBeLessThan(4 * Math.sqrt(spread / n) + 1e-12);
      const exact = law.variance
        ? flat(law.variance)[i]
        : law.cov
          ? (law.cov as number[][])[i][i]
          : undefined;
      if (exact === undefined) return;
      const fourth = own.reduce((s, v) => s + (v - at) ** 4 / n, 0);
      const error = 5 * Math.sqrt(Math.max(0, fourth - spread ** 2) / n);
      expect(Math.abs(spread - exact), `variance ${i}`).toBeLessThan(error + 1e-12);
    });
  });
});

describe('marginals', () => {
  it('of the count vectors are the known laws', () => {
    // Components of the three laws are hypergeometric, Poisson and negative binomial.
    const h = api.multivariateHypergeometricDist([10, 5, 7], 8).marginal(0);
    const hyper = api.hypergeometricDist(22, 10, 8);
    const p = api.multivariatePoissonDist(0.7, [1.5, 0.4]).marginal(1);
    const poisson = api.poissonDist(1.1);
    // The mass (4/7)^2.5 (3/7)^k (2.5)_k / k!: the first probability, 0.2, drops out.
    const n = api.negativeMultinomialDist(2.5, [0.2, 0.3]).marginal(1);
    let mass = (5 / 8) ** 2.5;
    for (const k of [0, 1, 2, 5]) {
      relClose(h.pmf(k), hyper.pmf(k), 1e-12, `hypergeometric ${k}`);
      relClose(p.pmf(k), poisson.pmf(k), 1e-12, `poisson ${k}`);
    }
    for (let k = 0; k < 6; k++) {
      relClose(n.pmf(k), mass, 1e-12, `negative binomial ${k}`);
      mass *= ((3 / 8) * (2.5 + k)) / (k + 1);
    }
  });

  it('of two components equal the sum over the third one', () => {
    const law = api.multivariateHypergeometricDist([4, 3, 5], 6);
    const pair = law.marginal([2, 0]);
    for (const [c, a] of [
      [2, 1],
      [4, 0],
      [5, 1],
    ]) {
      let total = 0;
      for (let b = 0; b <= 3; b++) total += law.pdf([a, b, c]);
      relClose(pair.pdf([c, a]), total, 1e-12, `${c}, ${a}`, 1e-15);
    }
  });

  it('of a normal-inverse-gamma law are Student t and inverse gamma', () => {
    const law = api.normalInverseGammaDist(1, 2, 3.5, 4);
    const [x, s2] = [law.marginal(0), law.marginal(1)];
    // t with 7 degrees of freedom, the location 1 and the scale sqrt(4 / 7); SciPy 1.18.1.
    relClose(x.cdf(2), 0.8862735909701185, 1e-12, 'x');
    relClose(s2.cdf(1), 0.3325939025993081, 1e-12, 's2');
    expect(law.marginal([1, 0]).pdf([1, 2])).toBe(law.pdf([2, 1]));
  });

  it('marginalDist integrates a density without a marginal method', () => {
    const joint = api.multivariateNormal(
      [0, 2],
      [
        [2, 0.3],
        [0.3, 1.5],
      ]
    );
    // Without its exact `marginal` method the density has to be integrated.
    const bare = { ...joint, marginal: undefined };
    const one = api.marginalDist(bare, 1);
    const normal = api.normalDist(2, Math.sqrt(1.5));
    for (const x of [-3, 2.3, 5]) {
      relClose(one.pdf(x), normal.pdf(x), 1e-9, `pdf(${x})`);
      relClose(one.cdf(x), normal.cdf(x), 1e-8, `cdf(${x})`);
      relClose(one.sf(x), normal.sf(x), 1e-8, `sf(${x})`);
    }
    relClose(one.quantile(0.2), normal.quantile(0.2), 1e-7, 'quantile');
    relClose(one.mean, 2, 1e-8, 'mean');
    relClose(one.variance, 1.5, 1e-7, 'variance');
  });

  it('marginalDist uses the exact marginals of a normal and a Dirichlet law', () => {
    const joint = api.multivariateNormal(
      [0, 1, 2],
      [
        [2, 0.5, 0.3],
        [0.5, 1, 0.2],
        [0.3, 0.2, 1.5],
      ]
    );
    const pair = api.multivariateNormal(
      [0, 2],
      [
        [2, 0.3],
        [0.3, 1.5],
      ]
    );
    relClose(
      api.marginalDist(joint, [0, 2]).pdf([0.5, 1]),
      pair.pdf([0.5, 1]),
      1e-12,
      'normal pair'
    );
    relClose(
      api.marginalDist(joint, 2).cdf(1),
      api.normalDist(2, Math.sqrt(1.5)).cdf(1),
      1e-12,
      'x'
    );
    const beta = api.marginalDist(api.dirichletDist([1, 2, 3]), 1);
    relClose(beta.cdf(0.3), api.betaDist(2, 4).cdf(0.3), 1e-13, 'Dirichlet');
    // The density of two components of a Dirichlet(1, 2, 3) law is 60 y (1 - x - y)^2.
    relClose(
      api.marginalDist(api.dirichletDist([1, 2, 3]), [0, 1]).pdf([0.2, 0.3]),
      60 * 0.3 * 0.25,
      1e-12,
      'Dirichlet pair'
    );
  });
});

describe('productDist', () => {
  it('multiplies independent factors', () => {
    const law = api.productDist(api.normalDist(0, 1), [api.exponentialDist(2), 2]);
    expect(law.dimension).toBe(3);
    relClose(law.pdf([0.5, 1, 0.25]), 0.3520653267642995 * 4 * Math.exp(-2.5), 1e-13, 'pdf');
    expect(law.pdf([0.5, -1, 0.25])).toBe(0);
    expect(law.mean).toEqual([0, 0.5, 0.5]);
    expect(law.cov).toEqual([
      [1, 0, 0],
      [0, 0.25, 0],
      [0, 0, 0.25],
    ]);
    // Entropies 0.5 ln(2 pi e) and 1 - ln 2.
    relClose(law.entropy(), 1.4189385332046727 + 2 * (1 - Math.LN2), 1e-12, 'entropy');
    expect(law.marginal(1).mean).toBe(0.5);
    expect(() => api.productDist(api.normalDist(0, 1), api.poissonDist(1))).toThrow(TypeError);
    expect(() => api.productDist()).toThrow(RangeError);
  });
});

describe('random matrices of the groups', () => {
  /** `Q Q'` and the determinant by elimination. */
  const gram = (q: number[][]): number[][] =>
    q.map((a) => q.map((b) => a.reduce((s, v, k) => s + v * b[k], 0)));
  function determinant(m: number[][]): number {
    const a = m.map((r) => [...r]);
    let det = 1;
    for (let k = 0; k < a.length; k++) {
      let p = k;
      for (let i = k; i < a.length; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i;
      if (p !== k) {
        [a[p], a[k]] = [a[k], a[p]];
        det = -det;
      }
      det *= a[k][k];
      for (let i = k + 1; i < a.length; i++) {
        const f = a[i][k] / a[k][k];
        for (let j = k; j < a.length; j++) a[i][j] -= f * a[k][j];
      }
    }
    return det;
  }

  it('are orthogonal with the right determinants', () => {
    for (const n of [1, 2, 5]) {
      const eye = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (__, j) => +(i === j))
      );
      const all = api.orthogonalGroupDist(n).sampleWith(uniformStream(3), 400);
      const signs = all.map((q) => {
        closeAll(gram(q), eye, 1e-13, 'Q Q^T');
        return determinant(q);
      });
      const positive = signs.filter((s) => s > 0).length;
      for (const s of signs) relClose(Math.abs(s), 1, 1e-12, 'determinant');
      // Each half of the group has the probability 1/2.
      expect(Math.abs(positive - 200)).toBeLessThan(45);
      for (const q of api.specialOrthogonalGroupDist(n).sampleWith(uniformStream(4), 50)) {
        closeAll(gram(q), eye, 1e-13, 'Q Q^T');
        relClose(determinant(q), 1, 1e-12, 'determinant');
      }
    }
  });

  it('have the moments of the Haar law', () => {
    // E q_ij^2 = 1/n, E q_ij^4 = 3 / (n (n + 2)) and E |u_ij|^4 = 2 / (n (n + 1)).
    const n = 3;
    const count = 4000;
    const o = api.orthogonalGroupDist(n).sampleWith(uniformStream(5), count);
    const s = api.specialOrthogonalGroupDist(n).sampleWith(uniformStream(6), count);
    const u = api.unitaryGroupDist(n).sampleWith(uniformStream(8), count);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        for (const set of [o, s]) {
          const mean = (p: number): number => set.reduce((t, q) => t + q[i][j] ** p / count, 0);
          expect(Math.abs(mean(1))).toBeLessThan(0.04);
          expect(Math.abs(mean(2) - 1 / 3)).toBeLessThan(0.02);
          expect(Math.abs(mean(4) - 1 / 5)).toBeLessThan(0.02);
        }
        const abs = (p: number): number =>
          u.reduce((t, q) => t + (q[i][j].re ** 2 + q[i][j].im ** 2) ** (p / 2) / count, 0);
        expect(Math.abs(abs(2) - 1 / 3)).toBeLessThan(0.02);
        expect(Math.abs(abs(4) - 1 / 6)).toBeLessThan(0.02);
      }
    }
    // The rows of a unitary matrix are orthonormal.
    for (const q of u.slice(0, 50)) {
      for (let i = 0; i < n; i++) {
        for (let k = 0; k <= i; k++) {
          const re = q[i].reduce((t, z, j) => t + z.re * q[k][j].re + z.im * q[k][j].im, 0);
          const im = q[i].reduce((t, z, j) => t + z.im * q[k][j].re - z.re * q[k][j].im, 0);
          relClose(re, +(i === k), 1e-14, 're', 1e-14);
          relClose(im, 0, 0, 'im', 1e-14);
        }
      }
    }
  });
});

describe('randomCorrelationDist', () => {
  it('has a unit diagonal and the given eigenvalues', () => {
    const eigs = [0.5, 0.8, 1.2, 1.5];
    const law = api.randomCorrelationDist(eigs);
    for (const m of law.sampleWith(uniformStream(9), 60)) {
      // The power sums tr(M^k) for k = 1 .. 4 fix the eigenvalues.
      let power = m;
      for (let k = 1; k <= 4; k++) {
        relClose(
          power.reduce((s, r, i) => s + r[i], 0),
          eigs.reduce((s, v) => s + v ** k, 0),
          1e-12,
          `trace of the power ${k}`
        );
        power = power.map((r) => m[0].map((_, j) => r.reduce((s, v, i) => s + v * m[i][j], 0)));
      }
      m.forEach((r, i) => {
        expect(r[i]).toBe(1);
        r.forEach((v, j) => {
          expect(v).toBe(m[j][i]);
          expect(Math.abs(v)).toBeLessThanOrEqual(1);
        });
      });
    }
    expect(() => api.randomCorrelationDist([1, 2])).toThrow(RangeError);
    expect(() => api.randomCorrelationDist([-1, 3])).toThrow(RangeError);
  });
});

describe('matrixPropertyDist', () => {
  it('is the law of a function of a random matrix', () => {
    // The trace of a Wishart(4, I_2) matrix is chi-square with 8 degrees of freedom, gamma(4, 1/2).
    const eye = [
      [1, 0],
      [0, 1],
    ];
    const trace = (m: number[][]): number => m[0][0] + m[1][1];
    const law = api.matrixPropertyDist(trace, api.wishartDist(4, eye), { samples: 4000 });
    const exact = api.gammaDist(4, 0.5);
    expect(law.sampleCount).toBe(4000);
    for (const x of [3, 7, 14]) expect(Math.abs(law.cdf(x) - exact.cdf(x))).toBeLessThan(0.031);
    expect(Math.abs(law.mean - 8)).toBeLessThan(0.26);
    expect(() => api.matrixPropertyDist(() => NaN, api.wishartDist(4, eye))).toThrow(RangeError);
  });
});

describe('invalid arguments', () => {
  const bad = [
    [1, 2],
    [2, 1],
  ];
  it.each<[string, () => unknown]>([
    ['counts', () => api.multivariateHypergeometricDist([2, 1], 4)],
    ['counts that are not integers', () => api.multivariateHypergeometricDist([2.5, 1], 1)],
    ['rates', () => api.multivariatePoissonDist(-1, [1])],
    ['probabilities', () => api.negativeMultinomialDist(2, [0.5, 0.6])],
    ['covariance', () => api.logMultinormalDist([0, 0], bad)],
    ['direction', () => api.vonMisesFisherDist([1, 1], 1)],
    ['concentration', () => api.vonMisesFisherDist([1, 0], -1)],
    ['dimension', () => api.uniformDirectionDist(0)],
    ['row covariance', () => api.matrixNormalDist([[0], [0]], bad, [[1]])],
    ['shape of the mean', () => api.matrixNormalDist([[0, 0]], [[1]], [[1]])],
    [
      'degrees of freedom',
      () =>
        api.wishartDist(0.5, [
          [1, 0],
          [0, 1],
        ]),
    ],
    [
      'degrees of freedom of the inverse',
      () =>
        api.inverseWishartDist(1, [
          [1, 0],
          [0, 1],
        ]),
    ],
    ['table margins', () => api.randomTableDist([1, 2], [2, 2])],
    ['group size', () => api.orthogonalGroupDist(1.5)],
    ['marginal index', () => api.multivariatePoissonDist(1, [1]).marginal(1)],
  ])('%s', (_name, make) => {
    expect(make).toThrow();
  });

  it('gives NaN for a NaN entry and 0 outside the support', () => {
    expect(api.wishartDist(3, [[1]]).pdf([[NaN]])).toBeNaN();
    expect(api.wishartDist(3, [[1]]).pdf([[-1]])).toBe(0);
    expect(api.negativeMultinomialDist(2, [0.2, 0.3]).pdf([1, 0.5])).toBe(0);
    expect(api.multivariatePoissonDist(1, [1, 2]).pdf([NaN, 0])).toBeNaN();
    expect(api.logMultinormalDist([0], [[1]]).pdf([-1])).toBe(0);
  });
});
