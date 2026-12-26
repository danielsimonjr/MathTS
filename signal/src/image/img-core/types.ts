/**
 * Shared types, validation guards, N-D nested array flattening/unflattening,
 * integer dtype saturation helpers, and deterministic PRNG utilities for
 * MathTS image processing.
 *
 * @packageDocumentation
 */

import { boxMuller, mulberry32 } from '@danielsimonjr/mathts-core';

/** A 2-D numeric image (`rows x cols`). */
export type Image2D = number[][];

/** A 3-D numeric volume or multi-channel image (`dim0 x dim1 x dim2`). */
export type Image3D = number[][][];

/** Arbitrary-rank nested numeric array for N-D image processing. */
export type NDImage = number[] | NDImage[];

/**
 * Canonical SciPy `scipy.ndimage` boundary extension modes, plus MATLAB aliases:
 * - `'reflect'` (MATLAB `'symmetric'`): `d c b a | a b c d | d c b a`
 * - `'constant'`: `k k k k | a b c d | k k k k`
 * - `'nearest'` (MATLAB `'replicate'`): `a a a a | a b c d | d d d d`
 * - `'mirror'`: `d c b | a b c d | c b a`
 * - `'wrap'` (MATLAB `'circular'`): `a b c d | a b c d | a b c d`
 * - `'grid-constant'`, `'grid-mirror'`, `'grid-wrap'`: SciPy grid boundary modes
 */
export type BoundaryMode =
  | 'reflect'
  | 'constant'
  | 'nearest'
  | 'mirror'
  | 'wrap'
  | 'grid-constant'
  | 'grid-mirror'
  | 'grid-wrap'
  | 'symmetric'
  | 'replicate'
  | 'circular';

/** Canonical internal boundary mode after alias normalization. */
export type CanonicalBoundaryMode = 'reflect' | 'constant' | 'nearest' | 'mirror' | 'wrap';

/** Supported image numeric storage dtypes for saturating arithmetic and tone operations. */
export type ImageDtype =
  'float64' | 'float32' | 'uint8' | 'uint16' | 'uint32' | 'int8' | 'int16' | 'int32';

/** Flat row-major representation of an N-D numeric array. */
export interface FlatND {
  /** Row-major flat buffer of numeric values. */
  readonly data: Float64Array;
  /** Dimension sizes along each axis. */
  readonly shape: number[];
  /** Row-major element strides for each axis. */
  readonly strides: number[];
}

/** Complex 2-D or N-D spectrum / OTF representation with separate real and imaginary arrays. */
export interface ComplexImage2D {
  /** Real part (`rows x cols`). */
  real: Image2D;
  /** Imaginary part (`rows x cols`). */
  imag: Image2D;
}

/** Complex N-D representation with separate real and imaginary nested arrays. */
export interface ComplexNDImage {
  /** Real part nested array. */
  real: NDImage;
  /** Imaginary part nested array. */
  imag: NDImage;
}

/** Computes row-major strides for a given N-D shape. */
export function computeImgStrides(shape: readonly number[]): number[] {
  const ndim = shape.length;
  const strides = new Array<number>(ndim);
  let stride = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    strides[d] = stride;
    stride *= shape[d] ?? 0;
  }
  return strides;
}

/** Infers and validates the rectangular shape of a nested numeric array. */
export function inferNDShape(fn: string, input: unknown): number[] {
  if (!Array.isArray(input)) {
    throw new TypeError(`${fn}: expected a numeric array`);
  }
  const shape: number[] = [];
  let cur: unknown = input;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    if (cur.length === 0) break;
    cur = cur[0];
  }
  if (shape.length === 0) {
    throw new TypeError(`${fn}: expected a numeric array`);
  }
  // Validate rectangularity and element types recursively
  validateRecursive(fn, input, shape, 0);
  return shape;
}

function validateRecursive(
  fn: string,
  node: unknown,
  shape: readonly number[],
  depth: number
): void {
  if (depth === shape.length) {
    if (typeof node !== 'number') {
      throw new TypeError(`${fn}: expected numeric elements in array`);
    }
    return;
  }
  if (!Array.isArray(node)) {
    throw new TypeError(`${fn}: ragged array or non-numeric element at depth ${depth}`);
  }
  const expected = shape[depth]!;
  if (node.length !== expected) {
    throw new TypeError(
      `${fn}: ragged array at depth ${depth} (expected length ${expected}, got ${node.length})`
    );
  }
  for (let i = 0; i < expected; i++) {
    validateRecursive(fn, node[i], shape, depth + 1);
  }
}

