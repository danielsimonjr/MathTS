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

it.each(['isBounded', 'isInteger', 'isNaN', 'isNumeric', 'isPrime', 'isZero'] as const)(
  'checks %s predicate arity before inspecting the operand',
  (name) => {
    type Predicate = (...args: unknown[]) => unknown;
    function compareArity(actual: Predicate, expected: Predicate) {
      for (const wrap of [(value: unknown) => value, (value: unknown) => [value]]) {
        const reference = () => expected(wrap(mathjs.fraction(1, 3)), 0);
        let message: string;
        try {
          reference();
          throw new Error('MathJS unexpectedly accepted an extra predicate argument');
        } catch (error) {
          if (!(error instanceof TypeError)) throw error;
          message = error.message;
        }
        expect(() => actual(wrap(compat.fraction(1, 3)), 0)).toThrow(message);
      }
    }
    const expected = mathjs[name] as Predicate;
    compareArity(compat[name] as Predicate, expected);
    compareArity(compat.create(compat.all)[name] as Predicate, expected);
  }
);

it.each(['acosh', 'asinh', 'atanh', 'acoth', 'acsc', 'acsch', 'asec', 'asech'] as const)(
  'checks %s arity before selecting a complex or real branch',
  (name) => {
    type Unary = (...args: unknown[]) => unknown;
    const oracle = mathjs[name] as Unary;
    const named = compat[name] as Unary;
    const instance = compat.create(compat.all)[name] as Unary;
    for (const [reference, local] of [
      [NaN, NaN],
      [false, false],
      [mathjs.complex(1, 2), compat.complex(1, 2)],
    ]) {
      let expected: string;
      try {
        oracle(reference, 0);
        throw new Error('Expected MathJS to reject the extra argument');
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        expected = error.message;
      }
      expect(() => named(local, 0)).toThrow(expected);
      expect(() => instance(local, 0)).toThrow(expected);
    }
  }
);
