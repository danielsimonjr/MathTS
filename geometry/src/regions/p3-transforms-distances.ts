/**
 * Rigid transforms (`RigidTransform`), cubic SO(3) rotation splines (`RotationSpline`),
 * geometric affine transforms (`reflectionTransform`, `rescalingTransform`,
 * `shearingTransform`, `rollPitchYawAngles`), and spatial/sequence dissimilarities
 * (`normalizedSquaredEuclideanDistance`, `rogersTanimotoDissimilarity`,
 * `russellRaoDissimilarity`, `needlemanWunschSimilarity`) for parity issue #1657.
 *
 * @packageDocumentation
 */

import { mat4Compose, mat4Decompose, mat4Invert } from '../transforms/mat4.js';
import {
  quaternionConjugate,
  quaternionFromRotationMatrix,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
  quaternionToEuler,
  quaternionToRotationMatrix,
} from '../transforms/quaternion.js';
import {
  p3AssertFiniteNumber,
  p3AssertPoint,
  p3BuildAffineTransform,
  p3DetN,
  p3InvertMatrixN,
  p3MatMulN,
  p3VecCross3,
  p3VecDot,
  p3VecNorm,
  p3VecScale,
  p3VecSub,
  type P3AffineTransformObject,
} from './p3-shared.js';

/** Options for dual quaternion conversion on {@link RigidTransform}. */
export interface P3DualQuatOptions {
  /** If `true`, quaternion layout is `[w, x, y, z]`; default `false` (`[x, y, z, w]`, matching SciPy). */
  readonly scalarFirst?: boolean;
}

/** Rotation input accepted by {@link RigidTransform}, {@link RotationSpline}, and {@link rollPitchYawAngles}. */
export type P3RotationInput =
  readonly [number, number, number, number] | readonly number[] | readonly (readonly number[])[];

/** Options for {@link needlemanWunschSimilarity}. */
export interface P3NeedlemanWunschOptions<T = string> {
  readonly matchScore?: number;
  readonly mismatchScore?: number;
  readonly gapPenalty?: number;
  readonly similarityFunction?: (a: T, b: T) => number;
}

type Quat4 = [number, number, number, number];
type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

function isMatrix3x3(val: unknown): val is readonly (readonly number[])[] {
  return Array.isArray(val) && val.length === 3 && Array.isArray(val[0]);
}

function normalizeRotationInput(rot: P3RotationInput, name: string): Quat4 {
  if (isMatrix3x3(rot)) {
    const m: number[][] = [
      p3AssertPoint(rot[0], `${name}[0]`, 3),
      p3AssertPoint(rot[1], `${name}[1]`, 3),
      p3AssertPoint(rot[2], `${name}[2]`, 3),
    ];
    const d = p3DetN(m);
    if (Math.abs(d - 1) > 1e-4) {
      throw new RangeError(
        `${name} must be a proper rotation matrix with determinant +1 (got ${d})`
      );
    }
    const q = quaternionFromRotationMatrix(m);
    const nq = quaternionNormalize(q);
    return [nq[0]!, nq[1]!, nq[2]!, nq[3]!];
  }
  const q = p3AssertPoint(rot, name, 4);
  const nq = quaternionNormalize(q);
  return [nq[0]!, nq[1]!, nq[2]!, nq[3]!];
}

function quatToRotvec(q: Quat4): Vec3 {
  // Canonicalize w >= 0 so angle lies in [0, pi]
  const sign = q[0] < 0 ? -1 : 1;
  const w = sign * q[0];
  const x = sign * q[1];
  const y = sign * q[2];
  const z = sign * q[3];
  const sinHalf = Math.hypot(x, y, z);
  if (sinHalf < 1e-12) {
    return [2 * x, 2 * y, 2 * z];
  }
  const angle = 2 * Math.atan2(sinHalf, w);
  const s = angle / sinHalf;
  return [s * x, s * y, s * z];
}

function rotvecToQuat(rv: readonly number[]): Quat4 {
  const rx = rv[0]!;
  const ry = rv[1]!;
  const rz = rv[2]!;
  const theta = Math.hypot(rx, ry, rz);
  if (theta < 1e-8) {
    const half = 0.5;
    const w = 1 - (theta * theta) / 8;
    const s = half - (theta * theta) / 48;
    return [w, s * rx, s * ry, s * rz];
  }
  const half = 0.5 * theta;
  const s = Math.sin(half) / theta;
  return [Math.cos(half), s * rx, s * ry, s * rz];
}

function skew3(v: readonly number[]): Mat3 {
  const x = v[0]!;
  const y = v[1]!;
  const z = v[2]!;
  return [
    [0, -z, y],
    [z, 0, -x],
    [-y, x, 0],
  ];
}

function mat3Mul(A: Mat3, B: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i]![j] = A[i]![0] * B[0]![j]! + A[i]![1] * B[1]![j]! + A[i]![2] * B[2]![j]!;
    }
  }
  return out;
}

function mat3MulVec(A: Mat3, v: readonly number[]): Vec3 {
  const x = v[0]!;
  const y = v[1]!;
  const z = v[2]!;
  return [
    A[0][0] * x + A[0][1] * y + A[0][2] * z,
    A[1][0] * x + A[1][1] * y + A[1][2] * z,
    A[2][0] * x + A[2][1] * y + A[2][2] * z,
  ];
}

function mat3Add(A: Mat3, B: Mat3): Mat3 {
  return [
    [A[0][0] + B[0][0], A[0][1] + B[0][1], A[0][2] + B[0][2]],
    [A[1][0] + B[1][0], A[1][1] + B[1][1], A[1][2] + B[1][2]],
    [A[2][0] + B[2][0], A[2][1] + B[2][1], A[2][2] + B[2][2]],
  ];
}

function mat3Sub(A: Mat3, B: Mat3): Mat3 {
  return [
    [A[0][0] - B[0][0], A[0][1] - B[0][1], A[0][2] - B[0][2]],
    [A[1][0] - B[1][0], A[1][1] - B[1][1], A[1][2] - B[1][2]],
    [A[2][0] - B[2][0], A[2][1] - B[2][1], A[2][2] - B[2][2]],
  ];
}

function mat3Scale(A: Mat3, s: number): Mat3 {
  return [
    [A[0][0] * s, A[0][1] * s, A[0][2] * s],
    [A[1][0] * s, A[1][1] * s, A[1][2] * s],
    [A[2][0] * s, A[2][1] * s, A[2][2] * s],
  ];
}

function mat3Invert(A: Mat3): Mat3 {
  const inv = p3InvertMatrixN(A);
  if (!inv) {
    throw new RangeError('Singular 3x3 matrix encountered in rotation spline solver');
  }
  return [
    [inv[0]![0]!, inv[0]![1]!, inv[0]![2]!],
    [inv[1]![0]!, inv[1]![1]!, inv[1]![2]!],
    [inv[2]![0]!, inv[2]![1]!, inv[2]![2]!],
  ];
}

function leftJacobianSO3(rv: Vec3): Mat3 {
  const theta = Math.hypot(rv[0], rv[1], rv[2]);
  const K = skew3(rv);
  const K2 = mat3Mul(K, K);
  let c1: number;
  let c2: number;
  if (theta > 1e-4) {
    c1 = (1 - Math.cos(theta)) / (theta * theta);
    c2 = (theta - Math.sin(theta)) / (theta * theta * theta);
  } else {
    c1 = 0.5 - (theta * theta) / 24;
    c2 = 1 / 6 - (theta * theta) / 120;
  }
  const I: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  return mat3Add(I, mat3Add(mat3Scale(K, c1), mat3Scale(K2, c2)));
}

