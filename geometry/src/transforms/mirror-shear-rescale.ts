/**
 * Reflections, shears and box rescalings in any dimension, matching Mathematica
 * `ReflectionTransform`, `ShearingTransform` and `RescalingTransform`, and the angles of
 * `RollPitchYawAngles`.
 *
 * @packageDocumentation
 */

import {
  toPoint,
  toPoints,
  vecDot,
  vecNorm,
  assertRegionFiniteScalar,
} from '../regions/region-types.js';
import { eulerAngles } from '../regions/triangles-spheres-predicates.js';
import { AffineTransform, type GeometricTransform } from './affine-transforms.js';

function direction(fn: string, what: string, v: readonly number[], d?: number): number[] {
  const p = toPoint(fn, v, d);
  const m = p.reduce((s, x) => Math.max(s, Math.abs(x)), 0);
  if (m === 0) throw new RangeError(`${fn}: ${what} must be non-zero`);
  const q = p.map((x) => x / m);
  const n = vecNorm(q);
  return q.map((x) => x / n);
}

/** `x -> L (x - p) + p` for `L = I + s * u w^T`. */
function rankOneAbout(
  u: readonly number[],
  w: readonly number[],
  s: number,
  p: readonly number[]
): GeometricTransform {
  const m = u.map((a, i) => w.map((b, j) => (i === j ? 1 : 0) + s * a * b));
  const off = s * vecDot(w, p);
  return AffineTransform(
    m,
    u.map((a) => (off === 0 ? 0 : -off * a))
  );
}

/**
 * Reflection in the hyperplane through `point` with normal `normal`, matching Mathematica
 * `ReflectionTransform[v]` and `ReflectionTransform[v, p]`.
 *
 * @param normal - Normal vector of the mirror (any non-zero length)
 * @param point - Point of the mirror (default the origin)
 */
export function ReflectionTransform(
  normal: readonly number[],
  point?: readonly number[]
): GeometricTransform {
  const fn = 'ReflectionTransform';
  const n = direction(fn, 'the normal', normal);
  const p = point === undefined ? n.map(() => 0) : toPoint(fn, point, n.length);
  return rankOneAbout(n, n, -2, p);
}

/**
 * Shear by an angle along a direction, matching Mathematica
 * `ShearingTransform[theta, v, n]` and `ShearingTransform[theta, v, n, p]`: a point at
 * signed distance `h` from the plane through `p` with normal `n` moves by `h tan(theta)`
 * along `v`. Only the part of `v` orthogonal to `n` acts, so the determinant is always 1.
 *
 * @param theta - Shear angle in radians
 * @param v - Shear direction
 * @param n - Normal of the fixed plane
 * @param point - Fixed point (default the origin)
 */
export function ShearingTransform(
  theta: number,
  v: readonly number[],
  n: readonly number[],
  point?: readonly number[]
): GeometricTransform {
  const fn = 'ShearingTransform';
  const t = assertRegionFiniteScalar(fn, 'theta', theta);
  const u = direction(fn, 'the direction', v);
  const w = direction(fn, 'the normal', n, u.length);
  const along = vecDot(u, w);
  const flat = u.map((x, i) => x - along * w[i]);
  if (vecNorm(flat) <= 1e-14)
    throw new RangeError(`${fn}: the direction is parallel to the normal`);
  const p = point === undefined ? u.map(() => 0) : toPoint(fn, point, u.length);
  return rankOneAbout(direction(fn, 'the direction', flat), w, Math.tan(t), p);
}

/**
 * Affine map that takes one box to another coordinate by coordinate, matching Mathematica
 * `RescalingTransform[{{xmin, xmax}, ...}, {{xpmin, xpmax}, ...}]`.
 *
 * @param from - Source range `[lo, hi]` of each coordinate
 * @param to - Target range of each coordinate (default `[0, 1]`)
 */
export function RescalingTransform(
  from: readonly (readonly [number, number])[],
  to?: readonly (readonly [number, number])[]
): GeometricTransform {
  const fn = 'RescalingTransform';
  const a = toPoints(fn, from, 2);
  if (a.length === 0) throw new RangeError(`${fn}: expected at least one coordinate range`);
  const b = to === undefined ? a.map(() => [0, 1]) : toPoints(fn, to, 2);
  if (b.length !== a.length) {
    throw new RangeError(`${fn}: ${a.length} source ranges but ${b.length} target ranges`);
  }
  const s = a.map(([lo, hi], i) => {
    if (lo === hi) throw new RangeError(`${fn}: source range ${i} has zero length`);
    return (b[i][1] - b[i][0]) / (hi - lo);
  });
  return AffineTransform(
    s.map((x, i) => s.map((_, j) => (i === j ? x : 0))),
    s.map((x, i) => b[i][0] - x * a[i][0])
  );
}

/**
 * Roll, pitch and yaw angles of a rotation matrix, matching Mathematica
 * `RollPitchYawAngles[m, {a, b, c}]`; the inverse of `rollPitchYawMatrix`.
 *
 * The result `[alpha, beta, gamma]` satisfies `m = R_c(gamma) R_b(beta) R_a(alpha)`:
 * rotations about the fixed axes `a`, then `b`, then `c`. In gimbal lock the split between
 * the outer angles is not unique and one solution is returned.
 *
 * @param matrix - 3x3 rotation matrix
 * @param axes - Fixed axes `[a, b, c]`, each 1, 2 or 3 (default `[1, 2, 3]`)
 */
export function rollPitchYawAngles(
  matrix: readonly (readonly number[])[],
  axes: readonly [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3] = [1, 2, 3]
): [number, number, number] {
  const fn = 'rollPitchYawAngles';
  const m = toPoints(fn, matrix, 3);
  if (m.length !== 3) throw new RangeError(`${fn}: expected a 3x3 matrix`);
  const off = m.some((r, i) => m.some((q, j) => Math.abs(vecDot(r, q) - (i === j ? 1 : 0)) > 1e-9));
  const det =
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  if (off || det < 0) throw new RangeError(`${fn}: the matrix is not a rotation`);
  if (!Array.isArray(axes) || axes.length !== 3) {
    throw new TypeError(`${fn}: axes must be three numbers from 1, 2, 3`);
  }
  const [g, b, a] = eulerAngles(m, [axes[2], axes[1], axes[0]]);
  return [a, b, g];
}
