import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([1, 8, 64])('matches MathJS BigNumber atan2 quadrants at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision });
  const reference = oracle.create(oracle.all, { precision });
  const values = ['-Infinity', '-1', '-0', '0', '1', 'Infinity', 'NaN'];
  for (const y of values) {
    for (const x of values) {
      if (Math.abs(Number(y)) === 1 && Math.abs(Number(x)) === 1) continue;
      const result = actual.atan2(actual.bignumber(y), actual.bignumber(x)) as {
        valueOf(): string;
      };
      const expected = Reflect.apply(reference.atan2, reference, [
        reference.bignumber(y),
        reference.bignumber(x),
      ]);
      expect(result.valueOf(), `${y}, ${x}`).toBe(expected.valueOf());
    }
  }
});

it('keeps the MathJS precision-limit error for a fractional turn', () => {
  const actual = compat.create(compat.all, { precision: 1022 });
  const reference = oracle.create(oracle.all, { precision: 1022 });
  const expected = () =>
    Reflect.apply(reference.atan2, reference, [
      reference.bignumber('Infinity'),
      reference.bignumber('Infinity'),
    ]);
  expect(expected).toThrow('[DecimalError] Precision limit exceeded');
  expect(() => actual.atan2(actual.bignumber('Infinity'), actual.bignumber('Infinity'))).toThrow(
    '[DecimalError] Precision limit exceeded'
  );
});

it.each([1022, 1025, 1026])(
  'matches the BigNumber atan2 precision boundary at %d digits',
  (precision) => {
    const actual = compat.create(compat.all, { precision });
    const reference = oracle.create(oracle.all, { precision });
    const values = ['-Infinity', '-1', '-0', '0', '1', 'Infinity', 'NaN'];
    const observe = (call: () => unknown) => {
      try {
        return String((call() as { valueOf(): string }).valueOf());
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        return [error.constructor, error.message];
      }
    };
    for (const y of values) {
      for (const x of values) {
        if (Math.abs(Number(y)) === 1 && Math.abs(Number(x)) === 1) continue;
        const expected = observe(() =>
          Reflect.apply(reference.atan2, reference, [
            reference.bignumber(y),
            reference.bignumber(x),
          ])
        );
        expect(
          observe(() => actual.atan2(actual.bignumber(y), actual.bignumber(x))),
          `${y}, ${x}`
        ).toEqual(expected);
      }
    }
  }
);

it.each([6, 1021, 1024, 1025])(
  'uses instance rounding before applying atan2 signs at precision %d',
  (precision) => {
    const actual = compat.create(compat.all, { precision });
    const reference = oracle.create(oracle.all, { precision });
    const cases =
      precision <= 1021
        ? [
            ['-Infinity', 'Infinity'],
            ['Infinity', '-Infinity'],
            ['-1', '-0'],
          ]
        : [];
    cases.push(['0', '-Infinity'], ['-1', '-Infinity'], ['-0', '-0']);
    for (let rounding = 0; rounding < 9; rounding++) {
      Reflect.set(actual.BigNumber, 'rounding', rounding);
      Reflect.set(Reflect.get(reference, 'BigNumber'), 'rounding', rounding);
      for (const [y, x] of cases) {
        const expected = Reflect.apply(reference.atan2, reference, [
          reference.bignumber(y),
          reference.bignumber(x),
        ]);
        expect(
          (
            actual.atan2(actual.bignumber(y), actual.bignumber(x)) as { valueOf(): string }
          ).valueOf(),
          `rounding ${rounding}, ${y}, ${x}`
        ).toBe(expected.valueOf());
      }
    }
  }
);
