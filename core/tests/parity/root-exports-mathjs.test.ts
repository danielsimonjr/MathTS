import { describe, it, expect } from 'vitest';
import * as core from '../../src/index.js';
import * as internal from '../../src/internal.js';
import * as mathjs from 'mathjs';

/**
 * Root export surface for the mathjs-shaped helpers (#1820, #1822): `factory`,
 * `PartitionedMap` and `ObjectWrappingMap` are exported from
 * `@danielsimonjr/mathts-core` as the same objects that `/internal` exports.
 */
describe('core root exports factory (#1820)', () => {
  it('exports the same factory as /internal', () => {
    expect(typeof core.factory).toBe('function');
    expect(core.factory).toBe(internal.factory);
  });

  it('factory is a mathjs export name', () => {
    expect(Object.keys(mathjs)).toContain('factory');
  });

  it('builds a mathjs-shaped factory function', () => {
    const createX = core.factory('x', ['b', 'a'], ({ a, b }: { a: number; b: number }) => a + b);

    expect(typeof createX).toBe('function');
    expect(createX.isFactory).toBe(true);
    expect(createX.fn).toBe('x');
    expect(createX.dependencies).toEqual(['a', 'b']);
    expect(createX.meta).toBeUndefined();
    expect(createX({ a: 1, b: 2, unused: 100 })).toBe(3);
  });

  it('passes only the requested dependencies and attaches meta', () => {
    const meta = { lazy: true };
    const createKeys = core.factory(
      'keys',
      ['a', '?opt'],
      (deps) => Object.keys(deps).sort(),
      meta
    );

    expect(createKeys.meta).toBe(meta);
    expect(createKeys({ a: 1, other: 2 })).toEqual(['a']);
    expect(createKeys({ a: 1, opt: 2, other: 3 })).toEqual(['a', 'opt']);
  });

  it('throws when a required dependency is missing', () => {
    const createX = core.factory('x', ['a'], ({ a }) => a);
    expect(() => createX({})).toThrow(/x/);
  });

  it('matches the shape of a mathjs factory', () => {
    const create = (): number => 1;
    const ours = core.factory('one', ['subtract', 'add'], create);
    // own enumerable properties of the mathjs factory function (its public type hides them)
    const theirs: Record<string, unknown> = {
      ...mathjs.factory('one', ['subtract', 'add'], create),
    };

    expect(theirs.isFactory).toBe(ours.isFactory);
    expect(theirs.fn).toBe(ours.fn);
    expect(theirs.dependencies).toEqual(ours.dependencies);
  });

  it('leaves the root create and createFactory unchanged', () => {
    const names: Record<string, unknown> = { ...core };

    // root `create` is the typed-function create, not the `create` of ./factory-substrate/runtime/factory.js
    expect(typeof core.create).toBe('function');
    expect(names.create).not.toBe(core.factory);
    expect(names.create).not.toBe(internal.create);
    expect(typeof core.create().addType).toBe('function');

    expect(typeof core.createFactory).toBe('function');
    expect(names.createFactory).not.toBe(core.factory);
  });
});

describe('core root exports the scope maps (#1822)', () => {
  it('exports the same classes as /internal', () => {
    expect(core.PartitionedMap).toBe(internal.PartitionedMap);
    expect(core.ObjectWrappingMap).toBe(internal.ObjectWrappingMap);
  });

  it('ObjectWrappingMap is a Map view of a plain object', () => {
    const object: Record<string, number> = { a: 1 };
    const map = new core.ObjectWrappingMap<string, number>(object);

    expect(map.has('a')).toBe(true);
    expect(map.get('a')).toBe(1);
    expect(map.has('b')).toBe(false);
    expect(map.get('b')).toBeUndefined();

    expect(map.set('b', 2)).toBe(map);
    expect(object.b).toBe(2);
    expect([...map.keys()]).toEqual(['a', 'b']);
    expect(map.size).toBe(2);
    expect(internal.isObjectWrappingMap(map)).toBe(true);

    expect(map.delete('a')).toBe(true);
    expect(object).toEqual({ b: 2 });
  });

  it('PartitionedMap routes the bKeys to map b and the rest to map a', () => {
    const a = new Map<string, number>([['p', 1]]);
    const b = new Map<string, number>();
    const map = new core.PartitionedMap<string, number>(a, b, new Set(['x']));

    expect(map.set('x', 10)).toBe(map);
    map.set('q', 2);

    expect(b.get('x')).toBe(10);
    expect(a.has('x')).toBe(false);
    expect(a.get('q')).toBe(2);

    expect(map.get('x')).toBe(10);
    expect(map.get('p')).toBe(1);
    expect(map.has('x')).toBe(true);
    expect(map.has('missing')).toBe(false);
    expect([...map.keys()].sort()).toEqual(['p', 'q', 'x']);
    expect(map.size).toBe(3);
  });
});
