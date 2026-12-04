import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches number conversion and validation order against MathJS', () => {
  const actual = compat.create(compat.all);
  type Api = {
    number: unknown;
    complex(re: number, im: number): unknown;
    unit(value: string): unknown;
  };
  function outcomes(api: Api) {
    const fn = api.number as (...args: unknown[]) => unknown;
    const complex = api.complex(1, 2);
    const unit = api.unit('5 cm');
    return [
      [],
      [true],
      [false, 2],
      ['abc', 2],
      [complex],
      [complex, 0],
      [complex, 0, 1],
      [{}],
      [{}, 2],
      [unit, 'm'],
      [unit, false],
      [unit, 2],
      [unit, 2, 3],
      [unit, 'm', 3],
      [unit, null],
      [unit, undefined],
    ].map((args) => {
      try {
        return fn(...args);
      } catch (error) {
        if (error instanceof Error) {
          return [error.name, error.message, (error as Error & { data?: unknown }).data];
        }
        throw error;
      }
    });
  }
  expect(outcomes(actual as unknown as Api)).toEqual(outcomes(mathjs as unknown as Api));
});

it('exposes the MathJS number signatures on named and instance functions', () => {
  const signatures = (fn: unknown) =>
    (fn as { signatures: Record<string, (...args: unknown[]) => unknown> }).signatures;
  const expected = signatures(mathjs.number);
  for (const api of [compat, compat.create(compat.all)]) {
    const actual = signatures(api.number);
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    expect(actual.string('0x10')).toBe(expected.string('0x10'));
    expect(actual['Unit,string'](api.unit('5 cm'), 'm')).toBe(
      expected['Unit,string'](mathjs.unit('5 cm'), 'm')
    );
  }
});
