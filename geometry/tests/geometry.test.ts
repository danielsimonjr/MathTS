import { describe, expect, it } from 'vitest';
import { convexHull2D, distance2D, kdTreeKNN, arcLength } from '../src/index.js';

describe('standalone geometry', () => {
  it('orders the hull counterclockwise without modifying the points', () => {
    const points = [
      [1, 0],
      [0, 1],
      [0, 0],
      [0.2, 0.2],
    ];
    expect(convexHull2D(points)).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
    ]);
    expect(points[0]).toEqual([1, 0]);
  });
  it('preserves input order for equally near points', () => {
    expect(
      kdTreeKNN(
        [
          [2, 0],
          [1, 0],
          [-1, 0],
        ],
        [0, 0],
        2
      )
    ).toEqual([1, 2]);
  });
  it('integrates speed with reversed bounds', () => {
    expect(arcLength((t) => [3 * t, 4 * t], 1, 0)).toBeCloseTo(5);
  });
  it('scales large coordinates on the native path', () => {
    expect(distance2D([0, 0], [1e200, 0])).toBe(1e200);
  });
});
