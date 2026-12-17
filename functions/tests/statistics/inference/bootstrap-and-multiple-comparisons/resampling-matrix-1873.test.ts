import { describe, expect, it } from 'vitest';
import {
  bootstrapCI,
  evaluate,
  jackknife,
  matrix,
  permutationTest,
} from '../../../../src/index.js';

const mean = (sample: number[]) => {
  expect(Array.isArray(sample)).toBe(true);
  return sample.reduce((sum, x) => sum + x, 0) / sample.length;
};
const difference = (a: number[], b: number[]) => mean(a) - mean(b);
const options = { seed: 1, resamples: 100 };

describe('resampling with matrix observations', () => {
  it('retains the bootstrap estimate and seeded percentile interval', () => {
    const sample = matrix([[1], [2], [3], [4]], 'sparse');
    const expected = { estimate: 2.5, lower: 1.5, upper: 3.5, confidence: 0.95 };
    expect(bootstrapCI(sample, mean, options)).toEqual(expected);
    expect(evaluate('bootstrapCI(s, f, opts)', { s: sample, f: mean, opts: options })).toEqual(
      expected
    );
  });

  it('resamples both groups with the expected difference in means', () => {
    const a = matrix([[1, 2, 3]]);
    const b = matrix([[10], [11], [12]], 'sparse');
    const expected = { statistic: -9, pValue: 14 / 101 };
    expect(permutationTest(a, b, difference, options)).toEqual(expected);
    expect(evaluate('permutationTest(a,b,f,opts)', { a, b, f: difference, opts: options })).toEqual(
      expected
    );
  });

  it('computes the jackknife mean, bias and standard error on both routes', () => {
    const sample = matrix([[1], [2], [3], [4]]);
    const direct = jackknife(sample, mean);
    expect(direct.estimate).toBe(2.5);
    expect(direct.bias).toBe(0);
    expect(direct.se).toBeCloseTo(Math.sqrt(5 / 12), 12);
    expect(evaluate('jackknife(s,f)', { s: sample, f: mean })).toEqual(direct);
  });

  it('rejects rectangular samples before calling the statistic', () => {
    const table = matrix([
      [1, 2],
      [3, 4],
    ]);
    expect(() => bootstrapCI(table, mean, options)).toThrow(/vector/);
    expect(() => permutationTest([1, 2], table, difference, options)).toThrow(/vector/);
    expect(() => jackknife(table, mean)).toThrow(/vector/);
  });
});
