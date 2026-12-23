/**
 * `Rotation` and `RigidTransform` classes mirroring `scipy.spatial.transform.Rotation`
 * and SE(3) rigid body transforms.
 *
 * Conventions match `scipy.spatial.transform.Rotation` (SciPy 1.18.1):
 * - Active right-handed rotations acting on column vectors `v' = R v`.
 * - `from_quat` / `as_quat` use scalar-last `[x, y, z, w]` by default (with
 *   `{ scalar_first: true }` for `[w, x, y, z]`).
 * - `from_euler` / `as_euler` support all 12 extrinsic (`xyz`, `xzy`, ..., `zyz`)
 *   and 12 intrinsic (`XYZ`, ..., `ZYZ`) sequences, plus 1- and 2-axis sequences.
 * - `from_rotvec` / `as_rotvec`, `from_mrp` / `as_mrp`, `align_vectors`, `mean`,
 *   `random` (seeded via `createSeededRng`), `slerp`, `inv`, `compose`, `magnitude`,
 *   and `apply` (single vector or `N x 3` point array).
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { matMul, svd } from '@danielsimonjr/mathts-matrix';
import { detSquareMatrix } from '../spatial/quickhull-nd.js';
import {
  dualPart,
  screwCoordinates,
  screwTranslation,
  splitDualQuaternion,
} from './screw-motions.js';

type QuatWXYZ = [number, number, number, number];
type Vec3 = [number, number, number];

/** Options for quaternion conversion in {@link Rotation}. */
export interface RotationQuatOptions {
  /** If `true`, use scalar-first `[w, x, y, z]`; default `false` (`[x, y, z, w]`, SciPy). */
  scalar_first?: boolean;
  /** If `true`, return canonical hemisphere with `w >= 0` (used by `as_quat`). */
  canonical?: boolean;
}

/** Options for Euler and rotation-vector conversions in {@link Rotation}. */
export interface RotationAngleOptions {
  /** Interpret or return angles in degrees instead of radians. Default `false`. */
  degrees?: boolean;
}

/** Options for {@link Rotation.apply}. */
export interface RotationApplyOptions {
  /** Apply the inverse rotation `R^T v`. Default `false`. */
  inverse?: boolean;
}

/** Options for {@link Rotation.random}. */
export interface RotationRandomOptions {
  /** Number of random rotations to generate (if omitted, returns one {@link Rotation}). */
  num?: number;
  /** Deterministic seed or {@link SeededRng} instance (default seed `0`). */
  seed?: number | string | SeededRng;
}

/** Result of {@link Rotation.align_vectors}. */
export interface AlignVectorsResult {
  /** Optimal proper rotation `R` mapping `b` onto `a` (`R.apply(b) ≈ a`). */
  rotation: Rotation;
  /** Weighted root-sum-square distance `sqrt(sum_i w_i ||a_i - R b_i||^2)` (SciPy convention). */
  rmsd: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function normalizeQuat(q: readonly number[], fn: string): QuatWXYZ {
  if (q.length !== 4) {
    throw new RangeError(`${fn}: quaternion must have 4 components`);
  }
  for (let i = 0; i < 4; i++) {
    if (typeof q[i] !== 'number' || !Number.isFinite(q[i])) {
      throw new RangeError(`${fn}: quaternion components must be finite`);
    }
  }
  const norm = Math.hypot(q[0]!, q[1]!, q[2]!, q[3]!);
  if (!(norm > 0)) {
    throw new RangeError(`${fn}: zero-norm quaternion`);
  }
  return [q[0]! / norm, q[1]! / norm, q[2]! / norm, q[3]! / norm];
}

function quatMul(a: QuatWXYZ, b: QuatWXYZ): QuatWXYZ {
  const [w1, x1, y1, z1] = a;
  const [w2, x2, y2, z2] = b;
  return [
    w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
    w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
    w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
    w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
  ];
}

function axisQuat(axisIdx: number, angle: number): QuatWXYZ {
  const half = angle / 2;
  const c = Math.cos(half);
  const s = Math.sin(half);
  const q: QuatWXYZ = [c, 0, 0, 0];
  q[axisIdx + 1] = s;
  return q;
}

function wrapPi(x: number): number {
  let y = ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  if (y === -Math.PI) y = Math.PI;
  return y;
}

function parseAxisIndex(ch: string, fn: string): number {
  const lower = ch.toLowerCase();
  if (lower === 'x') return 0;
  if (lower === 'y') return 1;
  if (lower === 'z') return 2;
  throw new RangeError(`${fn}: invalid Euler axis "${ch}"`);
}

function validateEulerSeq(seq: string, fn: string): { axes: number[]; extrinsic: boolean } {
  if (typeof seq !== 'string' || seq.length < 1 || seq.length > 3) {
    throw new RangeError(`${fn}: seq must be a 1-, 2-, or 3-character string of x/y/z or X/Y/Z`);
  }
  const isLower = seq === seq.toLowerCase();
  const isUpper = seq === seq.toUpperCase();
  if (!isLower && !isUpper) {
    throw new RangeError(
      `${fn}: Euler sequence cannot mix intrinsic and extrinsic axes ("${seq}")`
    );
  }
  const axes: number[] = [];
  for (let i = 0; i < seq.length; i++) {
    const ax = parseAxisIndex(seq[i]!, fn);
    if (i > 0 && ax === axes[i - 1]) {
      throw new RangeError(`${fn}: consecutive axes cannot be identical ("${seq}")`);
    }
    axes.push(ax);
  }
  return { axes, extrinsic: isLower };
}

/**
 * Computes the unit eigenvector corresponding to the largest eigenvalue of a
 * real symmetric 4x4 matrix via cyclic Jacobi sweeps.
 */
function largestEigenvectorSym4(M: number[][]): QuatWXYZ {
  const A: number[][] = M.map((r) => r.slice());
  const V: number[][] = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];

