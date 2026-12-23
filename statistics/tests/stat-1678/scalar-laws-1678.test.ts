/**
 * The scalar distribution functions that existed before #1678, against mpmath (80 digits,
 * `reference-values/scalar-laws-1678-ref.py`). The arguments cover the ranges where the first
 * versions failed: far tails, large noncentralities and shapes, narrow truncation intervals.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as statistics from '../../src/analysis.js';

interface Case {
  args: (number | string)[];
  want: number;
}
interface Reference {
  functions: Record<string, Case[]>;
  power: { args: number[]; alternative: 'two-sided' | 'larger' | 'smaller'; want: number }[];
}

const REF = JSON.parse(
  readFileSync(new URL('./reference-values/scalar-laws-1678-ref.json', import.meta.url), 'utf8')
) as Reference;
const API: Record<string, unknown> = { ...statistics };
const call = (name: string, args: (number | string)[]): number =>
  (API[name] as (...a: number[]) => number)(...args.map(Number));

function expectRelative(got: number, want: number, tolerance: number, label: string): void {
  const error = want === 0 ? Math.abs(got) : Math.abs(got / want - 1);
  expect(error, `${label}: got ${got}, want ${want}`).toBeLessThanOrEqual(tolerance);
}

describe('scalar distribution functions against mpmath', () => {
  for (const [name, cases] of Object.entries(REF.functions)) {
    it(name, () => {
      for (const { args, want } of cases) {
        expectRelative(call(name, args), want, 1e-12, `${name}(${args.join(', ')})`);
      }
    });
  }

  it('tTestPower', () => {
    for (const { args, alternative, want } of REF.power) {
      const [d, n, alpha] = args;
      const got = statistics.tTestPower(d, n, alpha, { alternative });
      // 1e-11: the critical value comes from the iterative inverse of the incomplete beta function.
      expectRelative(got, want, 1e-11, `tTestPower(${args.join(', ')}, ${alternative})`);
    }
  });

  it('noncentralChi2PDF of an array gives the scalar values', () => {
    const x = Float64Array.of(-1, 0, 1e-5, 500, 1100, Infinity, NaN);
    const got = statistics.noncentralChi2PDF(x, 5, 1000) as Float64Array;
    const want = Array.from(x, (v) => statistics.noncentralChi2PDF(v, 5, 1000) as number);
    expect(Array.from(got)).toEqual(want);
    expect(want.slice(0, 2)).toEqual([0, 0]);
    expect(want[4]).toBeGreaterThan(0);
  });
});

describe('scalar distribution functions at the limits of their arguments', () => {
  it('gives the limits of the noncentral laws', () => {
    expect(call('noncentralTCDF', ['Infinity', 3, 1])).toBe(1);
    expect(call('noncentralTCDF', ['-Infinity', 3, 1])).toBe(0);
    expect(call('noncentralTCDF', [1, 3, 'Infinity'])).toBe(0);
    expect(call('noncentralTCDF', [1, 'Infinity', 1])).toBeCloseTo(0.5, 15);
    expect(call('noncentralChi2CDF', ['Infinity', 3, 1])).toBe(1);
    expect(call('noncentralFCDF', ['Infinity', 3, 4, 1])).toBe(1);
    // An infinite denominator gives the noncentral chi-squared law over its degrees of freedom.
    expect(call('noncentralFCDF', [2, 3, 'Infinity', 4])).toBe(
      call('noncentralChi2CDF', [6, 3, 4])
    );
    expect(call('noncentralTCDF', [NaN, 3, 1])).toBeNaN();
  });

  it('rejects an argument that is not a number', () => {
    const calls: [string, unknown[]][] = [
      ['noncentralTCDF', ['a', 3, 1]],
      ['noncentralChi2CDF', [1, null, 1]],
      ['noncentralFCDF', [1, 2, 3, [4]]],
      ['vonMisesPDF', [0, 0, '2']],
    ];
    for (const [name, args] of calls) {
      expect(() => (API[name] as (...a: unknown[]) => unknown)(...args), name).toThrow(TypeError);
    }
  });

  it('keeps an increasing noncentral t CDF inside [0, 1]', () => {
    for (const [df, nc] of [
      [0.7, 0.3],
      [1, 2],
      [40, -6],
    ]) {
      let last = 0;
      for (let t = -20; t <= 20; t += 0.5) {
        const p = call('noncentralTCDF', [t, df, nc]);
        expect(p).toBeGreaterThanOrEqual(last);
        expect(p).toBeLessThanOrEqual(1);
        last = p;
      }
    }
  });

  it('gives a density of 0, not NaN, where the exponentials overflow', () => {
    expect(call('gevPDF', [-800, 0])).toBe(0);
    expect(call('gevPDF', ['-Infinity', 0])).toBe(0);
    expect(call('logisticPDF', ['-Infinity'])).toBe(0);
    expect(call('ricePDF', ['Infinity', 1, 1])).toBe(0);
    expect(call('nakagamiPDF', ['Infinity', 1, 1])).toBe(0);
  });

  it('gives infinite Cauchy quantiles at 0 and 1 and NaN outside [0, 1]', () => {
    expect(call('cauchyQuantile', [0])).toBe(-Infinity);
    expect(call('cauchyQuantile', [1])).toBe(Infinity);
    expect(call('cauchyQuantile', [0.5])).toBe(0);
    expect(call('cauchyQuantile', [-0.1])).toBeNaN();
    expect(call('cauchyQuantile', [2])).toBeNaN();
  });

  it('gives NaN for a parameter outside its range', () => {
    const calls: [string, number[]][] = [
      ['skewNormalPDF', [1, 2, 0, -1]],
      ['skewNormalCDF', [1, 2, 0, -1]],
      ['truncatedNormalPDF', [NaN, 0, 1]],
      ['truncatedNormalCDF', [0.5, 0, 1, 0, -1]],
      ['truncatedNormalMean', [0, 1, 0, -1]],
      ['inverseGammaPDF', [1, -1.5, 1]],
      ['inverseGammaCDF', [1, -1, 1]],
      ['gevCDF', [1, 0.2, 0, -1]],
      ['gevPDF', [1, 0.2, 0, -1]],
      ['ricePDF', [1, 1, -1]],
      ['cauchyPDF', [1, 0, -1]],
      ['cauchyCDF', [0, 0, -1]],
      ['laplacePDF', [1, 0, -1]],
      ['laplaceCDF', [1, 0, 0]],
      ['logisticPDF', [1, 0, -2]],
      ['logisticCDF', [1, 0, -2]],
    ];
    for (const [name, args] of calls) expect(call(name, args), name).toBeNaN();
  });

  it('gives the half-normal law for an infinite skewness', () => {
    expect(call('skewNormalCDF', [1, 'Infinity'])).toBeCloseTo(0.6826894921370859, 15);
    expect(call('skewNormalCDF', [-1, '-Infinity'])).toBeCloseTo(0.31731050786291415, 15);
    expect(call('skewNormalCDF', [-1, 'Infinity'])).toBe(0);
  });
});
