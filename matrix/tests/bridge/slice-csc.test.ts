import { describe, it, expect } from 'vitest';
import { slice2d } from '../../src/bridge/matrix-factories/shape/slice-2d.js';
import { buildSparseCscFromEntries } from '../../src/bridge/matrix-factories/builders/sparse-csc-from-entries.js';
type MatrixLike = { size(): number[]; subset(index: unknown): unknown; valueOf?: () => unknown };
type TestMatrixCtor = (data: unknown[][]) => MatrixLike;
const passThroughCtor = (data: unknown[][]) => data;
const dummyCtor: TestMatrixCtor = () => ({ size: () => [1, 1], subset: () => 0 });

describe('slice2d', () => {
  it('axis 0 builds Index([i], cols); axis 1 builds Index(rows, [j])', () => {
    class FakeIndex {
      args: unknown[];
      constructor(...args: unknown[]) {
        this.args = args;
      }
    }
    const rangeFn = (start: number, end: number) => ({ start, end });
    let seen: unknown;
    const value: MatrixLike = {
      size: () => [3, 5],
      subset: (index: unknown) => {
        seen = index;
        return 0;
      },
    };
    Reflect.apply(slice2d, undefined, [value, 1, 2, passThroughCtor, FakeIndex, rangeFn]);
    expect((seen as FakeIndex).args).toEqual([{ start: 0, end: 3 }, [2]]);
    Reflect.apply(slice2d, undefined, [value, 0, 1, passThroughCtor, FakeIndex, rangeFn]);
    expect((seen as FakeIndex).args).toEqual([[1], { start: 0, end: 5 }]);
  });

  it('non-2-D input throws Error with the original message (class + string)', () => {
    const value: MatrixLike = {
      size: () => [2, 2, 2],
      subset: () => {
        throw new Error('subset must not run');
      },
    };
    expect(() => slice2d(value, 0, 0, dummyCtor, class {}, () => 0)).toThrow(
      'Only two dimensional matrix is supported'
    );
  });

  it('subset matrix result is returned as-is; a scalar is wrapped as [[value]]', () => {
    class FakeIndex {
      args: unknown[];
      constructor(...args: unknown[]) {
        this.args = args;
      }
    }
    class FakeMatrix {
      size(): number[] {
        return [2, 1];
      }
      subset(): unknown {
        return 0;
      }
    }
    Object.defineProperty(FakeMatrix.prototype, 'isMatrix', { value: true });
    const wrapped: unknown[][][] = [];
    const wrap = (data: unknown[][]) => {
      wrapped.push(data);
      return data;
    };
    const matrixResult = new FakeMatrix();
    const asMatrix: MatrixLike = {
      size: () => [2, 2],
      subset: () => matrixResult,
    };
    expect(
      Reflect.apply(slice2d, undefined, [
        asMatrix,
        1,
        0,
        wrap,
        FakeIndex,
        (a: number, b: number) => ({ a, b }),
      ])
    ).toBe(matrixResult);
    expect(wrapped).toEqual([]);

    const asScalar: MatrixLike = {
      size: () => [2, 2],
      subset: () => 4,
    };
    expect(
      Reflect.apply(slice2d, undefined, [
        asScalar,
        1,
        1,
        wrap,
        FakeIndex,
        (a: number, b: number) => ({ a, b }),
      ])
    ).toEqual([[4]]);
    expect(wrapped).toEqual([[[4]]]);
  });
});

describe('buildSparseCscFromEntries', () => {
  it('sorts by col then row and keeps duplicate (col,row) pairs in encounter order', () => {
    const captured = buildSparseCscFromEntries(
      [
        { row: 1, col: 0, value: 5 },
        { row: 0, col: 0, value: 1 },
        { row: 1, col: 0, value: 7 },
      ],
      2,
      [3, 2],
      (data) => data
    ) as { values: unknown[]; index: number[]; ptr: number[]; size: number[] };
    // After sort: (0,0,1), (1,0,5), (1,0,7). Col 0 has 3 nnz; col 1 empty.
    expect(captured.ptr).toEqual([0, 3, 3]);
    expect(captured.index).toEqual([0, 1, 1]);
    expect(captured.values).toEqual([1, 5, 7]);
    expect(captured.size).toEqual([3, 2]);
  });

  it('wrappers pass size through: columns [N,M], rows [N,M] with N/M swapped meaning', () => {
    const asCols = buildSparseCscFromEntries([], 4, [7, 4], (data) => data) as { size: number[] };
    const asRows = buildSparseCscFromEntries([], 4, [3, 4], (data) => data) as { size: number[] };
    expect(asCols.size).toEqual([7, 4]);
    expect(asRows.size).toEqual([3, 4]);
    expect(asCols).not.toEqual(asRows);
  });
});
