import * as compat from '@danielsimonjr/mathts-compat';
import { Complex as NativeComplex } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches the ordered MathJS Complex prototype descriptors and retains native isolation', () => {
  const reference = Reflect.get(mathjs, 'Complex') as typeof compat.Complex;
  const publicKeys = Object.keys(reference.prototype);
  for (const { Complex, isComplex } of [compat, compat.default, compat.create(compat.all)]) {
    expect(Object.keys(Complex.prototype)).toEqual(publicKeys);
    for (const key of publicKeys) {
      const actual = Object.getOwnPropertyDescriptor(Complex.prototype, key);
      const expected = Object.getOwnPropertyDescriptor(reference.prototype, key);
      expect({ ...actual, value: typeof actual?.value }).toEqual({
        ...expected,
        value: typeof expected?.value,
      });
    }
    expect(Complex.prototype.re).toBe(0);
    expect(Complex.prototype.im).toBe(0);
    expect(Complex.prototype.constructor === Complex).toBe(true);
    expect(isComplex(Complex.prototype)).toBe(mathjs.isComplex(reference.prototype));
    class Derived extends Complex {}
    const result = new Derived(2, -3);
    expect(Object.keys(result)).toEqual(['re', 'im']);
    expect(result.constructor === Derived).toBe(true);
    expect(result.clone().constructor === Complex).toBe(true);
    expect(result.toJSON()).toEqual({ mathjs: 'Complex', re: 2, im: -3 });
  }

  expect(Object.hasOwn(NativeComplex.prototype, 're')).toBe(false);
  expect(NativeComplex.prototype.constructor === NativeComplex).toBe(true);
  expect(Object.getOwnPropertyDescriptor(NativeComplex.prototype, 'sin')?.enumerable).toBe(false);
});