  for (let sweep = 0; sweep < 50; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < 4; p++) {
      for (let q = p + 1; q < 4; q++) {
        const apq = Math.abs(A[p]![q]!);
        if (apq > maxOff) maxOff = apq;
      }
    }
    if (maxOff < 1e-15) break;

    for (let p = 0; p < 4; p++) {
      for (let q = p + 1; q < 4; q++) {
        const apq = A[p]![q]!;
        if (Math.abs(apq) < 1e-16) continue;
        const app = A[p]![p]!;
        const aqq = A[q]![q]!;
        const tau = (aqq - app) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        A[p]![p] = app - t * apq;
        A[q]![q] = aqq + t * apq;
        A[p]![q] = 0;
        A[q]![p] = 0;

        for (let r = 0; r < 4; r++) {
          if (r === p || r === q) continue;
          const arp = A[r]![p]!;
          const arq = A[r]![q]!;
          A[r]![p] = c * arp - s * arq;
          A[p]![r] = A[r]![p]!;
          A[r]![q] = s * arp + c * arq;
          A[q]![r] = A[r]![q]!;
        }
        for (let r = 0; r < 4; r++) {
          const vrp = V[r]![p]!;
          const vrq = V[r]![q]!;
          V[r]![p] = c * vrp - s * vrq;
          V[r]![q] = s * vrp + c * vrq;
        }
      }
    }
  }

  let bestIdx = 0;
  let bestVal = A[0]![0]!;
  for (let i = 1; i < 4; i++) {
    if (A[i]![i]! > bestVal) {
      bestVal = A[i]![i]!;
      bestIdx = i;
    }
  }
  return normalizeQuat(
    [V[0]![bestIdx]!, V[1]![bestIdx]!, V[2]![bestIdx]!, V[3]![bestIdx]!],
    'Rotation.mean'
  );
}

function isVec3Batch(
  v: readonly number[] | readonly (readonly number[])[]
): v is readonly (readonly number[])[] {
  return v.length > 0 && Array.isArray(v[0]);
}

/** Copies a finite vector of a fixed length. */
function finiteVector(v: readonly number[], n: number, fn: string): number[] {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'number')) {
    throw new TypeError(`${fn}: expected an array of ${n} numbers`);
  }
  if (v.length !== n) throw new RangeError(`${fn}: expected ${n} numbers, got ${v.length}`);
  if (!v.every(Number.isFinite)) throw new RangeError(`${fn}: the numbers must be finite`);
  return v.slice();
}

function resolveRng(seed?: number | string | SeededRng): SeededRng {
  if (typeof seed === 'object' && seed !== null) {
    return seed;
  }
  return createSeededRng(seed ?? 0);
}

/**
 * 3-D proper rotation mirroring `scipy.spatial.transform.Rotation`.
 *
 * @example
 * const r = Rotation.from_euler('xyz', [Math.PI / 2, 0, 0]);
 * r.apply([0, 1, 0]); // [0, 0, 1]
 */
export class Rotation {
  /** Internal unit quaternion in scalar-first `[w, x, y, z]` order. */
  private readonly q: QuatWXYZ;

  private constructor(q: QuatWXYZ) {
    this.q = q;
  }

  /** Identity rotation. */
  public static identity(): Rotation {
    return new Rotation([1, 0, 0, 0]);
  }

  /**
   * Constructs a {@link Rotation} from a quaternion.
   * Default order is scalar-last `[x, y, z, w]` (SciPy); set `{ scalar_first: true }`
   * for `[w, x, y, z]`.
   *
   * @param quat - 4-element numeric quaternion.
   * @param options - Optional `{ scalar_first }` flag.
   */
  public static from_quat(quat: readonly number[], options: RotationQuatOptions = {}): Rotation {
    if (!Array.isArray(quat) || quat.length !== 4) {
      throw new TypeError('Rotation.from_quat: expected a 4-element array');
    }
    const wxyz: QuatWXYZ = options.scalar_first
      ? [quat[0]!, quat[1]!, quat[2]!, quat[3]!]
      : [quat[3]!, quat[0]!, quat[1]!, quat[2]!];
    return new Rotation(normalizeQuat(wxyz, 'Rotation.from_quat'));
  }

