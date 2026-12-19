import { requireMembers } from '../../helpers/runtime-surface.js';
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
  expect(outcomes(requireMembers<typeof mathjs>(compat, 'diag', 'matrix'))).toEqual(expected);
  expect(
    outcomes(requireMembers<typeof mathjs>(compat.create(compat.all), 'diag', 'matrix'))
  ).toEqual(expected);
});

it('exposes the native-backed MathJS diagonal signatures', () => {
  const signatures = (fn: unknown) =>
    (fn as { signatures: Record<string, (...args: unknown[]) => unknown> }).signatures;
  const expected = signatures(mathjs.diag);
  for (const api of [compat, compat.create(compat.all)]) {
    const actual = signatures(api.diag);
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    for (const key of Object.keys(expected)) {
      expect(actual[key].length).toBe(expected[key].length);
      const args = (lib: typeof api | typeof mathjs) =>
        key.split(',').map((part) => {
          switch (part) {
            case 'Matrix':
              return lib.matrix([2, 3]);
            case 'Array':
              return [2, 3];
            case 'BigNumber':
              return (lib.bignumber as (value: number) => unknown)(1);
            case 'number':
              return 1;
            default:
              return 'dense';
          }
        });
      const result = actual[key](...args(api));
      const oracle = expected[key](...args(mathjs));
      expect(api.format(result)).toBe(mathjs.format(oracle));
    }
  }
});
