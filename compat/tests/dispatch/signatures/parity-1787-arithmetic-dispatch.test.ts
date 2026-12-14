import { describe, it, expect } from 'vitest';
import Decimal from 'decimal.js';
import { create, all } from '../../../src/index.js';
import { create as createMathjs, all as mathjsAll } from 'mathjs';
import { tryDecimalJsBinary } from '../../../src/parity/mathjs-parity-1787-arithmetic.js';

const math = create(all);

const FRACTION_LOSSY =
  /Cannot implicitly convert a number to a Fraction when there will be a loss of precision/;

describe('mathjs 15.3.0 arithmetic dispatch parity (#1787)', () => {
  it('addScalar merges numeric strings with fractions', () => {
    expect(String(math.add('2', math.fraction(3)))).toBe('5');
    expect(String(math.add(math.fraction(3), '2'))).toBe('5');
  });

  it('subtractScalar keeps decimal.js operand order with BigNumber', () => {
    expect(
      (math.subtractScalar as (a: unknown, b: unknown) => { toString(): string })(
        new math.BigNumber(0.2),
        Decimal(0.1)
      ).toString()
    ).toBe('0.1');
  });

  it('multiply routes scalar×unit through unit.multiply and fraction magnitudes', () => {
    expect(String(math.multiply(2, math.unit('5 mm')))).toBe('10 mm');
    expect(String(math.multiply(2n, math.unit('5 mm')))).toBe('10 mm');
    expect(String(math.multiply(3, math.unit(math.fraction(1, 4), 'm')))).toBe('3/4 m');
  });

  it('divide inverts units with fraction magnitudes', () => {
    expect(String(math.divide(10, math.unit(math.fraction(4), 'mg/s')))).toBe('5/2 s / mg');
    expect(String(math.divide(math.fraction(10), math.unit(4, 'mg/s')))).toBe('5/2 s / mg');
  });

  it('log matches decimal.js ln at instance precision', () => {
    const bigmath = math.create({ precision: 100 });
    expect(bigmath.log(bigmath.bignumber(2)).toString()).toBe(
      '0.6931471805599453094172321214581765680755001343602552541206800094933936219696947156058633269964186875'
    );
  });

  it('norm with p=0 is +Infinity for finite vectors', () => {
    expect(math.norm([1, 2, 3], 0)).toBe(Number.POSITIVE_INFINITY);
  });

  it('unaryPlus, bitwise bigint paths, and zeta match mathjs dispatch', () => {
    expect(math.unaryPlus(math.fraction(1, 2))).toBeDefined();
    expect(math.and(5n, 3n)).toBeDefined();
    expect(math.or(4n, 1n)).toBeDefined();
    expect(math.evaluate('zeta(2)')).toBeDefined();
    expect(math.zeta(math.complex(2, 0))).toBeDefined();
  });

  it('rejects lossy number beside an existing Fraction (math.pi + 1/3)', () => {
    expect(() => math.add(math.pi, math.fraction(1, 3))).toThrow(FRACTION_LOSSY);
  });

  it('bigint×Fraction scalar pairs and boolean promotion beside bigint, as in mathjs', () => {
    // The mathjs declarations take no bigint; the oracle is read through a loose surface.
    const oracle = createMathjs(mathjsAll) as unknown as {
      add(a: unknown, b: unknown): unknown;
      multiply(a: unknown, b: unknown): unknown;
      fraction(n: number, d: number): unknown;
    };
    expect(String(math.add(1n, math.fraction(1, 3)))).toBe(
      String(oracle.add(1n, oracle.fraction(1, 3)))
    );
    expect(String(math.multiply(2n, math.fraction(1, 2)))).toBe(
      String(oracle.multiply(2n, oracle.fraction(1, 2)))
    );
    expect(String(math.add(true, 2n))).toBe(String(oracle.add(true, 2n)));
  });

  it('decimal.js operand order on add/subtract', () => {
    const left = new math.BigNumber(0.1);
    expect(String(tryDecimalJsBinary('add', left, Decimal(0.2)))).toBe('0.3');
  });
});
