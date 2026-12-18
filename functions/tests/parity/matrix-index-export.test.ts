import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import * as functions from '../../src/index.js';
import { MatrixIndex, index, range, subset, type MatrixIndexInstance } from '../../src/index.js';
import { factory_compatBridge } from '../../src/factories/internal.js';

/**
 * #1818 (NAT-IDX-1): the mathjs matrix-subscript class `Index` is a native value
 * export under the name `MatrixIndex`. The name `Index` stays unused in this
 * package, because `@danielsimonjr/mathts-tensor` exports an unrelated `Index`.
 */

/** Own member names of a class side (the constructor or its prototype), sorted. */
function memberNames(target: object): string[] {
  return Object.getOwnPropertyNames(target).sort();
}

// The mathjs type declarations do not declare the runtime export `Index`.
const OracleIndex = Reflect.get(mathjs, 'Index') as new (...args: unknown[]) => object;

describe('MatrixIndex export (#1818)', () => {
  it('the oracle exports the class', () => {
    expect(typeof OracleIndex).toBe('function');
  });

  it('is a value export, and `Index` is not', () => {
    expect(typeof MatrixIndex).toBe('function');
    expect('MatrixIndex' in functions).toBe(true);
    expect('Index' in functions).toBe(false);
  });

  it('is the class object that the factory scope and compat use', () => {
    expect(MatrixIndex).toBe(factory_compatBridge.constructors.Index);
  });

  it('constructs with `new`', () => {
    const idx: MatrixIndexInstance = new MatrixIndex(1, 0);
    expect(idx).toBeInstanceOf(MatrixIndex);
    expect(idx.isIndex).toBe(true);
    expect(idx.type).toBe('Index');
    expect(idx.size()).toEqual([1, 1]);
    expect(idx.isScalar()).toBe(true);
  });

  it('index(...) returns its instances', () => {
    expect(index(0, 1)).toBeInstanceOf(MatrixIndex);
    expect(index(range(0, 2), 1)).toBeInstanceOf(MatrixIndex);
  });

  it('subset accepts an instance, for reading and for replacing', () => {
    const data = [
      [1, 2],
      [3, 4],
    ];
    expect(subset(data, new MatrixIndex(1, 0))).toBe(3);
    expect(subset(data, new MatrixIndex(1, 0))).toBe(subset(data, index(1, 0)));
    expect(subset(data, new MatrixIndex([0, 1], 1))).toEqual(subset(data, index([0, 1], 1)));
    expect(subset(data, new MatrixIndex(0, 1), 9)).toEqual([
      [1, 9],
      [3, 4],
    ]);
  });

  it('round-trips through toJSON and the static fromJSON', () => {
    const idx = new MatrixIndex(1, 0);
    const copy = MatrixIndex.fromJSON(idx.toJSON());
    expect(copy).toBeInstanceOf(MatrixIndex);
    expect(copy.toArray()).toEqual(idx.toArray());
  });

  it('has every prototype member of the mathjs 15.3.0 Index', () => {
    const oracle = memberNames(OracleIndex.prototype);
    expect(oracle).toContain('dimension');
    expect(memberNames(MatrixIndex.prototype)).toEqual(expect.arrayContaining(oracle));
    // The one native addition; a new one must be added here deliberately.
    const extra = memberNames(MatrixIndex.prototype).filter((name) => !oracle.includes(name));
    expect(extra).toEqual(['mapDimensions']);
  });

  it('has the static members of the mathjs 15.3.0 Index', () => {
    expect(memberNames(MatrixIndex)).toEqual(memberNames(OracleIndex));
    expect(MatrixIndex.name).toBe(OracleIndex.name);
  });
});