/** Flattens a validated rectangular nested numeric array into row-major `FlatND`. */
export function flattenND(fn: string, input: unknown): FlatND {
  const shape = inferNDShape(fn, input);
  let total = 1;
  for (const s of shape) total *= s;
  const data = new Float64Array(total);
  let offset = 0;
  const fill = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      data[offset++] = node as number;
      return;
    }
    const arr = node as readonly unknown[];
    for (let i = 0; i < arr.length; i++) {
      fill(arr[i], depth + 1);
    }
  };
  if (total > 0) {
    fill(input, 0);
  }
  return { data, shape, strides: computeImgStrides(shape) };
}

/** Reconstructs a nested numeric array of the given `shape` from a flat row-major buffer. */
export function unflattenND(
  data: Float64Array | readonly number[],
  shape: readonly number[]
): NDImage {
  if (shape.length === 0) return [];
  if (shape.length === 1) {
    const n = shape[0]!;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = data[i] ?? 0;
    return out;
  }
  let offset = 0;
  const build = (depth: number): NDImage => {
    const dim = shape[depth]!;
    if (depth === shape.length - 1) {
      const leaf = new Array<number>(dim);
      for (let i = 0; i < dim; i++) {
        leaf[i] = data[offset++] ?? 0;
      }
      return leaf;
    }
    const sub = new Array<NDImage>(dim);
    for (let i = 0; i < dim; i++) {
      sub[i] = build(depth + 1);
    }
    return sub;
  };
  return build(0);
}

/** Validates a 2-D rectangular numeric image and returns its rows, cols, and copied values. */
export function assert2DImage(
  fn: string,
  input: unknown,
  allowEmpty: boolean = false
): { rows: number; cols: number; data: Float64Array } {
  if (!Array.isArray(input)) {
    throw new TypeError(`${fn}: expected a 2-D numeric array`);
  }
  const rows = input.length;
  if (rows === 0) {
    if (!allowEmpty) {
      throw new RangeError(`${fn}: image must not be empty`);
    }
    return { rows: 0, cols: 0, data: new Float64Array(0) };
  }
  const firstRow = input[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${fn}: expected a 2-D numeric array`);
  }
  const cols = firstRow.length;
  if (cols === 0 && !allowEmpty) {
    throw new RangeError(`${fn}: image must not have empty rows`);
  }
  const data = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const row = input[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new TypeError(`${fn}: expected a rectangular 2-D numeric array`);
    }
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      const v = row[c];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: image elements must be numbers`);
      }
      data[base + c] = v;
    }
  }
  return { rows, cols, data };
}

/** Converts a flat row-major buffer back to a 2-D `Image2D` (`rows x cols`). */
export function flatTo2D(
  data: Float64Array | readonly number[],
  rows: number,
  cols: number
): Image2D {
  const out: Image2D = new Array<number[]>(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array<number>(cols);
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      row[c] = data[base + c]!;
    }
    out[r] = row;
  }
  return out;
}

/** Validates a 3-D rectangular numeric volume (`depth x rows x cols`). */
export function assert3DImage(
  fn: string,
  input: unknown,
  allowEmpty: boolean = false
): { depth: number; rows: number; cols: number; data: Float64Array } {
  const flat = flattenND(fn, input);
  if (flat.shape.length !== 3) {
    throw new TypeError(`${fn}: expected a 3-D numeric array (got ${flat.shape.length}-D)`);
  }
  const [depth, rows, cols] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
  if (!allowEmpty && (depth === 0 || rows === 0 || cols === 0)) {
    throw new RangeError(`${fn}: 3-D image must not be empty`);
  }
  return { depth, rows, cols, data: flat.data };
}

/** Converts a flat row-major buffer back to a 3-D `Image3D` (`depth x rows x cols`). */
export function flatTo3D(
  data: Float64Array | readonly number[],
  depth: number,
  rows: number,
  cols: number
): Image3D {
  const out: Image3D = new Array<Image2D>(depth);
  let idx = 0;
  for (let d = 0; d < depth; d++) {
    const slice = new Array<number[]>(rows);
    for (let r = 0; r < rows; r++) {
      const row = new Array<number>(cols);
      for (let c = 0; c < cols; c++) {
        row[c] = data[idx++]!;
      }
      slice[r] = row;
    }
    out[d] = slice;
  }
  return out;
}

/** Checks whether an array is 2-D grayscale or 3-D multi-channel (`H x W x C`). */
export function is3DColorImage(input: unknown): input is Image3D {
  return (
    Array.isArray(input) &&
    input.length > 0 &&
    Array.isArray(input[0]) &&
    input[0].length > 0 &&
    Array.isArray(input[0][0])
  );
}

/** Extracts channel `ch` from an `H x W x C` 3-D color image as a 2-D `Image2D`. */
export function extractChannel(img: Image3D, ch: number): Image2D {
  const h = img.length;
  const w = h > 0 ? img[0]!.length : 0;
  const out: Image2D = new Array<number[]>(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    const srcRow = img[r]!;
    for (let c = 0; c < w; c++) {
      row[c] = srcRow[c]![ch]!;
    }
    out[r] = row;
  }
  return out;
}

