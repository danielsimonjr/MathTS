/**
 * Line-coverage for mathjs 15.3.0 arithmetic parity helpers (#1787).
 */
import { describe, it, expect } from 'vitest';
import Decimal from 'decimal.js';
import { create, all } from '../src/index.js';
import {
  arrayContainsMatrix,
  createFactoryScalar1787Wrapper,
  createZetaFactorial,
  createZetaSmallerEq,
  isLossyNumberToFraction,
  isUnitOperand,
  multiplyMatrixRowLists,
  prepareFactoryScalarOperands,
  shouldUseFactoryScalarForFractionPair,
  shouldUseFactoryScalarForMultiply,
  tryDecimalJsBinary,
  withFractionLogParity,
  withMathjsNormZeroInfinity,
} from '../src/mathjs-parity-1787-arithmetic.js';
import {
  mathjsBigIntFractionPair,
  mathjsFactoryFractionAdd,
  mathjsFractionSub,
} from '../src/mathjs-fraction-scalar-pairs.js';

describe('coverage — #1787 arithmetic parity helpers', () => {
  const math = create(all);

  it('exercises lossy-fraction, unit, and factory-scalar routing predicates', () => {
    expect(isLossyNumberToFraction(Number.NaN)).toBe(true);
    expect(isLossyNumberToFraction(Number.POSITIVE_INFINITY)).toBe(true);
    expect(isLossyNumberToFraction(3)).toBe(false);
    expect(shouldUseFactoryScalarForFractionPair(math.fraction(1, 2), 2n)).toBe(true);
    expect(shouldUseFactoryScalarForMultiply(math.unit('5 m'), 2)).toBe(true);
    expect(isUnitOperand(math.unit('1 m'))).toBe(true);
    expect(isUnitOperand({ isUnit: true })).toBe(true);
  });

  it('exercises decimal.js binary paths and factory scalar wrapper fallthrough', () => {
    const a = new math.BigNumber(2);
    const b = Decimal(3);
    expect(tryDecimalJsBinary('sub', a, b)).toBeDefined();
    expect(tryDecimalJsBinary('mul', a, b)).toBeDefined();
    expect(tryDecimalJsBinary('div', b, a)).toBeDefined();
    expect(tryDecimalJsBinary('add', 1, b)).toBeDefined();
    expect(tryDecimalJsBinary('add', a, Decimal(2))).toBeDefined();
    expect(tryDecimalJsBinary('add', new math.BigNumber(1), Decimal(2))).toBeDefined();
    const compatBn = new math.BigNumber('1.25');
    expect(tryDecimalJsBinary('add', compatBn, Decimal('2.25'))).toBeDefined();
    expect(tryDecimalJsBinary('add', Decimal('3'), compatBn)).toBeDefined();
    const fakeBn = {
      isBigNumber: true,
      toString: () => '2',
      constructor: math.BigNumber,
    };
    expect(tryDecimalJsBinary('add', fakeBn, Decimal(1))).toBeDefined();
    const foreignBn = {
      constructor: Decimal,
      isBigNumber: true,
      toString: () => '1.5',
      plus: (x: unknown) => new Decimal('1.5').plus(x as string),
    };
    expect(tryDecimalJsBinary('add', 2, foreignBn)).toBeDefined();
    const passthrough = createFactoryScalar1787Wrapper(
      'add',
      (...args: unknown[]) => args[0],
      () => null,
      prepareFactoryScalarOperands,
      mathjsFactoryFractionAdd
    );
    expect(passthrough(true, 1n)).toBe(1n);
    expect(passthrough(math.fraction(1, 3), 0.5)).toBeDefined();
  });

  it('exercises multiplyMatrixRowLists guards and zeta helper wrappers', () => {
    expect(
      multiplyMatrixRowLists(
        () => null,
        () => null,
        1,
        2
      )
    ).toBeNull();
    expect(
      multiplyMatrixRowLists(
        () => null,
        () => null,
        [],
        []
      )
    ).toBeNull();
    expect(
      multiplyMatrixRowLists(
        () => null,
        () => null,
        [1, 2],
        [1, 2]
      )
    ).toBeNull();
    const bad = { toArray: () => 'not-array' };
    expect(
      multiplyMatrixRowLists(
        () => null,
        () => null,
        [bad],
        [bad]
      )
    ).toBeNull();
    expect(arrayContainsMatrix([[math.matrix([1])]])).toBe(true);
    const zFact = createZetaFactorial((n) => n);
    expect(zFact(math.complex(3, 0))).toBe(3);
    expect(zFact(4)).toBe(4);
    const smaller = createZetaSmallerEq((x, y) => (x as number) < (y as number));
    expect(smaller(math.complex(1, 2), math.complex(1, 3))).toBe(true);
    expect(smaller(math.complex(2, 0), math.complex(1, 0))).toBe(false);
    expect(smaller(math.complex(1, 0), math.complex(1, 0))).toBe(true);
    expect(smaller(1, 2)).toBe(true);
    const row = math.matrix([1, 2]);
    const stacked = multiplyMatrixRowLists(
      (nested) => math.matrix(nested),
      () => math.matrix([[1]]),
      [row],
      [row]
    );
    expect(stacked).toBeDefined();
    expect(tryDecimalJsBinary('add', Decimal(1), Decimal(2))).toBeDefined();
    expect(math.norm([1, 2, 3], 0)).toBe(Number.POSITIVE_INFINITY);
    expect(math.isPositive(math.fraction(1, 2))).toBe(true);
    expect(math.isNegative(math.fraction(-1, 2))).toBe(true);
    expect(math.isInteger(math.fraction(4, 2))).toBe(true);
    expect(math.isZero(math.fraction(0, 5))).toBe(true);
    expect(() => math.isPrime(math.fraction(2, 3))).toThrow(/Cannot implicitly convert a Fraction/);
    expect(String(math.fix(math.fraction(5, 2)))).toBe('2');
    expect(math.and(5, 3)).toBe(true);
    expect(math.leftShift(4, 1)).toBeDefined();
    expect(math.rightArithShift(8, 1)).toBeDefined();
    expect(math.evaluate('bitAnd(5, 3)')).toBeDefined();
    expect(String(mathjsFractionSub(math.fraction(1, 2), math.fraction(1, 4)))).toBe('0.25');
    expect(String(math.multiply(math.fraction(2, 3), 3))).toBe('2');
    expect(shouldUseFactoryScalarForFractionPair(math.fraction(1, 3), Math.PI)).toBe(true);
    expect(mathjsFactoryFractionAdd(math.fraction(1, 2), 0.25)).toBeDefined();
    expect(isLossyNumberToFraction(0.1)).toBe(false);
    const highPrec = create(all, { number: 'BigNumber', precision: 40 });
    expect(highPrec.log(highPrec.bignumber(10))).toBeDefined();
    expect(mathjsFractionSub(0.5, math.fraction(1, 2))).toBeDefined();
    expect(isUnitOperand(null)).toBe(false);
    expect(math.addScalar(math.fraction(1, 2), math.fraction(1, 4))).toBeDefined();
    expect(math.subtractScalar(1, math.fraction(1, 3))).toBeDefined();
    expect(math.multiplyScalar(2, math.fraction(1, 2))).toBeDefined();
    expect(Object.is(math.unaryPlus(-0), -0)).toBe(true);
    expect(math.log2(math.bignumber(8))).toBeDefined();
    expect(math.divide(math.unit(10, 'km'), 2)).toBeDefined();
    expect(math.add(math.evaluate('1/3'), 0.5)).toBeDefined();
    for (const expr of ['mod(5, 2)', 'gcd(12, 8)', 'lcm(4, 6)', 'round(1.25, 1)']) {
      expect(math.evaluate(expr)).toBeDefined();
    }
    expect(prepareFactoryScalarOperands([1, 2])).toEqual([1, 2]);
    const zFactComplex = createZetaFactorial((n) => n);
    expect(zFactComplex(math.complex(0, 1))).toBeDefined();
    const norm0 = withMathjsNormZeroInfinity((...args: unknown[]) => math.norm(...args));
    expect(norm0(math.matrix([1, 2, 3]), 0)).toBe(Number.POSITIVE_INFINITY);
    const sized = {
      size: () => Object.assign([3], { valueOf: () => [3] }),
    };
    expect(norm0(sized, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(tryDecimalJsBinary('mul', Decimal(2), new math.BigNumber(3))).toBeDefined();
    expect(arrayContainsMatrix([1, math.matrix([0])])).toBe(true);
  });

  it('exercises fraction scalar pairs and fraction log parity branches', () => {
    expect(mathjsFractionSub(math.fraction(1, 3), 1)).toBeDefined();
    expect(mathjsBigIntFractionPair('div', math.fraction(1, 2), 2n)).toBeDefined();
    function throwsToNumber(..._args: never[]): unknown {
      throw new TypeError('Cannot convert toNumber');
    }
    const log = withFractionLogParity(throwsToNumber);
    expect(() => log(math.fraction(1, 8), 2)).toThrow(
      /Cannot implicitly convert a Fraction to BigNumber/
    );
  });
});
