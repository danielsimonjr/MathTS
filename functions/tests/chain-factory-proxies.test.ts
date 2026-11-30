import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { chain, Chain } from '../src/index.js';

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

  it('has a method for every mathjs function', () => {
    chain(1);
    const proto = Chain.prototype as unknown as Record<string, unknown>;
    const oracle = mathjs.create(mathjs.all) as unknown as Record<string, unknown>;
    // Instance machinery that stays on compat (#1823), and the type guards.
    const decided = new Set(['config', 'create', 'emit', 'factory', 'import', 'off', 'on', 'once']);
    const missing = Object.keys(oracle).filter(
      (name) =>
        typeof oracle[name] === 'function' &&
        !/^[A-Z]/.test(name) &&
        !/^is[A-Z]/.test(name) &&
        !decided.has(name) &&
        !(name in proto)
    );
    // Not on the factory scope, so not chain methods yet (work package 7 of
    // docs/reports/2026-11-30-native-mathjs-parity-audit.md). Shrink this list as they are added.
    expect(missing.sort()).toEqual([
      'apply',
      'bigint',
      'bin',
      'boolean',
      'compile',
      'den',
      'evaluate',
      'help',
      'hex',
      'mode',
      'num',
      'oct',
      'parser',
      'randomInt',
      'reviver',
      'sparse',
      'string',
    ]);
  });
});
