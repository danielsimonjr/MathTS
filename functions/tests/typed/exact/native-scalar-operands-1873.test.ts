import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as native from '../../../src/index.js';

const evaluate = native.evaluate as (expression: string) => unknown;
const asArray = (value: unknown): unknown => {
  if (value && typeof value === 'object' && 'toArray' in value) {
    return (value as { toArray(): unknown }).toArray();
  }
  return value;
};

function directAndExpression(
  name: string,
  args: unknown[],
  expression: string,
  expected: unknown,
  expressionExpected = expected
) {
  const direct = (native[name as keyof typeof native] as (...values: unknown[]) => unknown)(
    ...args
  );
  expect(asArray(direct), `${name} direct`).toEqual(expected);
  expect(asArray(evaluate(expression)), `${name} expression`).toEqual(expressionExpected);
}

describe('native integer, text, rounding and statistics operands (#1873)', () => {
  it('keeps the second rounding operand as scalar precision', () => {
    directAndExpression('ceil', [1.234, 2], 'ceil(1.234, 2)', 1.24);
    directAndExpression('fix', [-1.234, 2], 'fix(-1.234, 2)', -1.23);
    directAndExpression('floor', [1.234, 2], 'floor(1.234, 2)', 1.23);
    directAndExpression('round', [1.234, 2], 'round(1.234, 2)', 1.23);
  });

  it('maps isPrime over its first operand', () => {
    directAndExpression('isPrime', [[2, 3, 4]], 'isPrime([2, 3, 4])', [true, true, false]);
  });

  it('broadcasts both nthRoot operands', () => {
    directAndExpression(
      'nthRoot',
      [
        [8, 27],
        [2, 3],
      ],
      'nthRoot([8, 27], [2, 3])',
      [Math.sqrt(8), 3]
    );
  });

  it('takes collections in both setCartesian operand positions', () => {
    directAndExpression(
      'setCartesian',
      [
        [1, 2],
        [3, 4],
      ],
      'setCartesian([1, 2], [3, 4])',
      [
        [1, 3],
        [1, 4],
        [2, 3],
        [2, 4],
      ]
    );
  });

  it('compares text elementwise in both operand positions', () => {
    directAndExpression(
      'compareText',
      [
        ['a', 'b'],
        ['b', 'a'],
      ],
      'compareText(["a", "b"], ["b", "a"])',
      [-1, 1]
    );
  });

  it('takes a collection of probabilities as quantileSeq operand two', () => {
    directAndExpression(
      'quantileSeq',
      [
        [1, 2, 3],
        [0.25, 0.75],
      ],
      'quantileSeq([1, 2, 3], [0.25, 0.75])',
      [1.5, 2.5]
    );
  });

  it('keeps std and variance axis and normalization controls scalar', () => {
    const values = [
      [1, 2],
      [3, 4],
    ];
    directAndExpression(
      'std',
      [values, 1, 'uncorrected'],
      'std([[1, 2], [3, 4]], 2, "uncorrected")',
      [0.5, 0.5],
      [0.5, 0.5]
    );
    directAndExpression(
      'variance',
      [values, 1, 'uncorrected'],
      'variance([[1, 2], [3, 4]], 2, "uncorrected")',
      [0.25, 0.25],
      [0.25, 0.25]
    );
  });

  it('preserves boxed and matrix-package storage for numeric collection positions', () => {
    const boxedValues = native.matrix([2, 3, 4]);
    const boxedPrimes = native.isPrime(boxedValues) as {
      constructor: { name: string };
      size(): number[];
      toArray(): unknown;
    };
    expect(boxedPrimes.constructor.name).toBe('BridgeDenseMatrix');
    expect(boxedPrimes.size()).toEqual([3]);
    expect(boxedPrimes.toArray()).toEqual([true, true, false]);

    const nativeValues = DenseMatrix.fromArray([2, 3, 4]);
    const nativePrimes = native.isPrime(nativeValues) as {
      constructor: { name: string };
      size(): number[];
      toArray(): unknown;
    };
    expect(nativePrimes.constructor.name).toBe('BridgeDenseMatrix');
    expect(nativePrimes.size()).toEqual([1, 3]);
    expect(nativePrimes.toArray()).toEqual([[true, true, false]]);

    const boxedCartesian = native.setCartesian(native.matrix([1, 2]), native.matrix([3, 4])) as {
      constructor: { name: string };
      size(): number[];
      toArray(): unknown;
    };
    expect(boxedCartesian.constructor.name).toBe('BridgeDenseMatrix');
    expect(boxedCartesian.size()).toEqual([4, 2]);
    expect(boxedCartesian.toArray()).toEqual([
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
    ]);
  });
});
