import { describe, expect, it } from 'vitest';
import { all, create } from '../../src/index.js';

describe('gamma collection callbacks', () => {
  it('maps gamma over arrays and matrices while rejecting direct collections', () => {
    const math = create(all);

    expect(math.map([0, 1, 2, 3], math.gamma)).toEqual([Infinity, 1, 1, 2]);
    const mapped = math.map(math.matrix([0, 1, 2, 3]), math.gamma) as {
      toArray(): unknown[];
    };
    expect(mapped.toArray()).toEqual([Infinity, 1, 1, 2]);
    expect(() => math.gamma(math.matrix([0, 1]))).toThrow(
      "Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'."
    );
  });
});
