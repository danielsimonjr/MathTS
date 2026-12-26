import { describe, it, expect } from 'vitest';
import {
  matrixFromVectorList,
  vectorLength,
} from '../../src/bridge/matrix-factories/builders/from-vectors.js';
/** Independent shape oracle for `vectorLength` (not `math.size`). */
function sizeOf(vec: unknown): number[] {
  if (!Array.isArray(vec)) {
    throw new TypeError('sizeOf expects an array');
  }
  if (vec.length === 0) {
    return [0];
  }
  if (Array.isArray(vec[0])) {
    return [vec.length, (vec[0] as unknown[]).length];
  }
  return [vec.length];
}

describe('matrix vector inputs', () => {
  it('empty list throws from matrixFromVectorList before sparse builder runs', () => {
    const spy = () => {
      throw new Error('sparse builder must not run');
    };
    expect(() => matrixFromVectorList([], 'column', spy, spy, spy)).toThrow(
      'At least one column is needed to construct a matrix.'
    );
    expect(() => matrixFromVectorList([], 'row', spy, spy, spy)).toThrow(
      'At least one row is needed to construct a matrix.'
    );
  });
  it('vectorLength: 1-d, row [1,n], col [n,1], 2×2 throw', () => {
    expect(vectorLength([1, 2, 3], sizeOf)).toBe(3);
    expect(vectorLength([[1, 2, 3]], sizeOf)).toBe(3);
    expect(vectorLength([[1], [2], [3]], sizeOf)).toBe(3);
    expect(() =>
      vectorLength(
        [
          [1, 2],
          [3, 4],
        ],
        sizeOf
      )
    ).toThrow('At least one of the arguments is not a vector.');
  });
});
