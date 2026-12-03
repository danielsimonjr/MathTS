import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

it('matches diag validation for empty array and matrix vectors', () => {
  function outcomes(lib: Pick<typeof mathjs, 'diag' | 'matrix' | 'format'>) {
    const diag = lib.diag as (...args: unknown[]) => unknown;
    return [[], lib.matrix([])].flatMap((vector) =>
      [[], [0], [-3], [2], [0.5], ['bad'], [1, 'sparse']].map((args) => {
        try {
          return lib.format(diag(vector, ...args));
        } catch (error) {
          if (error instanceof Error) return [error.name, error.message];
          throw error;
        }
      })
    );
  }
  const expected = outcomes(mathjs);
  expect(outcomes(compat as unknown as typeof mathjs)).toEqual(expected);
  expect(outcomes(compat.create(compat.all) as unknown as typeof mathjs)).toEqual(expected);
});
