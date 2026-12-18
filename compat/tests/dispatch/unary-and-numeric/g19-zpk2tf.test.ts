import { describe, expect, it } from 'vitest';
import { BigNumber, type Complex } from '@danielsimonjr/mathts-core';
import { zpk2tf as nativeZpk2tf } from '@danielsimonjr/mathts-functions';
import { bignumber, typeOf, zpk2tf } from '../../../src/index.js';
import { expectSame } from '../../parity/oracle-harness/differential.js';

/**
 * #1589 — `zpk2tf` of a 2-D matrix produced `NaN + NaNi` where the mathjs 15.3.0 oracle
 * produces `Infinity + Infinityi`. The polynomial product code is identical in both
 * implementations; the difference is the complex product itself: mathjs multiplies
 * Complex values through complex.js `mul`, which treats a NaN operand as infinite
 * (`finite × NaN → Infinity + Infinityi`, `Infinity × 0 → NaN`), while compat propagated
 * plain IEEE NaN. The fix aligns the product used to build the polynomial with the
 * complex.js semantics the oracle uses; the 1-D result must stay unchanged.
 */
describe('zpk2tf parity (#1589)', () => {
  it('freqz rejects a BigNumber point count like mathjs', () => {
    expectSame('freqz([1, 2], [1, 2, 3], 512)', { number: 'BigNumber' }, (L) =>
      (L.evaluate as (s: string) => unknown)('freqz([1, 2], [1, 2, 3], 512)')
    );
  });

  it('2-D Matrix arguments match the oracle on both rows', () => {
    expectSame('zpk2tf(matrix([[1,2],[3,4]]), matrix([[5,6],[7,8]]))', {}, (L) =>
      (L.zpk2tf as (z: unknown, p: unknown) => unknown)(
        (L.matrix as (v: unknown) => unknown)([
          [1, 2],
          [3, 4],
        ]),
        (L.matrix as (v: unknown) => unknown)([
          [5, 6],
          [7, 8],
        ])
      )
    );
  });

  it('the 1-D result is unchanged', () => {
    expectSame('zpk2tf([1,2],[-1,-2],1)', {}, (L) =>
      (L.zpk2tf as (z: unknown, p: unknown, k?: unknown) => unknown)([1, 2], [-1, -2], 1)
    );
  });

  it('uses Complex coefficients for BigNumber roots in the shim', () => {
    expectSame('zpk2tf(bignumber([1,2]), bignumber([-1,-2]))', {}, (L) => {
      const decimal = L.bignumber as (value: number[]) => unknown;
      return (L.zpk2tf as (zeros: unknown, poles: unknown) => unknown)(
        decimal([1, 2]),
        decimal([-1, -2])
      );
    });

    const zeros = [bignumber(1), bignumber(2)];
    const poles = [bignumber(-1), bignumber(-2)];
    const shimCoefficients: [Complex[], Complex[]] = zpk2tf(zeros, poles);
    expect(shimCoefficients.flat().map((value) => typeOf(value))).toEqual(Array(6).fill('Complex'));
    expect(
      nativeZpk2tf(zeros, poles)
        .flat()
        .every((value) => value instanceof BigNumber)
    ).toBe(true);
  });

  for (const config of [{}, { number: 'BigNumber' }, { number: 'Fraction' }] as const) {
    const tag = JSON.stringify(config);
    it(`1-D zpk2tf matches the oracle under ${tag}`, () => {
      expectSame(`zpk2tf([1,2],[-1,-2],1) ${tag}`, config, (L) =>
        (L.zpk2tf as (z: unknown, p: unknown, k?: unknown) => unknown)([1, 2], [-1, -2], 1)
      );
    });
    it(`evaluate('zpk2tf([1, 2], [-1, -2], 1)') matches under ${tag}`, () => {
      expectSame(`evaluate zpk2tf ${tag}`, config, (L) =>
        (L.evaluate as (s: string) => unknown)('zpk2tf([1, 2], [-1, -2], 1)')
      );
    });
  }

  it("number/BigNumber add stays native (not Complex) under {number:'BigNumber'}", () => {
    expectSame('0.1 + 0.2 BigNumber', { number: 'BigNumber' }, (L) =>
      (L.evaluate as (s: string) => unknown)('0.1 + 0.2')
    );
  });
});
