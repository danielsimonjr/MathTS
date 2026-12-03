import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it.each(['sin', 'acos', 'cosh', 'gamma'] as const)(
  'reports the %s arity error ahead of single-operand conversion',
  (name) => {
    type Api = Record<typeof name, unknown> & {
      fraction(numerator: number, denominator: number): unknown;
      bignumber(input: number): unknown;
    };
    function errors(api: Api) {
      const call = api[name] as (...args: unknown[]) => unknown;
      return [api.fraction(1, 3), api.bignumber(0.5), api.bignumber(2)].flatMap((value) =>
        [
          [value, 0],
          [value, 0, 1],
        ].map((args) => {
          try {
            call(...args);
          } catch (error) {
            if (error instanceof Error) {
              return [error.name, error.message, (error as Error & { data?: unknown }).data];
            }
            throw error;
          }
          throw new Error('Expected invalid arity to throw');
        })
      );
    }
    const instance = compat.create(compat.all);
    expect(errors(instance as unknown as Api)).toEqual(errors(mathjs as unknown as Api));
  }
);
