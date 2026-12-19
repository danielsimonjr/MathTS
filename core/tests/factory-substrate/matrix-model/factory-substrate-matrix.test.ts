import { describe, it, expect } from 'vitest';
import {
  createTyped,
  createMatrixAlgorithmSuite,
  createMatAlgo01xDSid,
  createMatAlgo02xDS0,
  createMatAlgo03xDSf,
  createMatAlgo06xS0S0,
  createFibonacciHeapClass,
  createSpaClass,
  createImmutableDenseMatrixClass,
  createIndexClass,
} from '../../../src/factory-substrate.js';
import type {
  DenseMatrixConstructorData,
  SparseMatrixConstructorData,
} from '../../../src/factory-substrate/matrix-model/matrix-types.js';
import { Range } from '../../../src/types/matrix/Range.js';

const smaller = (a: number, b: number) => a < b;
const FibonacciHeap = createFibonacciHeapClass({
  smaller,
  larger: (a: number, b: number) => a > b,
});

describe('sparse matrix workspace', () => {
  it('extracts entries in key order after consolidation and arbitrary removals', () => {
    const heap = new FibonacciHeap<string>();
    expect(heap.extractMinimum()).toBeNull();
    const nodes = Array.from({ length: 33 }, (_, i) => heap.insert((i * 7) % 33, String(i)));
    expect(heap.extractMinimum()?.key).toBe(0);
    const removed = nodes.filter((n) => n.parent && n.key % 3 === 0);
    const keys = new Set(removed.map((n) => n.key));
    expect(keys.size).toBeGreaterThan(0);
    for (const node of removed) heap.remove(node);
    const remaining = Array.from({ length: 32 }, (_, i) => i + 1).filter((i) => !keys.has(i));
    expect(heap.size()).toBe(remaining.length);
    for (const key of remaining) expect(heap.extractMinimum()?.key).toBe(key);
    expect(heap.isEmpty()).toBe(true);
    heap.insert(1, 'a');
    heap.clear();
    expect(heap.size()).toBe(0);
  });
  it('visits nonzero entries in a closed interval and restores its heap', () => {
    const Spa = createSpaClass({
      FibonacciHeap,
      addScalar: (a: number, b: number) => a + b,
      isZero: (v: number) => v === 0,
    });
    const spa = new Spa();
    spa.set(7, 1);
    spa.set(7, 2);
    spa.accumulate(2, 9);
    spa.accumulate(2, -9);
    spa.set(1, 4);
    spa.set(4, 8);
    const entries = (from: number, to: number) => {
      const out: unknown[] = [];
      spa.forEach(from, to, (i, value) => out.push([i, value]));
      return out;
    };
    expect(entries(2, 4)).toEqual([[4, 8]]);
    expect(entries(0, 7)).toEqual([
      [1, 4],
      [4, 8],
      [7, 2],
    ]);
    spa.swap(1, 4);
    spa.swap(7, 8);
    spa.swap(6, 8);
    expect(spa.get(7)).toBe(0);
    expect(entries(0, 8)).toEqual([
      [1, 8],
      [4, 4],
      [6, 2],
    ]);
  });
});

// Only the vector operations consumed by the index and immutable matrix factories.
class Vector {
  _size: number[];
  constructor(public _data: number[] = []) {
    this._size = [_data.length];
  }
  size() {
    return this._size;
  }
  valueOf() {
    return this._data;
  }
  toArray() {
    return this._data.slice();
  }
  forEach(callback: (value: number) => void) {
    this._data.forEach(callback);
  }
}
Object.defineProperty(Vector.prototype, 'isMatrix', { value: true });
const ImmutableDenseMatrix = createImmutableDenseMatrixClass({ DenseMatrix: Vector, smaller });
const Index = createIndexClass({
  ImmutableDenseMatrix,
  getMatrixDataType: (v: unknown[] | Vector) => typeof (Array.isArray(v) ? v : v.valueOf())[0],
});

describe('matrix indices with injected storage', () => {
  it('caches extrema without serializing them or allowing mutation', () => {
    const m = new ImmutableDenseMatrix([4, 1, 7]);
    expect(m.min()).toBe(1);
    expect(m.max()).toBe(7);
    expect(m.toJSON()).not.toHaveProperty('min');
    const copy = m.clone();
    expect(copy._data).not.toBe(m._data);
    expect(ImmutableDenseMatrix.fromJSON(m.toJSON()).max()).toBe(7);
    expect(new ImmutableDenseMatrix().min()).toBeUndefined();
    expect(() => m.resize([10])).toThrow('resize');
    expect(() => m.reshape([1, 3])).toThrow('reshape');
    expect(() => m.swapRows(0, 1)).toThrow('swapRows');
    expect(() => m.set([0], 9)).toThrow('set');
  });
  it('keeps mask source sizes separate from selected counts', () => {
    const idx = new Index(3n, [true, false, true], [4, 1], new Range(2, 5));
    expect(idx.isScalar()).toBe(false);
    expect(idx._sourceSize).toEqual([null, 3, null, null]);
    expect(idx.size()).toEqual([1, 2, 2, 3]);
    expect(idx.min()).toEqual([3, 0, 1, 2]);
    expect(idx.max()).toEqual([3, 2, 4, 4]);
    expect(idx.valueOf()).toEqual([3, [0, 2], [4, 1], [2, 3, 4]]);
    expect(idx.clone().toArray()).toEqual(idx.toArray());
    expect(Index.fromJSON(idx.toJSON()).toArray()).toEqual(idx.toArray());
    expect(idx.dimension(4)).toBeNull();
    const dims: unknown[] = [];
    idx.forEach((d, i) => {
      expect(d).toBe(idx.dimension(i));
      dims.push(d);
    });
    expect(dims).toHaveLength(4);
    expect(idx.getObjectProperty()).toBeNull();
  });
  it('distinguishes object properties from scalar coordinates and validates arrays', () => {
    const prop = Index.create(['x']);
    expect(prop.getObjectProperty()).toBe('x');
    expect(prop.toString()).toBe('["x"]');
    expect(new Index(2, 3).isScalar()).toBe(true);
    expect(new Index(new Vector([1, 3])).toArray()).toEqual([[1, 3]]);
    expect(() => new Index([1, 2.5])).toThrow('integer');
    expect(() => new Index({})).toThrow('Dimension');
  });
});

