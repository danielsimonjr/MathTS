/**
 * The name-based functions, the MATLAB `*cdf`/`*inv`/`*pdf`/`*stat`/`*rnd` functions and the
 * samplers of issue #1677. Oracles: Octave (matlab-1677-ref.m), SciPy and NumPy
 * (procedures-1677-ref.py). Random functions are tested against the exact law of their family with
 * Kolmogorov bounds of probability 1e-6, from fixed seeds.
 */
import { describe, it, expect } from 'vitest';
import octave from './matlab-1677-octave-ref.json' with { type: 'json' };
import python from './procedures-1677-ref.json' with { type: 'json' };
import {
  betarnd,
  binornd,
  bootstrp,
  cdf,
  chi2inv,
  chi2rnd,
  datasample,
  distributionByName,
  distributionNames,
  evrnd,
  exprnd,
  fitdist,
  frnd,
  gamrnd,
  geocdf,
  geoinv,
  geornd,
  geostat,
  gevinv,
  gevrnd,
  gevQuantile,
  gevstat,
  gpcdf,
  gpinv,
  gppdf,
  gprnd,
  gpstat,
  HamiltonianSampler,
  haltonset,
  hmcSampler,
  hygernd,
  icdf,
  iwishrnd,
  johnsrnd,
  normalDist,
  normrnd,
  pdf,
  randomFromDist,
  RandStream,
  rng,
  unifrnd,
} from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  meanOf,
  read,
  wrongType,
} from '../oracle-helpers.js';

const f = octave.fun;
const p = f.p.map(read);

describe('distribution functions with MATLAB parameters', () => {
  it('chi2inv', () => {
    expectAllNear(chi2inv(p, 2.5), f.chi2inv, 1e-12);
    expectAllNear(chi2inv([[0.1], [0.9]], [1, 2, 5]), f.chi2invMatrix, 1e-12);
    expect(chi2inv(0.5, -1)).toBeNaN();
  });

  it('geocdf, geoinv and geostat', () => {
    // MATLAB takes the integer part of 2.5; Octave 1.6.3 gives 0 there.
    const wanted = f.geocdf.slice();
    wanted[3] = wanted[2];
    expectAllNear(geocdf([-1, 0, 2, 2.5, 7], 0.3), wanted, 1e-13);
    expectNear(geocdf(2, 0.3, 'upper'), f.geocdfUpper[2], 1e-13);
    expectAllNear(geoinv(p, 0.3), f.geoinv, 0);
    const s = geostat([0.1, 0.5, 1, 2]);
    expectAllNear(s.mean, [f.geostat.m[0], f.geostat.m[1], f.geostat.m[2], 'NaN'], 1e-13);
    expectAllNear(s.variance, [f.geostat.v[0], f.geostat.v[1], f.geostat.v[2], 'NaN'], 1e-13);
  });

  it('gevinv and gevstat', () => {
    // Octave 1.6.3 returns numbers for p = 1.5, and NaN at the ends for a zero shape.
    const inside = [1, 2, 3];
    [0.2, -0.4, 0].forEach((k, i) => {
      const q = gevinv(p, k, 2, 1) as number[];
      inside.forEach((j) => expectNear(q[j], f.gevinv[i][j], 1e-12));
      expect(q[5]).toBeNaN();
      expect(q[6]).toBeNaN();
    });
    expectNear((gevinv(p, 0.2, 2, 1) as number[])[0], -9, 1e-14);
    inside.forEach((j) => expectNear(gevQuantile(p[j], -0.4, 1, 2), f.gevinv[1][j], 1e-12));
    expect(gevQuantile(1.5, 0.2)).toBeNaN();
    expect(gevQuantile(0.5, NaN)).toBeNaN();
    expect(gevQuantile(0.5, 0.2, NaN)).toBeNaN();
    expect(gevQuantile(0.5, 0.2, 0, NaN)).toBeNaN();
    expect((gevinv(p, 0, 2, 1) as number[]).slice(0, 5).map(Number.isFinite)).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    const s = gevstat([0.2, -0.4, 0, 0.6, 1.3], 2, 1);
    expectAllNear(s.mean, f.gevstat.m, 1e-12);
    expectAllNear(s.variance, f.gevstat.v, 1e-11);
  });

  it('gpcdf, gppdf, gpinv and gpstat', () => {
    [0.3, -0.4, 0].forEach((k, i) => {
      expectAllNear(gpcdf(f.gpx, k, 2, 1), f.gpcdf[i], 1e-12);
      expectAllNear(gpinv(p, k, 2, 1), f.gpinv[i], 1e-12);
      // Octave 1.6.3 leaves out the factor 1/sigma for a zero shape.
      const wanted = f.gppdf[i].map((v) => (k === 0 ? v / 2 : v));
      expectAllNear(gppdf(f.gpx, k, 2, 1), wanted, 1e-12);
    });
    expectAllNear(gpcdf(f.gpx, 0.3, 2, 1, 'upper'), f.gpcdfUpper, 1e-12);
    const s = gpstat([0.3, -0.4, 0, 0.7, 1.2], 2, 1);
    expectAllNear(s.mean, f.gpstat.m, 1e-13);
    expectAllNear(s.variance, f.gpstat.v, 1e-12);
  });

  it('broadcasts, and rejects shapes that do not fit', () => {
    expect(gpcdf([[2], [3]], [0, 0.1, 0.2])).toHaveLength(2);
    expect(() => chi2inv([0.1, 0.2], [1, 2, 3])).toThrow(RangeError);
    expect(() => chi2inv(wrongType('0.1'), 2)).toThrow(TypeError);
  });
});

