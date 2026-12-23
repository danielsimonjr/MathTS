/**
 * `copulafit` and `bootci` (#1687) against `copula-bootstrap-1687-ref.json`: mpmath roots of the
 * score equations, NumPy percentiles and the levels of `scipy.stats.bootstrap`. Octave has neither
 * function.
 */
import { describe, it, expect } from 'vitest';
import {
  bootci,
  bootstrp,
  copulacdf,
  copulafit,
  copularnd,
  type BootciType,
  type StudentCopulaFit,
} from '../../src/analysis.js';
import { relClose } from '../stat-1678/compare.js';
import ref from './fit-references/copula-bootstrap-1687-ref.json' with { type: 'json' };

const alpha = 0.1;

function allClose(actual: readonly number[], expected: readonly number[], rel: number, at: string) {
  expect(actual.length, at).toBe(expected.length);
  actual.forEach((v, i) => relClose(v, expected[i], rel, `${at}[${i}]`));
}

describe('copulafit (#1687) vs mpmath', () => {
  ref.one.forEach((row, index) => {
    it(`${row.family} #${index}`, () => {
      const fit = copulafit(row.family as 'Clayton', row.u, { alpha });
      relClose(fit.param, row.param, 1e-10, 'param');
      allClose(fit.paramci, row.paramci, 1e-9, 'limits');
      relClose(fit.negativeLogLikelihood, row.nll, 1e-12, 'likelihood');
    });
  });
  ref.gaussian.forEach((row, index) => {
    it(`Gaussian #${index}`, () => {
      const fit = copulafit('Gaussian', row.u);
      allClose(fit.rho.flat(), row.rho.flat(), 1e-10, 'rho');
      relClose(fit.negativeLogLikelihood, row.nll, 1e-12, 'likelihood');
      const fast = copulafit('Gaussian', row.u, { method: 'ApproximateML' });
      allClose(fast.rho.flat(), row.approximate.flat(), 1e-12, 'approximate rho');
      expect(fast.negativeLogLikelihood).toBeGreaterThan(fit.negativeLogLikelihood);
    });
  });
  ref.student.forEach((row, index) => {
    const check = (
      fit: StudentCopulaFit,
      expected: { rho: number[][]; nu: number; nll: number }
    ) => {
      relClose(fit.nu, expected.nu, 1e-9, 'nu');
      allClose(fit.rho.flat(), expected.rho.flat(), 1e-9, 'rho');
      relClose(fit.negativeLogLikelihood, expected.nll, 1e-11, 'likelihood');
    };
    it(`t #${index}`, () => {
      const fit = copulafit('t', row.u, { alpha });
      check(fit, row);
      // A second difference quotient (measured error: 2.5e-10).
      allClose(fit.nuci, row.nuci, 1e-8, 'nuci');
      check(copulafit('t', row.u, { method: 'ApproximateML' }), row.approximate);
    });
  });
});

describe('copulafit (#1687): limits and errors', () => {
  const negative = ref.one[2].u.map(([a, b]) => [a, Number((1 - b).toFixed(6))]);
  it('gives independence for negative dependence', () => {
    for (const [family, value] of [
      ['Clayton', 0],
      ['Gumbel', 1],
    ] as const) {
      const fit = copulafit(family, negative);
      expect(fit.param).toBe(value);
      expect(fit.paramci).toEqual([NaN, NaN]);
      expect(Math.abs(fit.negativeLogLikelihood)).toBeLessThan(1e-12);
    }
  });
  it('gives nu = Infinity where a Gaussian copula is best', () => {
    // NumPy drew these points; SciPy has a likelihood that grows with nu up to 16384.
    const u = ref.light;
    const fit = copulafit('t', u);
    expect(fit.nu).toBe(Infinity);
    expect(fit.nuci).toEqual([NaN, NaN]);
    const gaussian = copulafit('Gaussian', u);
    relClose(fit.negativeLogLikelihood, gaussian.negativeLogLikelihood, 1e-10, 'nll', 1e-12);
  });
  it('recovers the parameter of a large sample', () => {
    const u = copularnd('Clayton', 2, 2000, { seed: 7 }) as number[][];
    const { param, paramci } = copulafit('Clayton', u, { alpha: 0.001 });
    expect(paramci[0]).toBeLessThan(2);
    expect(paramci[1]).toBeGreaterThan(2);
    expect(copulacdf('Clayton', [[0.5, 0.5]], param)).toBeDefined();
  });
  it('throws clear errors', () => {
    const u = ref.gaussian[0].u;
    const run = copulafit as (family: unknown, u: unknown, options?: unknown) => unknown;
    expect(() => run('Joe', u)).toThrow(RangeError);
    expect(() => run(1, u)).toThrow(TypeError);
    expect(() => run('Gaussian', [])).toThrow(RangeError);
    expect(() => run('Gaussian', [[0.1, 0.2]])).toThrow(RangeError);
    expect(() => run('Gaussian', [[0.1], [0.2]])).toThrow(RangeError);
    expect(() => run('Clayton', [...u, [0, 0.5]])).toThrow(/in \(0, 1\)/);
    expect(() => run('Clayton', [...u, [NaN, 0.5]])).toThrow(RangeError);
    expect(() => run('Gaussian', u, { alpha: 2 })).toThrow(RangeError);
    expect(() => run('Gaussian', u, { method: 'EM' })).toThrow(RangeError);
    expect(() => run('Frank', u, { method: 'ApproximateML' })).toThrow(RangeError);
    expect(() => run('Gaussian', u, { nu: 3 })).toThrow(TypeError);
  });
});

