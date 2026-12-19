import { members } from '../../parity/runtime.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from '../../parity/oracle-harness/sweep.js';

it('matches concat over the differential argument pool', () => {
  expect([...sweepPool({ only: ['concat'] }).labels]).toEqual([]);
});

it('matches mixed scalar conversion and dimension validation on named and instance calls', () => {
  const instance = compat.create(compat.all);
  function outcomes(lib: {
    concat: (...args: never[]) => unknown;
    fraction: (numerator: number, denominator: number) => unknown;
    format: (value: never) => string;
  }) {
    const cases = [
      [[1], [[2]], 0.5],
      [2, 0.5],
      [[1], lib.fraction(1, 3)],
      [[1], [2], 0],
      ['a', 'b'],
    ];
    return cases.map((args) => {
      try {
        return lib.format(lib.concat(...(args as never[])) as never);
      } catch (error) {
        if (error instanceof Error) return [error.name, error.message];
        throw error;
      }
    });
  }
  const expected = outcomes(mathjs);
  expect(outcomes(compat)).toEqual(expected);
  expect(
    outcomes(members(instance, 'concat', 'fraction', 'format') as Parameters<typeof outcomes>[0])
  ).toEqual(expected);
});
