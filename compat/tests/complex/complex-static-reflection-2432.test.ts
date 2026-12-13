import * as compat from '@danielsimonjr/mathts-compat';
import { Complex as NativeComplex } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('exposes Complex statics as writable own properties in MathJS order', () => {
  const reference = Reflect.get(mathjs, 'Complex') as typeof compat.Complex;
  for (const { Complex } of [compat, compat.default, compat.create(compat.all)]) {
    expect(Object.keys(Complex)).toEqual(Object.keys(reference));
    for (const name of ['EPSILON', 'fromPolar', 'fromJSON', 'compare']) {
      const descriptor = Object.getOwnPropertyDescriptor(Complex, name);
      const expected = Object.getOwnPropertyDescriptor(reference, name);
      expect({ ...descriptor, value: typeof descriptor?.value }).toEqual({
        ...expected,
        value: typeof expected?.value,
      });
    }
    expect(Complex.EPSILON).toBe(reference.EPSILON);
    expect(Complex.fromJSON({ re: 1, im: 2 }).constructor === Complex).toBe(true);
  }

  const original = compat.Complex.fromPolar;
  const native = NativeComplex.fromPolar;
  const replacement = () => compat.complex(3, 4);
  try {
    expect(Reflect.set(compat.Complex, 'fromPolar', replacement)).toBe(true);
    expect(compat.Complex.fromPolar).toBe(replacement);
    expect(NativeComplex.fromPolar).toBe(native);
  } finally {
    Reflect.set(compat.Complex, 'fromPolar', original);
  }
});