  /**
   * Constructs a {@link Rotation} from a 3x3 orthogonal rotation matrix.
   * Uses Shepperd's method after nearest-SO(3) SVD projection when needed.
   *
   * @param matrix - 3x3 rotation matrix with positive determinant.
   */
  public static from_matrix(matrix: readonly (readonly number[])[]): Rotation {
    if (!Array.isArray(matrix) || matrix.length !== 3) {
      throw new TypeError('Rotation.from_matrix: matrix must be 3 by 3');
    }
    const M: number[][] = [];
    for (let i = 0; i < 3; i++) {
      const row = matrix[i];
      if (!Array.isArray(row) || row.length !== 3) {
        throw new TypeError('Rotation.from_matrix: matrix must be 3 by 3');
      }
      const cleanRow: number[] = [];
      for (let j = 0; j < 3; j++) {
        const v: unknown = row[j];
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new RangeError('Rotation.from_matrix: matrix entries must be finite');
        }
        cleanRow.push(v);
      }
      M.push(cleanRow);
    }
    const det = detSquareMatrix(M);
    if (!(det > 0)) {
      throw new RangeError('Rotation.from_matrix: matrix determinant must be positive');
    }
    // Check orthogonality; project to nearest SO(3) via SVD if slightly drifted.
    let orthoErr = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const dot = M[i]![0]! * M[j]![0]! + M[i]![1]! * M[j]![1]! + M[i]![2]! * M[j]![2]!;
        const err = Math.abs(dot - (i === j ? 1 : 0));
        if (err > orthoErr) orthoErr = err;
      }
    }
    let R = M;
    if (orthoErr > 1e-12) {
      const { U, V } = svd(M);
      const Vt = [
        [V[0]![0]!, V[1]![0]!, V[2]![0]!],
        [V[0]![1]!, V[1]![1]!, V[2]![1]!],
        [V[0]![2]!, V[1]![2]!, V[2]![2]!],
      ];
      R = matMul(U, Vt);
      if (detSquareMatrix(R) < 0) {
        const Ufix = U.map((r) => [r[0]!, r[1]!, -r[2]!]);
        R = matMul(Ufix, Vt);
      }
    }

    const r0 = R[0]!;
    const r1 = R[1]!;
    const r2 = R[2]!;
    const m00 = r0[0]!;
    const m01 = r0[1]!;
    const m02 = r0[2]!;
    const m10 = r1[0]!;
    const m11 = r1[1]!;
    const m12 = r1[2]!;
    const m20 = r2[0]!;
    const m21 = r2[1]!;
    const m22 = r2[2]!;
    const trace = m00 + m11 + m22;
    let q: QuatWXYZ;
    if (trace >= m00 && trace >= m11 && trace >= m22) {
      const s = 2 * Math.sqrt(Math.max(0, 1 + trace));
      q = [s / 4, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s];
    } else if (m00 >= m11 && m00 >= m22) {
      const s = 2 * Math.sqrt(Math.max(0, 1 + m00 - m11 - m22));
      q = [(m21 - m12) / s, s / 4, (m01 + m10) / s, (m02 + m20) / s];
    } else if (m11 >= m22) {
      const s = 2 * Math.sqrt(Math.max(0, 1 - m00 + m11 - m22));
      q = [(m02 - m20) / s, (m01 + m10) / s, s / 4, (m12 + m21) / s];
    } else {
      const s = 2 * Math.sqrt(Math.max(0, 1 - m00 - m11 + m22));
      q = [(m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, s / 4];
    }
    return new Rotation(normalizeQuat(q, 'Rotation.from_matrix'));
  }

  /**
   * Constructs a {@link Rotation} from a 3-D rotation vector `angle * unit_axis`.
   *
   * @param rotvec - 3-element rotation vector.
   * @param options - Optional `{ degrees: true }` flag.
   */
  public static from_rotvec(
    rotvec: readonly number[],
    options: RotationAngleOptions = {}
  ): Rotation {
    if (!Array.isArray(rotvec) || rotvec.length !== 3) {
      throw new TypeError('Rotation.from_rotvec: expected a 3-element vector');
    }
    const scale = options.degrees ? DEG_TO_RAD : 1;
    const rx = rotvec[0]! * scale;
    const ry = rotvec[1]! * scale;
    const rz = rotvec[2]! * scale;
    if (!Number.isFinite(rx) || !Number.isFinite(ry) || !Number.isFinite(rz)) {
      throw new RangeError('Rotation.from_rotvec: components must be finite');
    }
    const angle = Math.hypot(rx, ry, rz);
    let factor: number;
    if (angle < 1e-3) {
      const a2 = angle * angle;
      factor = 0.5 - a2 / 48 + (a2 * a2) / 3840;
    } else {
      factor = Math.sin(angle / 2) / angle;
    }
    const w = Math.cos(angle / 2);
    return new Rotation(
      normalizeQuat([w, rx * factor, ry * factor, rz * factor], 'Rotation.from_rotvec')
    );
  }

  /**
   * Constructs a {@link Rotation} from Modified Rodrigues Parameters (MRP)
   * `p = tan(theta / 4) * axis`.
   *
   * @param mrp - 3-element MRP vector.
   */
  public static from_mrp(mrp: readonly number[]): Rotation {
    if (!Array.isArray(mrp) || mrp.length !== 3) {
      throw new TypeError('Rotation.from_mrp: expected a 3-element vector');
    }
    const [p0, p1, p2] = mrp;
    if (!Number.isFinite(p0!) || !Number.isFinite(p1!) || !Number.isFinite(p2!)) {
      throw new RangeError('Rotation.from_mrp: components must be finite');
    }
    const normSq = p0! * p0! + p1! * p1! + p2! * p2!;
    const denom = 1 + normSq;
    return new Rotation(
      normalizeQuat(
        [(1 - normSq) / denom, (2 * p0!) / denom, (2 * p1!) / denom, (2 * p2!) / denom],
        'Rotation.from_mrp'
      )
    );
  }

  /**
   * Constructs a {@link Rotation} from Euler angles for any of the 12 extrinsic
   * (`xyz`, `zyx`, `zxz`, ...) or 12 intrinsic (`XYZ`, `ZYX`, `ZXZ`, ...) sequences,
   * as well as 1- and 2-axis sequences.
   *
   * @param seq - Axis sequence string (lowercase = extrinsic, uppercase = intrinsic).
   * @param angles - Angle or array of angles matching `seq.length`.
   * @param options - Optional `{ degrees: true }` flag.
   */
  public static from_euler(
    seq: string,
    angles: number | readonly number[],
    options: RotationAngleOptions = {}
  ): Rotation {
    const { axes, extrinsic } = validateEulerSeq(seq, 'Rotation.from_euler');
    const angArr = typeof angles === 'number' ? [angles] : Array.from(angles);
    if (angArr.length !== axes.length) {
      throw new RangeError(
        `Rotation.from_euler: expected ${axes.length} angle(s) for "${seq}", got ${angArr.length}`
      );
    }
    const scale = options.degrees ? DEG_TO_RAD : 1;
    const rads = angArr.map((a) => {
      if (typeof a !== 'number' || !Number.isFinite(a)) {
        throw new RangeError('Rotation.from_euler: angles must be finite');
      }
      return a * scale;
    });

    const orderedAxes = extrinsic ? axes : axes.slice().reverse();
    const orderedRads = extrinsic ? rads : rads.slice().reverse();
    let q: QuatWXYZ = [1, 0, 0, 0];
    for (let i = 0; i < orderedAxes.length; i++) {
      q = quatMul(axisQuat(orderedAxes[i]!, orderedRads[i]!), q);
    }
    return new Rotation(normalizeQuat(q, 'Rotation.from_euler'));
  }

  /**
   * Generates uniformly distributed random rotation(s) on SO(3) using
   * Shoemake's algorithm backed by `createSeededRng`.
   *
   * @param options - Optional `{ num, seed }` settings.
   * @returns A single {@link Rotation} when `num` is omitted, or an array of `num` rotations.
   */
  public static random(options?: { seed?: number | string | SeededRng }): Rotation;
  public static random(options: { num: number; seed?: number | string | SeededRng }): Rotation[];
  public static random(options: RotationRandomOptions = {}): Rotation | Rotation[] {
    const rng = resolveRng(options.seed);
    const drawOne = (): Rotation => {
      const u1 = rng.next();
      const u2 = 2 * Math.PI * rng.next();
      const u3 = 2 * Math.PI * rng.next();
      const s1 = Math.sqrt(1 - u1);
      const s2 = Math.sqrt(u1);
      return new Rotation([
        s2 * Math.cos(u3),
        s1 * Math.sin(u2),
        s1 * Math.cos(u2),
        s2 * Math.sin(u3),
      ]);
    };
    if (options.num === undefined) return drawOne();
    if (!Number.isInteger(options.num) || options.num < 0) {
      throw new RangeError('Rotation.random: num must be a non-negative integer');
    }
    const out: Rotation[] = new Array<Rotation>(options.num);
    for (let i = 0; i < options.num; i++) out[i] = drawOne();
    return out;
  }

  /**
   * Computes the weighted Markley (2007) chordal L2 mean of a list of rotations.
   *
   * @param rotations - Non-empty array of {@link Rotation} instances.
   * @param weights - Optional non-negative weights (default uniform).
   */
  public static mean(rotations: readonly Rotation[], weights?: readonly number[]): Rotation {
    if (!Array.isArray(rotations) || rotations.length === 0) {
      throw new RangeError('Rotation.mean: requires a non-empty array of rotations');
    }
    const n = rotations.length;
    if (weights !== undefined && weights.length !== n) {
      throw new RangeError('Rotation.mean: weights length must match rotations length');
    }
    const M: number[][] = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    let totalW = 0;
    for (let k = 0; k < n; k++) {
      const w = weights ? weights[k]! : 1;
      if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
        throw new RangeError('Rotation.mean: weights must be finite and non-negative');
      }
      totalW += w;
      const q = rotations[k]!.q;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          M[i]![j]! += w * q[i]! * q[j]!;
        }
      }
    }
    if (!(totalW > 0)) {
      throw new RangeError('Rotation.mean: sum of weights must be positive');
    }
    return new Rotation(largestEigenvectorSym4(M));
  }

  /**
   * Estimates the optimal rotation `R` aligning vectors `b` onto `a`
   * (`R.apply(b) ≈ a`) via the Kabsch SVD algorithm, mirroring
   * `scipy.spatial.transform.Rotation.align_vectors`.
   *
   * @param a - Target 3-D vectors (`N x 3`).
   * @param b - Source 3-D vectors (`N x 3`).
   * @param weights - Optional non-negative per-vector weights.
   * @returns `{ rotation, rmsd }`.
   */
  public static align_vectors(
    a: readonly (readonly number[])[],
    b: readonly (readonly number[])[],
    weights?: readonly number[]
  ): AlignVectorsResult {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
      throw new RangeError(
        'Rotation.align_vectors: a and b must be non-empty arrays of equal length'
      );
    }
    const n = a.length;
    if (weights !== undefined && weights.length !== n) {
      throw new RangeError('Rotation.align_vectors: weights length must match vector count');
    }
    const B: number[][] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let k = 0; k < n; k++) {
      const ak = a[k];
      const bk = b[k];
      if (!Array.isArray(ak) || ak.length !== 3 || !Array.isArray(bk) || bk.length !== 3) {
        throw new TypeError('Rotation.align_vectors: all vectors must be 3-D');
      }
      const w = weights ? weights[k]! : 1;
      if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
        throw new RangeError('Rotation.align_vectors: weights must be finite and non-negative');
      }
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          B[i]![j]! += w * ak[i]! * bk[j]!;
        }
      }
    }
    const { U, V } = svd(B);
    const Vt: number[][] = [
      [V[0]![0]!, V[1]![0]!, V[2]![0]!],
      [V[0]![1]!, V[1]![1]!, V[2]![1]!],
      [V[0]![2]!, V[1]![2]!, V[2]![2]!],
    ];
    let R = matMul(U, Vt);
    if (detSquareMatrix(R) < 0) {
      const Ufix = U.map((r) => [r[0]!, r[1]!, -r[2]!]);
      R = matMul(Ufix, Vt);
    }
    const rotation = Rotation.from_matrix(R);
    let sqErr = 0;
    for (let k = 0; k < n; k++) {
      const w = weights ? weights[k]! : 1;
      const mapped = rotation.apply(b[k]!);
      const dx = a[k]![0]! - mapped[0]!;
      const dy = a[k]![1]! - mapped[1]!;
      const dz = a[k]![2]! - mapped[2]!;
      sqErr += w * (dx * dx + dy * dy + dz * dz);
    }
    return { rotation, rmsd: Math.sqrt(Math.max(0, sqErr)) };
  }

  /**
   * Returns the unit quaternion representation.
   * Default is scalar-last `[x, y, z, w]` (SciPy); set `{ scalar_first: true }`
   * for `[w, x, y, z]`.
   */
  public as_quat(options: RotationQuatOptions = {}): [number, number, number, number] {
    let [w, x, y, z] = this.q;
    if (options.canonical) {
      const lead = w !== 0 ? w : x !== 0 ? x : y !== 0 ? y : z;
      if (lead < 0) {
        w = -w;
        x = -x;
        y = -y;
        z = -z;
      }
    }
    return options.scalar_first ? [w, x, y, z] : [x, y, z, w];
  }

  /** Returns the 3x3 orthogonal rotation matrix acting on column vectors. */
  public as_matrix(): [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ] {
    const [w, x, y, z] = this.q;
    return [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ];
  }

  /**
   * Returns the rotation vector `angle * unit_axis` with `angle in [0, pi]`.
   *
   * @param options - Optional `{ degrees: true }` flag.
   */
  public as_rotvec(options: RotationAngleOptions = {}): Vec3 {
    let [w, x, y, z] = this.q;
    if (w < 0) {
      w = -w;
      x = -x;
      y = -y;
      z = -z;
    }
    const vNorm = Math.hypot(x, y, z);
    const angle = 2 * Math.atan2(vNorm, w);
    let factor: number;
    if (angle < 1e-3) {
      const a2 = angle * angle;
      factor = 2 + a2 / 12 + (7 * a2 * a2) / 2880;
    } else {
      factor = angle / vNorm;
    }
    const scale = options.degrees ? RAD_TO_DEG : 1;
    return [x * factor * scale, y * factor * scale, z * factor * scale];
  }

  /**
   * Returns canonical Modified Rodrigues Parameters `p = tan(theta / 4) * axis`
   * with `||p|| <= 1`.
   */
  public as_mrp(): Vec3 {
    let [w, x, y, z] = this.q;
    if (w < 0) {
      w = -w;
      x = -x;
      y = -y;
      z = -z;
    }
    const denom = 1 + w;
    return [x / denom, y / denom, z / denom];
  }

  /**
   * Converts this rotation to Euler angles for any of the 12 extrinsic or 12
   * intrinsic 3-axis sequences (Bernardes & Viollet 2022 algorithm, matching SciPy 1.18.1).
   *
   * @param seq - 3-character Euler sequence (e.g. `'xyz'`, `'ZYX'`, `'zxz'`).
   * @param options - Optional `{ degrees: true }` flag.
   */
  public as_euler(seq: string, options: RotationAngleOptions = {}): Vec3 {
    const { axes, extrinsic } = validateEulerSeq(seq, 'Rotation.as_euler');
    if (axes.length !== 3) {
      throw new RangeError('Rotation.as_euler: seq must have length 3');
    }
    const ordered = extrinsic ? axes : axes.slice().reverse();
    const i = ordered[0]!;
    const j = ordered[1]!;
    let k = ordered[2]!;
    const symmetric = i === k;
    if (symmetric) {
      k = 3 - i - j;
    }
    const sign = ((i - j) * (j - k) * (k - i)) / 2;

    const [w, vx, vy, vz] = this.q;
    const v = [vx, vy, vz];
    let a: number;
    let b: number;
    let c: number;
    let d: number;
    if (!symmetric) {
      a = w - v[j]!;
      b = v[i]! + sign * v[k]!;
      c = v[j]! + w;
      d = sign * v[k]! - v[i]!;
    } else {
      a = w;
      b = v[i]!;
      c = v[j]!;
      d = sign * v[k]!;
    }

    let t2 = 2 * Math.atan2(Math.hypot(c, d), Math.hypot(a, b));
    if (!symmetric) t2 -= Math.PI / 2;

    const halfSum = Math.atan2(b, a);
    const halfDiff = Math.atan2(d, c);
    const eps = 1e-7;
    const isCase1 = symmetric ? Math.abs(t2) <= eps : Math.abs(t2 + Math.PI / 2) <= eps;
    const isCase2 = symmetric ? Math.abs(t2 - Math.PI) <= eps : Math.abs(t2 - Math.PI / 2) <= eps;

    let t1: number;
    let t3: number;
    if (isCase1) {
      t1 = extrinsic ? 2 * halfSum : 0;
      t3 = extrinsic ? 0 : 2 * halfSum;
    } else if (isCase2) {
      t1 = extrinsic ? -2 * halfDiff : 0;
      t3 = extrinsic ? 0 : 2 * halfDiff;
    } else {
      t1 = halfSum - halfDiff;
      t3 = halfSum + halfDiff;
    }

    if (!symmetric) {
      t3 *= sign;
    }
    let res: Vec3 = [wrapPi(t1), t2, wrapPi(t3)];
    if (!extrinsic) {
      res = [res[2], res[1], res[0]];
    }
    if (options.degrees) {
      return [res[0] * RAD_TO_DEG, res[1] * RAD_TO_DEG, res[2] * RAD_TO_DEG];
    }
    return res;
  }

  /**
   * Applies this rotation (or its inverse) to a 3-D vector or an `N x 3` array of vectors.
   *
   * @param vectors - Single `[x, y, z]` vector or array of 3-D vectors.
   * @param options - Optional `{ inverse: true }` flag.
   */
  public apply(vectors: readonly number[], options?: RotationApplyOptions): Vec3;
  public apply(vectors: readonly (readonly number[])[], options?: RotationApplyOptions): Vec3[];
  public apply(
    vectors: readonly number[] | readonly (readonly number[])[],
    options: RotationApplyOptions = {}
  ): Vec3 | Vec3[] {
    if (!Array.isArray(vectors)) {
      throw new TypeError('Rotation.apply: expected a 3-D vector or array of 3-D vectors');
    }
    const qUse: QuatWXYZ = options.inverse
      ? [this.q[0], -this.q[1], -this.q[2], -this.q[3]]
      : this.q;
    const [w, qx, qy, qz] = qUse;
    const rotateOne = (v: readonly number[]): Vec3 => {
      if (!Array.isArray(v) || v.length !== 3) {
        throw new TypeError('Rotation.apply: every vector must have length 3');
      }
      const vx = v[0]!;
      const vy = v[1]!;
      const vz = v[2]!;
      // Fast Rodrigues quaternion sandwich: v' = v + 2 w (q_v × v) + 2 (q_v × (q_v × v)).
      const tx = 2 * (qy * vz - qz * vy);
      const ty = 2 * (qz * vx - qx * vz);
      const tz = 2 * (qx * vy - qy * vx);
      return [
        vx + w * tx + (qy * tz - qz * ty),
        vy + w * ty + (qz * tx - qx * tz),
        vz + w * tz + (qx * ty - qy * tx),
      ];
    };
    if (isVec3Batch(vectors)) {
      return vectors.map(rotateOne);
    }
    return rotateOne(vectors);
  }

  /** Returns the inverse rotation `R^{-1} = R^T`. */
  public inv(): Rotation {
    return new Rotation([this.q[0], -this.q[1], -this.q[2], -this.q[3]]);
  }

  /**
   * Composes two rotations: `(this.compose(other)).apply(v) === this.apply(other.apply(v))`
   * (matches SciPy `r1 * r2`).
   */
  public compose(other: Rotation): Rotation {
    return new Rotation(normalizeQuat(quatMul(this.q, other.q), 'Rotation.compose'));
  }

  /** Alias for {@link compose} matching SciPy `r1 * r2`. */
  public mul(other: Rotation): Rotation {
    return this.compose(other);
  }

  /** Returns the rotation angle in radians in `[0, pi]`. */
  public magnitude(): number {
    const vNorm = Math.hypot(this.q[1], this.q[2], this.q[3]);
    return 2 * Math.atan2(vNorm, Math.abs(this.q[0]));
  }

  /** Spherical linear interpolation between `this` (`t = 0`) and `other` (`t = 1`). */
  public slerp(other: Rotation, t: number): Rotation {
    if (typeof t !== 'number' || !Number.isFinite(t)) {
      throw new RangeError('Rotation.slerp: t must be finite');
    }
    const a = this.q;
    let b: QuatWXYZ = [other.q[0], other.q[1], other.q[2], other.q[3]];
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) {
      d = -d;
      b = [-b[0], -b[1], -b[2], -b[3]];
    }
    if (d > 0.9995) {
      return new Rotation(
        normalizeQuat(
          [
            a[0] + t * (b[0] - a[0]),
            a[1] + t * (b[1] - a[1]),
            a[2] + t * (b[2] - a[2]),
            a[3] + t * (b[3] - a[3]),
          ],
          'Rotation.slerp'
        )
      );
    }
    const theta0 = Math.acos(Math.min(1, d));
    const theta = theta0 * t;
    const sin0 = Math.sin(theta0);
    const sinT = Math.sin(theta);
    const s0 = Math.cos(theta) - (d * sinT) / sin0;
    const s1 = sinT / sin0;
    return new Rotation(
      normalizeQuat(
        [
          s0 * a[0] + s1 * b[0],
          s0 * a[1] + s1 * b[1],
          s0 * a[2] + s1 * b[2],
          s0 * a[3] + s1 * b[3],
        ],
        'Rotation.slerp'
      )
    );
  }

  /** Returns `true` when the angular distance to `other` is `<= tol` radians. */
  public approxEquals(other: Rotation, tol = 1e-12): boolean {
    return this.inv().compose(other).magnitude() <= tol;
  }
}

