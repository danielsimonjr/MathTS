import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';

const { all, Chain, chain, create } = compat;

describe('MathJS chain constructors', () => {
  it('exports every MathJS module name also present on a full MathJS instance', () => {
    const upstream = oracle.create(oracle.all);
    const missing = Object.keys(upstream).filter(
      (name) => Object.hasOwn(oracle, name) && !Object.hasOwn(compat, name)
    );
    expect(missing).toEqual([]);
  });

  it('exports a constructor matching the named chain factory', () => {
    expect(chain(2)).toBeInstanceOf(Chain);
    const OracleChain = Reflect.get(oracle, 'Chain') as typeof Chain;
    expect(new Chain(2).add(3).done()).toBe(new OracleChain(2).add(3).done());
  });

  it('registers a public chain proxy on just the owning constructor', () => {
    const actual = create(all);
    const reference = oracle.create(oracle.all);
    const expected = Reflect.get(reference, 'Chain') as typeof Chain;
    const name = 'tripleTestValue';
    const operation = (value: number, scale = 3) => value * scale;
    const actualChain = actual.chain(5);
    const expectedChain = new expected(5);

    expect(actual.Chain.createProxy.length).toBe(expected.createProxy.length);
    expect(actual.Chain.createProxy(name, operation)).toBe(expected.createProxy(name, operation));
    const read = (value: object) => Reflect.get(value, name);
    expect(read(actualChain).call(actualChain, 4).done()).toBe(
      read(expectedChain).call(expectedChain, 4).done()
    );
    expect(read(actualChain)).toBe(read(Object.getPrototypeOf(actualChain)));
    expect(read(actualChain)).toBe(read(actualChain));
    expect(read(create(all).chain(5))).toBeUndefined();
    expect(read(chain(5))).toBeUndefined();
    for (const value of [actualChain, expectedChain]) {
      const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(value), name);
      expect(descriptor).toMatchObject({ configurable: true, enumerable: true, writable: true });
      expect(() => read(value)()).toThrow(TypeError);
    }
  });

  it('binds chain methods and constructor identity to the instance', () => {
    const math = create(all);
    const other = create(all);
    math.import({ twice: (x: number) => x * 2 });

    expect(math.chain(2)).toBeInstanceOf(math.Chain);
    expect(math.chain(2)).not.toBeInstanceOf(other.Chain);
    expect(new math.Chain(2).twice().done()).toBe(4);
  });
});
