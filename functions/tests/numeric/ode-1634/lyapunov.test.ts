import { describe, it, expect } from 'vitest';
import {
  dStabilityConditions,
  finiteTimeLyapunovExponent,
} from '../../../src/numeric/ode-1634/index.js';

describe('finiteTimeLyapunovExponent', () => {
  const linear = (x: number) => -2 * x;
  const slope = () => -2;
  it('agrees with fixed-point stability at a fixed point', () => {
    const fixed = dStabilityConditions(linear, 0, { jacobian: () => [[-2]] });
    expect(finiteTimeLyapunovExponent(linear, slope, 0, 20)).toBeCloseTo(
      fixed.maxLyapunovExponent,
      14
    );
  });
  it('averages logs over a two-cycle and starts after burn-in', () => {
    // f(0) = 1, f(1) = 0, with derivatives -1/2 and -3/2.
    const map = (x: number) => 1 - (x * (1 + x)) / 2;
    const derivative = (x: number) => -0.5 - x;
    expect(finiteTimeLyapunovExponent(map, derivative, 0, 100)).toBeCloseTo(Math.log(0.75) / 2, 14);
    expect(finiteTimeLyapunovExponent(map, derivative, 0, 1, 1)).toBe(Math.log(1.5));
  });
  it('includes critical points only in the sampling window', () => {
    const map = (x: number) => x * x - 1;
    const derivative = (x: number) => 2 * x;
    expect(finiteTimeLyapunovExponent(map, derivative, 0, 3)).toBe(-Infinity);
    expect(finiteTimeLyapunovExponent(map, derivative, 0, 1, 1)).toBe(Math.log(2));
  });
  it('checks counts and all sampled values, even following a zero slope', () => {
    for (const [count, burn] of [
      [0, 0],
      [1.5, 0],
      [1, -1],
      [1, 0.5],
      [1, 10000000],
    ]) {
      expect(() => finiteTimeLyapunovExponent(linear, slope, 0, count, burn)).toThrow(RangeError);
    }
    expect(() => finiteTimeLyapunovExponent(linear, slope, NaN, 1)).toThrow(/state/);
    expect(() =>
      finiteTimeLyapunovExponent(
        () => Infinity,
        () => 0,
        0,
        2
      )
    ).toThrow(/state/);
    expect(() => finiteTimeLyapunovExponent(linear, () => NaN, 0, 1)).toThrow(/derivative/);
  });
});
