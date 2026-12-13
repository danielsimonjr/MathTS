import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../src/index.js';
import { Complex as NativeComplex, isComplex } from '@danielsimonjr/mathts-core';

const oraclePrototype = Object.getPrototypeOf(mathjs.complex(0));
const instance = compat.create(compat.all);
describe.each([
  ['named', compat],
  ['default', compat.default],
  ['full instance', instance],
] as const)('%s Complex reflection', (_name, api) => {
  const C = api.Complex;

  it('publishes the constructor and type on the compatibility prototype', () => {
    expect(C).toBe(compat.Complex);
    const descriptor = Object.getOwnPropertyDescriptor(oraclePrototype, 'constructor');
    expect(Object.getOwnPropertyDescriptor(C.prototype, 'constructor')).toEqual({
      ...descriptor,
      value: C,
    });
    expect(Object.getOwnPropertyDescriptor(C.prototype, 'type')).toEqual(
      Object.getOwnPropertyDescriptor(oraclePrototype, 'type')
    );
  });

  it('preserves ownership and component descriptors across creation and conversion', () => {
    const z = api.complex(2, 3);
    const values = [
      new C(2, 3),
      C(2, 3),
      z,
      z.clone(),
      api.add(z, z),
      api.sqrt(-1),
      JSON.parse(JSON.stringify(z), api.reviver),
      C.ZERO,
      C.ONE,
      C.I,
      C.PI,
      C.E,
      C.INFINITY,
      C.NAN,
    ];
    for (const value of values) {
      const expected = mathjs.complex(value.re, value.im);
      expect(Object.getPrototypeOf(value)).toBe(C.prototype);
      expect(value.constructor).toBe(C);
      expect(Object.keys(value)).toEqual(Object.keys(expected));
      expect(Object.getOwnPropertyDescriptors(value)).toEqual(
        Object.getOwnPropertyDescriptors(expected)
      );
      expect(value.type).toBe('Complex');
      expect(value).toBeInstanceOf(NativeComplex);
      expect(isComplex(value)).toBe(true);
      expect(value.toJSON()).toEqual(expected.toJSON());
    }
  });

  it('preserves the subclass constructor on derived values', () => {
    class Derived extends C {}
    const value = new Derived(2, 3);
    expect(value.constructor).toBe(Derived);
    expect(Object.getPrototypeOf(value)).toBe(Derived.prototype);
    expect(Object.keys(value)).toEqual(['re', 'im']);
    expect(value.clone().constructor).toBe(C);
  });
});

it('preserves the native Complex constructor, type marker, and JSON', () => {
  const value = new NativeComplex(2, 3);
  expect(value.constructor).toBe(NativeComplex);
  expect(Object.hasOwn(value, 'type')).toBe(true);
  expect(Object.prototype.propertyIsEnumerable.call(NativeComplex.prototype, 'type')).toBe(false);
  expect(Object.keys(value)).toEqual(['type', 're', 'im']);
  expect(value.toJSON()).toEqual({ mathts: 'Complex', re: 2, im: 3 });
});