/**
 * 3-D rigid body transformation (SE(3)) combining a proper {@link Rotation}
 * and a 3-D translation vector (`x' = R x + t`).
 */
export class RigidTransform {
  /** Rotational component. */
  public readonly rotation: Rotation;
  /** Translation vector `[tx, ty, tz]`. */
  public readonly translation: Vec3;

  constructor(rotation: Rotation, translation: readonly number[] = [0, 0, 0]) {
    if (!(rotation instanceof Rotation)) {
      throw new TypeError('RigidTransform: rotation must be a Rotation instance');
    }
    if (!Array.isArray(translation) || translation.length !== 3) {
      throw new TypeError('RigidTransform: translation must be a 3-element array');
    }
    if (!translation.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      throw new RangeError('RigidTransform: translation components must be finite');
    }
    this.rotation = rotation;
    this.translation = [translation[0]!, translation[1]!, translation[2]!];
  }

  /** Identity rigid transformation. */
  public static identity(): RigidTransform {
    return new RigidTransform(Rotation.identity(), [0, 0, 0]);
  }

  /**
   * Constructs a {@link RigidTransform} from a 4x4 row-major homogeneous matrix.
   *
   * @param matrix - 4x4 homogeneous matrix `[[R, t], [0, 0, 0, 1]]`.
   */
  public static from_matrix(matrix: readonly (readonly number[])[]): RigidTransform {
    if (
      !Array.isArray(matrix) ||
      matrix.length !== 4 ||
      matrix.some((r) => !Array.isArray(r) || r.length !== 4)
    ) {
      throw new TypeError('RigidTransform.from_matrix: expected a 4x4 matrix');
    }
    const last = matrix[3]!;
    if (last[0] !== 0 || last[1] !== 0 || last[2] !== 0 || last[3] !== 1) {
      throw new RangeError('RigidTransform.from_matrix: the last row must be [0, 0, 0, 1]');
    }
    const R = [
      [matrix[0]![0]!, matrix[0]![1]!, matrix[0]![2]!],
      [matrix[1]![0]!, matrix[1]![1]!, matrix[1]![2]!],
      [matrix[2]![0]!, matrix[2]![1]!, matrix[2]![2]!],
    ];
    const t: Vec3 = [matrix[0]![3]!, matrix[1]![3]!, matrix[2]![3]!];
    return new RigidTransform(Rotation.from_matrix(R), t);
  }

