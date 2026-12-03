import { DimensionError as NativeError } from '@danielsimonjr/mathts-core/internal';
import { all as oracleAll, create as createOracle, lup as oracleLup } from 'mathjs';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create, DimensionError, lup } from '../../src/index.js';

function shape(error: Error) {
  const properties = Object.getOwnPropertyDescriptors(error);
  // Stack frame paths necessarily differ between the implementations.
  if (typeof properties.stack?.value === 'string') {
    properties.stack.value = properties.stack.value.split('\n')[0];
  }
  return {
    constructor: error.constructor.name,
    instanceOfRange: error instanceof RangeError,
    properties,
    text: error.toString(),
  };
}

function capture(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    if (error instanceof Error) return error;
    throw error;
  }
  throw new Error('Expected dimension error');
}

describe('compat dimension error shape (#1850)', () => {
  const oracle = createOracle(oracleAll);
  const shim = create(all);

  it('keeps native errors intact and exposes the public shim constructor shape', () => {
    const original = new NativeError(2, 3);
    const OracleError = Reflect.get(mathjs, 'DimensionError') as typeof NativeError;
    const expected = new OracleError(2, 3);
    for (const constructor of [DimensionError, shim.DimensionError]) {
      const actual = new constructor(2, 3);
      expect(shape(actual)).toEqual(shape(expected));
      expect(actual).toBeInstanceOf(constructor);
    }
    expect(original.constructor).toBe(NativeError);
  });

  it('projects errors thrown by the native LU factorization', () => {
    for (const [run, reference] of [
      [() => lup([]), () => oracleLup([])],
      [() => shim.lup([]), () => oracle.lup([])],
    ]) {
      const error = capture(run);
      expect(error).toBeInstanceOf(DimensionError);
      expect(shape(error)).toEqual(shape(capture(reference)));
    }
  });
});
