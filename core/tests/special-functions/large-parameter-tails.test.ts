/**
 * The incomplete gamma and beta functions at large parameters, against mpmath
 * (`large-parameter-tails-ref.py`).
 *
 * The bound is the measured error with a margin. The largest error is 1.2e-13, in tails near 1e-250,
 * where the rounding of an exponent of several hundred is the error of the result. For tails above
 * 1e-20 it is 1.8e-14 (gamma) and 6.2e-15 (beta).
 */
import { describe, it, expect } from 'vitest';
import {
  BETA_TAIL_KERNEL_DEPS,
  GAMMA_TAIL_KERNEL_DEPS,
  betaTail,
  betaincClosedScalar,
  betaincScalar,
  gammaUpperScalar,
  gammaincScalar,
  gammaincScaledLowerScalar,
  gammaincScaledUpperScalar,
  gammaincpScalar,
  incompleteBetaFraction,
  logBetaTail,
  logGammaTailLargeShape,
  poissonMassNearMode,
  upperGammaQ,
} from '../../src/special.js';
import { kernelSource } from '../../src/platform/worker-kernels.js';
import reference from './large-parameter-tails-ref.json' with { type: 'json' };

const TOLERANCE = 5e-13;

/** The relative error, or 0 for equal infinities and for two values below the normal range. */
function relativeError(got: number, want: number): number {
  if (got === want) return 0;
  if (Math.abs(want) < 1e-300) return Math.abs(got) < 1e-299 ? 0 : Infinity;
  return Math.abs(got - want) / Math.abs(want);
}

/** The cases whose error is not below the tolerance. */
function failures(
  cases: number[][][],
  functions: Record<string, (args: number[]) => number>
): unknown[] {
  const bad: unknown[] = [];
  for (const [args, expected] of cases) {
    Object.entries(functions).forEach(([name, f], i) => {
      const got = f(args);
      if (!(relativeError(got, expected[i]) < TOLERANCE)) bad.push([name, args, got, expected[i]]);
    });
  }
  return bad;
}

describe('incomplete gamma function at shapes from 100 to 1e12', () => {
  it('P, Q and their logarithms', () => {
    expect(
      failures(reference.cases.gamma, {
        gammaincScalar: ([a, x]) => gammaincScalar(a, x),
        gammaincpScalar: ([a, x]) => gammaincpScalar(a, x),
        logP: ([a, x]) => logGammaTailLargeShape(a, x, false),
        logQ: ([a, x]) => logGammaTailLargeShape(a, x, true),
      })
    ).toEqual([]);
  });

  it('upperGammaQ has the same value for every tolerance', () => {
    expect(upperGammaQ(1e4, 10100, 1e-14)).toBe(gammaincpScalar(1e4, 10100));
  });

  it('joins the series and the fraction below the shape 100', () => {
    for (const x of [40, 80, 99, 101, 130, 250]) {
      const below = gammaincScalar(100 - 1e-9, x);
      expect(relativeError(gammaincScalar(100, x), below)).toBeLessThan(3e-9);
      const upper = gammaincpScalar(100 - 1e-9, x);
      expect(relativeError(gammaincpScalar(100, x), upper)).toBeLessThan(3e-9);
    }
  });

  it('has the limits of the domain', () => {
    expect(gammaincScalar(1e4, 0)).toBe(0);
    expect(gammaincpScalar(1e4, 0)).toBe(1);
    expect(gammaincScalar(1e4, Infinity)).toBe(1);
    expect(gammaincpScalar(1e4, Infinity)).toBe(0);
    expect(gammaincScalar(Infinity, 3)).toBe(0);
    expect(gammaincpScalar(Infinity, 3)).toBe(1);
    expect(gammaincScalar(Infinity, Infinity)).toBeNaN();
    expect(gammaincScalar(1e4, NaN)).toBeNaN();
    expect(gammaincpScalar(1e4, NaN)).toBeNaN();
    expect(gammaincScalar(1e4, -1)).toBeNaN();
    expect(gammaincScalar(1e300, 1e300)).toBeCloseTo(0.5, 15);
  });
});

