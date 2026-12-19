import { members } from '../../parity/runtime.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

it.each(['and', 'or', 'xor'] as const)('matches the MathJS operand dispatch for %s', (name) => {
  function outcomes(lib: Pick<typeof mathjs, 'fraction' | 'bignumber' | 'unit' | typeof name>) {
    const run = lib[name] as (...args: unknown[]) => unknown;
    return [
      [lib.fraction(1, 3), 2],
      [lib.unit('5 cm'), 1],
      [lib.bignumber(0), true],
      [lib.bignumber(1), false],
    ].map((args) => {
      try {
        return run(...args);
      } catch (error) {
        if (error instanceof Error) return [error.name, error.message];
        throw error;
      }
    });
  }
  const expected = outcomes(mathjs);
  expect(
    outcomes(
      members(compat, name, 'fraction', 'unit', 'bignumber') as Parameters<typeof outcomes>[0]
    )
  ).toEqual(expected);
  expect(
    outcomes(
      members(compat.default, name, 'fraction', 'unit', 'bignumber') as Parameters<
        typeof outcomes
      >[0]
    )
  ).toEqual(expected);
  expect(
    outcomes(
      members(compat.create(compat.all), name, 'fraction', 'unit', 'bignumber') as Parameters<
        typeof outcomes
      >[0]
    )
  ).toEqual(expected);
});
