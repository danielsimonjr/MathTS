import * as compat from '@danielsimonjr/mathts-compat';
import { Complex } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('recognizes the MathJS Complex prototype marker on named and instance calls', () => {
  const instance = compat.create(compat.all);
  const isComplex = instance.isComplex as (value: unknown) => boolean;
  for (const value of [
    mathjs.complex(1, 2),
    compat.complex(1, 2),
    new Complex(1, 2),
    { isComplex: true },
    { re: 1, im: 2 },
    Object.getPrototypeOf(mathjs.complex(1, 2)),
    [],
    null,
  ]) {
    const expected = mathjs.isComplex(value);
    expect(compat.isComplex(value)).toBe(expected);
    expect(isComplex(value)).toBe(expected);
  }
});