describe('bootci (#1687)', () => {
  const { x, replicates, errors, own, stat } = ref.boot;
  const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const isData = (v: readonly number[]) => v.length === x.length && v.every((a, i) => a === x[i]);
  /** The values that NumPy drew, one for each resample; `f` for the data and the jackknife. */
  const replay = (values: readonly number[], f: (v: number[]) => number) => {
    let next = 0;
    return (v: number[]) => (v.length < x.length || isData(v) ? f(v) : values[next++]);
  };
  it('has the limits of NumPy and scipy.stats.bootstrap from the same replicates', () => {
    const run = (type: BootciType) => {
      const options = { alpha, type, seed: 3 };
      const { ci, bootstat } = bootci(
        replicates.length,
        replay(replicates, (v) => (isData(v) ? stat : mean(v))),
        x,
        type === 'stud' ? { ...options, stderr: replay(errors, () => own) } : options
      );
      expect(bootstat.flat()).toEqual(replicates);
      return ci.flat();
    };
    for (const type of ['norm', 'per', 'cper', 'bca', 'stud'] as const) {
      allClose(run(type), ref.boot[type], 1e-12, type);
    }
    expect(run('percentile')).toEqual(run('per'));
  });
  it('has the resamples of bootstrp and several statistics', () => {
    const both = (v: number[]) => [mean(v), Math.max(...v)];
    const { ci, bootstat } = bootci(300, both, x, { seed: 5 });
    expect(bootstat).toEqual(bootstrp(300, both, x, { seed: 5 }).bootstat);
    expect(ci.map((side) => side.length)).toEqual([2, 2]);
    expect(ci[0][0]).toBeLessThan(mean(x));
    expect(ci[1][0]).toBeGreaterThan(mean(x));
    expect(ci[1][1]).toBe(14.5);
  });
  it('resamples paired sets and nests the bootstrap for stud', () => {
    const y = x.map((v, i) => 3 * v + (i % 3));
    const slope = (a: number[], b: number[]) => {
      const [p, q] = [mean(a), mean(b)];
      return (
        a.reduce((acc, v, i) => acc + (v - p) * (b[i] - q), 0) /
        a.reduce((acc, v) => acc + (v - p) ** 2, 0)
      );
    };
    const options = { type: 'stud', nbootstd: 25, seed: 2 } as const;
    const { ci } = bootci(200, slope, { sets: [x, y] }, options);
    expect(ci[0][0]).toBeLessThan(3);
    expect(ci[1][0]).toBeGreaterThan(3);
    expect(ci[1][0] - ci[0][0]).toBeLessThan(0.5);
  });
  it('gives equal limits for a constant statistic', () => {
    for (const type of ['norm', 'per', 'cper', 'bca'] as const) {
      expect(bootci(50, () => 4, x, { type, seed: 1 }).ci).toEqual([[4], [4]]);
    }
  });
  it('throws clear errors', () => {
    const run = bootci as (...args: unknown[]) => unknown;
    expect(() => run(10, mean, [])).toThrow(RangeError);
    expect(() => run(10, mean, [1])).toThrow(RangeError);
    expect(() => run(0, mean, x)).toThrow(RangeError);
    expect(() => run(10, 'mean', x)).toThrow(TypeError);
    expect(() => run(10, () => 'a', x)).toThrow(TypeError);
    expect(() => run(10, mean, 5)).toThrow(TypeError);
    expect(() => run(10, mean, { sets: [x, [1]] })).toThrow(RangeError);
    expect(() => run(10, mean, x, { type: 'basic' })).toThrow(RangeError);
    expect(() => run(10, mean, x, { alpha: 0 })).toThrow(RangeError);
    expect(() => run(10, mean, x, { nbootstd: 5 })).toThrow(TypeError);
    expect(() => run(10, mean, x, { type: 'stud', nbootstd: 1 })).toThrow(RangeError);
    expect(() => run(10, mean, x, { type: 'stud', stderr: 1 })).toThrow(TypeError);
    expect(() => run(10, mean, x, { confidence: 0.9 })).toThrow(TypeError);
  });
});
