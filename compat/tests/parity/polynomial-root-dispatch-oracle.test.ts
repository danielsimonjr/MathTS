import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from './sweep.js';

it('matches polynomialRoot over the differential argument pool', () => {
  expect([...sweepPool({ only: ['polynomialRoot'] }).labels]).toEqual([]);
});

it('matches the types, values and errors for mixed polynomial coefficients', () => {
  function results(
    math: Pick<typeof mathjs, 'polynomialRoot' | 'bignumber' | 'fraction' | 'typeOf' | 'format'>
  ) {
    return [math.bignumber(0.5), math.fraction(1, 3)].map((constant) => {
      const [root] = math.polynomialRoot(constant as unknown as number, 3);
      let error: unknown;
      try {
        math.polynomialRoot(constant as unknown as number, 0);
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
  expect(results(compat as unknown as typeof mathjs)).toEqual(expected);
  expect(results(compat.create(compat.all) as unknown as typeof mathjs)).toEqual(expected);
});