/** Stacks `C` 2-D channel images of identical shape `H x W` into an `H x W x C` 3-D image. */
export function stackChannels(channels: readonly Image2D[]): Image3D {
  const numCh = channels.length;
  const h = numCh > 0 ? channels[0]!.length : 0;
  const w = h > 0 ? channels[0]![0]!.length : 0;
  const out: Image3D = new Array<Image2D>(h);
  for (let r = 0; r < h; r++) {
    const row: number[][] = new Array<number[]>(w);
    for (let c = 0; c < w; c++) {
      const px = new Array<number>(numCh);
      for (let ch = 0; ch < numCh; ch++) {
        px[ch] = channels[ch]![r]![c]!;
      }
      row[c] = px;
    }
    out[r] = row;
  }
  return out;
}

/** Validates that a value is a finite number. */
export function assertImageFiniteNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite`);
  }
  return value;
}

/** Validates that a value is a finite positive number (`> 0`). */
export function assertImgPositiveNumber(fn: string, name: string, value: unknown): number {
  const v = assertImageFiniteNumber(fn, name, value);
  if (v <= 0) {
    throw new RangeError(`${fn}: ${name} must be positive`);
  }
  return v;
}

/** Validates that a value is a positive integer (`>= 1`). */
export function assertImagePositiveInt(fn: string, name: string, value: unknown): number {
  const v = assertImageFiniteNumber(fn, name, value);
  if (!Number.isInteger(v) || v < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  return v;
}

/** Normalizes a scalar or per-axis numeric parameter into an array of length `ndim`. */
export function normalizeAxisParam(
  fn: string,
  name: string,
  param: number | readonly number[],
  ndim: number
): number[] {
  if (typeof param === 'number') {
    return new Array<number>(ndim).fill(param);
  }
  if (!Array.isArray(param) || param.length !== ndim) {
    throw new RangeError(`${fn}: ${name} must be a scalar or length-${ndim} array`);
  }
  const out = new Array<number>(ndim);
  for (let i = 0; i < ndim; i++) {
    const v = param[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${name}[${i}] must be a number`);
    }
    out[i] = v;
  }
  return out;
}

/** Returns the `[min, max]` saturation range for an `ImageDtype`, or `null` for floating point. */
export function dtypeRange(dtype: ImageDtype): readonly [number, number] | null {
  switch (dtype) {
    case 'uint8':
      return [0, 255];
    case 'uint16':
      return [0, 65535];
    case 'uint32':
      return [0, 4294967295];
    case 'int8':
      return [-128, 127];
    case 'int16':
      return [-32768, 32767];
    case 'int32':
      return [-2147483648, 2147483647];
    case 'float32':
    case 'float64':
      return null;
  }
}

/** Applies MATLAB-style saturating rounding to a single scalar for the given `dtype`. */
export function saturateValue(value: number, dtype: ImageDtype): number {
  if (dtype === 'float64') return value;
  if (dtype === 'float32') return Math.fround(value);
  const range = dtypeRange(dtype)!;
  if (Number.isNaN(value)) return 0;
  if (value <= range[0]) return range[0];
  if (value >= range[1]) return range[1];
  // MATLAB integer rounding: round half away from zero
  return value >= 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
}

/** Returns the natural full-scale maximum value for a dtype (`1` for floats, `255` for uint8, etc.). */
export function dtypeMax(dtype: ImageDtype): number {
  const r = dtypeRange(dtype);
  return r ? r[1] : 1;
}

/** Checks whether a value is a supported `ImageDtype`. */
export function assertDtype(fn: string, dtype: unknown): ImageDtype {
  if (
    dtype === 'float64' ||
    dtype === 'float32' ||
    dtype === 'uint8' ||
    dtype === 'uint16' ||
    dtype === 'uint32' ||
    dtype === 'int8' ||
    dtype === 'int16' ||
    dtype === 'int32'
  ) {
    return dtype;
  }
  throw new TypeError(`${fn}: unsupported dtype "${String(dtype)}"`);
}

/**
 * Returns a deterministic Mulberry32 PRNG (from `@danielsimonjr/mathts-core`) when a
 * numeric seed is provided, or `Math.random` otherwise.
 */
export function createImageRng(seed?: number): () => number {
  return seed === undefined ? Math.random : mulberry32(seed);
}

/** Draws a standard normal sample `N(0, 1)` via `@danielsimonjr/mathts-core`'s Box–Muller transform. */
export function drawGaussian(rng: () => number): number {
  return boxMuller(rng(), rng())[0];
}

/** Clamps `x` into `[lo, hi]`, propagating `NaN`. */
export function clampScalar(x: number, lo: number, hi: number): number {
  if (Number.isNaN(x)) return NaN;
  return x < lo ? lo : x > hi ? hi : x;
}
