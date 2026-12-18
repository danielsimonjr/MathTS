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
  expect(outcomes(compat as unknown as typeof mathjs)).toEqual(expected);
  expect(outcomes(compat.default as unknown as typeof mathjs)).toEqual(expected);
  expect(outcomes(compat.create(compat.all) as unknown as typeof mathjs)).toEqual(expected);
});
