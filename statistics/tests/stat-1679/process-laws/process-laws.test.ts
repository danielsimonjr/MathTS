/**
 * Laws of a Markov chain or a Poisson process, issue #1679 (process-1679-ref.py).
 */
import { describe, it, expect } from 'vitest';
import { DomainError } from '@danielsimonjr/mathts-core';
import oracle from './process-1679-ref.json' with { type: 'json' };
import {
  compoundPoissonDist,
  ContinuousMarkovProcess,
  coxianDist,
  DiscreteMarkovProcess,
  exponentialDist,
  firstPassageTimeDist,
  gammaDist,
  geometricDist,
  hypoexponentialDist,
  inverseGammaDist,
  normalDist,
  rvDiscrete,
  type Distribution,
  uniformDist,
} from '../../../src/analysis.js';
import {
  expectNear,
  ksBound,
  ksDistance,
  read,
  uniformStream,
  wrongType,
} from '../../stat-1677/oracle-helpers.js';

interface Shape {
  mean: number | string;
  variance: number | string;
  skewness: number | string;
  kurtosis: number | string;
}

function expectMoments(d: Distribution, c: Shape, relative = 1e-11): void {
  expectNear(d.mean, c.mean, relative, 'mean');
  expectNear(d.variance, c.variance, relative, 'variance');
  expectNear(d.skewness, c.skewness, 10 * relative, 'skewness');
  expectNear(d.kurtosis, c.kurtosis, 10 * relative, 'kurtosis');
}

function expectSamples(d: Distribution, count = 3000): void {
  const uniform = uniformStream(17);
  const sample = Array.from({ length: count }, () => Number(d.sampleWith?.(uniform)));
  if (d.kind === 'continuous' && d.pdf(0) < 1e-3) {
    expect(ksDistance(sample, d.cdf)).toBeLessThan(ksBound(count));
    return;
  }
  for (const p of [0.1, 0.5, 0.9, 0.99]) {
    const x = d.quantile(p);
    const fraction = sample.filter((v) => v <= x).length / count;
    expect(Math.abs(fraction - d.cdf(x))).toBeLessThan(ksBound(count));
  }
}

interface PhaseCase extends Shape {
  t: number[];
  pdf: number[];
  cdf: number[];
  sf: number[];
}

function expectPhaseType(d: Distribution, c: PhaseCase): void {
  c.t.forEach((t, i) => {
    expectNear(d.pdf(t), c.pdf[i], 1e-12, `pdf(${t})`);
    expectNear(d.logpdf(t), Math.log(c.pdf[i]), 1e-11, `logpdf(${t})`, 1e-12);
    expectNear(d.cdf(t), c.cdf[i], 1e-12, `cdf(${t})`);
    expectNear(d.sf(t), c.sf[i], 1e-12, `sf(${t})`);
    // The inverse of a distribution function near 1 loses digits of p.
    if (c.cdf[i] < 0.999) expectNear(d.quantile(c.cdf[i]), t, 1e-10, `quantile(${c.cdf[i]})`);
    expectNear(d.isf(c.sf[i]), t, 1e-9, `isf(${c.sf[i]})`);
  });
  expectMoments(d, c);
  expect(d.pdf(d.mode)).toBeGreaterThanOrEqual(Math.max(...c.pdf) * (1 - 1e-12));
  expect(d.pdf(d.mode * 1.01)).toBeLessThanOrEqual(d.pdf(d.mode) * (1 + 1e-12));
  expect(d.support()).toEqual([0, Infinity]);
  expectSamples(d);
}

describe('coxianDist', () => {
  it.each(oracle.coxian.map((c) => [JSON.stringify([c.alphas, c.rates]), c] as const))(
    '%s',
    (_, c) => expectPhaseType(coxianDist(c.alphas, c.rates), c)
  );

  it('contains the hypoexponential and the exponential laws', () => {
    expectNear(
      coxianDist([1, 1], [1, 2, 3]).cdf(1.7),
      hypoexponentialDist([1, 2, 3]).cdf(1.7),
      1e-13
    );
    expectNear(coxianDist([0, 1], [2, 5, 6]).sf(1.7), exponentialDist(2).sf(1.7), 1e-14);
  });

  it('checks its arguments', () => {
    expect(() => coxianDist([0.5], [1])).toThrow(RangeError);
    expect(() => coxianDist([1.5], [1, 2])).toThrow(RangeError);
    expect(() => coxianDist([0.5], [1, 0])).toThrow(RangeError);
    expect(() => coxianDist([], [])).toThrow(RangeError);
    expect(() => coxianDist(wrongType('a'), [1, 2])).toThrow(TypeError);
  });
});

