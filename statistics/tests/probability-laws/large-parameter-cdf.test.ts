/**
 * Distribution functions at shapes from 1e3 to 1e8, both tails, against mpmath. The reference file
 * comes from `core/tests/special-functions/large-parameter-tails-ref.py`.
 *
 * Before the fix the series and the continued fractions stopped after 200 to 500 terms without a
 * sign: P(1e4, 9900) was 0.15729 and not 0.15865.
 */
import { describe, it, expect } from 'vitest';
import { binomialDist, chiSquaredDist, gammaDist, poissonDist, tDist } from '../../src/index.js';
import {
  bdtr,
  bdtrc,
  betaincinv,
  gammainccinv,
  gammaincinv,
  gdtr,
  gdtrc,
  studentTTwoSidedP,
} from '../../src/analysis.js';
import kernels, {
  betainc,
  gammainc,
  gammaincp,
} from '../../src/probability-laws/error-beta-gamma.js';
import reference from './large-parameter-cdf-ref.json' with { type: 'json' };

const { cases } = reference;

/** The relative error, or 0 for equal values and for two values below the normal range. */
function relativeError(got: number, want: number): number {
  if (got === want || (Math.abs(want) < 1e-300 && Math.abs(got) < 1e-299)) return 0;
  return Math.abs(got - want) / Math.abs(want);
}

/** Compare `[cdf, sf, logcdf, logsf]` of every case with the reference. */
function check(rows: number[][][], f: (args: number[]) => number[], tolerance: number): void {
  const bad: unknown[] = [];
  for (const [args, expected] of rows) {
    f(args).forEach((got, i) => {
      if (!(relativeError(got, expected[i]) < tolerance)) bad.push([args, i, got, expected[i]]);
    });
  }
  expect(bad).toEqual([]);
}

/** The four tail functions of a distribution at `x`. */
function tails(d: ReturnType<typeof gammaDist>, x: number): number[] {
  return [d.cdf(x), d.sf(x), d.logcdf(x), d.logsf(x)];
}

describe('distribution functions at large parameters', () => {
  it('chi-squared', () => {
    check(cases.chiSquared, ([df, x]) => tails(chiSquaredDist(df), x), 5e-13);
  });

  it('gamma', () => {
    check(cases.gamma, ([shape, rate, x]) => tails(gammaDist(shape, rate), x), 5e-13);
  });

  it('Poisson', () => {
    check(cases.poisson, ([rate, k]) => tails(poissonDist(rate), k), 5e-13);
  });

  it('binomial', () => {
    check(cases.binomial, ([n, p, k]) => tails(binomialDist(n, p), k), 5e-13);
  });

  it('bdtr and bdtrc', () => {
    check(cases.binomial, ([n, p, k]) => [bdtr(k, n, p), bdtrc(k, n, p)], 5e-13);
  });

  it('Student t', () => {
    check(cases.studentT, ([df, t]) => tails(tDist(df), t), 5e-13);
    check(cases.studentT, ([df, t]) => [tDist(df).cdf(t), studentTTwoSidedP(t, df) / 2], 5e-13);
  });

  it('gammaincinv and betaincinv', () => {
    // The refinement bisected away from a converged point: gammaincinv(1e3, 0.9) was 1044.67.
    check(cases.gammaincinv, ([a, y]) => [gammaincinv(a, y) as number], 1e-14);
    check(cases.betaincinv, ([a, b, y]) => [betaincinv(a, b, y) as number], 1e-14);
    const [[a, y], [x]] = cases.gammaincinv[2];
    expect(relativeError(gammainccinv(a, 1 - y), x)).toBeLessThan(1e-14);
  });

  it('gdtr and gdtrc are complementary', () => {
    check(cases.gdtr, ([a, b, x]) => [gdtr(a, b, x), gdtrc(a, b, x)], 5e-13);
    for (const [[a, b, x]] of cases.gdtr) {
      expect(Math.abs(gdtr(a, b, x) + gdtrc(a, b, x) - 1)).toBeLessThan(3e-16);
    }
  });

  it('the reported case', () => {
    // SciPy 1.18.1: gammainc(1e4, 9900), gammainc(5e5, 499500), gammainc(5e4, 49900)
    expect(gammainc(1e4, 9900)).toBeCloseTo(0.158651192193565, 13);
    expect(gammainc(5e5, 499500)).toBeCloseTo(0.2398232685401273, 13);
    expect(gammainc(5e4, 49900) + gammaincp(5e4, 49900)).toBeCloseTo(1, 15);
  });
});

describe('worker kernels at large parameters', () => {
  /** Evaluate a kernel in an own scope, as a worker does. */
  function evaluate(source: string): (x: number) => number {
    // eslint-disable-next-line no-new-func -- mirrors worker eval of serialized kernels
    return new Function(`return (${source})`)() as (x: number) => number;
  }

  it('equal the scalar functions', () => {
    const [, , p] = kernels.gammainc;
    const [, , q] = kernels.gammaincp;
    const [, , i] = kernels.betainc;
    for (const x of [500, 9900, 1e4, 1.1e4, 3e4]) {
      expect(evaluate(p(1e4))(x)).toBe(gammainc(1e4, x));
      expect(evaluate(q(1e4))(x)).toBe(gammaincp(1e4, x));
    }
    for (const x of [0.1, 0.4999, 0.5, 0.502]) {
      expect(evaluate(i(2e6, 2e6))(x)).toBe(betainc(2e6, 2e6, x));
      expect(evaluate(i(300, 200))(x)).toBe(betainc(300, 200, x));
    }
  });
});