function leftJacobianInvSO3(rv: Vec3): Mat3 {
  const theta = Math.hypot(rv[0], rv[1], rv[2]);
  const K = skew3(rv);
  const K2 = mat3Mul(K, K);
  const k =
    theta > 1e-4
      ? (1 - (0.5 * theta) / Math.tan(0.5 * theta)) / (theta * theta)
      : 1 / 12 + (theta * theta) / 720;
  const I: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  return mat3Add(I, mat3Add(mat3Scale(K, -0.5), mat3Scale(K2, k)));
}

/**
 * 3-D rigid transformation in `SE(3)` combining a proper rotation (unit quaternion `[w, x, y, z]`)
 * and translation `[tx, ty, tz]`, matching `scipy.spatial.transform.RigidTransform`.
 *
 * Reuses the package's `mat4Compose`, `mat4Decompose`, `mat4Invert`, and quaternion kernels.
 * Supports matrix, components, unit dual quaternion, and exponential-coordinate conversions,
 * composition, inversion, and forward/inverse point transformation.
 */
export class RigidTransform {
  readonly #rotation: Quat4;
  readonly #translation: Vec3;

  /**
   * Construct a {@link RigidTransform} from a rotation (unit quaternion `[w, x, y, z]` or 3×3
   * rotation matrix) and 3-D translation vector.
   *
   * @param rotation - Unit quaternion `[w, x, y, z]` or 3×3 proper rotation matrix (default identity).
   * @param translation - 3-D translation `[tx, ty, tz]` (default `[0, 0, 0]`).
   */
  constructor(rotation?: P3RotationInput, translation?: readonly number[]) {
    this.#rotation =
      rotation === undefined ? [1, 0, 0, 0] : normalizeRotationInput(rotation, 'rotation');
    if (translation === undefined) {
      this.#translation = [0, 0, 0];
    } else {
      const t = p3AssertPoint(translation, 'translation', 3);
      this.#translation = [t[0]!, t[1]!, t[2]!];
    }
  }

