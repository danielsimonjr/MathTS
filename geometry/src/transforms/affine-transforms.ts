/**
 * Mathematica-compatible affine geometric transformations:
 * `AffineTransform`, `ScalingTransform`, and `TranslationTransform`.
 *
 * Each constructor returns an immutable {@link GeometricTransform} object
 * representing `x -> A x + b` in arbitrary dimension `d >= 1`, with exact
 * `apply` (single point or batch), `compose`, `inverse`, `determinant`, and
 * `homogeneousMatrix`.
 *
 * @packageDocumentation
 */

import { detSquareMatrix, invertSquareMatrix } from '../spatial/quickhull-nd.js';

/** Unified interface for affine geometric transformations `x -> matrix · x + vector`. */
export interface GeometricTransform {
  /** Transform kind tag (`'affine' | 'scaling' | 'translation'`). */
  readonly kind: 'affine' | 'scaling' | 'translation';
  /** Spatial dimension `d >= 1`. */
  readonly dimension: number;
  /** Linear `d x d` transformation matrix `A`. */
  readonly matrix: number[][];
  /** Translation `d`-vector `b`. */
  readonly vector: number[];
  /** Applies the transformation to a single point or an array of points. */
  apply(point: readonly number[]): number[];
  apply(points: readonly (readonly number[])[]): number[][];
  apply(input: readonly number[] | readonly (readonly number[])[]): number[] | number[][];
  /** Returns the `(d + 1) x (d + 1)` homogeneous matrix `[[A, b], [0, 1]]`. */
  homogeneousMatrix(): number[][];
  /** Returns the determinant `det(A)` of the linear part. */
  determinant(): number;
  /** Returns the inverse transform `x -> A^{-1}(x - b)`, throwing when singular. */
  inverse(): GeometricTransform;
  /** Composes `this` after `other`: `(this ∘ other)(x) = this(other(x))`. */
  compose(other: GeometricTransform): GeometricTransform;
}

function isPointList(
  input: readonly number[] | readonly (readonly number[])[]
): input is readonly (readonly number[])[] {
  return input.length > 0 && Array.isArray(input[0]);
}

function validateFiniteVector(v: unknown, fn: string, label: string): number[] {
  if (!Array.isArray(v) || v.length === 0) {
    throw new TypeError(`${fn}: ${label} must be a non-empty numeric vector`);
  }
  const out = new Array<number>(v.length);
  for (let i = 0; i < v.length; i++) {
    const val = v[i];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new RangeError(`${fn}: ${label} entries must be finite numbers`);
    }
    out[i] = val;
  }
  return out;
}

function validateSquareMatrix(m: unknown, fn: string): number[][] {
  if (!Array.isArray(m) || m.length === 0) {
    throw new TypeError(`${fn}: matrix must be a non-empty square 2-D array`);
  }
  const d = m.length;
  const out: number[][] = new Array<number[]>(d);
  for (let i = 0; i < d; i++) {
    const row = m[i];
    if (!Array.isArray(row) || row.length !== d) {
      throw new TypeError(`${fn}: matrix must be square (${d}x${d})`);
    }
    const copy = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      const val = row[j];
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        throw new RangeError(`${fn}: matrix entries must be finite numbers`);
      }
      copy[j] = val;
    }
    out[i] = copy;
  }
  return out;
}

function createTransformObject(
  kind: 'affine' | 'scaling' | 'translation',
  matrix: number[][],
  vector: number[]
): GeometricTransform {
  const d = matrix.length;
  const applyOne = (p: readonly number[]): number[] => {
    if (!Array.isArray(p) || p.length !== d) {
      throw new RangeError(`GeometricTransform.apply: expected point of dimension ${d}`);
    }
    const out = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      let s = vector[i]!;
      const row = matrix[i]!;
      for (let j = 0; j < d; j++) s += row[j]! * p[j]!;
      out[i] = s;
    }
    return out;
  };

  function apply(point: readonly number[]): number[];
  function apply(points: readonly (readonly number[])[]): number[][];
  function apply(input: readonly number[] | readonly (readonly number[])[]): number[] | number[][];
  function apply(input: readonly number[] | readonly (readonly number[])[]): number[] | number[][] {
    if (!Array.isArray(input)) {
      throw new TypeError('GeometricTransform.apply: expected a point or array of points');
    }
    if (isPointList(input)) {
      return input.map(applyOne);
    }
    return applyOne(input);
  }

  return {
    kind,
    dimension: d,
    matrix: matrix.map((r) => r.slice()),
    vector: vector.slice(),
    apply,
    homogeneousMatrix(): number[][] {
      const H: number[][] = new Array<number[]>(d + 1);
      for (let i = 0; i < d; i++) H[i] = [...matrix[i]!, vector[i]!];
      const last = new Array<number>(d + 1).fill(0);
      last[d] = 1;
      H[d] = last;
      return H;
    },
    determinant(): number {
      return detSquareMatrix(matrix);
    },
    inverse(): GeometricTransform {
      const invM = invertSquareMatrix(matrix);
      if (invM === null) {
        throw new RangeError('GeometricTransform.inverse: transform matrix is singular');
      }
      const invB = new Array<number>(d).fill(0);
      for (let i = 0; i < d; i++) {
        let s = 0;
        for (let j = 0; j < d; j++) s += invM[i]![j]! * vector[j]!;
        invB[i] = -s;
      }
      return createTransformObject(kind, invM, invB);
    },
    compose(other: GeometricTransform): GeometricTransform {
      if (other.dimension !== d) {
        throw new RangeError(
          `GeometricTransform.compose: dimension mismatch (${d} vs ${other.dimension})`
        );
      }
      // A1 (A2 x + b2) + b1 = (A1 A2) x + (A1 b2 + b1).
      const M: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
      const b = new Array<number>(d).fill(0);
      for (let i = 0; i < d; i++) {
        let bv = vector[i]!;
        for (let j = 0; j < d; j++) {
          let sum = 0;
          for (let k = 0; k < d; k++) sum += matrix[i]![k]! * other.matrix[k]![j]!;
          M[i]![j] = sum;
          bv += matrix[i]![j]! * other.vector[j]!;
        }
        b[i] = bv;
      }
      return createTransformObject('affine', M, b);
    },
  };
}

