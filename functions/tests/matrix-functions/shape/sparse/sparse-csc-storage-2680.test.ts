import { describe, it, expect } from 'vitest';
import { sparse } from '../../../../src/index.js';

type Csc = { _values: number[]; _index: number[]; _ptr: number[]; _size: number[] };

describe('sparse() — CSC storage', () => {
  it('stores a 2x3 dense array column by column (_ptr indexes columns)', () => {
    const s = sparse([
      [1, 0, 2],
      [0, 3, 0],
    ]) as unknown as Csc;
    // Column 0: 1 at row 0. Column 1: 3 at row 1. Column 2: 2 at row 0.
    expect(s._values).toEqual([1, 3, 2]);
    expect(s._index).toEqual([0, 1, 0]);
    expect(s._ptr).toEqual([0, 1, 2, 3]);
    expect(s._size).toEqual([2, 3]);
  });

  it('stores a 2x2 diagonal as one entry per column', () => {
    const s = sparse([
      [1, 0],
      [0, 2],
    ]) as unknown as Csc;
    expect(s._values).toEqual([1, 2]);
    expect(s._index).toEqual([0, 1]);
    expect(s._ptr).toEqual([0, 1, 2]);
    expect(s._size).toEqual([2, 2]);
  });
});