  /** Pure translation (SciPy `RigidTransform.from_translation`). */
  public static from_translation(translation: readonly number[]): RigidTransform {
    return new RigidTransform(Rotation.identity(), translation);
  }

  /** Pure rotation (SciPy `RigidTransform.from_rotation`). */
  public static from_rotation(rotation: Rotation): RigidTransform {
    return new RigidTransform(rotation);
  }

  /**
   * Rotation followed by a translation (SciPy `RigidTransform.from_components`).
   *
   * @param translation - Translation vector `[tx, ty, tz]`
   * @param rotation - Rotation applied first
   */
  public static from_components(
    translation: readonly number[],
    rotation: Rotation
  ): RigidTransform {
    return new RigidTransform(rotation, translation);
  }

  /**
   * Transform from exponential coordinates `[wx, wy, wz, vx, vy, vz]` (SciPy
   * `RigidTransform.from_exp_coords`): `w` is the rotation vector and the translation is
   * `(I + (1 - cos t) / t^2 [w] + (t - sin t) / t^3 [w]^2) v` with `t = |w|`.
   */
  public static from_exp_coords(coords: readonly number[]): RigidTransform {
    const c = finiteVector(coords, 6, 'RigidTransform.from_exp_coords');
    const w = c.slice(0, 3);
    return new RigidTransform(Rotation.from_rotvec(w), screwTranslation(w, c.slice(3)));
  }

