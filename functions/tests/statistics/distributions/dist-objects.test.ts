/**
 * Distribution Objects Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  chiSquaredQuantile,
  studentTQuantile,
  fQuantile,
} from '../../../src/statistics/distributions/cdf-quantile.js';
import {
  normalDist,
  betaDist,
  binomialDist,
  chiSquaredDist,
  exponentialDist,
  fDist,
  gammaDist,
  logNormalDist,
  poissonDist,
  tDist,
  uniformDist,
  weibullDist,
} from '../../../src/typed/dist-objects.js';

describe('Distribution Objects', () => {
  // ===========================================================================
  // normalDist
  // ===========================================================================
  describe('normalDist', () => {
    const d = normalDist(0, 1);

    it('should have correct mean and variance', () => {
      expect(d.mean).toBe(0);
      expect(d.variance).toBe(1);
    });

    it('pdf at mean should be ~0.3989', () => {
      expect(d.pdf(0)).toBeCloseTo(0.39894228, 5);
    });

    it('cdf at 0 should be 0.5', () => {
      expect(d.cdf(0)).toBeCloseTo(0.5, 5);
    });

    it('cdf at 1.96 should be ~0.975', () => {
      expect(d.cdf(1.96)).toBeCloseTo(0.975, 2);
    });

    it('quantile(0.5) should be 0', () => {
      expect(d.quantile(0.5)).toBeCloseTo(0, 3);
    });

    it('quantile(0.975) should be ~1.96', () => {
      expect(d.quantile(0.975)).toBeCloseTo(1.96, 1);
    });

    it('should support custom mu and sigma', () => {
      const d2 = normalDist(10, 2);
      expect(d2.mean).toBe(10);
      expect(d2.variance).toBe(4);
      expect(d2.cdf(10)).toBeCloseTo(0.5, 5);
    });

    it('sample should return a number', () => {
      expect(typeof d.sample()).toBe('number');
    });

    it('should throw for sigma <= 0', () => {
      expect(() => normalDist(0, 0)).toThrow();
    });
  });

  // ===========================================================================
  // betaDist
  // ===========================================================================
  describe('betaDist', () => {
    const d = betaDist(2, 5);

    it('should have correct mean', () => {
      expect(d.mean).toBeCloseTo(2 / 7, 5);
    });

    it('pdf should be 0 outside [0,1]', () => {
      expect(d.pdf(-0.1)).toBe(0);
      expect(d.pdf(1.1)).toBe(0);
    });

    it('cdf(0) = 0 and cdf(1) = 1', () => {
      expect(d.cdf(0)).toBe(0);
      expect(d.cdf(1)).toBe(1);
    });

    it('quantile should invert cdf', () => {
      const p = 0.5;
      const x = d.quantile(p);
      expect(d.cdf(x)).toBeCloseTo(p, 2);
    });

    it('should throw for non-positive params', () => {
      expect(() => betaDist(0, 1)).toThrow();
    });
  });

  // ===========================================================================
  // binomialDist
  // ===========================================================================
  describe('binomialDist', () => {
    const d = binomialDist(10, 0.5);

    it('should have correct mean', () => {
      expect(d.mean).toBe(5);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBe(2.5);
    });

    it('pdf(5) should be the mode', () => {
      expect(d.pdf(5)).toBeCloseTo(0.24609375, 5);
    });

    it('pdf should return 0 for non-integer', () => {
      expect(d.pdf(1.5)).toBe(0);
    });

    it('cdf(10) should be 1', () => {
      expect(d.cdf(10)).toBeCloseTo(1, 10);
    });

    it('quantile should return integer', () => {
      expect(Number.isInteger(d.quantile(0.5))).toBe(true);
    });

    it('should throw for invalid p', () => {
      expect(() => binomialDist(10, 1.5)).toThrow();
    });
  });

  // ===========================================================================
  // chiSquaredDist
  // ===========================================================================
  describe('chiSquaredDist', () => {
    const d = chiSquaredDist(3);

    it('should have correct mean', () => {
      expect(d.mean).toBe(3);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBe(6);
    });

    it('cdf(0) should be 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('cdf should increase with x', () => {
      expect(d.cdf(1)).toBeLessThan(d.cdf(5));
    });

    it('pdf should be non-negative', () => {
      expect(d.pdf(1)).toBeGreaterThan(0);
      expect(d.pdf(-1)).toBe(0);
    });

    it('should throw for k <= 0', () => {
      expect(() => chiSquaredDist(0)).toThrow();
    });
  });

  // ===========================================================================
  // exponentialDist
  // ===========================================================================
  describe('exponentialDist', () => {
    const d = exponentialDist(2);

    it('should have correct mean', () => {
      expect(d.mean).toBe(0.5);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBe(0.25);
    });

    it('pdf(0) = lambda', () => {
      expect(d.pdf(0)).toBe(2);
    });

    it('cdf(0) = 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('quantile should invert cdf', () => {
      const x = d.quantile(0.5);
      expect(d.cdf(x)).toBeCloseTo(0.5, 5);
    });

    it('should throw for lambda <= 0', () => {
      expect(() => exponentialDist(0)).toThrow();
    });
  });

  // ===========================================================================
  // fDist
  // ===========================================================================
  describe('fDist', () => {
    const d = fDist(5, 10);

    it('should have correct mean', () => {
      expect(d.mean).toBeCloseTo(10 / 8, 5);
    });

    it('pdf should be non-negative', () => {
      expect(d.pdf(1)).toBeGreaterThan(0);
      expect(d.pdf(-1)).toBe(0);
    });

    it('cdf(0) should be 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('should throw for non-positive dof', () => {
      expect(() => fDist(0, 10)).toThrow();
    });
  });

  // ===========================================================================
  // gammaDist
  // ===========================================================================
  describe('gammaDist', () => {
    const d = gammaDist(2, 1);

    it('should have correct mean', () => {
      expect(d.mean).toBe(2);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBe(2);
    });

    it('pdf should be non-negative', () => {
      expect(d.pdf(1)).toBeGreaterThan(0);
      expect(d.pdf(-1)).toBe(0);
    });

    it('cdf(0) should be 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('should throw for non-positive params', () => {
      expect(() => gammaDist(0, 1)).toThrow();
    });
  });

  // ===========================================================================
  // logNormalDist
  // ===========================================================================
  describe('logNormalDist', () => {
    const d = logNormalDist(0, 1);

    it('should have correct mean', () => {
      expect(d.mean).toBeCloseTo(Math.exp(0.5), 5);
    });

    it('pdf should be 0 for x <= 0', () => {
      expect(d.pdf(0)).toBe(0);
      expect(d.pdf(-1)).toBe(0);
    });

    it('cdf(0) should be 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('quantile should invert cdf', () => {
      const x = d.quantile(0.5);
      expect(d.cdf(x)).toBeCloseTo(0.5, 2);
    });
  });

  // ===========================================================================
  // poissonDist
  // ===========================================================================
  describe('poissonDist', () => {
    const d = poissonDist(5);

    it('should have correct mean', () => {
      expect(d.mean).toBe(5);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBe(5);
    });

    it('pdf(5) should be positive', () => {
      expect(d.pdf(5)).toBeGreaterThan(0);
    });

    it('pdf should return 0 for non-integer', () => {
      expect(d.pdf(1.5)).toBe(0);
    });

    it('cdf should be monotone', () => {
      expect(d.cdf(3)).toBeLessThan(d.cdf(7));
    });

    it('should throw for lambda <= 0', () => {
      expect(() => poissonDist(0)).toThrow();
    });
  });

  // ===========================================================================
  // tDist
  // ===========================================================================
  describe('tDist', () => {
    const d = tDist(10);

    it('should have mean 0', () => {
      expect(d.mean).toBe(0);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBeCloseTo(10 / 8, 5);
    });

    it('pdf should be symmetric', () => {
      expect(d.pdf(1)).toBeCloseTo(d.pdf(-1), 10);
    });

    it('cdf(0) should be 0.5', () => {
      expect(d.cdf(0)).toBeCloseTo(0.5, 3);
    });

    it('quantile(0.5) should be ~0', () => {
      expect(d.quantile(0.5)).toBeCloseTo(0, 3);
    });

    it('should throw for nu <= 0', () => {
      expect(() => tDist(0)).toThrow();
    });
  });

  // ===========================================================================
  // uniformDist
  // ===========================================================================
  describe('uniformDist', () => {
    const d = uniformDist(0, 10);

    it('should have correct mean', () => {
      expect(d.mean).toBe(5);
    });

    it('should have correct variance', () => {
      expect(d.variance).toBeCloseTo(100 / 12, 5);
    });

    it('pdf should be 1/range inside', () => {
      expect(d.pdf(5)).toBe(0.1);
    });

    it('pdf should be 0 outside', () => {
      expect(d.pdf(-1)).toBe(0);
      expect(d.pdf(11)).toBe(0);
    });

    it('cdf should be linear', () => {
      expect(d.cdf(5)).toBeCloseTo(0.5, 10);
    });

    it('quantile should invert cdf', () => {
      expect(d.quantile(0.5)).toBeCloseTo(5, 10);
    });

    it('should throw for b <= a', () => {
      expect(() => uniformDist(5, 5)).toThrow();
    });
  });

  // ===========================================================================
  // weibullDist
  // ===========================================================================
  describe('weibullDist', () => {
    const d = weibullDist(2, 1);

    it('should have positive mean', () => {
      expect(d.mean).toBeGreaterThan(0);
    });

    it('pdf should be 0 for x < 0', () => {
      expect(d.pdf(-1)).toBe(0);
    });

    it('cdf(0) should be 0', () => {
      expect(d.cdf(0)).toBe(0);
    });

    it('quantile should invert cdf', () => {
      const x = d.quantile(0.5);
      expect(d.cdf(x)).toBeCloseTo(0.5, 5);
    });

    it('should throw for non-positive params', () => {
      expect(() => weibullDist(0, 1)).toThrow();
    });
  });
});

// Regression tests for #1592 (STAT-BUG-1): quantile inversion in the tails and the chi-square
// sampler for non-integer degrees of freedom. Reference quantiles come from SciPy (version
// recorded in the fixture), generated by functions/tests/fixtures/dist-quantile-tails-1592-scipy-ref.py.
type QuantileRow = [string, number, number, number, number];
const quantileFixture = JSON.parse(
  readFileSync(
    new URL('../../fixtures/dist-quantile-tails-1592-scipy-ref.json', import.meta.url),
    'utf8'
  )
) as { scipy: string; repros: QuantileRow[]; sweep: QuantileRow[] };

function distQuantileOf(name: string, p: number, a: number, b: number): number {
  switch (name) {
    case 'chi':
      return chiSquaredDist(a).quantile(p);
    case 't':
      return tDist(a).quantile(p);
    case 'F':
      return fDist(a, b).quantile(p);
    case 'gamma':
      return gammaDist(a, { scale: b }).quantile(p);
    case 'beta':
      return betaDist(a, b).quantile(p);
    default:
      throw new Error(`unknown distribution ${name}`);
  }
}

/**
 * Relative error against the SciPy value. A beta quantile above 1/2 is compared through its
 *
 */
