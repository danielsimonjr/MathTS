import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import * as native from '../../src/index.js';
import { chain, Chain } from '../../src/index.js';

/** Call a chain method by name (the Chain instance type has a string index signature). */
function step(value: unknown, method: string, ...args: unknown[]): unknown {
  const c = chain(value) as unknown as Record<string, (...a: unknown[]) => { done(): unknown }>;
  return c[method](...args).done();
}

/**
 * Native `chain` has a method for every mathjs function, as mathjs `chain` does. The Chain
 * class is built at factory tier 11 of `factories/index.ts` and used to proxy only the names
 * registered by then, so `chain(5).subtract(2)` threw (the native-parity harness,
 * `tests/native-parity/features.test.ts`, records it as `chain.subtract`). The first chain now
 * adds the factories of the later tiers.
 */
describe('native chain proxies the factory functions', () => {
  it('chains functions registered after the Chain class', () => {
    expect(step(5, 'subtract', 2)).toBe(3);
    expect(step(8, 'divide', 2)).toBe(4);
    expect(step([1, 2, 3], 'mean')).toBe(2);
    expect(step([3, 4], 'norm')).toBe(5);
  });

  it('chains typed-only public functions', () => {
    expect(step(-3, 'zeta')).toBeCloseTo(1 / 120, 14);
    expect(String(step('x + x', 'simplify'))).toBe('2 * x');
  });

  it('keeps the methods that existed before', () => {
    const added = (chain(3) as unknown as Record<string, (...a: unknown[]) => unknown>).add(4);
    const doubled = (added as Record<string, (...a: unknown[]) => { done(): unknown }>).multiply(2);
    expect(doubled.done()).toBe(14);
  });

  it('has a method for every mathjs function, the type guards included', () => {
    chain(1);
    const proto = Chain.prototype as unknown as Record<string, unknown>;
    const oracle = mathjs.create(mathjs.all) as unknown as Record<string, unknown>;
    // Instance machinery that stays on compat (#1823); native has no such function. mathjs
    // itself leaves out `isChain` (it collides with the chain's own flag).
    const decided = new Set([
      'create',
      'emit',
      'factory',
      'import',
      'isChain',
      'off',
      'on',
      'once',
    ]);
    const missing = Object.keys(oracle).filter(
      (name) =>
        typeof oracle[name] === 'function' &&
        !/^[A-Z]/.test(name) &&
        !decided.has(name) &&
        !(name in proto)
    );
    // Work package 7 of docs/reports/2026-11-30-native-mathjs-parity-audit.md: the 17
    // functions (apply, bigint, bin, boolean, compile, den, evaluate, help, hex, mode, num,
    // oct, parser, randomInt, reviver, sparse, string) and the 43 type guards were missing.
    expect(missing).toEqual([]);
  });

  it('chains the functions that only the package barrel has, with the right values', () => {
    expect(step(255, 'hex')).toBe('0xff');
    expect(step(5, 'bin')).toBe('0b101');
    expect(step(8, 'oct')).toBe('0o10');
    expect(step(7, 'bigint')).toBe(7n);
    expect(step(0, 'boolean')).toBe(false);
    expect(step(12, 'string')).toBe('12');
    expect(step([1, 2, 2, 3], 'mode')).toEqual([2]);
    expect(step('2 + 3', 'evaluate')).toBe(5);
    expect(step(5, 'isNumber')).toBe(true);
    expect(step('5', 'isNumber')).toBe(false);
    // A native-only function: the chain value is the first argument.
    expect(step(10, 'fibonacci')).toBe(55);
  });

  it('the chained evaluate is the sandboxed one', () => {
    expect(() => step('x = 1', 'evaluate')).toThrow(/^Security: assignment/);
  });

  it('does not chain classes, factory constructors or isChain', () => {
    chain(1);
    const proto = Chain.prototype as unknown as Record<string, unknown>;
    expect(Object.hasOwn(proto, 'Parser')).toBe(false);
    expect(Object.hasOwn(proto, 'createAdd')).toBe(false);
    expect(proto.isChain).toBe(true);
  });
});

describe('pipe with native functions (#1866)', () => {
  it('applies scientific functions, extra arguments and subsequent steps', () => {
    const initial = chain([2, 4, 8]);
    expect(initial.pipe(native.ptp).pipe(Math.pow, 2).done()).toBe(36);
    expect(initial.done()).toEqual([2, 4, 8]);
  });

  it('forwards to each callable export with the current value first', () => {
    const current = chain(2);
    const marker = Symbol();
    for (const [name, fn] of Object.entries(native)) {
      if (typeof fn !== 'function' || /^[A-Z]/.test(name)) continue;
      // Intercept invocation so constructors, expensive functions and stateful APIs
      // can be checked without fabricating domain-specific input for each export.
      const observed = new Proxy(fn as (...args: unknown[]) => unknown, {
        apply(target, _receiver, args) {
          expect(target).toBe(fn);
          expect(args).toEqual([2, marker]);
          return marker;
        },
      });
      expect(current.pipe(observed, marker).done(), name).toBe(marker);
    }
    expect(() =>
      current.pipe(() => {
        throw new Error('domain');
      })
    ).toThrow('domain');
  });
});