  /**
   * Transform from a dual quaternion `[real, dual]` (SciPy `RigidTransform.from_dual_quat`).
   * Both halves are scalar-last unless `scalar_first` is set; the input is normalized.
   */
  public static from_dual_quat(
    dualQuat: readonly number[],
    options: RotationQuatOptions = {}
  ): RigidTransform {
    const q = finiteVector(dualQuat, 8, 'RigidTransform.from_dual_quat');
    const half = (k: number): number[] =>
      options.scalar_first === true ? q.slice(k, k + 4) : [q[k + 3]!, q[k]!, q[k + 1]!, q[k + 2]!];
    const { real, translation } = splitDualQuaternion(half(0), half(4));
    return new RigidTransform(Rotation.from_quat(real, { scalar_first: true }), translation);
  }

  /** Flattens transforms and lists of transforms into one list (SciPy `RigidTransform.concatenate`). */
  public static concatenate(
    transforms: RigidTransform | readonly (RigidTransform | readonly RigidTransform[])[]
  ): RigidTransform[] {
    const out = [transforms].flat(2) as RigidTransform[];
    if (!out.every((t) => t instanceof RigidTransform)) {
      throw new TypeError('RigidTransform.concatenate: expected RigidTransform objects');
    }
    return out;
  }

  /**
   * Mean of transforms (SciPy `RigidTransform.mean`): the chordal mean of the rotations and
   * the weighted mean of the translations.
   *
   * @param transforms - At least one transform
   * @param weights - Non-negative weights (default equal)
   */
  public static mean(
    transforms: readonly RigidTransform[],
    weights?: readonly number[]
  ): RigidTransform {
    const fn = 'RigidTransform.mean';
    if (!Array.isArray(transforms) || !transforms.every((t) => t instanceof RigidTransform)) {
      throw new TypeError(`${fn}: expected an array of RigidTransform objects`);
    }
    if (transforms.length === 0) throw new RangeError(`${fn}: expected at least one transform`);
    const w =
      weights === undefined
        ? transforms.map(() => 1)
        : finiteVector(weights, transforms.length, fn);
    const total = w.reduce((a, b) => a + b, 0);
    if (w.some((x) => x < 0) || !(total > 0)) {
      throw new RangeError(`${fn}: weights must be non-negative with a positive sum`);
    }
    const t = [0, 1, 2].map(
      (k) => transforms.reduce((s, x, i) => s + w[i]! * x.translation[k]!, 0) / total
    );
    return new RigidTransform(
      Rotation.mean(
        transforms.map((x) => x.rotation),
        w
      ),
      t
    );
  }