  /** Unit rotation quaternion `[w, x, y, z]`. */
  get rotation(): [number, number, number, number] {
    return [this.#rotation[0], this.#rotation[1], this.#rotation[2], this.#rotation[3]];
  }

  /** Translation vector `[tx, ty, tz]`. */
  get translation(): [number, number, number] {
    return [this.#translation[0], this.#translation[1], this.#translation[2]];
  }

  /** Return the identity rigid transform. */
  static identity(): RigidTransform {
    return new RigidTransform([1, 0, 0, 0], [0, 0, 0]);
  }

  /**
   * Construct from a 4×4 homogeneous rigid transformation matrix (row-major `number[][]`
   * or 16-element column-major flat array).
   *
   * @param matrix - 4×4 rigid transform matrix with orthonormal upper-left 3×3 block (`det = +1`) and bottom row `[0, 0, 0, 1]`.
   * @returns A new {@link RigidTransform}.
   */
  static fromMatrix(matrix: readonly (readonly number[])[] | readonly number[]): RigidTransform {
    let colMajor: number[];
    if (Array.isArray(matrix) && matrix.length === 4 && Array.isArray(matrix[0])) {
      const rows = [
        p3AssertPoint(matrix[0], 'matrix[0]', 4),
        p3AssertPoint(matrix[1], 'matrix[1]', 4),
        p3AssertPoint(matrix[2], 'matrix[2]', 4),
        p3AssertPoint(matrix[3], 'matrix[3]', 4),
      ];
      if (
        Math.abs(rows[3]![0]!) > 1e-8 ||
        Math.abs(rows[3]![1]!) > 1e-8 ||
        Math.abs(rows[3]![2]!) > 1e-8 ||
        Math.abs(rows[3]![3]! - 1) > 1e-8
      ) {
        throw new RangeError('RigidTransform matrix bottom row must be [0, 0, 0, 1]');
      }
      const rot3 = [
        [rows[0]![0]!, rows[0]![1]!, rows[0]![2]!],
        [rows[1]![0]!, rows[1]![1]!, rows[1]![2]!],
        [rows[2]![0]!, rows[2]![1]!, rows[2]![2]!],
      ];
      const d = p3DetN(rot3);
      if (Math.abs(d - 1) > 1e-4) {
        throw new RangeError(`RigidTransform upper-left 3x3 block must have det = +1 (got ${d})`);
      }
      colMajor = [
        rows[0]![0]!,
        rows[1]![0]!,
        rows[2]![0]!,
        rows[3]![0]!,
        rows[0]![1]!,
        rows[1]![1]!,
        rows[2]![1]!,
        rows[3]![1]!,
        rows[0]![2]!,
        rows[1]![2]!,
        rows[2]![2]!,
        rows[3]![2]!,
        rows[0]![3]!,
        rows[1]![3]!,
        rows[2]![3]!,
        rows[3]![3]!,
      ];
    } else if (Array.isArray(matrix) && matrix.length === 16) {
      colMajor = p3AssertPoint(matrix, 'matrix', 16);
    } else {
      throw new TypeError('matrix must be a 4x4 array of numbers or 16-element column-major array');
    }

    const pos = [0, 0, 0];
    const quat = [1, 0, 0, 0];
    const scl = [1, 1, 1];
    mat4Decompose(pos, quat, scl, colMajor);
    if (
      Math.abs(scl[0]! - 1) > 1e-4 ||
      Math.abs(scl[1]! - 1) > 1e-4 ||
      Math.abs(scl[2]! - 1) > 1e-4
    ) {
      throw new RangeError('RigidTransform matrix must have unit scale (no scaling or shear)');
    }
    return new RigidTransform([quat[0]!, quat[1]!, quat[2]!, quat[3]!], pos);
  }

  /** SciPy-style alias for {@link RigidTransform.fromMatrix}. */
  static from_matrix(matrix: readonly (readonly number[])[] | readonly number[]): RigidTransform {
    return RigidTransform.fromMatrix(matrix);
  }

  /**
   * Construct from translation and rotation components (`t`, `r`), matching
   * `scipy.spatial.transform.RigidTransform.from_components(translation, rotation)`.
   *
   * @param translation - 3-D translation vector `[tx, ty, tz]`.
   * @param rotation - Unit quaternion `[w, x, y, z]` or 3×3 proper rotation matrix.
   * @returns A new {@link RigidTransform}.
   */
  static fromComponents(translation: readonly number[], rotation: P3RotationInput): RigidTransform {
    return new RigidTransform(rotation, translation);
  }

  /** SciPy-style alias for {@link RigidTransform.fromComponents}. */
  static from_components(
    translation: readonly number[],
    rotation: P3RotationInput
  ): RigidTransform {
    return RigidTransform.fromComponents(translation, rotation);
  }

  /** Construct a pure rotation with zero translation. */
  static fromRotation(rotation: P3RotationInput): RigidTransform {
    return new RigidTransform(rotation, [0, 0, 0]);
  }

  /** SciPy-style alias for {@link RigidTransform.fromRotation}. */
  static from_rotation(rotation: P3RotationInput): RigidTransform {
    return RigidTransform.fromRotation(rotation);
  }

  /** Construct a pure translation with identity rotation. */
  static fromTranslation(translation: readonly number[]): RigidTransform {
    return new RigidTransform([1, 0, 0, 0], translation);
  }

  /** SciPy-style alias for {@link RigidTransform.fromTranslation}. */
  static from_translation(translation: readonly number[]): RigidTransform {
    return RigidTransform.fromTranslation(translation);
  }

  /**
   * Construct from a unit dual quaternion (8 elements `[real(4), dual(4)]`), enforcing unit real
   * norm and orthogonality `q_r · q_d = 0` via normalization (matching SciPy 1.18.1).
   *
   * @param dualQuat - Length-8 dual quaternion array.
   * @param options - Optional {@link P3DualQuatOptions} (`scalarFirst` defaults to `false`, matching SciPy).
   * @returns A new {@link RigidTransform}.
   */
  static fromDualQuat(dualQuat: readonly number[], options?: P3DualQuatOptions): RigidTransform {
    const dq = p3AssertPoint(dualQuat, 'dualQuat', 8);
    const scalarFirst = options?.scalarFirst === true;
    const rawR: Quat4 = scalarFirst
      ? [dq[0]!, dq[1]!, dq[2]!, dq[3]!]
      : [dq[3]!, dq[0]!, dq[1]!, dq[2]!];
    const rawD: Quat4 = scalarFirst
      ? [dq[4]!, dq[5]!, dq[6]!, dq[7]!]
      : [dq[7]!, dq[4]!, dq[5]!, dq[6]!];
    const normR = Math.hypot(rawR[0], rawR[1], rawR[2], rawR[3]);
    if (normR <= 1e-15) {
      throw new RangeError('Dual quaternion real part must have non-zero norm');
    }
    const qr: Quat4 = [rawR[0] / normR, rawR[1] / normR, rawR[2] / normR, rawR[3] / normR];
    const qdScaled: Quat4 = [rawD[0] / normR, rawD[1] / normR, rawD[2] / normR, rawD[3] / normR];
    const dotRD =
      qr[0] * qdScaled[0] + qr[1] * qdScaled[1] + qr[2] * qdScaled[2] + qr[3] * qdScaled[3];
    const qd: Quat4 = [
      qdScaled[0] - dotRD * qr[0],
      qdScaled[1] - dotRD * qr[1],
      qdScaled[2] - dotRD * qr[2],
      qdScaled[3] - dotRD * qr[3],
    ];
    // t_quat = 2 * q_d * conj(q_r)
    const prod = quaternionMultiply(qd, quaternionConjugate(qr));
    const t: Vec3 = [2 * prod[1]!, 2 * prod[2]!, 2 * prod[3]!];
    return new RigidTransform(qr, t);
  }

  /** SciPy-style alias for {@link RigidTransform.fromDualQuat}. */
  static from_dual_quat(dualQuat: readonly number[], options?: P3DualQuatOptions): RigidTransform {
    return RigidTransform.fromDualQuat(dualQuat, options);
  }

  /**
   * Construct from 6-D `SE(3)` exponential coordinates `[rx, ry, rz, vx, vy, vz]`,
   * matching `scipy.spatial.transform.RigidTransform.from_exp_coords`.
   *
   * @param expCoords - Length-6 vector `[rx, ry, rz, vx, vy, vz]`.
   * @returns A new {@link RigidTransform}.
   */
  static fromExpCoords(expCoords: readonly number[]): RigidTransform {
    const ec = p3AssertPoint(expCoords, 'expCoords', 6);
    const rv: Vec3 = [ec[0]!, ec[1]!, ec[2]!];
    const v: Vec3 = [ec[3]!, ec[4]!, ec[5]!];
    const q = rotvecToQuat(rv);
    const V = leftJacobianSO3(rv);
    const t = mat3MulVec(V, v);
    return new RigidTransform(q, t);
  }

  /** SciPy-style alias for {@link RigidTransform.fromExpCoords}. */
  static from_exp_coords(expCoords: readonly number[]): RigidTransform {
    return RigidTransform.fromExpCoords(expCoords);
  }

  /** Return the 4×4 homogeneous transformation matrix (row-major `number[][]`). */
  asMatrix(): number[][] {
    const colMajor = new Array<number>(16).fill(0);
    mat4Compose(colMajor, this.#translation, this.#rotation, [1, 1, 1]);
    return [
      [colMajor[0]!, colMajor[4]!, colMajor[8]!, colMajor[12]!],
      [colMajor[1]!, colMajor[5]!, colMajor[9]!, colMajor[13]!],
      [colMajor[2]!, colMajor[6]!, colMajor[10]!, colMajor[14]!],
      [colMajor[3]!, colMajor[7]!, colMajor[11]!, colMajor[15]!],
    ];
  }

  /** SciPy-style alias for {@link RigidTransform.asMatrix}. */
  as_matrix(): number[][] {
    return this.asMatrix();
  }

  /** Return `[translation, rotation]` components. */
  asComponents(): [[number, number, number], [number, number, number, number]] {
    return [this.translation, this.rotation];
  }

  /** SciPy-style alias for {@link RigidTransform.asComponents}. */
  as_components(): [[number, number, number], [number, number, number, number]] {
    return this.asComponents();
  }

  /**
   * Return the 8-element unit dual quaternion `[real(4), dual(4)]`.
   *
   * @param options - Optional {@link P3DualQuatOptions} (`scalarFirst` defaults to `false`, matching SciPy).
   * @returns Length-8 array representing the unit dual quaternion.
   */
  asDualQuat(options?: P3DualQuatOptions): number[] {
    const scalarFirst = options?.scalarFirst === true;
    const qr = this.#rotation;
    const tQuat: Quat4 = [0, this.#translation[0], this.#translation[1], this.#translation[2]];
    const prod = quaternionMultiply(tQuat, qr);
    const qd: Quat4 = [0.5 * prod[0]!, 0.5 * prod[1]!, 0.5 * prod[2]!, 0.5 * prod[3]!];
    if (scalarFirst) {
      return [qr[0], qr[1], qr[2], qr[3], qd[0], qd[1], qd[2], qd[3]];
    }
    return [qr[1], qr[2], qr[3], qr[0], qd[1], qd[2], qd[3], qd[0]];
  }

  /** SciPy-style alias for {@link RigidTransform.asDualQuat}. */
  as_dual_quat(options?: P3DualQuatOptions): number[] {
    return this.asDualQuat(options);
  }

  /** Return the 6-D `SE(3)` exponential coordinates `[rx, ry, rz, vx, vy, vz]`. */
  asExpCoords(): number[] {
    const rv = quatToRotvec(this.#rotation);
    const Vinv = leftJacobianInvSO3(rv);
    const v = mat3MulVec(Vinv, this.#translation);
    return [rv[0], rv[1], rv[2], v[0], v[1], v[2]];
  }

  /** SciPy-style alias for {@link RigidTransform.asExpCoords}. */
  as_exp_coords(): number[] {
    return this.asExpCoords();
  }

  /** Return the inverse rigid transform `T^-1` (reusing `mat4Invert` / quaternion conjugate). */
  inv(): RigidTransform {
    const colMajor = new Array<number>(16).fill(0);
    mat4Compose(colMajor, this.#translation, this.#rotation, [1, 1, 1]);
    const invCol = new Array<number>(16).fill(0);
    mat4Invert(invCol, colMajor);
    const pos = [0, 0, 0];
    const quat = [1, 0, 0, 0];
    const scl = [1, 1, 1];
    mat4Decompose(pos, quat, scl, invCol);
    return new RigidTransform([quat[0]!, quat[1]!, quat[2]!, quat[3]!], pos);
  }

  /** Alias for {@link RigidTransform.inv}. */
  inverse(): RigidTransform {
    return this.inv();
  }

  /**
   * Compose `this * other` (applying `other` first, then `this`).
   *
   * @param other - Right-hand {@link RigidTransform}.
   * @returns Composed {@link RigidTransform}.
   */
  compose(other: RigidTransform): RigidTransform {
    if (!(other instanceof RigidTransform)) {
      throw new TypeError('other must be a RigidTransform instance');
    }
    const q = quaternionMultiply(this.#rotation, other.#rotation);
    const rotOtherT = quaternionRotate(this.#rotation, other.#translation);
    const t: Vec3 = [
      this.#translation[0] + rotOtherT[0]!,
      this.#translation[1] + rotOtherT[1]!,
      this.#translation[2] + rotOtherT[2]!,
    ];
    return new RigidTransform([q[0]!, q[1]!, q[2]!, q[3]!], t);
  }

  /**
   * Apply this rigid transform (or its inverse) to a single 3-D point or an array of 3-D points.
   *
   * @param vectors - Single 3-D point `[x, y, z]` or list of 3-D points `number[][]`.
   * @param inverse - If `true`, apply `T^-1` instead of `T` (default `false`).
   * @returns Transformed point `number[]` or point array `number[][]`.
   */
  apply(vectors: readonly [number, number, number], inverse?: boolean): [number, number, number];
  apply(vectors: readonly number[], inverse?: boolean): number[];
  apply(vectors: readonly (readonly number[])[], inverse?: boolean): number[][];
  apply(
    vectors: readonly number[] | readonly (readonly number[])[],
    inverse = false
  ): number[] | number[][] {
    const tf = inverse ? this.inv() : this;
    const applyOne = (v: readonly number[]): [number, number, number] => {
      const pt = p3AssertPoint(v, 'vector', 3);
      const r = quaternionRotate(tf.#rotation, pt);
      return [r[0]! + tf.#translation[0], r[1]! + tf.#translation[1], r[2]! + tf.#translation[2]];
    };
    if (!Array.isArray(vectors) || vectors.length === 0) {
      throw new TypeError('vectors must be a 3-D point or non-empty array of 3-D points');
    }
    if (Array.isArray(vectors[0])) {
      const out: number[][] = [];
      for (let i = 0; i < vectors.length; i++) {
        const row = vectors[i];
        if (!Array.isArray(row)) throw new TypeError(`vectors[${i}] must be a 3-D point`);
        out.push(applyOne(row));
      }
      return out;
    }
    return applyOne(vectors);
  }
}

function angularRateToRotvecDotMatrix(rv: Vec3): Mat3 {
  const theta = Math.hypot(rv[0], rv[1], rv[2]);
  const K = skew3(rv);
  const K2 = mat3Mul(K, K);
  const k =
    theta > 1e-4
      ? (1 - (0.5 * theta) / Math.tan(0.5 * theta)) / (theta * theta)
      : 1 / 12 + (theta * theta) / 720;
  const I: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  return mat3Add(I, mat3Add(mat3Scale(K, 0.5), mat3Scale(K2, k)));
}

function rotvecDotToAngularRateMatrix(rv: Vec3): Mat3 {
  const theta = Math.hypot(rv[0], rv[1], rv[2]);
  const K = skew3(rv);
  const K2 = mat3Mul(K, K);
  let k1: number;
  let k2: number;
  if (theta > 1e-4) {
    k1 = (1 - Math.cos(theta)) / (theta * theta);
    k2 = (theta - Math.sin(theta)) / (theta * theta * theta);
  } else {
    k1 = 0.5 - (theta * theta) / 24;
    k2 = 1 / 6 - (theta * theta) / 120;
  }
  const I: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  return mat3Add(I, mat3Add(mat3Scale(K, -k1), mat3Scale(K2, k2)));
}

function angularAccelerationNonlinearTerm(rv: Vec3, rvDot: Vec3): Vec3 {
  const theta = Math.hypot(rv[0], rv[1], rv[2]);
  const dp = p3VecDot(rv, rvDot);
  const cp = p3VecCross3(rv, rvDot);
  const ccp = p3VecCross3(rv, cp);
  const dccp = p3VecCross3(rvDot, cp);
  let k1: number;
  let k2: number;
  let k3: number;
  if (theta > 1e-4) {
    const t2 = theta * theta;
    const t3 = t2 * theta;
    const t4 = t3 * theta;
    const t5 = t4 * theta;
    k1 = (-theta * Math.sin(theta) - 2 * (Math.cos(theta) - 1)) / t4;
    k2 = (-2 * theta + 3 * Math.sin(theta) - theta * Math.cos(theta)) / t5;
    k3 = (theta - Math.sin(theta)) / t3;
  } else {
    const t2 = theta * theta;
    k1 = 1 / 12 - t2 / 180;
    k2 = -1 / 60 + t2 / 12604;
    k3 = 1 / 6 - t2 / 120;
  }
  return [
    dp * (k1 * cp[0] + k2 * ccp[0]) + k3 * dccp[0],
    dp * (k1 * cp[1] + k2 * ccp[1]) + k3 * dccp[1],
    dp * (k1 * cp[2] + k2 * ccp[2]) + k3 * dccp[2],
  ];
}

/** Solve a `3m × 3m` block-tridiagonal system via exact block Thomas elimination. */
function solveBlockTridiagonal3(
  sub: Mat3[], // length m - 1 (row i+1, col i)
  diag: Mat3[], // length m (row i, col i)
  sup: Mat3[], // length m - 1 (row i, col i+1)
  rhs: Vec3[] // length m
): Vec3[] {
  const m = diag.length;
  if (m === 1) {
    return [mat3MulVec(mat3Invert(diag[0]!), rhs[0]!)];
  }
  const cPrime: Mat3[] = new Array<Mat3>(m - 1);
  const dPrime: Vec3[] = new Array<Vec3>(m);

  let invD = mat3Invert(diag[0]!);
  cPrime[0] = mat3Mul(invD, sup[0]!);
  dPrime[0] = mat3MulVec(invD, rhs[0]!);

  for (let i = 1; i < m; i++) {
    const denom = mat3Sub(diag[i]!, mat3Mul(sub[i - 1]!, cPrime[i - 1]!));
    invD = mat3Invert(denom);
    if (i < m - 1) {
      cPrime[i] = mat3Mul(invD, sup[i]!);
    }
    const diffVec = p3VecSub(rhs[i]!, mat3MulVec(sub[i - 1]!, dPrime[i - 1]!));
    dPrime[i] = mat3MulVec(invD, diffVec);
  }

  const x: Vec3[] = new Array<Vec3>(m);
  x[m - 1] = dPrime[m - 1]!;
  for (let i = m - 2; i >= 0; i--) {
    const prod = mat3MulVec(cPrime[i]!, x[i + 1]!);
    x[i] = [dPrime[i]![0] - prod[0], dPrime[i]![1] - prod[1], dPrime[i]![2] - prod[2]];
  }
  return x;
}

/**
 * Cubic spline interpolator on `SO(3)` with continuous angular velocity and acceleration,
 * matching `scipy.spatial.transform.RotationSpline`.
 *
 * Uses the exact piecewise-cubic rotation-vector formulation and iterative block-tridiagonal
 * angular-rate solver from SciPy (`MAX_ITER = 10`, `TOL = 1e-9`).
 */
export class RotationSpline {
  static readonly MAX_ITER = 10;
  static readonly TOL = 1e-9;

  readonly times: number[];
  readonly rotations: Quat4[];
  readonly #coeffs: [Vec3, Vec3, Vec3, Vec3][]; // per segment: [c3, c2, c1, c0] in (t - t_i)

  /**
   * Construct a cubic rotation spline through `rotations` at strictly increasing `times`.
   *
   * @param times - Strictly increasing timestamps (`length >= 2`).
   * @param rotations - Sequence of unit quaternions `[w, x, y, z]` or 3×3 rotation matrices matching `times.length`.
   */
  constructor(times: readonly number[], rotations: readonly P3RotationInput[]) {
    if (!Array.isArray(times) || times.length < 2) {
      throw new RangeError('RotationSpline requires at least 2 timestamps');
    }
    if (!Array.isArray(rotations) || rotations.length !== times.length) {
      throw new RangeError('rotations length must match times length');
    }
    const ts = times.map((t, i) => p3AssertFiniteNumber(t, `times[${i}]`));
    const dt: number[] = [];
    for (let i = 0; i < ts.length - 1; i++) {
      const delta = ts[i + 1]! - ts[i]!;
      if (delta <= 0) {
        throw new RangeError('times must be strictly increasing');
      }
      dt.push(delta);
    }
    const rots: Quat4[] = rotations.map((r, i) => normalizeRotationInput(r, `rotations[${i}]`));
    const nSeg = ts.length - 1;

    // Relative rotation vectors between consecutive orientations: rotvec(q_i^-1 * q_{i+1})
    const rotvecs: Vec3[] = [];
    const angularRates: Vec3[] = [];
    for (let i = 0; i < nSeg; i++) {
      const relQ = quaternionMultiply(quaternionConjugate(rots[i]!), rots[i + 1]!);
      const rv = quatToRotvec([relQ[0]!, relQ[1]!, relQ[2]!, relQ[3]!]);
      rotvecs.push(rv);
      angularRates.push([rv[0] / dt[i]!, rv[1] / dt[i]!, rv[2] / dt[i]!]);
    }

    let finalRates: Vec3[];
    let finalRotvecDots: Vec3[];
    if (nSeg === 1) {
      finalRates = angularRates;
      finalRotvecDots = angularRates;
    } else {
      const m = nSeg - 1;
      const firstRate: Vec3 = [angularRates[0]![0], angularRates[0]![1], angularRates[0]![2]];
      const A = rotvecs.map((rv) => angularRateToRotvecDotMatrix(rv));
      const Ainv = rotvecs.map((rv) => rotvecDotToAngularRateMatrix(rv));

      const diag: Mat3[] = [];
      for (let i = 0; i < m; i++) {
        const dVal = 4 * (1 / dt[i]! + 1 / dt[i + 1]!);
        diag.push([
          [dVal, 0, 0],
          [0, dVal, 0],
          [0, 0, dVal],
        ]);
      }
      const sub: Mat3[] = [];
      const sup: Mat3[] = [];
      for (let i = 1; i < m; i++) {
        sub.push(mat3Scale(Ainv[i]!, 2 / dt[i]!));
        sup.push(mat3Scale(A[i]!, 2 / dt[i]!));
      }

      const b0: Vec3[] = [];
      for (let i = 0; i < m; i++) {
        const s0 = 6 / (dt[i]! * dt[i]!);
        const s1 = 6 / (dt[i + 1]! * dt[i + 1]!);
        b0.push([
          s0 * rotvecs[i]![0] + s1 * rotvecs[i + 1]![0],
          s0 * rotvecs[i]![1] + s1 * rotvecs[i + 1]![1],
          s0 * rotvecs[i]![2] + s1 * rotvecs[i + 1]![2],
        ]);
      }
      const corrFirst = mat3MulVec(mat3Scale(Ainv[0]!, 2 / dt[0]!), firstRate);
      b0[0] = [b0[0]![0] - corrFirst[0], b0[0]![1] - corrFirst[1], b0[0]![2] - corrFirst[2]];
      const corrLast = mat3MulVec(
        mat3Scale(A[nSeg - 1]!, 2 / dt[nSeg - 1]!),
        angularRates[nSeg - 1]!
      );
      b0[m - 1] = [
        b0[m - 1]![0] - corrLast[0],
        b0[m - 1]![1] - corrLast[1],
        b0[m - 1]![2] - corrLast[2],
      ];

      // SciPy fixed-point iteration on angularRates[0..m-1] (keeping angularRates[nSeg-1] fixed)
      const iterRates: Vec3[] = angularRates.map((w) => [w[0], w[1], w[2]]);
      for (let iter = 0; iter < RotationSpline.MAX_ITER; iter++) {
        const rvDot = A.map((Ai, i) => mat3MulVec(Ai, iterRates[i]!));
        const b: Vec3[] = b0.map((bi, i) => {
          const nl = angularAccelerationNonlinearTerm(rotvecs[i]!, rvDot[i]!);
          return [bi[0] - nl[0], bi[1] - nl[1], bi[2] - nl[2]];
        });
        const solved = solveBlockTridiagonal3(sub, diag, sup, b);
        let converged = true;
        for (let i = 0; i < m; i++) {
          for (let k = 0; k < 3; k++) {
            const diff = Math.abs(solved[i]![k]! - iterRates[i]![k]!);
            if (diff >= RotationSpline.TOL * (1 + Math.abs(solved[i]![k]!))) {
              converged = false;
            }
          }
          iterRates[i] = solved[i]!;
        }
        if (converged) break;
      }

      finalRotvecDots = A.map((Ai, i) => mat3MulVec(Ai, iterRates[i]!));
      finalRates = [firstRate, ...iterRates.slice(0, m)];
    }

    const coeffs: [Vec3, Vec3, Vec3, Vec3][] = [];
    for (let i = 0; i < nSeg; i++) {
      const h = dt[i]!;
      const h2 = h * h;
      const h3 = h2 * h;
      const rv = rotvecs[i]!;
      const w0 = finalRates[i]!;
      const rd1 = finalRotvecDots[i]!;
      const c3: Vec3 = [
        (-2 * rv[0] + h * w0[0] + h * rd1[0]) / h3,
        (-2 * rv[1] + h * w0[1] + h * rd1[1]) / h3,
        (-2 * rv[2] + h * w0[2] + h * rd1[2]) / h3,
      ];
      const c2: Vec3 = [
        (3 * rv[0] - 2 * h * w0[0] - h * rd1[0]) / h2,
        (3 * rv[1] - 2 * h * w0[1] - h * rd1[1]) / h2,
        (3 * rv[2] - 2 * h * w0[2] - h * rd1[2]) / h2,
      ];
      const c1: Vec3 = [w0[0], w0[1], w0[2]];
      const c0: Vec3 = [0, 0, 0];
      coeffs.push([c3, c2, c1, c0]);
    }

    this.times = ts;
    this.rotations = rots;
    this.#coeffs = coeffs;
  }

  #findSegment(t: number): number {
    const nSeg = this.times.length - 1;
    let lo = 0;
    let hi = nSeg;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.times[mid]! <= t) lo = mid + 1;
      else hi = mid;
    }
    return Math.max(0, Math.min(nSeg - 1, lo - 1));
  }

  #evalScalar(t: number, order: 0 | 1 | 2): number[] {
    const tv = p3AssertFiniteNumber(t, 't');
    const idx = this.#findSegment(tv);
    const tau = tv - this.times[idx]!;
    const [c3, c2, c1, c0] = this.#coeffs[idx]!;
    const rv: Vec3 = [
      ((c3[0] * tau + c2[0]) * tau + c1[0]) * tau + c0[0],
      ((c3[1] * tau + c2[1]) * tau + c1[1]) * tau + c0[1],
      ((c3[2] * tau + c2[2]) * tau + c1[2]) * tau + c0[2],
    ];
    if (order === 0) {
      const dq = rotvecToQuat(rv);
      const q = quaternionMultiply(this.rotations[idx]!, dq);
      return [q[0]!, q[1]!, q[2]!, q[3]!];
    }
    const rvDot: Vec3 = [
      (3 * c3[0] * tau + 2 * c2[0]) * tau + c1[0],
      (3 * c3[1] * tau + 2 * c2[1]) * tau + c1[1],
      (3 * c3[2] * tau + 2 * c2[2]) * tau + c1[2],
    ];
    if (order === 1) {
      return mat3MulVec(rotvecDotToAngularRateMatrix(rv), rvDot);
    }
    const rvDotDot: Vec3 = [
      6 * c3[0] * tau + 2 * c2[0],
      6 * c3[1] * tau + 2 * c2[1],
      6 * c3[2] * tau + 2 * c2[2],
    ];
    const lin = mat3MulVec(rotvecDotToAngularRateMatrix(rv), rvDotDot);
    const nonlin = angularAccelerationNonlinearTerm(rv, rvDot);
    return [lin[0] + nonlin[0], lin[1] + nonlin[1], lin[2] + nonlin[2]];
  }

  /**
   * Evaluate the rotation spline at timestamp(s) `t`:
   * - `order = 0` (default): interpolated unit quaternion `[w, x, y, z]`
   * - `order = 1`: angular velocity vector `ω(t)` in rad/s
   * - `order = 2`: angular acceleration vector `ω̇(t)` in rad/s²
   *
   * @param t - Single timestamp or array of timestamps.
   * @param order - Derivative order `0`, `1`, or `2` (default `0`).
   * @returns Evaluated vector (for scalar `t`) or array of vectors (for array `t`).
   */
  evaluate(t: number, order?: 0 | 1 | 2): number[];
  evaluate(t: readonly number[], order?: 0 | 1 | 2): number[][];
  evaluate(t: number | readonly number[], order: 0 | 1 | 2 = 0): number[] | number[][] {
    if (order !== 0 && order !== 1 && order !== 2) {
      throw new RangeError('order must be 0, 1, or 2');
    }
    if (typeof t === 'number') {
      return this.#evalScalar(t, order);
    }
    if (!Array.isArray(t)) {
      throw new TypeError('t must be a number or array of numbers');
    }
    return t.map((val) => this.#evalScalar(val, order));
  }

  /** Convenience alias for {@link RotationSpline.evaluate}. */
  at(t: number, order?: 0 | 1 | 2): number[];
  at(t: readonly number[], order?: 0 | 1 | 2): number[][];
  at(t: number | readonly number[], order: 0 | 1 | 2 = 0): number[] | number[][] {
    if (typeof t === 'number') return this.evaluate(t, order);
    return this.evaluate(t, order);
  }
}

/**
 * Construct a Householder hyperplane reflection transform across the hyperplane passing through
 * `point` (default origin) with normal vector `normal`: `x -> p + (I - 2 n̂ n̂^T)(x - p)`.
 *
 * @param normal - Non-zero normal vector to the reflection hyperplane.
 * @param point - Optional point on the reflection hyperplane (defaults to the origin).
 * @returns A callable {@link P3AffineTransformObject} with determinant `-1`.
 */
export function reflectionTransform(
  normal: readonly number[],
  point?: readonly number[]
): P3AffineTransformObject {
  const nVec = p3AssertPoint(normal, 'normal');
  const d = nVec.length;
  const len = p3VecNorm(nVec);
  if (len <= 1e-15) {
    throw new RangeError('reflectionTransform normal must be non-zero');
  }
  const u = p3VecScale(nVec, 1 / len);
  const p = point === undefined ? new Array<number>(d).fill(0) : p3AssertPoint(point, 'point', d);
  const up = p3VecDot(u, p);

  const mat: number[][] = Array.from({ length: d + 1 }, () => new Array<number>(d + 1).fill(0));
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      mat[i]![j] = (i === j ? 1 : 0) - 2 * u[i]! * u[j]!;
    }
    mat[i]![d] = 2 * up * u[i]!;
  }
  mat[d]![d] = 1;
  return p3BuildAffineTransform(mat, 'ReflectionTransform');
}

/**
 * Construct an affine rescaling transform mapping source box `fromBounds` (`[[a_i, b_i], ...]`)
 * to target box `toBounds` (`[[c_i, d_i], ...]`, default `[0, 1]^d`).
 *
 * @param fromBounds - Source coordinate intervals `[[min_i, max_i], ...]` with `min_i != max_i`.
 * @param toBounds - Optional target coordinate intervals (defaults to `[0, 1]` on each axis).
 * @returns A callable {@link P3AffineTransformObject}.
 */
export function rescalingTransform(
  fromBounds: readonly (readonly [number, number])[],
  toBounds?: readonly (readonly [number, number])[]
): P3AffineTransformObject {
  if (!Array.isArray(fromBounds) || fromBounds.length === 0) {
    throw new RangeError('fromBounds must be a non-empty array of [min, max] intervals');
  }
  const d = fromBounds.length;
  const src: [number, number][] = fromBounds.map((iv, i) => {
    if (!Array.isArray(iv) || iv.length !== 2) {
      throw new TypeError(`fromBounds[${i}] must be a [min, max] pair`);
    }
    const lo = p3AssertFiniteNumber(iv[0], `fromBounds[${i}][0]`);
    const hi = p3AssertFiniteNumber(iv[1], `fromBounds[${i}][1]`);
    if (Math.abs(hi - lo) <= 1e-15) {
      throw new RangeError(`fromBounds[${i}] must have non-zero span`);
    }
    return [lo, hi];
  });
  const dst: [number, number][] =
    toBounds === undefined
      ? Array.from({ length: d }, (): [number, number] => [0, 1])
      : toBounds.map((iv, i) => {
          if (!Array.isArray(iv) || iv.length !== 2) {
            throw new TypeError(`toBounds[${i}] must be a [min, max] pair`);
          }
          return [
            p3AssertFiniteNumber(iv[0], `toBounds[${i}][0]`),
            p3AssertFiniteNumber(iv[1], `toBounds[${i}][1]`),
          ];
        });
  if (dst.length !== d) {
    throw new RangeError(`toBounds dimension (${dst.length}) must match fromBounds (${d})`);
  }

  const mat: number[][] = Array.from({ length: d + 1 }, () => new Array<number>(d + 1).fill(0));
  for (let i = 0; i < d; i++) {
    const [a, b] = src[i]!;
    const [c, e] = dst[i]!;
    const scale = (e - c) / (b - a);
    mat[i]![i] = scale;
    mat[i]![d] = c - scale * a;
  }
  mat[d]![d] = 1;
  return p3BuildAffineTransform(mat, 'RescalingTransform');
}

/**
 * Construct an affine shearing transform matching Wolfram `ShearingTransform[theta, v, n, p]`:
 * `x -> p + (x - p) + tan(theta) * ((x - p) · n̂) * v̂`, where shear direction `v` is orthogonal
 * to normal direction `n`.
 *
 * @param angle - Shear angle `theta` in radians (`cos(theta) != 0`).
 * @param shearDir - Non-zero vector along the shear direction.
 * @param normalDir - Non-zero vector orthogonal to `shearDir`.
 * @param point - Optional fixed point (default origin).
 * @returns A callable {@link P3AffineTransformObject} with determinant `+1`.
 */
export function shearingTransform(
  angle: number,
  shearDir: readonly number[],
  normalDir: readonly number[],
  point?: readonly number[]
): P3AffineTransformObject {
  const theta = p3AssertFiniteNumber(angle, 'angle');
  if (Math.abs(Math.cos(theta)) < 1e-12) {
    throw new RangeError('shearingTransform angle must not be an odd multiple of pi/2');
  }
  const vRaw = p3AssertPoint(shearDir, 'shearDir');
  const d = vRaw.length;
  const nRaw = p3AssertPoint(normalDir, 'normalDir', d);
  const vNorm = p3VecNorm(vRaw);
  const nNorm = p3VecNorm(nRaw);
  if (vNorm <= 1e-15 || nNorm <= 1e-15) {
    throw new RangeError('shearDir and normalDir must be non-zero vectors');
  }
  const v = p3VecScale(vRaw, 1 / vNorm);
  const n = p3VecScale(nRaw, 1 / nNorm);
  if (Math.abs(p3VecDot(v, n)) > 1e-9) {
    throw new RangeError('shearDir and normalDir must be orthogonal');
  }
  const p = point === undefined ? new Array<number>(d).fill(0) : p3AssertPoint(point, 'point', d);
  const s = Math.tan(theta);
  const np = p3VecDot(n, p);

  const mat: number[][] = Array.from({ length: d + 1 }, () => new Array<number>(d + 1).fill(0));
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      mat[i]![j] = (i === j ? 1 : 0) + s * v[i]! * n[j]!;
    }
    mat[i]![d] = -s * np * v[i]!;
  }
  mat[d]![d] = 1;
  return p3BuildAffineTransform(mat, 'ShearingTransform');
}

function axisRotationMatrix3(axis: 1 | 2 | 3, angle: number): number[][] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 1) {
    return [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ];
  }
  if (axis === 2) {
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  }
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

/**
 * Extract roll-pitch-yaw (Tait-Bryan) angles `[roll, pitch, yaw]` from a 3×3 proper rotation
 * matrix or unit quaternion `[w, x, y, z]`.
 *
 * Default convention (`order = [1, 2, 3]`): extrinsic XYZ / intrinsic ZYX matching
 * `R = Rz(yaw) * Ry(pitch) * Rx(roll)` (reusing {@link quaternionToEuler}).
 * Also supports arbitrary Tait-Bryan permutations `[a, b, c]` of `{1, 2, 3}` (matching Wolfram
 * `RollPitchYawAngles[R, {a, b, c}]` where `R = R_c(gamma) * R_b(beta) * R_a(alpha)`).
 *
 * @param rotation - 3×3 proper rotation matrix or unit quaternion `[w, x, y, z]`.
 * @param order - Optional permutation `[a, b, c]` of `[1, 2, 3]` (default `[1, 2, 3]`).
 * @returns Tuple `[alpha, beta, gamma]` in radians.
 */
export function rollPitchYawAngles(
  rotation: P3RotationInput,
  order: readonly [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3] = [1, 2, 3]
): [number, number, number] {
  const q = normalizeRotationInput(rotation, 'rotation');
  if (
    !Array.isArray(order) ||
    order.length !== 3 ||
    new Set(order).size !== 3 ||
    order.some((a) => a !== 1 && a !== 2 && a !== 3)
  ) {
    throw new RangeError('order must be a permutation of [1, 2, 3]');
  }
  // Fast path for default [1, 2, 3]: R = Rz(yaw) * Ry(pitch) * Rx(roll)
  if (order[0] === 1 && order[1] === 2 && order[2] === 3) {
    const [roll, pitch, yaw] = quaternionToEuler(q);
    return [roll!, pitch!, yaw!];
  }

  // General Tait-Bryan decomposition: R = R_c(gamma) * R_b(beta) * R_a(alpha)
  // Map axes (a, b, c) -> (1, 2, 3) via signed permutation P so R_std = P R P^T = Rz(s*gamma) Ry(s*beta) Rx(s*alpha)
  const R = quaternionToRotationMatrix(q);
  const [a, b, c] = order;
  const idx = [a - 1, b - 1, c - 1];
  // Parity of permutation (a, b, c): +1 for even (123, 231, 312), -1 for odd (132, 321, 213)
  const isEven =
    (a === 1 && b === 2 && c === 3) ||
    (a === 2 && b === 3 && c === 1) ||
    (a === 3 && b === 1 && c === 2);
  const s = isEven ? 1 : -1;
  // Build similarity matrix P (det = +1) mapping basis e_a -> e_1, e_b -> e_2, e_c -> s*e_3
  const P: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  P[0]![idx[0]!] = 1;
  P[1]![idx[1]!] = 1;
  P[2]![idx[2]!] = s;
  const PT: number[][] = [
    [P[0]![0]!, P[1]![0]!, P[2]![0]!],
    [P[0]![1]!, P[1]![1]!, P[2]![1]!],
    [P[0]![2]!, P[1]![2]!, P[2]![2]!],
  ];
  const Rstd = p3MatMulN(p3MatMulN(P, R), PT);
  // If odd permutation, R_c(gamma) maps to R_3(s*gamma), R_b(beta) -> R_2(s*beta), R_a(alpha) -> R_1(s*alpha)
  // Wait: under right-handed proper change of basis P (det = +1), R_axis(theta) becomes R_mapped(sign * theta)
  // Verify with exact decomposition of Rstd = R3(z) * R2(y) * R1(x)
  const qStd = quaternionFromRotationMatrix(Rstd);
  const [ex, ey, ez] = quaternionToEuler(qStd);
  const cand1: [number, number, number] = [s * ex!, s * ey!, s * ez!];
  // Verify reconstruction R_c(gamma) * R_b(beta) * R_a(alpha) == R
  const rec = p3MatMulN(
    p3MatMulN(axisRotationMatrix3(c, cand1[2]), axisRotationMatrix3(b, cand1[1])),
    axisRotationMatrix3(a, cand1[0])
  );
  let maxErr = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) maxErr = Math.max(maxErr, Math.abs(rec[i]![j]! - R[i]![j]!));
  }
  if (maxErr <= 1e-9) return cand1;
  // Direct analytical formula for general Tait-Bryan R = R_c(g) * R_b(b) * R_a(a):
  // entry R[c-1][a-1] = -s * sin(beta)
  const sinB = Math.max(-1, Math.min(1, -s * R[c - 1]![a - 1]!));
  const beta = Math.asin(sinB);
  const cosB = Math.cos(beta);
  let alpha: number;
  let gamma: number;
  if (Math.abs(cosB) > 1e-12) {
    alpha = Math.atan2(s * R[c - 1]![b - 1]!, R[c - 1]![c - 1]!);
    gamma = Math.atan2(s * R[b - 1]![a - 1]!, R[a - 1]![a - 1]!);
  } else {
    gamma = 0;
    alpha = Math.atan2(-s * R[b - 1]![c - 1]!, R[b - 1]![b - 1]!);
  }
  return [alpha, beta, gamma];
}

/**
 * Compute the Normalized Squared Euclidean Distance between two numeric vectors `u` and `v`
 * (matching Wolfram `NormalizedSquaredEuclideanDistance[u, v]`):
 *
 * `|| (u - mean(u)) - (v - mean(v)) ||^2 / (2 * (||u - mean(u)||^2 + ||v - mean(v)||^2))`
 *
 * Returns `0` when both centered vectors are zero. Always lies in `[0, 1]`.
 *
 * @param u - First numeric vector.
 * @param v - Second numeric vector (same length as `u`).
 * @returns Normalized squared Euclidean distance in `[0, 1]`.
 */
export function normalizedSquaredEuclideanDistance(
  u: readonly number[],
  v: readonly number[]
): number {
  const a = p3AssertPoint(u, 'u');
  const b = p3AssertPoint(v, 'v', a.length);
  const n = a.length;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i++) {
    meanA += a[i]!;
    meanB += b[i]!;
  }
  meanA /= n;
  meanB /= n;

