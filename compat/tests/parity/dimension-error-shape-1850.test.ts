import { DimensionError as NativeError } from '@danielsimonjr/mathts-core/internal';
import { all as oracleAll, create as createOracle, lup as oracleLup } from 'mathjs';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import {
  all,
  ArgumentsError,
  create,
  DimensionError,
  index,
  IndexError,
  lup,
  matrix,
  resize,
  sparse,
  subset,
} from '../../src/index.js';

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

describe('compat index error shape (#1850)', () => {
  const oracle = createOracle(oracleAll);
  const shim = create(all);

  it('matches the public constructor and projected native errors', () => {
    const OracleError = Reflect.get(mathjs, 'IndexError') as typeof IndexError;
    const expected = new OracleError(3, 0, 0);
    for (const constructor of [IndexError, shim.IndexError]) {
      const actual = new constructor(3, 0, 0);
      expect(actual).toBeInstanceOf(constructor);
      expect(shape(actual)).toEqual(shape(expected));
    }

    for (const [run, reference] of [
      [() => subset([1], index(3)), () => mathjs.subset([1], mathjs.index(3))],
      [() => shim.subset([1], shim.index(3)), () => oracle.subset([1], oracle.index(3))],
      [() => matrix([[1]]).get([3, 0]), () => mathjs.matrix([[1]]).get([3, 0])],
      [() => sparse([[1]]).get([3, 0]), () => mathjs.sparse([[1]]).get([3, 0])],
      [() => shim.matrix([[1]]).get([3, 0]), () => oracle.matrix([[1]]).get([3, 0])],
      [() => shim.sparse([[1]]).get([3, 0]), () => oracle.sparse([[1]]).get([3, 0])],
    ]) {
      const error = capture(run);
      expect(error).toBeInstanceOf(IndexError);
      expect(shape(error)).toEqual(shape(capture(reference)));
    }
  });
});

describe('compat arguments error shape (#1850)', () => {
  const oracle = createOracle(oracleAll);
  const shim = create(all);

  it('matches the named and instance error constructors', () => {
    const OracleError = Reflect.get(mathjs, 'ArgumentsError') as typeof ArgumentsError;
    const expected = new OracleError('import', 0, 1, 2);
    for (const constructor of [ArgumentsError, shim.ArgumentsError]) {
      const actual = new constructor('import', 0, 1, 2);
      expect(actual).toBeInstanceOf(constructor);
      expect(shape(actual)).toEqual(shape(expected));
    }
  });

  it.each([[[]], [[{}, {}, {}]]])('reports the invalid import argument count', (args) => {
    const actual = capture(() => Reflect.apply(shim.import, shim, args));
    expect(actual).toBeInstanceOf(ArgumentsError);
    expect(shape(actual)).toEqual(shape(capture(() => Reflect.apply(oracle.import, oracle, args))));
  });

  it.each([[[]], [[[1]]], [[[1], [2], 0, 0]]])('matches invalid resize arity', (args) => {
    for (const [run, reference] of [
      [resize, mathjs.resize],
      [shim.resize, oracle.resize],
    ]) {
      const actual = capture(() => Reflect.apply(run, undefined, args));
      expect(actual).toBeInstanceOf(ArgumentsError);
      expect(shape(actual)).toEqual(
        shape(capture(() => Reflect.apply(reference, undefined, args)))
      );
    }
  });
});