  /** Translation and rotation (SciPy `RigidTransform.as_components`). */
  public as_components(): [Vec3, Rotation] {
    return [[...this.translation], this.rotation];
  }

  /** Exponential coordinates; the inverse of {@link RigidTransform.from_exp_coords}. */
  public as_exp_coords(): number[] {
    const w = this.rotation.as_rotvec();
    return [...w, ...screwCoordinates(w, this.translation)];
  }

  /** Unit dual quaternion `[real, dual]`; the inverse of {@link RigidTransform.from_dual_quat}. */
  public as_dual_quat(options: RotationQuatOptions = {}): number[] {
    const real = this.rotation.as_quat({ canonical: options.canonical, scalar_first: true });
    const dual = dualPart(real, this.translation);
    const order = (q: readonly number[]): number[] =>
      options.scalar_first === true ? q.slice() : [q[1]!, q[2]!, q[3]!, q[0]!];
    return [...order(real), ...order(dual)];
  }

  /**
   * Composition with itself `n` times, for real `n` along the screw motion (SciPy
   * `tf ** n`): `exp(n log(tf))`.
   */
  public pow(n: number): RigidTransform {
    if (typeof n !== 'number') throw new TypeError('RigidTransform.pow: n must be a number');
    if (!Number.isFinite(n)) throw new RangeError('RigidTransform.pow: n must be finite');
    if (n === 0) return RigidTransform.identity();
    if (n === 1) return this;
    if (n === -1) return this.inv();
    return RigidTransform.from_exp_coords(this.as_exp_coords().map((x) => n * x));
  }