  let diffSq = 0;
  let normASq = 0;
  let normBSq = 0;
  for (let i = 0; i < n; i++) {
    const ca = a[i]! - meanA;
    const cb = b[i]! - meanB;
    const d = ca - cb;
    diffSq += d * d;
    normASq += ca * ca;
    normBSq += cb * cb;
  }
  const denom = 2 * (normASq + normBSq);
  if (denom === 0) return 0;
  return diffSq / denom;
}

function booleanContingency(
  u: readonly (boolean | number)[],
  v: readonly (boolean | number)[],
  weights?: readonly number[]
): { ctt: number; ctf: number; cft: number; cff: number } {
  if (!Array.isArray(u) || !Array.isArray(v)) {
    throw new TypeError('u and v must be boolean or numeric arrays');
  }
  if (u.length === 0 || u.length !== v.length) {
    throw new RangeError('u and v must be non-empty arrays of equal length');
  }
  if (weights !== undefined) {
    if (!Array.isArray(weights) || weights.length !== u.length) {
      throw new RangeError('weights must match the length of u and v');
    }
  }
  let ctt = 0;
  let ctf = 0;
  let cft = 0;
  let cff = 0;
  for (let i = 0; i < u.length; i++) {
    const ui = u[i];
    const vi = v[i];
    if (typeof ui !== 'boolean' && typeof ui !== 'number') {
      throw new TypeError(`u[${i}] must be a boolean or finite number`);
    }
    if (typeof vi !== 'boolean' && typeof vi !== 'number') {
      throw new TypeError(`v[${i}] must be a boolean or finite number`);
    }
    if (typeof ui === 'number' && !Number.isFinite(ui)) {
      throw new RangeError(`u[${i}] must be finite`);
    }
    if (typeof vi === 'number' && !Number.isFinite(vi)) {
      throw new RangeError(`v[${i}] must be finite`);
    }
    let w = 1;
    if (weights !== undefined) {
      w = p3AssertFiniteNumber(weights[i], `weights[${i}]`);
      if (w < 0) throw new RangeError(`weights[${i}] must be non-negative`);
    }
    const bu = Boolean(ui);
    const bv = Boolean(vi);
    if (bu && bv) ctt += w;
    else if (bu && !bv) ctf += w;
    else if (!bu && bv) cft += w;
    else cff += w;
  }
  return { ctt, ctf, cft, cff };
}

