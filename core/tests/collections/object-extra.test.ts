import { describe, it, expect } from 'vitest';
import {
  clone,
  deepExtend,
  deepStrictEqual,
  canDefineProperty,
  traverse,
} from '../../src/collections/object.js';

// ---------------------------------------------------------------------------
// utils/object - less-traveled branches
// ---------------------------------------------------------------------------
describe('object utils - extra branches', () => {
  it('clone treats a function as immutable (returns same reference)', () => {
    const fn = () => 1;
    expect(clone(fn)).toBe(fn);
  });

  it('clone returns the same Date value but a new instance', () => {
    const d = new Date(1000);
    const c = clone(d);
    expect(c).not.toBe(d);
    expect(c.valueOf()).toBe(1000);
  });

  it('deepExtend merges nested objects and arrays', () => {
    const a: Record<string, unknown> = { nested: { x: 1 }, list: [{ p: 1 }] };
    const b: Record<string, unknown> = { nested: { y: 2 }, list: [{ q: 2 }], extra: [1, 2] };
    deepExtend(a, b);
    expect(a.nested).toEqual({ x: 1, y: 2 });
    expect((a.list as unknown[])[0]).toEqual({ p: 1, q: 2 });
    expect(a.extra).toEqual([1, 2]);
  });

  it('deepExtend into an array target', () => {
    const a: Record<string, unknown>[] = [{ x: 1 }];
    deepExtend(a, [{ y: 2 }]);
    expect(a[0]).toEqual({ x: 1, y: 2 });
  });

  it('deepExtend throws when extending an object with an array', () => {
    expect(() => deepExtend({}, [1, 2])).toThrow('Cannot extend an object with an array');
  });

  it('deepStrictEqual compares functions by reference', () => {
    const fn = () => 0;
    expect(deepStrictEqual(fn, fn)).toBe(true);
    expect(deepStrictEqual(fn, () => 0)).toBe(false);
  });

  it('deepStrictEqual returns false for object vs non-object', () => {
    expect(deepStrictEqual({ a: 1 }, 5)).toBe(false);
    expect(deepStrictEqual({ a: 1 }, [1])).toBe(false);
  });

  it('deepStrictEqual returns false when b has an extra key', () => {
    expect(deepStrictEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });

  it('deepStrictEqual returns true for equal nested objects', () => {
    expect(deepStrictEqual({ a: { b: 1 } }, { a: { b: 1 } })).toBe(true);
  });

  it('canDefineProperty returns true on a modern engine', () => {
    expect(canDefineProperty()).toBe(true);
  });

  it('traverse creates missing namespaces', () => {
    const obj: Record<string, unknown> = {};
    const leaf = traverse(obj, 'a.b.c');
    leaf.value = 42;
    expect(
      (obj as unknown as Record<string, Record<string, Record<string, Record<string, unknown>>>>).a
        .b.c.value
    ).toBe(42);
  });
});