describe('forms with another scale', () => {
  it('the scaled tails do not lose the digits of their factor', () => {
    const cases = reference.cases.scaled.map((c) => c.map((v) => v.map(Number)));
    expect(
      failures(cases, {
        lower: ([a, x]) => gammaincScaledLowerScalar(a, x),
        upper: ([a, x]) => gammaincScaledUpperScalar(a, x),
      })
    ).toEqual([]);
  });

  it('gammaUpperScalar is finite also where Gamma(a) is not', () => {
    // The exponent (up to 1e3) is rounded: measured 1.5e-13.
    for (const [[a, x], [want]] of reference.cases.upperGamma) {
      expect(relativeError(gammaUpperScalar(a, x), want)).toBeLessThan(5e-13);
    }
  });

  it('the Poisson probability', () => {
    expect(poissonMassNearMode(0, 2)).toBe(Math.exp(-2));
    for (const [[m, rate], [want]] of reference.cases.poissonMass) {
      expect(relativeError(poissonMassNearMode(m, rate), want)).toBeLessThan(1e-14);
    }
  });
});

describe('incomplete beta function at large parameters', () => {
  it('both tails and the logarithm', () => {
    expect(
      failures(reference.cases.beta, {
        betaincScalar: ([a, b, x]) => betaincScalar(a, b, x),
        complement: ([a, b, x]) => betaTail(b, a, 1 - x, x),
        log: ([a, b, x]) => logBetaTail(a, b, x, 1 - x),
      })
    ).toEqual([]);
  });

  it('the other entry points agree', () => {
    for (const x of [0.49, 0.5, 0.503]) {
      const want = betaincScalar(1e4, 1e4, x);
      expect(betaincClosedScalar(x, 1e4, 1e4)).toBe(want);
      expect(incompleteBetaFraction(1e4, 1e4, x)).toBe(want);
    }
  });

  it('the median of a symmetric law is 1/2 for every size', () => {
    for (let a = 50; a < 1e300; a *= 1e3) {
      expect(Math.abs(betaincScalar(a, a, 0.5) - 0.5)).toBeLessThan(1e-14);
    }
  });

  it('has the limits of the domain', () => {
    expect(betaincScalar(1e4, 1e4, 0)).toBe(0);
    expect(betaincScalar(1e4, 1e4, 1)).toBe(1);
    expect(betaincScalar(1e4, 1e4, NaN)).toBeNaN();
    expect(betaincScalar(NaN, 1e4, 0.5)).toBeNaN();
    expect(betaincScalar(1e4, 1e4, 1.5)).toBeNaN();
  });
});

describe('worker kernels', () => {
  /** Evaluate a kernel in an own scope, as a worker does. */
  function evaluate(source: string): (x: number) => number {
    // eslint-disable-next-line no-new-func -- mirrors worker eval of serialized kernels
    return new Function(`return (${source})`)() as (x: number) => number;
  }

  it('hold every function that the large parameters need', () => {
    const gammaDeps = [...GAMMA_TAIL_KERNEL_DEPS, upperGammaQ, gammaincScalar, gammaincpScalar];
    const betaDeps = [...BETA_TAIL_KERNEL_DEPS, incompleteBetaFraction, betaincScalar];
    const p = evaluate(kernelSource(gammaDeps, '(x) => gammaincScalar(1e4, x)'));
    const q = evaluate(kernelSource(gammaDeps, '(x) => gammaincpScalar(1e4, x)'));
    for (const x of [100, 9900, 1e4, 10100, 5e4]) {
      expect(p(x)).toBe(gammaincScalar(1e4, x));
      expect(q(x)).toBe(gammaincpScalar(1e4, x));
    }
    for (const [a, b] of [
      [3e6, 3e6],
      [1e4, 3e3],
      [1e4, 0.05],
      [0.05, 1e4],
      [200, 0.1],
    ]) {
      const f = evaluate(kernelSource(betaDeps, `(x) => betaincScalar(${a}, ${b}, x)`));
      for (const x of [1e-6, 0.5, 0.77, 0.999, 0.99999]) expect(f(x)).toBe(betaincScalar(a, b, x));
    }
  });
});
