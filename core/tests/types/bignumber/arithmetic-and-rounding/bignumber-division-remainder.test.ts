import { afterEach, expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber';

afterEach(() => BigNumber.resetConfig());

it('rounds exact fractions and hidden remainders at grid points and midpoints', () => {
  const d = 10n ** 32n + 1n;
  for (const rounding of [
    'up',
    'down',
    'ceil',
    'floor',
    'halfUp',
    'halfDown',
    'halfEven',
    'halfCeil',
    'halfFloor',
  ] as const) {
    BigNumber.config({ precision: 4, rounding });
    for (const sign of [-1n, 1n]) {
      for (const center of [10000n, 10005n, 10015n]) {
        for (const offset of [-1n, 0n, 1n]) {
          const numerator = d * center + offset;
          const denominator = d * 10000n;
          const places = numerator < denominator ? 4 : 3;
          const scaled = numerator * 10n ** BigInt(places);
          const whole = scaled / denominator;
          const remainder = scaled % denominator;
          const half = 2n * remainder - denominator;
          const upward =
            rounding === 'up' ||
            (rounding === 'ceil' && sign > 0) ||
            (rounding === 'floor' && sign < 0);
          const tiesUp =
            rounding === 'halfUp' ||
            (rounding === 'halfEven' && whole % 2n === 1n) ||
            (rounding === 'halfCeil' && sign > 0) ||
            (rounding === 'halfFloor' && sign < 0);
          const increment =
            (upward && remainder !== 0n) ||
            (rounding.startsWith('half') && (half > 0n || (half === 0n && tiesUp)));
          const units = whole + BigInt(increment);
          const expected = BigNumber.from(sign * units + 'e-' + places);
          const a = BigNumber.from(sign * numerator);
          expect(
            a.div(BigNumber.from(denominator)).toString(),
            [rounding, sign, center, offset].join(',')
          ).toBe(expected.toString());
        }
      }
    }
  }
});

it('keeps carry and exponent clamping at the configured bounds', () => {
  BigNumber.config({ precision: 4, rounding: 'up', minExponent: -2, maxExponent: 2 });
  for (const sign of ['', '-']) {
    expect(
      BigNumber.from(sign + '999')
        .div('.999999999999999999999999999999')
        .toString()
    ).toBe(sign + '999.1');
    expect(
      BigNumber.from(sign + '999.9')
        .div('.999999999999999999999999999999')
        .toString()
    ).toBe(sign + 'Infinity');
    expect(
      BigNumber.from(sign + '.01')
        .div('1.1')
        .isZero()
    ).toBe(true);
  }
});

it('preserves the issue reciprocal at both signs and the widest exponent settings', () => {
  const limit = 2 ** 53 - 2 ** 31;
  BigNumber.config({ precision: 4, rounding: 'up', minExponent: -limit, maxExponent: limit });
  for (const e of [-limit, 0, limit]) {
    for (const sign of ['', '-']) {
      const a = BigNumber.from(sign + '1e' + e);
      const expected = BigNumber.from(sign + '1.001e' + e);
      expect(a.div('0.999999999999999999999999999999').equals(expected)).toBe(true);
    }
  }
});

it('rounds into the minimum exponent at either sign before clamping true underflow', () => {
  for (const minExponent of [-2, -(2 ** 53 - 2 ** 31)]) {
    for (const rounding of [
      'up',
      'down',
      'floor',
      'ceil',
      'halfUp',
      'halfDown',
      'halfEven',
      'halfFloor',
      'halfCeil',
    ] as const) {
      BigNumber.config({ precision: 4, rounding, minExponent });
      for (const sign of ['', '-']) {
        const outward = rounding === 'up' || rounding === (sign ? 'floor' : 'ceil');
        const nearest = rounding.startsWith('half');
        const tieCarries =
          rounding === 'halfEven' ||
          rounding === 'halfUp' ||
          rounding === (sign ? 'halfFloor' : 'halfCeil');
        // Divide by ten to place the exact midpoint at 0.99995 times the minimum magnitude.
        for (const [coefficient, inRange] of [
          ['9.999', false],
          ['9.99949', outward],
          ['9.9995', outward || tieCarries],
          ['9.99951', outward || nearest],
          ['10', true],
        ] as const) {
          const magnitude = sign + '1e' + minExponent;
          const quotient = BigNumber.from(sign + coefficient + 'e' + minExponent).divide(10);
          expect(quotient.equals(BigNumber.from(inRange ? magnitude : '0'))).toBe(true);
        }
      }
    }
  }
});
