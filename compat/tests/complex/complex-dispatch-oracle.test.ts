import { requireMembers } from '../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from '../parity/oracle-harness/sweep.js';

it('matches complex over the differential argument pool', () => {
  expect([...sweepPool({ only: ['complex'] }).labels]).toEqual([]);
});

it('matches mixed exact scalar and missing-part behavior', () => {
  function outcomes(lib: Pick<typeof mathjs, 'complex' | 'bignumber' | 'fraction' | 'format'>) {
    const create = lib.complex as (...args: unknown[]) => unknown;
    const inputs = [
      [lib.bignumber(0.5), 2],
      [lib.fraction(1, 3), 2],
      [2, undefined],
      [{ re: 1, im: 2 }, 3],
    ];
    return inputs.map((args) => {
      try {
        return lib.format(create(...args));
      } catch (error) {
        if (error instanceof Error) return [error.name, error.message];
        throw error;
      }
    });
  }
  const expected = outcomes(mathjs);
  expect(outcomes(requireMembers<typeof mathjs>(compat, 'complex'))).toEqual(expected);
  expect(outcomes(requireMembers<typeof mathjs>(compat.create(compat.all), 'complex'))).toEqual(
    expected
  );
});
