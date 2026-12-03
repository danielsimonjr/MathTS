import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { all, create } from '../src/index.js';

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
    expect(readError(actual, key).constructor).toBe(readError(expected, key).constructor);
  }
  expect(readError(actual, 'reshape').message).toBe(readError(expected, 'reshape').message);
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
