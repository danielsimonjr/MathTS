/**
 * Shared pieces of the mathjs-shaped statics of the matrix classes (#1860): the JSON entry
 * reader of `fromJSON` and the argument checks of `diagonal`.
 *
 * @packageDocumentation
 */

import { readJsonTypeTag, typeOf, type JsonTypeKey } from '@danielsimonjr/mathts-core/internal';

/** The optional type tag of matrix JSON, under either key that `readJsonTypeTag` reads. */
type OptionalTypeTag = { readonly [K in JsonTypeKey]?: string };

/** The JSON of a dense matrix: mathjs layout, `data` nested by `size` (1-D or 2-D). */
export interface DenseMatrixJSON extends OptionalTypeTag {
  readonly data: unknown;
  readonly size: readonly number[];
  readonly datatype?: string;
}

/** The JSON of a sparse matrix: mathjs CSC layout. */
export interface SparseMatrixJSON extends OptionalTypeTag {
  readonly values?: unknown;
  readonly index: unknown;
  readonly ptr: unknown;
  readonly size: readonly number[];
  readonly datatype?: string;
}

/**
 * Check the type tag of a JSON object: absent, or the expected class.
 * @throws TypeError when the object is tagged as another type
 */
export function checkJsonTag(json: unknown, expected: string): void {
  if (typeof json !== 'object' || json === null) {
    throw new TypeError(`${expected}.fromJSON expects an object, got ${typeOf(json)}`);
  }
  const tag = readJsonTypeTag(json);
  if (tag !== undefined && tag !== expected) {
    throw new TypeError(`${expected}.fromJSON cannot read the JSON of a ${tag}`);
  }
}

/**
 * One entry of matrix JSON as a number: a number, or the `replacer` form of a non-finite number
 * (`{ mathts: 'number', value: 'NaN' }`). Any other value (a Fraction, a BigNumber, a Complex)
 * does not fit Float64 storage.
 * @throws TypeError for a value that is not a number
 */
export function readJsonNumber(value: unknown, owner: string): number {
  if (typeof value === 'number') return value;
  if (readJsonTypeTag(value) === 'number') {
    const text = (value as { value?: unknown }).value;
    if (text === 'NaN') return NaN;
    const n = typeof text === 'string' ? Number(text) : NaN;
    if (!Number.isNaN(n)) return n;
  }
  throw new TypeError(
    `${owner}.fromJSON stores numbers; got ${typeOf(value)}. ` +
      'Use reviver of @danielsimonjr/mathts-functions for a matrix of other values'
  );
}

/**
 * Check and read a JSON `size`: two non-negative integers, or one when `allowVector` is set.
 * @throws TypeError for any other size
 */
export function readJsonSize(size: unknown, owner: string, allowVector: boolean): number[] {
  const rankOk = Array.isArray(size) && (size.length === 2 || (allowVector && size.length === 1));
  if (!rankOk || !size.every((n) => Number.isInteger(n) && (n as number) >= 0)) {
    throw new TypeError(
      `${owner}.fromJSON: size must be ${allowVector ? 'one or two' : 'two'} non-negative integers, got ${JSON.stringify(size)}`
    );
  }
  return size as number[];
}

/** The layout of a k-th diagonal in an m x n matrix: its first row and column and its length. */
export interface DiagonalLayout {
  readonly rows: number;
  readonly cols: number;
  readonly rowStart: number;
  readonly colStart: number;
  readonly length: number;
  /** The value of diagonal entry `i`. */
  readonly valueAt: (i: number) => number;
}

/**
 * Check the arguments of `diagonal(size, value, k)` (mathjs `DenseMatrix.diagonal`) and lay out
 * the diagonal. `value` is one number for every diagonal entry, or one number per entry.
 * @throws TypeError when the size is not two non-negative integers or `k` is not an integer
 * @throws RangeError when an array of values does not have the length of the diagonal
 */
export function diagonalLayout(
  owner: string,
  size: readonly number[],
  value: number | readonly number[],
  k: number
): DiagonalLayout {
  if (
    !Array.isArray(size) ||
    size.length !== 2 ||
    !size.every((n) => Number.isInteger(n) && n >= 0)
  ) {
    throw new TypeError(
      `${owner}.diagonal: size must be two non-negative integers, got ${JSON.stringify(size)}`
    );
  }
  if (!Number.isInteger(k)) {
    throw new TypeError('The parameter k must be an integer number');
  }
  const [rows, cols] = size;
  const rowStart = k < 0 ? -k : 0;
  const colStart = k > 0 ? k : 0;
  const length = Math.max(0, Math.min(rows - rowStart, cols - colStart));
  if (typeof value === 'number') {
    return { rows, cols, rowStart, colStart, length, valueAt: () => value };
  }
  if (value.length !== length) {
    throw new RangeError(
      `${owner}.diagonal: ${value.length} values for a diagonal of length ${length}`
    );
  }
  for (let i = 0; i < length; i++) {
    if (typeof value[i] !== 'number') {
      throw new TypeError(`${owner}.diagonal stores numbers; value ${i} is ${typeOf(value[i])}`);
    }
  }
  return { rows, cols, rowStart, colStart, length, valueAt: (i) => value[i] };
}