// The algorithms only require the data layout and result constructors.
class Dense {
  _size: [number, number];
  constructor(
    public _data: number[][],
    public _datatype?: string
  ) {
    this._size = [_data.length, _data[0].length];
  }
  size() {
    return this._size;
  }
  datatype() {
    return this._datatype;
  }
  getDataType() {
    return 'number';
  }
  valueOf() {
    return this._data;
  }
  create(data: number[][], datatype?: string) {
    return new Dense(data, datatype);
  }
  createDenseMatrix({ data, datatype }: DenseMatrixConstructorData) {
    return this.create(data as number[][], datatype);
  }
  map(fn: (x: number) => number) {
    return new Dense(this._data.map((row) => row.map(fn)));
  }
}
Object.defineProperty(Dense.prototype, 'isMatrix', { value: true });
Object.defineProperty(Dense.prototype, 'isDenseMatrix', { value: true });

describe('elementwise algorithms on injected matrix data', () => {
  const typed = createTyped({ DenseMatrix: Dense });
  const matrix = (data: number[][]) => new Dense(data);
  const suite = createMatrixAlgorithmSuite({ typed, matrix });
  const minus = (a: unknown, b: unknown) => Number(a) - Number(b);
  it('broadcasts row and column vectors and preserves operand order for scalars', () => {
    const subtract = typed('subtract', suite({ elop: minus, Ds: true, scalar: 'number' }));
    expect(subtract([[4], [6]], [[1, 2]])).toEqual([
      [3, 2],
      [5, 4],
    ]);
    expect(subtract([1, 2], 3)).toEqual([-2, -1]);
    expect(subtract(3, [1, 2])).toEqual([2, 1]);
    const d = matrix([[1, 2]]);
    expect(subtract(3, d)).toEqual(matrix([[2, 1]]));
    expect(subtract(d, 3)).toEqual(matrix([[-2, -1]]));
    expect(() => subtract([[1, 2]], [[1, 2, 3]])).toThrow();
  });
  it('dispatches recursive signatures through the supplied typed instance', () => {
    const sub = typed('sub', { 'number,number': minus, ...suite({ Ds: true, scalar: 'number' }) });
    expect(sub([[4, 6]], [[1, 2]])).toEqual([[3, 4]]);
    expect(sub(10, [[1, 2]])).toEqual([[9, 8]]);
  });
  it('distinguishes identity, annihilator and general operations at implicit zeros', () => {
    const dense = matrix([
      [1, 2],
      [3, 4],
    ]);
    const annihilator = createMatAlgo02xDS0({ typed });
    type Sparse = Parameters<typeof annihilator>[1];
    function createSparseMatrix({ size, ptr, index, values }: SparseMatrixConstructorData): Sparse {
      return {
        _size: size,
        _ptr: ptr,
        _index: index,
        _values: values,
        getDataType: () => 'number',
        isZero: (x: unknown) => x === 0,
        isZero_Full: (x: unknown) => x === 0,
        createSparseMatrix,
      };
    }
    const add = (a: unknown, b: unknown) => Number(a) + Number(b);
    const times = (a: unknown, b: unknown) => Number(a) * Number(b);
    const identity = createMatAlgo01xDSid({ typed });

    const general = createMatAlgo03xDSf({ typed });
    const input = createSparseMatrix({
      size: [2, 2],
      ptr: [0, 1, 2],
      index: [1, 0],
      values: [5, 6],
    });
    const intersection = createMatAlgo06xS0S0({ typed });
    expect(intersection(input, input, times)).toMatchObject({
      _values: [25, 36],
      _index: [1, 0],
      _ptr: [0, 1, 2],
    });
    const pattern = { ...input, _values: undefined };
    expect(intersection(pattern, input, times)).toMatchObject({
      _values: undefined,
      _index: [1, 0],
      _ptr: [0, 1, 2],
    });
    expect(identity(dense, input, add, false)._data).toEqual([
      [1, 8],
      [8, 4],
    ]);
    expect(annihilator(dense, input, times, false)).toMatchObject({
      _values: [15, 12],
      _index: [1, 0],
      _ptr: [0, 1, 2],
    });
    expect(general(dense, input, minus, true)._data).toEqual([
      [-1, 4],
      [2, -4],
    ]);
    expect(() => identity(dense, { ...input, _values: undefined }, add, false)).toThrow('Pattern');
    expect(() => general(dense, { ...input, _size: [3, 2] }, minus, false)).toThrow('Dimension');
    expect(dense._data).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
});