/**
 * Constructs an affine transformation `x -> matrix · x + vector` (Mathematica
 * `AffineTransform` parity).
 *
 * Accepts either `AffineTransform(matrix, vector?)` or the Mathematica tuple
 * form `AffineTransform([matrix, vector])`.
 *
 * @param matrixOrPair - Square `d x d` matrix, or `[matrix, vector]` pair.
 * @param vector - Optional translation vector of length `d` (default zero vector).
 * @returns An immutable {@link GeometricTransform}.
 */
export function AffineTransform(
  matrixOrPair:
    readonly (readonly number[])[] | readonly [readonly (readonly number[])[], readonly number[]],
  vector?: readonly number[]
): GeometricTransform {
  if (!Array.isArray(matrixOrPair) || matrixOrPair.length === 0) {
    throw new TypeError('AffineTransform: expected a square matrix or [matrix, vector] pair');
  }
  // Detect Mathematica tuple form [matrix, vector]: length 2, first element is 2-D array, second is 1-D vector.
  const isTuple =
    vector === undefined &&
    matrixOrPair.length === 2 &&
    Array.isArray(matrixOrPair[0]) &&
    Array.isArray(matrixOrPair[0][0]) &&
    Array.isArray(matrixOrPair[1]) &&
    !Array.isArray(matrixOrPair[1][0]);

  const rawMat = isTuple ? matrixOrPair[0] : matrixOrPair;
  const rawVec = isTuple ? matrixOrPair[1] : vector;

  const mat = validateSquareMatrix(rawMat, 'AffineTransform');
  const d = mat.length;
  const vec =
    rawVec === undefined
      ? new Array<number>(d).fill(0)
      : validateFiniteVector(rawVec, 'AffineTransform', 'vector');
  if (vec.length !== d) {
    throw new RangeError(
      `AffineTransform: translation vector length (${vec.length}) must match matrix dimension (${d})`
    );
  }
  return createTransformObject('affine', mat, vec);
}

/**
 * Constructs a scaling transformation `x_i -> s_i * (x_i - c_i) + c_i`
 * (Mathematica `ScalingTransform` parity).
 *
 * @param scales - Scale factor vector `[s_0, ..., s_{d-1}]`.
 * @param center - Optional fixed center point `[c_0, ..., c_{d-1}]` (default origin).
 * @returns An immutable {@link GeometricTransform}.
 */
export function ScalingTransform(
  scales: readonly number[],
  center?: readonly number[]
): GeometricTransform {
  const s = validateFiniteVector(scales, 'ScalingTransform', 'scales');
  const d = s.length;
  const c =
    center === undefined
      ? new Array<number>(d).fill(0)
      : validateFiniteVector(center, 'ScalingTransform', 'center');
  if (c.length !== d) {
    throw new RangeError(
      `ScalingTransform: center length (${c.length}) must match scales length (${d})`
    );
  }
  const mat: number[][] = Array.from({ length: d }, (_, i) => {
    const row = new Array<number>(d).fill(0);
    row[i] = s[i]!;
    return row;
  });
  const vec = new Array<number>(d);
  for (let i = 0; i < d; i++) vec[i] = c[i]! * (1 - s[i]!);
  return createTransformObject('scaling', mat, vec);
}

/**
 * Constructs a translation transformation `x -> x + vector` (Mathematica
 * `TranslationTransform` parity).
 *
 * @param vector - Displacement vector `[v_0, ..., v_{d-1}]`.
 * @returns An immutable {@link GeometricTransform}.
 */
export function TranslationTransform(vector: readonly number[]): GeometricTransform {
  const v = validateFiniteVector(vector, 'TranslationTransform', 'vector');
  const d = v.length;
  const mat: number[][] = Array.from({ length: d }, (_, i) => {
    const row = new Array<number>(d).fill(0);
    row[i] = 1;
    return row;
  });
  return createTransformObject('translation', mat, v);
}
