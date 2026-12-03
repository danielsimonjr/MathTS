import { config as nativeConfig } from '@danielsimonjr/mathts-functions';
import { describe, expect, it } from 'vitest';
import { lazyDefaultObject } from '../src/lazy-default-object.js';

describe('lazy default compatibility object', () => {
  it('creates one instance on the first read and preserves accessor receivers', () => {
    let builds = 0;
    const lazy = lazyDefaultObject(() => {
      builds += 1;
      return {
        value: 3,
        get doubled() {
          return this.value * 2;
        },
      };
    });

    expect(builds).toBe(0);
    expect(lazy.doubled).toBe(6);
    expect(builds).toBe(1);
    const child = Object.create(lazy) as typeof lazy;
    child.value = 5;
    expect(child.doubled).toBe(10);
    expect(lazy.doubled).toBe(6);
    expect(builds).toBe(1);
  });

  it('preserves descriptors, the prototype and extensibility', () => {
    const prototype = { inherited: 7 };
    const lazy = lazyDefaultObject(() =>
      Object.assign(Object.create(prototype) as { value: number }, { value: 3 })
    );
    const symbol = Symbol('fixed');

    Object.defineProperty(lazy, 'receiver', {
      get() {
        return this;
      },
      configurable: true,
    });
    expect(Reflect.get(lazy, 'receiver')).toBe(lazy);
    expect(Reflect.deleteProperty(lazy, 'receiver')).toBe(true);
    Object.defineProperty(lazy, symbol, { value: 4, enumerable: true });
    expect(Object.getOwnPropertyDescriptor(lazy, symbol)).toEqual({
      value: 4,
      enumerable: true,
      configurable: false,
      writable: false,
    });
    expect(Reflect.ownKeys(lazy)).toEqual(['value', symbol]);
    expect(Object.getPrototypeOf(lazy)).toBe(prototype);
    Object.seal(lazy);
    lazy.value = 6;
    expect(lazy.value).toBe(6);
    expect(Reflect.deleteProperty(lazy, 'value')).toBe(false);
    expect(Object.isSealed(lazy)).toBe(true);
    Object.freeze(lazy);
    expect(Object.isFrozen(lazy)).toBe(true);
    expect(Reflect.set(lazy, 'value', 9)).toBe(false);
  });
});

it('captures default instance settings when the entry is loaded', async () => {
  const before = nativeConfig();
  const { default: math, all, create } = await import('../src/index.js');
  try {
    nativeConfig({ relTol: before.relTol * 10 });
    const instance = create(all);
    const Sparse = instance.SparseMatrix as new (
      data: unknown,
      datatype: string
    ) => { valueOf(): unknown[][]; zero: unknown };
    const sparse = new Sparse(instance.matrix([[1, 0]]), 'BigNumber');
    const value = sparse.valueOf()[0][0];
    const zero = sparse.zero;
    expect(math.config().relTol).toBe(before.relTol);
    expect(math.add(2, 3)).toBe(5);
    expect(value).toBeInstanceOf(math.BigNumber);
    expect(zero).toBeInstanceOf(math.BigNumber);
    expect(Reflect.get(Object(value), 'constructor')).toBe(math.BigNumber);
    const ZeroConstructor = Reflect.get(Object(zero), 'constructor') as typeof math.BigNumber;
    const precision = math.config().precision;
    try {
      math.config({ precision: 37 });
      expect(ZeroConstructor.precision).toBe(37);
    } finally {
      math.config({ precision });
    }
  } finally {
    nativeConfig({ relTol: before.relTol });
  }
});