describe('functions by name', () => {
  it('cdf, icdf and pdf match Octave', () => {
    expectAllNear(cdf('Normal', [0, 1, 2], 1, 2), f.cdf[0], 1e-13);
    expectNear(cdf('Gamma', 3, 2, 1.5), f.cdf[1] as number, 1e-13);
    expectAllNear(cdf('Poisson', [1, 4], 2.5), f.cdf[2], 1e-13);
    expectNear(cdf('gev', 3, 0.2, 2, 1), f.cdf[3] as number, 1e-13);
    expectAllNear(cdf('ev', [-1, 0], 0, 1), f.cdf[4], 1e-13);
    expectNear(cdf('Exponential', 2, 3), f.cdf[5] as number, 1e-13);
    expectAllNear(icdf('Normal', [0.1, 0.5], 1, 2), f.icdf[0], 1e-12);
    expectNear(icdf('Gamma', 0.3, 2, 1.5), f.icdf[1] as number, 1e-11);
    expectNear(icdf('Weibull', 0.4, 3, 2), f.icdf[2] as number, 1e-13);
    expect(icdf('Binomial', 0.6, 10, 0.4)).toBe(f.icdf[3]);
    expectAllNear(pdf('Normal', [0, 1, 2], 1, 2), f.pdf[0], 1e-13);
    expectNear(pdf('Lognormal', 2, 0.5, 0.75), f.pdf[1] as number, 1e-13);
    expectNear(pdf('F', 1.5, 4, 7), f.pdf[2] as number, 1e-12);
    expectNear(cdf('Normal', 3, 1, 2, 'upper'), 0.15865525393145707, 1e-13);
  });

  it('keeps the object forms', () => {
    const d = normalDist(1, 2);
    expect(cdf(d, 1)).toBe(0.5);
    expect(icdf(d, 0.5)).toBe(1);
    expectNear(pdf(d, 1), 0.19947114020071635, 1e-14);
  });

  it('evaluates every family of the registry', () => {
    const names = distributionNames();
    expect(names).toContain('GeneralizedExtremeValue');
    expect(new Set(names).size).toBe(names.length);
    expect(distributionByName('normal', 1, 2).mean).toBe(1);
    expect(distributionByName('Exponential', 4).mean).toBe(4);
    expect(() => distributionByName('NoSuchLaw')).toThrow(/NoSuchLaw/);
    expect(() => distributionByName('Gamma')).toThrow();
    expect(icdf('Normal', [-0.1, 1.1])).toEqual([NaN, NaN]);
    expect(icdf(normalDist(), [-0.1, 0.5, 1.1])).toEqual([NaN, 0, NaN]);
    expect(cdf('Normal', 0, 0, -1)).toBeNaN();
  });
});

