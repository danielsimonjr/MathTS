/**
 * Unit vectors, and arrays stored as a dense, sparse or structured object (#1704): Wolfram
 * `UnitVector` and the option `TargetStructure`.
 *
 * @packageDocumentation
 */

import { ArrayRules, type ArrayRulesResult } from '../batched-page/array-symbolic.js';
import {
  flatToNested,
  readNdReal,
  type PageArrayInput,
  type PageNdRealBuffer,
} from '../batched-page/tensor-bridge.js';
import { requireNonNegInt } from '../special-matrices/matrix-input.js';

/** Values of the Wolfram option `TargetStructure`. */
export type TargetStructureName = 'Automatic' | 'Dense' | 'Sparse' | 'Structured';

/** An array stored as the parameters of its structure. */
export interface StructuredArray {
  /** Discriminant tag `'StructuredArray'`. */
  readonly kind: 'StructuredArray';
  /** The structure. */
  readonly structure: 'UnitVector' | 'Diagonal' | 'Toeplitz' | 'Hankel' | 'Symmetric';
  /** The dimensions. */
  readonly dims: readonly number[];
  /**
   * The numbers that define the array: the index of the 1 for a unit vector, the diagonal, the
   * first column then the rest of the first row (Toeplitz), the first column then the rest of the
   * last row (Hankel), or the lower triangle by rows (symmetric).
   */
  readonly parameters: readonly number[];
  /** The full nested array. */
  toArray: () => unknown;
}

function structured(
  structure: StructuredArray['structure'],
  dims: readonly number[],
  parameters: readonly number[],
  entry: (i: number, j: number) => number
): StructuredArray {
  return {
    kind: 'StructuredArray',
    structure,
    dims: [...dims],
    parameters,
    toArray: () =>
      dims.length === 1
        ? Array.from({ length: dims[0] }, (_, i) => entry(i, 0))
        : Array.from({ length: dims[0] }, (_, i) =>
            Array.from({ length: dims[1] }, (_, j) => entry(i, j))
          ),
  };
}

function detectStructure(fn: string, { shape, data }: PageNdRealBuffer): StructuredArray {
  if (shape.length === 1) {
    const at = data.indexOf(1);
    if (at >= 0 && data.every((x, i) => x === (i === at ? 1 : 0))) {
      return structured('UnitVector', shape, [at], (i) => (i === at ? 1 : 0));
    }
  }
  if (shape.length === 2) {
    const [m, n] = shape;
    const every = (test: (x: number, i: number, j: number) => boolean): boolean =>
      data.every((x, k) => test(x, Math.floor(k / n), k % n));
    const at = (i: number, j: number): number => data[i * n + j];
    if (every((x, i, j) => i === j || x === 0)) {
      const d = Array.from({ length: Math.min(m, n) }, (_, i) => at(i, i));
      return structured('Diagonal', shape, d, (i, j) => (i === j ? d[i] : 0));
    }
    const column = Array.from({ length: m }, (_, i) => at(i, 0));
    if (every((x, i, j) => i === 0 || j === 0 || x === at(i - 1, j - 1))) {
      const row = Array.from({ length: n - 1 }, (_, j) => at(0, j + 1));
      return structured('Toeplitz', shape, [...column, ...row], (i, j) =>
        i >= j ? column[i - j] : row[j - i - 1]
      );
    }
    if (every((x, i, j) => i === m - 1 || j === 0 || x === at(i + 1, j - 1))) {
      const last = Array.from({ length: n - 1 }, (_, j) => at(m - 1, j + 1));
      const all = [...column, ...last];
      return structured('Hankel', shape, all, (i, j) => all[i + j]);
    }
    if (m === n && every((x, i, j) => x === at(j, i))) {
      const lower: number[] = [];
      for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) lower.push(at(i, j));
      return structured('Symmetric', shape, lower, (i, j) => {
        const r = Math.max(i, j);
        return lower[(r * (r + 1)) / 2 + Math.min(i, j)];
      });
    }
  }
  throw new RangeError(
    `${fn}: the array is not a unit vector, diagonal, Toeplitz, Hankel or symmetric`
  );
}

/**
 * Store an array in the structure that the Wolfram option `TargetStructure` names.
 *
 * @param array - A real nested array, `DenseMatrix` or `Tensor`, for example the result of a matrix
 *   constructor.
 * @param structure - `'Dense'` or `'Automatic'` for a nested array, `'Sparse'` for the rules of the
 *   nonzero entries, `'Structured'` for the parameters of the structure.
 * @returns A nested array, an `ArrayRulesResult`, or a {@link StructuredArray}.
 * @throws RangeError for an unknown name, or for `'Structured'` when the array has none of the
 *   structures.
 * @example
 * TargetStructure([[2, 0], [0, 3]], 'Structured').parameters // [2, 3]
 */
export function TargetStructure(array: PageArrayInput, structure: 'Structured'): StructuredArray;
export function TargetStructure(array: PageArrayInput, structure: 'Sparse'): ArrayRulesResult;
export function TargetStructure(
  array: PageArrayInput,
  structure: TargetStructureName
): ArrayRulesResult | StructuredArray | unknown[];
export function TargetStructure(
  array: PageArrayInput,
  structure: TargetStructureName
): ArrayRulesResult | StructuredArray | unknown[] {
  const fn = 'TargetStructure';
  const buffer = readNdReal(fn, array);
  switch (structure) {
    case 'Automatic':
    case 'Dense':
      return flatToNested(buffer.shape, buffer.data) as unknown[];
    case 'Sparse':
      return ArrayRules(flatToNested(buffer.shape, buffer.data) as unknown[]);
    case 'Structured':
      return detectStructure(fn, buffer);
    default:
      throw new RangeError(`${fn}: unknown structure ${String(structure)}`);
  }
}

/** Options of {@link UnitVector}. */
export interface UnitVectorOptions {
  /** How to store the result. Default `'Automatic'`, which gives a list. */
  targetStructure?: TargetStructureName;
}

/**
 * A unit vector (Wolfram `UnitVector[k]` and `UnitVector[n, k]`). The index `k` starts at 0, so the
 * result is column `k` of the identity matrix.
 *
 * @param n - The number of components. `UnitVector(k)` has 2 components.
 * @param k - The index of the component that is 1.
 * @param options - `{ targetStructure }`.
 * @returns The vector, or its sparse or structured form.
 * @throws RangeError when `k` is not an integer from 0 to `n - 1`.
 * @example
 * UnitVector(1) // [0, 1]
 * UnitVector(4, 2) // [0, 0, 1, 0]
 */
export function UnitVector(k: number): number[];
export function UnitVector(n: number, k: number): number[];
export function UnitVector(
  n: number,
  k: number,
  options: UnitVectorOptions
): number[] | ArrayRulesResult | StructuredArray;
export function UnitVector(
  n: number,
  k?: number,
  options: UnitVectorOptions = {}
): number[] | ArrayRulesResult | StructuredArray {
  const fn = 'UnitVector';
  const [size, at] = k === undefined ? [2, n] : [n, k];
  requireNonNegInt(fn, 'n', size);
  if (requireNonNegInt(fn, 'k', at) >= size) {
    throw new RangeError(`${fn}: k must be less than ${size}, got ${at}`);
  }
  const { targetStructure = 'Automatic' } = options;
  const dense = Array.from({ length: size }, (_, i) => (i === at ? 1 : 0));
  return TargetStructure(dense, targetStructure) as number[] | ArrayRulesResult | StructuredArray;
}
