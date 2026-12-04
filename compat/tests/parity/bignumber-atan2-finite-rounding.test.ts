import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([2, 6, 16, 64])(
  'rounds finite atan2 quadrants with the instance policy at precision %d',
  (precision) => {
    const actual = compat.create(compat.all);
    const reference = oracle.create(oracle.all);
    const referenceCtor = Reflect.get(reference, 'BigNumber');
    Reflect.set(actual.BigNumber, 'precision', precision);
    Reflect.set(referenceCtor, 'precision', precision);
    for (let rounding = 0; rounding < 9; rounding++) {
      Reflect.set(actual.BigNumber, 'rounding', rounding);
      Reflect.set(referenceCtor, 'rounding', rounding);
      for (const [y, x] of [
        ['1', '3'],
        ['3', '1'],
        ['-3', '1'],
        ['-1', '3'],
        ['1', '-3'],
        ['3', '-1'],
        ['-3', '-1'],
        ['-1', '-3'],
        ['1', '1'],
      ]) {
        const actualValue = actual.atan2(actual.bignumber(y), actual.bignumber(x)) as {
          valueOf(): string;
          constructor: unknown;
        };
        const expected = Reflect.apply(reference.atan2, reference, [
          reference.bignumber(y),
          reference.bignumber(x),
        ]);
        expect(actualValue.constructor).toBe(actual.BigNumber);
        expect(actualValue.valueOf(), `rounding ${rounding}, ${y}, ${x}`).toBe(expected.valueOf());
      }
    }
  }
);

it('preserves the finite left-half-plane precision error and owner exponent bounds', () => {
  const precision = 1022;
  const actual = compat.create(compat.all, { precision });
  const reference = oracle.create(oracle.all, { precision });
  const referenceCtor = Reflect.get(reference, 'BigNumber');
  for (const y of ['1e-600', '-1e-600']) {
    const actualCall = () => actual.atan2(actual.bignumber(y), actual.bignumber(-1));
    const referenceCall = () =>
      Reflect.apply(reference.atan2, reference, [reference.bignumber(y), reference.bignumber(-1)]);
    expect(referenceCall).toThrow('[DecimalError] Precision limit exceeded');
    expect(actualCall).toThrow('[DecimalError] Precision limit exceeded');
    expect(actual.BigNumber.precision).toBe(Reflect.get(referenceCtor, 'precision'));
    expect(actual.BigNumber.rounding).toBe(Reflect.get(referenceCtor, 'rounding'));
  }

  Reflect.set(actual.BigNumber, 'precision', precision);
  Reflect.set(referenceCtor, 'precision', precision);
  Reflect.set(actual.BigNumber, 'rounding', 4);
  Reflect.set(referenceCtor, 'rounding', 4);
  const positive = actual.atan2(actual.bignumber('1e-600'), actual.bignumber(1));
  const expectedPositive = Reflect.apply(reference.atan2, reference, [
    reference.bignumber('1e-600'),
    reference.bignumber(1),
  ]);
  expect(String(positive)).toBe(String(expectedPositive));

  const actualX = actual.bignumber('-1e5');
  const referenceX = reference.bignumber('-1e5');
  Reflect.set(actual.BigNumber, 'maxE', 2);
  Reflect.set(referenceCtor, 'maxE', 2);
  const actualBounded = actual.atan2(actual.bignumber('1e-600'), actualX);
  const expectedBounded = Reflect.apply(reference.atan2, reference, [
    reference.bignumber('1e-600'),
    referenceX,
  ]);
  expect(String(actualBounded)).toBe(String(expectedBounded));
});