describe('random functions', () => {
  const N = 4000;
  type Draw = (...args: (number | readonly number[] | { seed: number })[]) => unknown;
  const cases: readonly (readonly [string, Draw, string, number[]])[] = [
    ['normrnd', normrnd as Draw, 'Normal', [1, 2]],
    ['unifrnd', unifrnd as Draw, 'Uniform', [-1, 3]],
    ['betarnd', betarnd as Draw, 'Beta', [2, 0.7]],
    ['binornd', binornd as Draw, 'Binomial', [9, 0.35]],
    ['chi2rnd', chi2rnd as Draw, 'Chisquare', [3.5]],
    ['evrnd', evrnd as Draw, 'ExtremeValue', [1, 2]],
    ['exprnd', exprnd as Draw, 'Exponential', [2.5]],
    ['frnd', frnd as Draw, 'F', [4, 7]],
    ['gamrnd', gamrnd as Draw, 'Gamma', [2.5, 1.5]],
    ['geornd', geornd as Draw, 'Geometric', [0.3]],
    ['gevrnd', gevrnd as Draw, 'GeneralizedExtremeValue', [0.2, 2, 1]],
    ['gprnd', gprnd as Draw, 'GeneralizedPareto', [-0.3, 2, 1]],
    ['hygernd', hygernd as Draw, 'Hypergeometric', [20, 7, 12]],
  ];

  it.each(cases)('%s draws from its law', (_, draw, name, params) => {
    const sample = draw(...params, [N, 1], { seed: 7 }) as number[][];
    expect(sample).toHaveLength(N);
    const flat = sample.map((r) => r[0]);
    const law = distributionByName(name, ...params);
    if (law.kind === 'discrete') {
      for (const x of new Set(flat)) {
        const fraction = flat.filter((v) => v <= x).length / N;
        expect(Math.abs(fraction - law.cdf(x))).toBeLessThan(ksBound(N));
      }
      expect(flat.every((v) => (law.pmf?.(v) ?? 0) > 0)).toBe(true);
    } else {
      expect(ksDistance(flat, law.cdf)).toBeLessThan(ksBound(N));
    }
  });

  it('takes sizes, arrays of parameters, seeds and the global stream', () => {
    expect(typeof normrnd(0, 1)).toBe('number');
    expect(normrnd(0, 1, 2, 3)).toHaveLength(2);
    expect(normrnd(0, 1, 3)).toHaveLength(3);
    const shifted = normrnd([0, 1000], 1, { seed: 3 }) as number[];
    expect(shifted[1] - shifted[0]).toBeGreaterThan(900);
    expect(exprnd(2, [2, 2], { seed: 5 })).toEqual(exprnd(2, [2, 2], { seed: 5 }));
    rng(11);
    const first = gamrnd(2, 1, 1, 4);
    rng(11);
    expect(gamrnd(2, 1, 1, 4)).toEqual(first);
    const stream = new RandStream('twister', { seed: 11 });
    expect(gamrnd(2, 1, 1, 4, { stream })).toEqual(first);
    expect(exprnd(-1)).toBeNaN();
    expect(normrnd(0, -1)).toBeNaN();
    expect(() => normrnd([0, 1], 1, 3, 3)).toThrow(RangeError);
    expect(() => normrnd(wrongType('0'), 1)).toThrow(TypeError);
  });

  it('randomFromDist takes a name or a distribution', () => {
    expect(randomFromDist('Normal', 0, 1, [2, 2], { seed: 1 })).toEqual(
      normrnd(0, 1, [2, 2], { seed: 1 })
    );
    const fit = fitdist([1, 2, 3, 4.5], 'Normal');
    const draws = (fit.random([3000, 1], { seed: 2 }) as number[][]).map((r) => r[0]);
    expect(ksDistance(draws, fit.cdf)).toBeLessThan(ksBound(3000));
  });
});

