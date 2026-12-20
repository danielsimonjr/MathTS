import { describe, expect, it } from 'vitest';
import { DualTensor } from '../src/index.js';

describe('DualTensor.mul with an aliased operand', () => {
  it('x.mul(x) has tangent 2 * primal * tangent', () => {
    const primal = [2, -3, 0.5, 7];
    const tangent = [1, 0.25, -2, 3];
    const x = new DualTensor([4], new Float64Array(primal), new Float64Array(tangent));
    const y = x.mul(x);
    expect(Array.from(y.primal)).toEqual(primal.map((v) => v * v));
    for (let i = 0; i < primal.length; i++) {
      expect(y.tangent[i]).toBeCloseTo(2 * primal[i] * tangent[i], 12);
    }
  });

  it('broadcasts operands of different shapes like Tensor.mul', () => {
    // a: shape [2, 1], b: shape [1, 3] -> result shape [2, 3]
    const a = new DualTensor([2, 1], new Float64Array([2, 3]), new Float64Array([1, 1]));
    const b = new DualTensor([1, 3], new Float64Array([5, 7, 11]), new Float64Array([0, 1, 2]));
    const y = a.mul(b);
    expect(Array.from(y.shape)).toEqual([2, 3]);
    expect(Array.from(y.primal)).toEqual([10, 14, 22, 15, 21, 33]);
    // tangent = a' * b + a * b'
    expect(Array.from(y.tangent)).toEqual([5, 9, 15, 5, 10, 17]);
  });
});
