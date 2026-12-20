/**
 * The mathjs 15.3.0 kernel of the intersection of two 2D lines (#2844), which
 * @danielsimonjr/mathts-compat builds its mathjs intersect on.
 */
import { describe, expect, it } from 'vitest';
import { createIntersection2d } from '../src/internal.js';

type Point = number[];

// The kernel calls subtract on the points and, for the determinant, on two scalars.
const subtract = ((a: Point | number, b: Point | number) =>
  Array.isArray(a) ? a.map((value, i) => value - (b as Point)[i]) : a - (b as number)) as (
  a: Point,
  b: Point
) => Point;

const intersect2d = createIntersection2d<number>(
  subtract,
  (a: number, b: number) => a * b,
  (a: number, b: number) => a / b,
  (a: number, b: number) => a + b,
  (a: number) => Math.abs(a),
  (a: number, limit: number) => a < limit,
  (a: number) => a === 0
);

describe('createIntersection2d (mathjs 15.3.0 2D line intersection)', () => {
  it('returns the crossing point of two crossing lines', () => {
    expect(intersect2d([0, 0], [2, 2], [0, 2], [2, 0], 1e-12)).toEqual([1, 1]);
    expect(intersect2d([0, 0], [4, 0], [1, -1], [1, 3], 1e-12)).toEqual([1, 0]);
  });

  it('returns the crossing point beyond the segment ends, as lines do', () => {
    expect(intersect2d([0, 0], [1, 1], [3, 0], [3, 1], 1e-12)).toEqual([3, 3]);
  });

  it('returns null for parallel and collinear lines, whose determinant is zero', () => {
    expect(intersect2d([0, 0], [1, 1], [0, 1], [1, 2], 1e-12)).toBeNull();
    expect(intersect2d([0, 0], [1, 0], [2, 0], [3, 0], 1e-12)).toBeNull();
  });

  it('returns null when the absolute determinant is below relTol, and the point otherwise', () => {
    // Directions (1, 0) and (1, 1e-13): the determinant is 1e-13.
    expect(intersect2d([0, 0], [1, 0], [0, 1], [1, 1 + 1e-13], 1e-12)).toBeNull();
    const point = intersect2d([0, 0], [1, 0], [0, 1], [1, 1 + 1e-13], 1e-14);
    expect(point).not.toBeNull();
    expect(point?.[1]).toBeCloseTo(0, 12);
  });
});