describe('bootstrp', () => {
  const data = [3, 5, 1, 9, 4, 7];
  const mean = (v: number[]): number => meanOf(v);

  it('gives the statistic of each resample and its indices', () => {
    const { bootstat, bootsam } = bootstrp(200, mean, data, { seed: 1 });
    expect(bootstat).toHaveLength(200);
    expect(bootsam).toHaveLength(data.length);
    [0, 57, 199].forEach((b) => {
      expect(bootstat[b]).toEqual([mean(bootsam.map((row) => data[row[b]]))]);
    });
    // Standard error of the bootstrap mean: the population deviation / sqrt(n).
    const many = bootstrp(4000, mean, data, { seed: 2 }).bootstat.map((r) => r[0]);
    const m = meanOf(data);
    const se = Math.sqrt(meanOf(data.map((v) => (v - m) ** 2)) / data.length);
    const spread = Math.sqrt(meanOf(many.map((v) => (v - meanOf(many)) ** 2)));
    expectNear(spread, se, 0.06);
  });

  it('keeps pairs together, takes rows, weights and vector statistics', () => {
    const other = data.map((v) => 2 * v + 1);
    const pairs = bootstrp(
      20,
      (a, b) => Math.max(...a.map((v, i) => Math.abs(b[i] - 2 * v - 1))),
      { sets: [data, other] },
      { seed: 3 }
    );
    expect(pairs.bootstat.every(([v]) => v === 0)).toBe(true);
    const rows = bootstrp(
      5,
      (r) => [r.length, r[0].length],
      [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
      { seed: 1 }
    );
    expect(rows.bootstat[0]).toEqual([3, 2]);
    const only = bootstrp(10, mean, data, { seed: 1, weights: [0, 0, 0, 1, 0, 0] });
    expect(only.bootstat.every(([v]) => v === 9)).toBe(true);
    expect(() => bootstrp(0, mean, data)).toThrow(RangeError);
    expect(() => bootstrp(2, mean, [])).toThrow(RangeError);
    expect(() => bootstrp(2, () => 'x', data)).toThrow(TypeError);
  });
});

describe('datasample', () => {
  it('draws with and without replacement', () => {
    const data = [10, 20, 30, 40, 50];
    const all = datasample(data, 5, { replace: false, seed: 1 });
    expect([...all.sample].sort((a, b) => a - b)).toEqual(data);
    expect(all.sample).toEqual(all.indices.map((i) => data[i]));
    expect(datasample(data, 12, { seed: 1 }).sample).toHaveLength(12);
    expect(() => datasample(data, 6, { replace: false })).toThrow(RangeError);
  });

  it('follows the weights', () => {
    const weights = [1, 0, 3];
    const { indices } = datasample(['a', 'b', 'c'], 6000, { weights, seed: 2 });
    expect(indices.includes(1)).toBe(false);
    expect(Math.abs(indices.filter((i) => i === 2).length / 6000 - 0.75)).toBeLessThan(0.03);
    // Without replacement: P(first two are {0, 2} in any order) = 1 when only two weights are > 0.
    const two = datasample(['a', 'b', 'c'], 2, { weights, replace: false, seed: 3 });
    expect([...two.indices].sort()).toEqual([0, 2]);
    // P(item 2 is among 2 of 3 draws) with weights 1, 1, 2: 1 - (1/4)(1/3) - (1/4)(1/3) = 5/6.
    const stream = new RandStream('twister', { seed: 5 });
    let hits = 0;
    for (let i = 0; i < 4000; i++) {
      const d = datasample([0, 1, 2], 2, { weights: [1, 1, 2], replace: false, stream });
      if (d.indices.includes(2)) hits++;
    }
    expect(Math.abs(hits / 4000 - 5 / 6)).toBeLessThan(0.03);
  });

  it('samples rows or columns', () => {
    const m = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    const rows = datasample(m, 3, { seed: 1 });
    expect(rows.sample).toEqual(rows.indices.map((i) => m[i]));
    const columns = datasample(m, 2, { dim: 1, seed: 1, replace: false });
    expect(columns.sample).toEqual(m.map((r) => columns.indices.map((i) => r[i])));
    expect(() => datasample(m, 1, { dim: 2 })).toThrow(RangeError);
    expect(() => datasample([1], 1, { weights: [1, 2] })).toThrow(RangeError);
  });
});

describe('haltonset', () => {
  const { net, skipLeap, scrambled } = python.halton;

  it('matches the Halton engine of SciPy, with skip and leap', () => {
    expectAllNear(haltonset(4).net(12), net, 1e-14);
    expectAllNear(haltonset(4, { skip: 10, leap: 12 }).net(8), skipLeap, 1e-14);
    expectAllNear(haltonset(4).points([3, 7]), [net[3], net[7]], 1e-14);
    expect(haltonset(2).points(1)).toEqual([0.5, 1 / 3]);
  });

  it('scrambles the digits by RR2', () => {
    const set = haltonset(4).scramble('RR2');
    expect(set.scrambleMethod).toBe('RR2');
    expectAllNear(set.points([0, 1, 5, 29, 188]), scrambled, 1e-14);
  });

  it('rejects bad arguments', () => {
    expect(() => haltonset(0)).toThrow(RangeError);
    expect(() => haltonset(2, { leap: -1 })).toThrow(RangeError);
    expect(() => haltonset(2).scramble(wrongType('owen'))).toThrow(TypeError);
  });
});

describe('johnsrnd', () => {
  it.each(python.johnson.map((c) => [c.type, c] as const))('recovers a %s law', (type, c) => {
    const { r, type: found, coefs } = johnsrnd(c.q, [3000, 1], { seed: 1 });
    expect(found).toBe(type);
    expectAllNear(coefs, c.coefs, 1e-9, 'coefs', 1e-9);
    const sample = (r as number[][]).map((v) => v[0]);
    // The draws have the four quantiles that define the law.
    [-1.5, -0.5, 0.5, 1.5].forEach((z, i) => {
      const fraction = sample.filter((v) => v <= c.q[i]).length / 3000;
      expect(Math.abs(fraction - normalDist().cdf(z))).toBeLessThan(ksBound(3000));
    });
  });

  it('mirrors a lognormal law and takes other normal quantiles', () => {
    const q = python.johnson[2].q.map((v) => -v).reverse();
    const { type, coefs } = johnsrnd(q);
    expect(type).toBe('SL');
    const [gamma, delta, xi, lambda] = coefs;
    [-1.5, -0.5, 0.5, 1.5].forEach((z, i) =>
      expectNear(xi + lambda * Math.exp((z - gamma) / delta), q[i], 1e-10)
    );
    const other = johnsrnd([
      [-3, -1, 1, 3],
      [-6, -2, 2, 6],
    ]);
    expect(other.type).toBe('SN');
    expect(other.coefs).toEqual([0, 1, 0, 2]);
    expect(typeof other.r).toBe('number');
  });

  it('rejects quantiles that do not increase or fit', () => {
    expect(() => johnsrnd([1, 2, 2, 3])).toThrow(RangeError);
    expect(() => johnsrnd([1, 2, 3])).toThrow(RangeError);
    expect(() =>
      johnsrnd([
        [-1, 0, 1, 2],
        [1, 2, 3, 4],
      ])
    ).toThrow(RangeError);
  });
});

describe('iwishrnd', () => {
  it('has the mean tau/(df - p - 1) and a Wishart inverse', () => {
    const tau = [
      [2, 0.5],
      [0.5, 1],
    ];
    const [df, n] = [12, 6000];
    const stream = new RandStream('twister', { seed: 9 });
    const draws = Array.from({ length: n }, () => iwishrnd(tau, df, { stream }));
    const law = distributionByName('Chisquare', df);
    const inverse = distributionByName('Chisquare', df - 1);
    [0, 1].forEach((i) =>
      [0, 1].forEach((j) => {
        const wanted = tau[i][j] / (df - 3);
        expect(Math.abs(meanOf(draws.map((w) => w[i][j])) - wanted)).toBeLessThan(0.01);
      })
    );
    // tau[0][0] / W[0][0] is chi-square with df - p + 1 degrees of freedom.
    expect(
      ksDistance(
        draws.map((w) => tau[0][0] / w[0][0]),
        inverse.cdf
      )
    ).toBeLessThan(ksBound(n));
    // With a = (1, 0): a' inv(W) a / a' inv(tau) a is chi-square with df degrees of freedom.
    const ratio = draws.map((w) => {
      const det = w[0][0] * w[1][1] - w[0][1] ** 2;
      return w[1][1] / det / (tau[1][1] / 1.75);
    });
    expect(ksDistance(ratio, law.cdf)).toBeLessThan(ksBound(n));
  });

  it('rejects bad parameters', () => {
    const identity = [
      [1, 0],
      [0, 1],
    ];
    expect(() => iwishrnd(identity, 1)).toThrow(RangeError);
    expect(() =>
      iwishrnd(
        [
          [1, 2],
          [2, 1],
        ],
        5
      )
    ).toThrow(RangeError);
    expect(() =>
      iwishrnd(
        [
          [1, 0.5],
          [0, 1],
        ],
        5
      )
    ).toThrow(RangeError);
  });
});

describe('hmcSampler and HamiltonianSampler', () => {
  // Normal law with the precision matrix [[2, -1], [-1, 2]], the mean (1, -2) and the
  // covariance [[2, 1], [1, 2]] / 3.
  const logpdf = ([a, b]: number[]): [number, number[]] => {
    const [u, v] = [a - 1, b + 2];
    return [-(u * u - u * v + v * v), [-(2 * u - v), -(2 * v - u)]];
  };

  it('finds the maximum', () => {
    const fit = hmcSampler(logpdf, [5, 5]).estimateMAP();
    expect(fit.converged).toBe(true);
    expectAllNear(fit.xhat, [1, -2], 1e-5);
    // Rosenbrock's function: a curved valley with the maximum at (1, 1).
    const valley = hmcSampler(([a, b]) => -((1 - a) ** 2) - 100 * (b - a * a) ** 2, [-1.2, 1], {
      useNumericalGradient: true,
    }).estimateMAP({ gradientTolerance: 1e-9 });
    expectAllNear(valley.xhat, [1, 1], 1e-4);
  });

  it('draws from the density after tuning', () => {
    const start = hmcSampler(logpdf, [0, 0]);
    expect(start).toBeInstanceOf(HamiltonianSampler);
    const tuned = start.tuneSampler({ seed: 1 });
    expect(tuned.stepSize).not.toBe(start.stepSize);
    const chains = [2, 3, 4].map((seed) =>
      tuned.drawSamples({ seed, burnin: 200, numSamples: 1500 })
    );
    for (const c of chains) {
      expect(c.chain).toHaveLength(1500);
      expect(c.acceptanceRatio).toBeGreaterThan(0.4);
      expect(c.endpoint).toEqual(c.chain[1499]);
    }
    const summary = tuned.diagnostics(chains.map((c) => c.chain));
    [1, -2].forEach((mean, j) => {
      expect(summary[j].rhat).toBeLessThan(1.02);
      expect(Math.abs(summary[j].mean - mean)).toBeLessThan(5 * summary[j].mcse);
      expectNear(summary[j].sd, Math.sqrt(2 / 3), 0.06);
    });
    const all = chains.flatMap((c) => c.chain);
    const cross = meanOf(all.map(([a, b]) => (a - 1) * (b + 2)));
    expect(Math.abs(cross - 1 / 3)).toBeLessThan(0.06);
  });

  it('is exact for any step size: a coarse step also keeps the law', () => {
    const coarse = hmcSampler((x) => [-(x[0] ** 2) / 2, [-x[0]]], [0], {
      stepSize: 1.2,
      numSteps: 4,
    });
    const { chain } = coarse.drawSamples({ seed: 8, numSamples: 4000, thinSize: 3 });
    // Thinned draws are nearly independent; the bound has a margin of 2.
    expect(
      ksDistance(
        chain.map((r) => r[0]),
        normalDist().cdf
      )
    ).toBeLessThan(2 * ksBound(4000));
  });

  it('chooses the masses from the Hessian', () => {
    const scaled = hmcSampler(([a, b]) => [-(a * a) / 2 - 50 * b * b, [-a, -100 * b]], [0, 0]);
    const tuned = scaled.tuneSampler({ massVectorTuningMethod: 'hessian', seed: 1 });
    expectAllNear(tuned.massVector, [1, 100], 1e-6);
  });

  it('rejects a point outside of the support', () => {
    // Exponential law: the density is 0 below 0.
    const sampler = hmcSampler((x) => [x[0] > 0 ? -x[0] : -Infinity, [-1]], [1], {
      stepSize: 0.3,
      numSteps: 5,
    });
    const { chain } = sampler.drawSamples({ seed: 4, numSamples: 4000, thinSize: 4 });
    expect(chain.every(([v]) => v > 0)).toBe(true);
    expect(Math.abs(meanOf(chain.map((r) => r[0])) - 1)).toBeLessThan(0.15);
  });

  it.each(python.diagnostics.map((c) => [`${c.chains.length} chains`, c] as const))(
    'diagnostics of %s',
    (_, c) => {
      const sampler = hmcSampler((x) => [-(x[0] ** 2) / 2, [-x[0]]], [0]);
      const [d] = sampler.diagnostics(
        c.chains.map((v) => v.map((x) => [x])),
        { maxLag: 60 }
      );
      expectNear(d.ess, c.ess, 1e-10, 'ess');
      expectNear(d.rhat, c.rhat ?? NaN, 1e-12, 'rhat');
      expectNear(d.mean, c.mean, 1e-12);
      expectNear(d.sd, c.sd, 1e-13);
      expectNear(d.mcse, c.sd / Math.sqrt(c.ess), 1e-10);
      expectNear(d.q5, c.q5, 1e-13);
      expectNear(d.q95, c.q95, 1e-13);
    }
  );

  it('checks its arguments', () => {
    expect(() => hmcSampler(logpdf, [NaN, 0])).toThrow(RangeError);
    expect(() => hmcSampler(logpdf, [0, 0], { stepSize: 0 })).toThrow(RangeError);
    expect(() => hmcSampler(logpdf, [0, 0], { massVector: [1] })).toThrow(RangeError);
    expect(() =>
      hmcSampler(
        wrongType((x: number[]) => -x[0]),
        [0]
      )
    ).toThrow(TypeError);
    expect(() => hmcSampler(() => [NaN, [0]], [0])).toThrow(RangeError);
  });
});
