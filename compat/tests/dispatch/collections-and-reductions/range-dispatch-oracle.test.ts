import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from '../../parity/oracle-harness/sweep.js';

it('matches range over the differential argument pool', () => {
  expect([...sweepPool({ only: ['range'] }).labels]).toEqual([]);
});

it('preserves the endpoint type in named numeric ranges', () => {
  const actual = [compat.range(compat.fraction(1, 3), 3), compat.range(compat.bignumber(0.5), 3)];
  const expected = [
    Reflect.apply(mathjs.range, mathjs, [mathjs.fraction(1, 3), 3]),
    mathjs.range(mathjs.bignumber(0.5), 3),
  ];
  expect(actual.map((value) => compat.format(value))).toEqual(
    expected.map((value) => mathjs.format(value))
  );
  expect(actual.map((value) => compat.typeOf(value))).toEqual(
    expected.map((value) => mathjs.typeOf(value))
  );
});

it('matches the missing-endpoint errors for named typed ranges', () => {
  for (const [actual, expected] of [
    [compat.fraction(1, 3), mathjs.fraction(1, 3)],
    [compat.bignumber(0.5), mathjs.bignumber(0.5)],
  ] as const) {
    expect(() => compat.range(actual)).toThrow(TypeError);
    expect(() => compat.range(actual)).toThrow(
      getErrorMessage(() => Reflect.apply(mathjs.range, mathjs, [expected]))
    );
  }
});

function getErrorMessage(call: () => unknown): string {
  try {
    call();
  } catch (error) {
    if (error instanceof TypeError) return error.message;
    throw error;
  }
  throw new Error('Expected the range oracle to reject a missing endpoint');
}