/**
 * Compute the Rogers-Tanimoto boolean dissimilarity between two binary/boolean vectors `u` and `v`
 * (matching `scipy.spatial.distance.rogerstanimoto` and Wolfram `RogersTanimotoDissimilarity`):
 *
 * `2 * (c_TF + c_FT) / (c_TT + c_FF + 2 * (c_TF + c_FT))`
 *
 * @param u - First boolean or 0/1 numeric vector.
 * @param v - Second boolean or 0/1 numeric vector (same length).
 * @param weights - Optional non-negative per-element weights.
 * @returns Dissimilarity in `[0, 1]`.
 */
export function rogersTanimotoDissimilarity(
  u: readonly (boolean | number)[],
  v: readonly (boolean | number)[],
  weights?: readonly number[]
): number {
  const { ctt, ctf, cft, cff } = booleanContingency(u, v, weights);
  const r = 2 * (ctf + cft);
  const denom = ctt + cff + r;
  return denom === 0 ? 0 : r / denom;
}

/**
 * Compute the Russell-Rao boolean dissimilarity between two binary/boolean vectors `u` and `v`
 * (matching `scipy.spatial.distance.russellrao` and Wolfram `RussellRaoDissimilarity`):
 *
 * `(n - c_TT) / n = (c_TF + c_FT + c_FF) / (c_TT + c_TF + c_FT + c_FF)`
 *
 * @param u - First boolean or 0/1 numeric vector.
 * @param v - Second boolean or 0/1 numeric vector (same length).
 * @param weights - Optional non-negative per-element weights.
 * @returns Dissimilarity in `[0, 1]`.
 */
