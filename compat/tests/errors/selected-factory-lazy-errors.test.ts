import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { all, create, factory } from '../../src/index.js';
import { FACTORY_DIAGNOSTIC_ORDER } from '../../src/factories/factory-diagnostic-order.generated.js';

const complete = mathjs.all as NonNullable<typeof mathjs.all>;

function readError(surface: object, key: string): Error {
  try {
    Reflect.get(surface, key);
  } catch (error) {
    if (error instanceof Error) return error;
    throw error;
  }
  throw new Error(`Reading ${key} unexpectedly succeeded`);
}

it('defers selected boundary and expression factory errors until the public property is read', () => {
  const actual = create({
    createReshape: all.createReshape,
    createParse: all.createParse,
    createSqrtm: all.createSqrtm,
  });
  const expected = mathjs.create({
    createReshape: complete.createReshape,
    createParse: complete.createParse,
    createSqrtm: complete.createSqrtm,
  });
  for (const key of ['reshape', 'parse', 'sqrtm'] as const) {
    expect(Object.getOwnPropertyDescriptor(actual, key)?.get).toBeTypeOf('function');
    const actualError = readError(actual, key);
    const expectedError = readError(expected, key);
    expect(actualError.constructor).toBe(expectedError.constructor);
    expect(actualError.message).toBe(expectedError.message);
  }
  expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
});

it('keeps the selected wrapper stable and honors assignment to the factory property', () => {
  const actual = create({ createReshape: all.createReshape });
  const first = () => 1;
  const second = () => 2;
  Reflect.set(actual, 'reshape', first);
  const read = actual.reshape;
  expect(actual.reshape).toBe(read);
  expect(Reflect.apply(read, undefined, [])).toBe(1);
  Reflect.set(actual, 'reshape', second);
  expect(actual.reshape).not.toBe(read);
  expect(Reflect.apply(actual.reshape, undefined, [])).toBe(2);
});

it('preserves the dependency order declared by a user factory with the same name', () => {
  const dependencies: ['abs', 'typed'] = ['abs', 'typed'];
  const actual = create({ custom: factory('sqrtm', dependencies, () => 1) });
  const expected = mathjs.create({ custom: mathjs.factory('sqrtm', dependencies, () => 1) });
  expect(readError(actual, 'sqrtm').message).toBe(readError(expected, 'sqrtm').message);
});

it('keeps selected custom factory products by identity, including built-in names', () => {
  const product = () => 42;
  for (const name of ['customProduct', 'simplify']) {
    const actual = create({ productFactory: factory(name, [], () => product) });
    const expected = mathjs.create({ productFactory: mathjs.factory(name, [], () => product) });
    for (const instance of [actual, expected]) {
      expect(Reflect.get(instance, name)).toBe(product);
      instance.config({ precision: 37 });
      expect(Reflect.get(instance, name)).toBe(product);
    }
  }
  const actual = create({});
  const expected = mathjs.create({});
  actual.import(factory('lateProduct', [], () => product));
  expected.import(mathjs.factory('lateProduct', [], () => product));
  expect(Reflect.get(actual, 'lateProduct')).toBe(product);
  expect(Reflect.get(expected, 'lateProduct')).toBe(product);
});

it('scopes factory activation while leaving native factory products wrapped', () => {
  const ambientPrecision = NativeBigNumber.precision;
  const precision = ambientPrecision === 37 ? 38 : 37;
  const product = () => NativeBigNumber.precision;
  let activationPrecision: number | undefined;
  const custom = factory('customProduct', [], () => {
    activationPrecision = NativeBigNumber.precision;
    return product;
  });

  const selected = create({ custom }, { precision });
  expect(Reflect.get(selected, 'customProduct')).toBe(product);
  expect(activationPrecision).toBe(precision);
  expect(product()).toBe(ambientPrecision);
  const native = factory_compatBridge.createFactoryInstance({ custom }, { precision }) as object;
  const nativeProduct = Reflect.get(native, 'customProduct');
  expect(nativeProduct).not.toBe(product);
  expect(nativeProduct()).toBe(precision);
});

it('matches the missing-dependency diagnostics for the generated built-in factory orders', () => {
  for (const key of Object.keys(FACTORY_DIAGNOSTIC_ORDER)) {
    const builtin = all[key as keyof typeof all];
    const reference = complete[key as keyof typeof complete];
    const actual = create({ [key]: builtin });
    const expected = mathjs.create({ [key]: reference });
    if (Reflect.get(builtin, 'meta')?.isTransformFunction) {
      expect(Reflect.get(actual, builtin.fn), key).toBe(Reflect.get(expected, builtin.fn));
      continue;
    }
    expect(readError(actual, builtin.fn).message, key).toBe(
      readError(expected, builtin.fn).message
    );
  }
});
