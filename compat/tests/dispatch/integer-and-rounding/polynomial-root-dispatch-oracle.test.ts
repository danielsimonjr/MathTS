import { members } from '../../parity/runtime.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from '../../parity/oracle-harness/sweep.js';

it('matches polynomialRoot over the differential argument pool', () => {
  expect([...sweepPool({ only: ['polynomialRoot'] }).labels]).toEqual([]);
});

it('matches the types, values and errors for mixed polynomial coefficients', () => {
  function results(
    math: Pick<typeof mathjs, 'polynomialRoot' | 'bignumber' | 'fraction' | 'typeOf' | 'format'>
  ) {
    return [math.bignumber(0.5), math.fraction(1, 3)].map((constant) => {
      const [root] = Reflect.apply(math.polynomialRoot, math, [constant, 3]);
      let error: unknown;
      try {
        Reflect.apply(math.polynomialRoot, math, [constant, 0]);
      } catch (caught) {
        error = caught;
      }
      return [
        math.typeOf(root),
        math.format(root),
        error instanceof Error && [error.name, error.message],
      ];
    });
  }

  const expected = results(mathjs);
  expect(
    results(
      members(compat, 'polynomialRoot', 'bignumber', 'fraction', 'typeOf', 'format') as Parameters<
        typeof results
      >[0]
    )
  ).toEqual(expected);
  expect(
    results(
      members(
        compat.create(compat.all),
        'polynomialRoot',
        'bignumber',
        'fraction',
        'typeOf',
        'format'
      ) as Parameters<typeof results>[0]
    )
  ).toEqual(expected);
});

it('matches the documented cubic expression under BigNumber configuration', () => {
  const instance = compat.create(compat.all, { number: 'BigNumber' });
  const oracle = mathjs.create(mathjs.all, { number: 'BigNumber' });
  const expression = 'a = polynomialRoot(-6, 11, -6, 1)';
  expect(instance.format(instance.evaluate(expression), { precision: 14 })).toBe(
    oracle.format(oracle.evaluate(expression), { precision: 14 })
  );
});