  /** Alias for {@link compose} matching SciPy `tf1 * tf2`. */
  public mul(other: RigidTransform): RigidTransform {
    return this.compose(other);
  }

  /** Returns the 4x4 row-major homogeneous transformation matrix. */
  public as_matrix(): number[][] {
    const R = this.rotation.as_matrix();
    const [tx, ty, tz] = this.translation;
    return [
      [R[0][0], R[0][1], R[0][2], tx],
      [R[1][0], R[1][1], R[1][2], ty],
      [R[2][0], R[2][1], R[2][2], tz],
      [0, 0, 0, 1],
    ];
  }

  /** Applies `x -> R x + t` (or its inverse `R^T (x - t)`) to a vector or point array. */
  public apply(vectors: readonly number[], options?: RotationApplyOptions): Vec3;
  public apply(vectors: readonly (readonly number[])[], options?: RotationApplyOptions): Vec3[];
  public apply(
    vectors: readonly number[] | readonly (readonly number[])[],
    options: RotationApplyOptions = {}
  ): Vec3 | Vec3[] {
    const [tx, ty, tz] = this.translation;
    if (options.inverse) {
      const invOne = (v: readonly number[]): Vec3 =>
        this.rotation.apply([v[0]! - tx, v[1]! - ty, v[2]! - tz], { inverse: true });
      return isVec3Batch(vectors) ? vectors.map(invOne) : invOne(vectors);
    }
    const fwdOne = (v: readonly number[]): Vec3 => {
      const r = this.rotation.apply(v);
      return [r[0] + tx, r[1] + ty, r[2] + tz];
    };
    return isVec3Batch(vectors) ? vectors.map(fwdOne) : fwdOne(vectors);
  }

  /** Inverse rigid transform `(R^T, -R^T t)`. */
  public inv(): RigidTransform {
    const invRot = this.rotation.inv();
    const rt = invRot.apply(this.translation);
    return new RigidTransform(invRot, [-rt[0], -rt[1], -rt[2]]);
  }

  /** Composes `this` after `other`: `(this ∘ other)(x) = this(other(x))`. */
  public compose(other: RigidTransform): RigidTransform {
    const rot = this.rotation.compose(other.rotation);
    const rt = this.rotation.apply(other.translation);
    return new RigidTransform(rot, [
      rt[0] + this.translation[0],
      rt[1] + this.translation[1],
      rt[2] + this.translation[2],
    ]);
  }

  /** Determinant of the linear part (always `1` for proper rigid transforms). */
  public determinant(): number {
    return 1;
  }
}