function relativeError(actual: number, expected: number): number {
  if (expected === 0) return Math.abs(actual - expected);
  return Math.abs(actual - expected) / Math.abs(expected);
}

describe('#1592 distribution quantile tails', () => {
  it('records the SciPy version of the reference fixture', () => {
    expect(quantileFixture.scipy).toBe('1.18.1');
  });

  it('BUG-01: chi-square quantiles in the lower tail', () => {
    expect(Math.abs(chiSquaredQuantile(0.05, 3) / 0.3518463177492714 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(chiSquaredQuantile(0.01, 4) / 0.2971094805065319 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(chiSquaredDist(3).quantile(0.05) / 0.3518463177492714 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(chiSquaredDist(4).quantile(0.01) / 0.2971094805065319 - 1)).toBeLessThan(1e-12);
  });

  it('BUG-02: t and F quantiles beyond the old ±1000 bracket', () => {
    expect(Math.abs(tDist(1).quantile(0.9999) / 3183.0987571185 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(studentTQuantile(0.9999, 1) / 3183.0987571185 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(fDist(1, 1).quantile(0.99) / 4052.1806954768 - 1)).toBeLessThan(1e-12);
    expect(Math.abs(fQuantile(0.99, 1, 1) / 4052.1806954768 - 1)).toBeLessThan(1e-12);
    // The lower t tail mirrors the upper one, and extreme tails go far past 1000.
    expect(Math.abs(tDist(1).quantile(0.0001) + 3183.0987571185)).toBeLessThan(1e-8);
    expect(Math.abs(tDist(1).quantile(1 - 1e-12) / 318316927901.77966 - 1)).toBeLessThan(1e-9);
    expect(fDist(1, 1).quantile(1 - 1e-10)).toBeGreaterThan(4e19);
  });

  it('BUG-03: gamma and beta quantiles below the old absolute stop and 1e-15 clamp', () => {
    expect(Math.abs(gammaDist(0.3, 1).quantile(1e-4) / 3.2364402266e-14 - 1)).toBeLessThan(1e-9);
    expect(Math.abs(betaDist(0.5, 0.5).quantile(1e-8) / 2.4674011003e-16 - 1)).toBeLessThan(1e-9);
    const tiny = betaDist(0.5, 0.5).quantile(1e-20);
    expect(tiny).toBeGreaterThan(0);
    expect(tiny).toBeLessThan(1e-30);
    expect(Math.abs(betaDist(0.5, 0.5).cdf(tiny) / 1e-20 - 1)).toBeLessThan(1e-9);
  });

  it('matches the SciPy repro values', () => {
    for (const [name, p, a, b, ref] of quantileFixture.repros) {
      const v = distQuantileOf(name, p, a, b);
      expect(relativeError(v, ref), `${name} p=${p} a=${a} b=${b}`).toBeLessThan(1e-12);
    }
  });

  it('matches the SciPy sweep over tails and degrees of freedom', () => {
    expect(quantileFixture.sweep.length).toBeGreaterThan(500);
    for (const [name, p, a, b, ref] of quantileFixture.sweep) {
      const v = distQuantileOf(name, p, a, b);
      if (name === 'beta' && p > 0.5) {
        // Use the exact symmetry Q(p; a, b) = 1 - Q(1-p; b, a) with SciPy on the lower side.
        // x near 1 is a double whose spacing is 2^-52, so `1 - x` carries an absolute rounding
        // of up to 2^-53; compare `1 - x` within that plus a relative 1e-9.
        const lower = betaDist(b, a).quantile(1 - p);
        if (lower === 0) {
          expect(v).toBe(1);
          continue;
        }
        expect(
          Math.abs(1 - v - lower),
          `beta p=${p} a=${a} b=${b}: 1-v=${1 - v} vs ${lower}`
        ).toBeLessThanOrEqual(2 ** -53 + 1e-9 * lower);
        continue;
      }
      expect(relativeError(v, ref), `${name} p=${p} a=${a} b=${b}: ${v} vs ${ref}`).toBeLessThan(
        1e-9
      );
    }
  });

  const ps = [1e-12, 1e-8, 1e-4, 0.05, 0.5, 0.95, 0.9999, 1 - 1e-8];
  const dfs = [0.5, 1, 2.5, 3, 30, 1000];

  it('round trip cdf(quantile(p)) = p for chi-square, gamma and beta (lower tail)', () => {
    for (const p of ps.filter((p) => p <= 0.5)) {
      for (const k of dfs) {
        for (const [label, d] of [
          ['chi', chiSquaredDist(k)],
          ['gamma', gammaDist(k, { scale: 2 })],
          ['beta', betaDist(k, 0.5)],
          ['F', fDist(k, 2.5)],
          ['t', tDist(k)],
        ] as const) {
          const x = d.quantile(p);
          const back = d.cdf(x);
          expect(Math.abs(back - p) / p, `${label} p=${p} k=${k} x=${x}`).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('round trip in the upper tail uses the symmetry, so `1 - cdf` never rounds the tail', () => {
    for (const p of ps.filter((p) => p > 0.5)) {
      for (const k of dfs) {
        // t: sf(x) = cdf(-x).
        const tq = tDist(k).quantile(p);
        expect(Math.abs(tDist(k).cdf(-tq) - (1 - p)) / (1 - p), `t p=${p} k=${k}`).toBeLessThan(
          1e-9
        );
        // beta: sf(x; a, b) = cdf(1 - x; b, a).
        const bq = betaDist(k, 0.5).quantile(p);
        if (bq < 1) {
          // bq is rounded to a multiple of 2^-52 (spacing of doubles near 1), so `1 - bq`
          // can differ from the true `1 - Q` by up to 2^-53. Check that distance instead of the
          // tail probability, which a density singular at 1 amplifies.
          const lower = betaDist(0.5, k).quantile(1 - p);
          expect(
            Math.abs(1 - bq - lower),
            `beta p=${p} k=${k}: 1-q=${1 - bq} vs ${lower}`
          ).toBeLessThanOrEqual(2 ** -53 + 1e-9 * lower);
        }
        // chi-square(k) = Gamma(k/2, scale 2): the quantile agrees with the gamma quantile, and
        // the lower-tail check above already pins the gamma quantile.
        expect(chiSquaredDist(k).quantile(p)).toBe(gammaDist(k / 2, { scale: 2 }).quantile(p));
        // F(d1, d2) upper tail: 1 / F(d1, d2) is F(d2, d1), so Q_F(p; d1, d2) = 1 / Q_F(1-p; d2, d1).
        const fq = fDist(k, 2.5).quantile(p);
        const mirrored = 1 / fDist(2.5, k).quantile(1 - p);
        expect(Math.abs(fq / mirrored - 1), `F p=${p} k=${k}`).toBeLessThan(1e-9);
        // gamma upper tail: monotone and consistent with the cdf from below and above.
        const g = gammaDist(k, { scale: 2 });
        const gq = g.quantile(p);
        expect(g.cdf(gq * (1 + 1e-7))).toBeGreaterThanOrEqual(p - 1e-12);
        expect(g.cdf(gq * (1 - 1e-7))).toBeLessThanOrEqual(p + 1e-12);
      }
    }
  });

  it('keeps the boundary conventions', () => {
    expect(chiSquaredDist(3).quantile(0)).toBe(0);
    expect(chiSquaredDist(3).quantile(1)).toBe(Infinity);
    expect(gammaDist(2).quantile(0)).toBe(0);
    expect(fDist(2, 3).quantile(1)).toBe(Infinity);
    expect(tDist(3).quantile(0)).toBe(-Infinity);
    expect(tDist(3).quantile(1)).toBe(Infinity);
    expect(tDist(3).quantile(0.5)).toBe(0);
    expect(betaDist(2, 3).quantile(0)).toBe(0);
    expect(betaDist(2, 3).quantile(1)).toBe(1);
    expect(tDist(3).quantile(NaN)).toBeNaN();
    expect(betaDist(2, 3).quantile(NaN)).toBeNaN();
  });

  it('is monotone in p', () => {
    const d = gammaDist(0.7, { scale: 3 });
    let prev = -Infinity;
    for (let i = 1; i < 1000; i++) {
      const q = d.quantile(i / 1000);
      expect(q).toBeGreaterThanOrEqual(prev);
      prev = q;
    }
  });
});

describe('#1592 BUG-04 chi-square sampler', () => {
  const mean = (xs: Float64Array): number => {
    let s = 0;
    for (const x of xs) s += x;
    return s / xs.length;
  };
  const variance = (xs: Float64Array, m: number): number => {
    let s = 0;
    for (const x of xs) s += (x - m) ** 2;
    return s / (xs.length - 1);
  };

  it('has mean k and variance 2k for fractional and integer k', async () => {
    const n = 200000;
    for (const k of [0.5, 2.5, 7]) {
      const draws = await chiSquaredDist(k).sampleN(n, { seed: 12345 });
      const m = mean(draws);
      const v = variance(draws, m);
      expect(Math.abs(m - k), `mean k=${k}: ${m}`).toBeLessThan(4 * Math.sqrt((2 * k) / n));
      // Fourth central moment of chi-square(k) is 12k^2 + 48k.
      const sigma2 = 2 * k;
      const mu4 = 12 * k * k + 48 * k;
      const seVar = Math.sqrt((mu4 - sigma2 * sigma2) / n);
      expect(Math.abs(v - sigma2), `variance k=${k}: ${v}`).toBeLessThan(4 * seVar);
    }
  });

  it('sample() draws are non-negative and average to k for fractional k', () => {
    // sample() reads Math.random. A fixed stream makes the 4-sigma bound a fact of the sampler
    // and not of the run.
    let state = 1592;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    });
    try {
      const d = chiSquaredDist(1.5);
      const n = 100000;
      let s = 0;
      let min = Infinity;
      for (let i = 0; i < n; i++) {
        const x = d.sample() as number;
        min = Math.min(min, x);
        s += x;
      }
      expect(random.mock.calls.length).toBeGreaterThan(n);
      expect(min).toBeGreaterThanOrEqual(0);
      expect(Math.abs(s / n - 1.5)).toBeLessThan(4 * Math.sqrt(3 / n));
    } finally {
      random.mockRestore();
    }
  });

  it('seeded sampleN is deterministic', async () => {
    const a = await chiSquaredDist(2.5).sampleN(16, { seed: 7 });
    const b = await chiSquaredDist(2.5).sampleN(16, { seed: 7 });
    expect(Array.from(a)).toEqual(Array.from(b));
  });
});

describe('#1592 NaN distribution parameters', () => {
  it('quantiles return NaN for a NaN parameter, as the cdf does', () => {
    expect(chiSquaredDist(NaN).quantile(0.5)).toBeNaN();
    expect(betaDist(NaN, 2).quantile(0.5)).toBeNaN();
    expect(betaDist(2, NaN).quantile(0.5)).toBeNaN();
    expect(tDist(NaN).quantile(0.9)).toBeNaN();
    expect(fDist(NaN, 2).quantile(0.9)).toBeNaN();
    expect(fDist(2, NaN).quantile(0.9)).toBeNaN();
  });
});
