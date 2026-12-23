/**
 * Exponential coordinates and dual quaternions of rigid motions, with the conventions of
 * `scipy.spatial.transform.RigidTransform`: exponential coordinates are
 * `[rotation vector, translational part]` and dual quaternions are `[real, dual]` with
 * `dual = (0, t) * real / 2`.
 *
 * @packageDocumentation
 */

type Vec3 = [number, number, number];

/** `v + a (w x v) + b (w x (w x v))`. */
function rodriguesLike(w: readonly number[], v: readonly number[], a: number, b: number): Vec3 {
  const c = cross(w, v);
  const cc = cross(w, c);
  return [v[0] + a * c[0] + b * cc[0], v[1] + a * c[1] + b * cc[1], v[2] + a * c[2] + b * cc[2]];
}

function cross(a: readonly number[], b: readonly number[]): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Translation of the exponential map for the rotation vector `w` and coordinates `v`. */
export function screwTranslation(w: readonly number[], v: readonly number[]): Vec3 {
  const t = Math.hypot(w[0], w[1], w[2]);
  const s = t * t;
  if (t < 1e-3) {
    return rodriguesLike(w, v, 0.5 - s / 24 + (s * s) / 720, 1 / 6 - s / 120 + (s * s) / 5040);
  }
  // 1 - cos t written with the half angle keeps full precision for small t.
  const h = Math.sin(t / 2);
  return rodriguesLike(w, v, (2 * h * h) / s, (t - Math.sin(t)) / (s * t));
}

/** Translational exponential coordinates: the inverse of {@link screwTranslation}. */
export function screwCoordinates(w: readonly number[], translation: readonly number[]): Vec3 {
  const t = Math.hypot(w[0], w[1], w[2]);
  const s = t * t;
  const k = t < 1e-3 ? 1 / 12 + s / 720 + (s * s) / 30240 : (1 - (0.5 * t) / Math.tan(0.5 * t)) / s;
  return rodriguesLike(w, translation, -0.5, k);
}

/** Hamilton product of scalar-first quaternions. */
function quatProduct(a: readonly number[], b: readonly number[]): number[] {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

/** Dual part (scalar first) for the unit quaternion `real` (scalar first) and a translation. */
export function dualPart(real: readonly number[], t: readonly number[]): number[] {
  return quatProduct([0, t[0], t[1], t[2]], real).map((x) => 0.5 * x);
}

/**
 * Real part and translation of a dual quaternion given by scalar-first halves. The input is
 * normalized as in SciPy: a zero real part becomes the identity, both parts are divided by the
 * norm of the real part, and the component of the dual part along the real part is removed.
 */
export function splitDualQuaternion(
  real: readonly number[],
  dual: readonly number[]
): { real: number[]; translation: Vec3 } {
  const n = Math.hypot(...real);
  const r = n === 0 ? [1, 0, 0, 0] : real.map((x) => x / n);
  const raw = n === 0 ? dual.slice() : dual.map((x) => x / n);
  const along = raw.reduce((s, x, i) => s + x * r[i], 0);
  const d = raw.map((x, i) => x - along * r[i]);
  const p = quatProduct(d, [r[0], -r[1], -r[2], -r[3]]);
  return { real: r, translation: [2 * p[1], 2 * p[2], 2 * p[3]] };
}
