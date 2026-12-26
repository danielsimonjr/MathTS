import { expect, it } from 'vitest';
import { create as vendorCreate, typed as vendorTyped } from '@danielsimonjr/mathts-typed-function';
import {
  BigNumber,
  Complex,
  Fraction,
  FunctionRegistry,
  create,
  createFactory,
  createMathTSTyped,
  mathTyped,
  registerNativeTypes,
  typed,
} from '../../src/index.js';
import { unaryCollectionCallback } from '../../src/internal.js';
import { optimizeCallback } from '../../src/factory-substrate.js';

it('shares the configured dispatcher with registry factories while preserving raw vendor exports', () => {
  expect(typed).toBe(vendorTyped);
  expect(create).toBe(vendorCreate);
  expect(mathTyped).not.toBe(typed);
  const registry = new FunctionRegistry();
  registry.register(
    createFactory('identity', ['typed'], (dependencies) => {
      expect(dependencies.typed).toBe(mathTyped);
      return dependencies.typed('identity', { Complex: (x: unknown) => x });
    })
  );
  expect(registry.get('identity')(3)).toBeInstanceOf(Complex);
});

it('binds conversions and bridge descriptors to the public core constructors', () => {
  registerNativeTypes();
  const fresh = createMathTSTyped();
  expect(fresh).not.toBe(mathTyped);
  for (const [name, ctor] of [
    ['Complex', Complex],
    ['Fraction', Fraction],
    ['BigNumber', BigNumber],
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(ctor.prototype, 'type')).toEqual({
      value: name,
      configurable: false,
      enumerable: false,
      writable: false,
    });
    for (const dispatcher of [mathTyped, fresh]) {
      expect(dispatcher.convert(0.5, name)).toBeInstanceOf(ctor);
      expect(dispatcher.convert('2', name)).toBeInstanceOf(ctor);
    }
  }
});

it('accepts numeric brands from other core copies and rejects mathjs-only markers', () => {
  for (const name of ['Complex', 'Fraction', 'BigNumber', 'Dual']) {
    const { test } = mathTyped._findType(name);
    expect(test({ [Symbol.for(`mathts.core.${name}`)]: true })).toBe(true);
    expect(test({ type: name, [`is${name}`]: true })).toBe(false);
  }
});

it('shares unary callback registrations between internal and factory-substrate', () => {
  const callback = (x: unknown, option: unknown) => [x, option];
  expect(optimizeCallback(callback, [1], 'map').isUnary).toBe(false);
  unaryCollectionCallback(callback);
  expect(optimizeCallback(callback, [1], 'map').isUnary).toBe(true);
});

it('retains the exact result type of each numeric overload', () => {
  const identity = mathTyped('identity', {
    Complex: (x: Complex) => x,
    Fraction: (x: Fraction) => x,
    BigNumber: (x: BigNumber) => x,
  });
  const complex: Complex = identity(new Complex(2, 3));
  const fraction: Fraction = identity(new Fraction(1, 2));
  const decimal: BigNumber = identity(BigNumber.fromNumber(0.5));
  expect(complex).toBeInstanceOf(Complex);
  expect(fraction).toBeInstanceOf(Fraction);
  expect(decimal).toBeInstanceOf(BigNumber);
});