describe('firstPassageTimeDist', () => {
  it.each(oracle.continuousPassage.map((c, i) => [i, c] as const))(
    'continuous-time chain %i',
    (_, c) => {
      expectPhaseType(firstPassageTimeDist(ContinuousMarkovProcess(c.start, c.Q), c.targets), c);
    }
  );

  it.each(oracle.discretePassage.map((c, i) => [i, c] as const))(
    'discrete-time chain %i',
    (_, c) => {
      const d = firstPassageTimeDist(DiscreteMarkovProcess(c.start, c.P), c.targets);
      c.n.forEach((n, i) => {
        expectNear(d.pmf?.(n), c.pmf[i], 1e-13, `pmf(${n})`);
        expectNear(d.cdf(n), c.cdf[i], 1e-13, `cdf(${n})`);
        expectNear(d.sf(n), c.sf[i], 1e-13, `sf(${n})`);
        expectNear(d.logsf(n), Math.log(c.sf[i]), 1e-12, `logsf(${n})`);
        if (n < 20 && c.cdf[i] > 0) expect(d.quantile(c.cdf[i] * (1 - 1e-12))).toBe(n);
      });
      expectMoments(d, c);
      expect(d.mode).toBe(c.mode);
      expectNear(d.entropy(), c.entropy, 1e-9, 'entropy');
      expectSamples(d);
    }
  );

  it('handles a walk that must end and a fixed time', () => {
    // 0 -> 1 -> 2 -> 0: the first return to 0 takes 3 steps.
    const ring = DiscreteMarkovProcess(0, [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0],
    ]);
    const d = firstPassageTimeDist(ring, 0);
    expect(d.support()).toEqual([3, 3]);
    expect([d.pmf?.(3), d.pmf?.(2), d.mean, d.variance, d.mode]).toEqual([1, 0, 3, 0, 3]);
    // A return after one step counts.
    const lazy = DiscreteMarkovProcess(0, [
      [0.5, 0.5],
      [0.5, 0.5],
    ]);
    expect(firstPassageTimeDist(lazy, 0).pmf?.(1)).toBe(0.5);
  });

  it('keeps the far tail and long times', () => {
    const rare = firstPassageTimeDist(
      DiscreteMarkovProcess(0, [
        [1 - 2 ** -30, 2 ** -30],
        [0, 1],
      ]),
      1
    );
    expectNear(rare.mean, 2 ** 30, 1e-12);
    const n = 1e12;
    // Repeated squaring rounds 40 times; the last roundings count 1e12 times: measured 5e-10.
    expectNear(rare.logsf(n), n * Math.log1p(-(2 ** -30)), 1e-8);
    expectNear(rare.cdf(7), -Math.expm1(7 * Math.log1p(-(2 ** -30))), 1e-13);
  });

  it('refuses a passage that is not certain', () => {
    const trap = DiscreteMarkovProcess(0, [
      [0.5, 0.25, 0.25],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(() => firstPassageTimeDist(trap, 2)).toThrow(RangeError);
    expect(firstPassageTimeDist(trap, [1, 2]).mean).toBe(2);
    expect(() => firstPassageTimeDist(trap, 3)).toThrow(RangeError);
    expect(() => firstPassageTimeDist(trap, [])).toThrow(RangeError);
    expect(() => firstPassageTimeDist(wrongType({}), 0)).toThrow(TypeError);
  });
});

const JUMPS: Record<string, (args: never) => Distribution> = {
  gamma: ([shape, rate]: [number, number]) => gammaDist(shape, rate),
  uniform: ([a, b]: [number, number]) => uniformDist(a, b),
  normal: ([mu, sigma]: [number, number]) => normalDist(mu, sigma),
  levy: () => inverseGammaDist(0.5, 0.5),
  geometric: ([p]: [number]) => geometricDist(p),
  table: ([values, probs]: [number[], number[]]) => rvDiscrete({ values, probs }),
};

describe('compoundPoissonDist', () => {
  it.each(
    oracle.compound.map((c) => [`${c.jump}(${JSON.stringify(c.args)}), ${c.lambda}`, c] as const)
  )('%s', (_, c) => {
    const d = compoundPoissonDist(c.lambda, JUMPS[c.jump](c.args as never));
    // Continuous jumps: the panels are resolved to 1e-12 each.
    const tolerance = d.kind === 'discrete' ? 1e-12 : 1e-10;
    c.x.forEach((x, i) => {
      expectNear(d.pdf(x), c.pdf[i], tolerance, `pdf(${x})`);
      expectNear(d.cdf(x), c.cdf[i], tolerance, `cdf(${x})`);
      expectNear(d.sf(x), c.sf[i], tolerance, `sf(${x})`);
      if (d.kind === 'continuous' && c.sf[i] < 0.5) {
        expectNear(d.isf(c.sf[i]), x, 1e-8, `isf(${c.sf[i]})`);
      }
    });
    if (Number.isFinite(read(c.mean))) expectMoments(d, c, 1e-10);
    expectSamples(d);
  });

  it('has an atom at 0', () => {
    const d = compoundPoissonDist(2, normalDist(1, 1));
    expect(d.pdf(0)).toBeCloseTo(Math.exp(-2), 15);
    expect(d.mode).toBe(0);
    expect(d.quantile(d.cdf(0) - 0.01)).toBe(0);
    expectNear(d.cdf(0) - d.cdf(-1e-300), Math.exp(-2), 1e-12);
    expectNear(
      d.expect(() => 1),
      1,
      1e-9
    );
    expectNear(
      d.expect((x) => x * x),
      d.variance + d.mean ** 2,
      1e-8
    );
    expect(d.support()).toEqual([-Infinity, Infinity]);
    expect(compoundPoissonDist(2, exponentialDist(1)).support()).toEqual([0, Infinity]);
  });

  it('checks its arguments', () => {
    expect(() => compoundPoissonDist(0, normalDist(0, 1))).toThrow(DomainError);
    expect(() => compoundPoissonDist(wrongType({}), normalDist(0, 1))).toThrow(TypeError);
    expect(() => compoundPoissonDist(1, wrongType(3))).toThrow(TypeError);
    expect(() => compoundPoissonDist(1e4, normalDist(0, 1))).toThrow(RangeError);
    expect(() =>
      compoundPoissonDist(1, rvDiscrete({ values: [0.5, 1], probs: [0.5, 0.5] }))
    ).toThrow(RangeError);
  });
});
