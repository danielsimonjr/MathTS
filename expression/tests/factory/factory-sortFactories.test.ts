import { describe, it, expect } from 'vitest';
import { sortFactories, factory, isFactory } from '../../src/factory/factory.js';
import type { LegacyFactory } from '../../src/factory/factory.js';

// ---------------------------------------------------------------------------
// factory/factory - sortFactories ordering / circular handling
// ---------------------------------------------------------------------------
describe('factory - sortFactories', () => {
  it('orders factories so dependencies come first', () => {
    const a = factory('a', ['b'], () => 'a');
    const b = factory('b', [], () => 'b');
    const sorted = sortFactories([a, b]).map((f) => (isFactory(f) ? f.fn : f.name));
    expect(sorted.indexOf('b')).toBeLessThan(sorted.indexOf('a'));
  });

  it('throws on a direct circular dependency (adopted core behavior, Bucket B commit 2)', () => {
    const a = factory('a', ['b'], () => 'a');
    const b = factory('b', ['a'], () => 'b');
    // sortFactories now delegates to core's, which throws on ANY cycle instead of
    // silently preserving input order — see CHANGELOG.md Bucket B commit 2.
    expect(() => sortFactories([a, b])).toThrow(/Circular dependency/);
  });

  it('handles a transitive dependency chain', () => {
    const a = factory('a', ['b'], () => 'a');
    const b = factory('b', ['c'], () => 'b');
    const c = factory('c', [], () => 'c');
    const names = sortFactories([a, b, c]).map((f) => (isFactory(f) ? f.fn : f.name));
    expect(names.indexOf('c')).toBeLessThan(names.indexOf('b'));
    expect(names.indexOf('b')).toBeLessThan(names.indexOf('a'));
  });

  it('places legacy factories after regular factories', () => {
    const a = factory('a', [], () => 'a');
    const legacy: LegacyFactory = { name: 'legacy', factory: () => 'legacy' };
    const sorted = sortFactories([legacy, a]);
    const names = sorted.map((f) => (isFactory(f) ? f.fn : f.name));
    expect(names.indexOf('a')).toBeLessThan(names.indexOf('legacy'));
  });
});
