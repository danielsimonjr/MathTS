import { describe, expect, it } from 'vitest';
import { invokeRuntime } from '../../../helpers/runtime-call.js';
import {
  bignumber,
  chiSquareTest,
  fisherExact,
  fraction,
  kolmogorovSmirnovTest,
  mannWhitneyTest,
  medianSelect,
  shapiroWilkTest,
} from '../../../../src/index.js';

describe('number-only statistics reject boxed data (#1313)', () => {
  it.each([
    ['BigNumber', bignumber(2)],
    ['Fraction', fraction(3, 2)],
  ])('reports %s in each numeric input path', async (kind, boxed) => {
    const input = [1, boxed, 3];
    const message = (name: string) => new RegExp(`^${name}: expects number data, got a ${kind}`);
    await expect(invokeRuntime(chiSquareTest, input, [2, 2, 2])).rejects.toThrow(
      message('chiSquareTest')
    );
    await expect(invokeRuntime(chiSquareTest, [1, 2, 3], input)).rejects.toThrow(
      message('chiSquareTest')
    );
    await expect(
      invokeRuntime(chiSquareTest, [
        [1, boxed],
        [3, 4],
      ])
    ).rejects.toThrow(message('chiSquareTest'));
    await expect(invokeRuntime(kolmogorovSmirnovTest, input)).rejects.toThrow(
      message('kolmogorovSmirnovTest')
    );
    await expect(invokeRuntime(mannWhitneyTest, [1, 2], input)).rejects.toThrow(
      message('mannWhitneyTest')
    );
    await expect(invokeRuntime(shapiroWilkTest, input)).rejects.toThrow(message('shapiroWilkTest'));
    expect(() => invokeRuntime(medianSelect, input)).toThrow(message('medianSelect'));
    expect(() => invokeRuntime(medianSelect, [boxed])).toThrow(TypeError);
    expect(() =>
      invokeRuntime(fisherExact, [
        [1, boxed],
        [3, 4],
      ])
    ).toThrow(TypeError);
  });
});