export function russellRaoDissimilarity(
  u: readonly (boolean | number)[],
  v: readonly (boolean | number)[],
  weights?: readonly number[]
): number {
  const { ctt, ctf, cft, cff } = booleanContingency(u, v, weights);
  const total = ctt + ctf + cft + cff;
  return total === 0 ? 0 : (total - ctt) / total;
}

function runNeedlemanWunsch(
  a: readonly unknown[],
  b: readonly unknown[],
  matchScore: number,
  mismatchScore: number,
  gapPenalty: number,
  simFn?: (...args: never[]) => number
): number {
  const m = a.length;
  const n = b.length;
  let prev = new Float64Array(n + 1);
  let curr = new Float64Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j * gapPenalty;

  for (let i = 1; i <= m; i++) {
    curr[0] = i * gapPenalty;
    const ai = a[i - 1];
    for (let j = 1; j <= n; j++) {
      const bj = b[j - 1];
      const subScore =
        simFn !== undefined
          ? p3AssertFiniteNumber(Reflect.apply(simFn, undefined, [ai, bj]), 'similarityFunction')
          : ai === bj
            ? matchScore
            : mismatchScore;
      const diag = prev[j - 1]! + subScore;
      const up = prev[j]! + gapPenalty;
      const left = curr[j - 1]! + gapPenalty;
      curr[j] = Math.max(diag, up, left);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n]!;
}

/**
 * Compute the Needleman-Wunsch optimal global sequence alignment similarity score between two
 * strings or token arrays (matching Wolfram `NeedlemanWunschSimilarity[u, v]`).
 *
 * Default scoring: `matchScore = +1`, `mismatchScore = -1`, `gapPenalty = -1`.
 *
 * @param s1 - First string or sequence array.
 * @param s2 - Second string or sequence array.
 * @param options - Optional {@link P3NeedlemanWunschOptions}.
 * @returns Optimal global alignment similarity score.
 */
export function needlemanWunschSimilarity(
  s1: string,
  s2: string,
  options?: P3NeedlemanWunschOptions<string>
): number;
export function needlemanWunschSimilarity<T>(
  s1: readonly T[],
  s2: readonly T[],
  options?: P3NeedlemanWunschOptions<T>
): number;
export function needlemanWunschSimilarity(
  s1: string | readonly unknown[],
  s2: string | readonly unknown[],
  options?: {
    readonly matchScore?: number;
    readonly mismatchScore?: number;
    readonly gapPenalty?: number;
    readonly similarityFunction?: (...args: never[]) => number;
  }
): number {
  const matchScore =
    options?.matchScore !== undefined ? p3AssertFiniteNumber(options.matchScore, 'matchScore') : 1;
  const mismatchScore =
    options?.mismatchScore !== undefined
      ? p3AssertFiniteNumber(options.mismatchScore, 'mismatchScore')
      : -1;
  const gapPenalty =
    options?.gapPenalty !== undefined ? p3AssertFiniteNumber(options.gapPenalty, 'gapPenalty') : -1;
  if (typeof s1 === 'string' && typeof s2 === 'string') {
    return runNeedlemanWunsch(
      Array.from(s1),
      Array.from(s2),
      matchScore,
      mismatchScore,
      gapPenalty,
      options?.similarityFunction
    );
  }
  if (!Array.isArray(s1) || !Array.isArray(s2)) {
    throw new TypeError('s1 and s2 must both be strings or both be arrays');
  }
  return runNeedlemanWunsch(
    s1,
    s2,
    matchScore,
    mismatchScore,
    gapPenalty,
    options?.similarityFunction
  );
}
