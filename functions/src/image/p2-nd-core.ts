/**
 * Shared N-D array indexing, SciPy boundary modes, Gaussian derivative kernels,
 * and `ImageObject` helpers for `#1672` (`functions/src/image/p2-*.ts`).
 *
 * Pure leaf module with zero dependencies on `typed/`, `factories/`, or barrels.
 *
 * @packageDocumentation
 */

/** Boundary extension mode matching `scipy.ndimage` filter conventions. */
export type BoundaryMode =
  | 'reflect'
  | 'constant'
  | 'nearest'
  | 'mirror'
  | 'wrap'
  | 'grid-mirror'
  | 'grid-constant'
  | 'grid-wrap';

/** Nested numeric array input up to 3-D (or arbitrary N-D recursively). */
export type NestedNumericArray =
  | readonly number[]
  | Float64Array
  | readonly (readonly number[])[]
  | readonly (readonly (readonly number[])[])[]
  | readonly NestedNumericArray[];

/** Supported color-space tags for {@link ImageObject}. */
export type ImageColorSpace = 'Grayscale' | 'RGB' | 'RGBA' | 'HLS' | 'HSV';

/** Structured 2-D image object returned by `Image(...)` and accepted by all image ops. */
export interface ImageObject {
  /** Discriminator tag. */
  readonly kind: 'Image';
  /** Pixel matrix: `[height][width]` for grayscale, or `[height][width][channels]` for color. */
  readonly data: number[][] | number[][][];
  /** Image width (number of columns). */
  readonly width: number;
  /** Image height (number of rows). */
  readonly height: number;
  /** Number of channels (`1` for grayscale, `3` for RGB, `4` for RGBA). */
  readonly channels: number;
  /** Color space tag. */
  readonly colorSpace: ImageColorSpace;
}

/** 2-D numeric image input accepted by image filters and transforms. */
export type Image2DInput =
  ImageObject | readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[];

/** Flat row-major N-D numeric buffer with explicit shape and strides. */
export interface NdBuffer {
  /** Flat row-major data values. */
  readonly data: Float64Array;
  /** Axis lengths. */
  readonly shape: number[];
  /** Row-major strides in element units. */
  readonly strides: number[];
}

/** Type guard for {@link ImageObject}. */
export function isImageObject(x: unknown): x is ImageObject {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    x.kind === 'Image' &&
    'data' in x &&
    Array.isArray(x.data)
  );
}

function isMatrixLike(x: unknown): x is { toArray: () => unknown } {
  return typeof x === 'object' && x !== null && 'toArray' in x && typeof x.toArray === 'function';
}

/** Compute row-major strides for `shape`. */
function computeStrides(shape: readonly number[]): number[] {
  const ndim = shape.length;
  const strides = new Array<number>(ndim);
  let stride = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    strides[d] = stride;
    stride *= shape[d];
  }
  return strides;
}

/**
 * Validate and resolve an out-of-bounds index `idx` along an axis of length `len`
 * according to SciPy `ndimage` boundary `mode`. Returns `-1` when `mode` is
 * `'constant'` / `'grid-constant'` and `idx` is outside `[0, len - 1]`.
 */
export function padIndex(idx: number, len: number, mode: BoundaryMode): number {
  if (idx >= 0 && idx < len) return idx;
  if (len <= 0) return -1;
  switch (mode) {
    case 'constant':
    case 'grid-constant':
      return -1;
    case 'nearest':
      return idx < 0 ? 0 : len - 1;
    case 'wrap':
    case 'grid-wrap': {
      const m = idx % len;
      return m < 0 ? m + len : m;
    }
    case 'reflect':
    case 'grid-mirror': {
      if (len === 1) return 0;
      const period = 2 * len;
      let m = idx % period;
      if (m < 0) m += period;
      return m < len ? m : period - 1 - m;
    }
    case 'mirror': {
      if (len === 1) return 0;
      const period = 2 * (len - 1);
      let m = idx % period;
      if (m < 0) m += period;
      return m < len ? m : period - m;
    }
    default:
      throw new RangeError(`padIndex: unsupported boundary mode "${String(mode)}"`);
  }
}

/** Validate a {@link BoundaryMode} argument. */
export function assertBoundaryMode(name: string, mode: BoundaryMode | undefined): BoundaryMode {
  const m = mode ?? 'reflect';
  if (
    m !== 'reflect' &&
    m !== 'constant' &&
    m !== 'nearest' &&
    m !== 'mirror' &&
    m !== 'wrap' &&
    m !== 'grid-mirror' &&
    m !== 'grid-constant' &&
    m !== 'grid-wrap'
  ) {
    throw new RangeError(`${name}: unsupported boundary mode "${String(m)}"`);
  }
  return m;
}

/** Normalize a possibly-negative axis index against `ndim`. */
export function normalizeNdAxis(name: string, axis: number, ndim: number): number {
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError(`${name}: axis must be an integer`);
  }
  const resolved = axis < 0 ? axis + ndim : axis;
  if (resolved < 0 || resolved >= ndim) {
    throw new RangeError(`${name}: axis ${axis} is out of bounds for array of dimension ${ndim}`);
  }
  return resolved;
}

function inferShapeAndFlatten(name: string, raw: unknown): { shape: number[]; values: number[] } {
  if (raw instanceof Float64Array) {
    return { shape: [raw.length], values: Array.from(raw) };
  }
  if (!Array.isArray(raw)) {
    throw new TypeError(`${name}: expected a numeric array or Image`);
  }
  if (raw.length === 0) {
    return { shape: [0], values: [] };
  }
  const shape: number[] = [];
  let probe: unknown = raw;
  while (Array.isArray(probe)) {
    shape.push(probe.length);
    if (probe.length === 0) break;
    probe = probe[0];
  }
  const values: number[] = [];
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${name}: all array elements must be numbers`);
      }
      values.push(node);
      return;
    }
    if (!Array.isArray(node)) {
      throw new RangeError(`${name}: ragged nested array`);
    }
    if (node.length !== shape[depth]) {
      throw new RangeError(`${name}: inconsistent array length at depth ${depth}`);
    }
    for (let i = 0; i < node.length; i++) {
      walk(node[i], depth + 1);
    }
  };
  walk(raw, 0);
  return { shape, values };
}

/** Convert an N-D nested array, Float64Array, Matrix, or `ImageObject` into an {@link NdBuffer}. */
export function toNdBuffer(name: string, input: unknown): NdBuffer {
  let raw = input;
  if (isImageObject(raw)) {
    raw = raw.data;
  } else if (isMatrixLike(raw)) {
    raw = raw.toArray();
  }
  const { shape, values } = inferShapeAndFlatten(name, raw);
  return {
    data: Float64Array.from(values),
    shape,
    strides: computeStrides(shape),
  };
}

/** Reconstruct a nested JS array matching `shape` from flat row-major `data`. */
export function fromNdBuffer(
  data: Float64Array | readonly number[],
  shape: readonly number[]
): NestedNumericArray {
  if (shape.length === 0) return [];
  if (shape.length === 1) {
    const len = shape[0];
    const out = new Array<number>(len);
    for (let i = 0; i < len; i++) out[i] = data[i];
    return out;
  }
  const build = (depth: number, offset: number): NestedNumericArray => {
    const dim = shape[depth];
    if (depth === shape.length - 1) {
      const row = new Array<number>(dim);
      for (let i = 0; i < dim; i++) row[i] = data[offset + i];
      return row;
    }
    let childSize = 1;
    for (let d = depth + 1; d < shape.length; d++) childSize *= shape[d];
    const out: NestedNumericArray[] = new Array(dim);
    for (let i = 0; i < dim; i++) {
      out[i] = build(depth + 1, offset + i * childSize);
    }
    return out;
  };
  return build(0, 0);
}

/** Convert flat multi-index offset to coordinate tuple. */
export function offsetToCoords(offset: number, shape: readonly number[]): number[] {
  const ndim = shape.length;
  const coords = new Array<number>(ndim);
  let rem = offset;
  for (let d = ndim - 1; d >= 0; d--) {
    const dim = shape[d];
    coords[d] = rem % dim;
    rem = Math.floor(rem / dim);
  }
  return coords;
}

/**
 * Exact 1-D Gaussian derivative kernel matching `scipy.ndimage._gaussian_kernel1d`.
 *
 * Returns weights indexed from `-radius` to `+radius` (reversed relative to `correlate1d`
 * when `order` is odd, i.e., directly usable with `correlate1d`!).
 */
export function gaussianKernel1d(sigma: number, order: number, radius: number): Float64Array {
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || !(sigma > 0)) {
    throw new RangeError('gaussianKernel1d: sigma must be a finite positive number');
  }
  if (!Number.isInteger(order) || order < 0) {
    throw new RangeError('gaussianKernel1d: order must be a non-negative integer');
  }
  const r = Math.max(0, Math.floor(radius));
  const len = 2 * r + 1;
  const sigma2 = sigma * sigma;
  const phi = new Float64Array(len);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const x = i - r;
    const v = Math.exp((-0.5 * x * x) / sigma2);
    phi[i] = v;
    sum += v;
  }
  for (let i = 0; i < len; i++) phi[i] /= sum;
  if (order === 0) return phi;

  // Polynomial recurrence q_m(x) = q'_{m-1}(x) - (x / sigma^2) * q_{m-1}(x),
  // matching scipy.ndimage._gaussian_kernel1d (then reversed for correlate1d).
  let poly = [1];
  for (let k = 1; k <= order; k++) {
    const next = new Array<number>(k + 1).fill(0);
    // -x / sigma^2 * poly
    for (let j = 0; j < poly.length; j++) {
      next[j + 1] -= poly[j] / sigma2;
    }
    // + d/dx(poly)
    for (let j = 1; j < poly.length; j++) {
      next[j - 1] += j * poly[j];
    }
    poly = next;
  }

  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const x = i - r;
    let q = 0;
    let xp = 1;
    for (let j = 0; j < poly.length; j++) {
      q += poly[j] * xp;
      xp *= x;
    }
    // SciPy stores weights[::-1] so correlate1d computes the true derivative sign.
    out[len - 1 - i] = q * phi[i];
  }
  return out;
}

/** Extract a validated 2-D grayscale plane (`height × width`) from an image or matrix. */
export function extractGray2D(name: string, input: Image2DInput): number[][] {
  const raw = isImageObject(input) ? input.data : isMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${name}: expected a 2-D image array or ImageObject`);
  }
  if (raw.length === 0) {
    throw new RangeError(`${name}: expected a non-empty 2-D image`);
  }
  const h = raw.length;
  const firstRow = raw[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${name}: image rows must be arrays`);
  }
  if (firstRow.length === 0) {
    throw new RangeError(`${name}: image rows must be non-empty arrays`);
  }
  const w = firstRow.length;
  const firstPx = firstRow[0];
  const isColor = Array.isArray(firstPx);
  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = raw[r];
    if (!Array.isArray(row) || row.length !== w) {
      throw new RangeError(`${name}: image rows must all have equal width (${w})`);
    }
    const gRow = new Array<number>(w);
    for (let c = 0; c < w; c++) {
      const px = row[c];
      if (isColor) {
        if (!Array.isArray(px) || px.length === 0) {
          throw new TypeError(`${name}: color pixel must be a numeric channel array`);
        }
        const ch = px.length;
        if (ch >= 3) {
          const rVal = px[0];
          const gVal = px[1];
          const bVal = px[2];
          if (typeof rVal !== 'number' || typeof gVal !== 'number' || typeof bVal !== 'number') {
            throw new TypeError(`${name}: channel values must be numbers`);
          }
          gRow[c] = 0.2989 * rVal + 0.587 * gVal + 0.114 * bVal;
        } else {
          let s = 0;
          for (let k = 0; k < ch; k++) {
            if (typeof px[k] !== 'number')
              throw new TypeError(`${name}: channel values must be numbers`);
            s += px[k];
          }
          gRow[c] = s / ch;
        }
      } else {
        if (typeof px !== 'number') {
          throw new TypeError(`${name}: pixel values must be numbers`);
        }
        gRow[c] = px;
      }
    }
    out[r] = gRow;
  }
  return out;
}

/** Extract validated per-channel 2-D planes `[channels][height][width]` and original shape metadata. */
export interface ExtractedPlanes {
  readonly planes: number[][][];
  readonly height: number;
  readonly width: number;
  readonly channels: number;
  readonly wasImage: boolean;
  readonly colorSpace: ImageColorSpace;
}

/** Extract channel planes from a 2-D grayscale or 3-D color image (`[H][W]` or `[H][W][C]`). */
export function extractPlanes(name: string, input: Image2DInput): ExtractedPlanes {
  const wasImage = isImageObject(input);
  const raw = wasImage ? input.data : isMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${name}: expected a 2-D/3-D image array or ImageObject`);
  }
  if (raw.length === 0) {
    throw new RangeError(`${name}: expected a non-empty 2-D or 3-D image`);
  }
  const height = raw.length;
  const firstRow = raw[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${name}: image rows must be arrays`);
  }
  if (firstRow.length === 0) {
    throw new RangeError(`${name}: image rows must be non-empty arrays`);
  }
  const width = firstRow.length;
  const firstPx = firstRow[0];
  if (Array.isArray(firstPx)) {
    const channels = firstPx.length;
    if (channels === 0) throw new RangeError(`${name}: pixel channel array must not be empty`);
    const planes: number[][][] = Array.from({ length: channels }, () =>
      Array.from({ length: height }, () => new Array<number>(width))
    );
    for (let r = 0; r < height; r++) {
      const row = raw[r];
      if (!Array.isArray(row) || row.length !== width) {
        throw new RangeError(`${name}: inconsistent image row width`);
      }
      for (let c = 0; c < width; c++) {
        const px = row[c];
        if (!Array.isArray(px) || px.length !== channels) {
          throw new RangeError(`${name}: inconsistent pixel channel count`);
        }
        for (let ch = 0; ch < channels; ch++) {
          const v = px[ch];
          if (typeof v !== 'number') throw new TypeError(`${name}: pixel values must be numbers`);
          planes[ch][r][c] = v;
        }
      }
    }
    const cs: ImageColorSpace = wasImage
      ? input.colorSpace
      : channels === 4
        ? 'RGBA'
        : channels === 3
          ? 'RGB'
          : 'Grayscale';
    return { planes, height, width, channels, wasImage, colorSpace: cs };
  }
  const plane: number[][] = new Array(height);
  for (let r = 0; r < height; r++) {
    const row = raw[r];
    if (!Array.isArray(row) || row.length !== width) {
      throw new RangeError(`${name}: inconsistent image row width`);
    }
    const copy = new Array<number>(width);
    for (let c = 0; c < width; c++) {
      const v = row[c];
      if (typeof v !== 'number') throw new TypeError(`${name}: pixel values must be numbers`);
      copy[c] = v;
    }
    plane[r] = copy;
  }
  return {
    planes: [plane],
    height,
    width,
    channels: 1,
    wasImage,
    colorSpace: wasImage ? input.colorSpace : 'Grayscale',
  };
}

/** Type guard for a non-empty 1-D array of numbers. */
export function isNumeric1D(x: unknown): x is readonly number[] {
  return Array.isArray(x) && x.length > 0 && typeof x[0] === 'number';
}

/** Convert a 2-D {@link NdBuffer} back into a freshly allocated `number[][]`. */
export function bufferTo2D(buf: NdBuffer): number[][] {
  const h = buf.shape[0] ?? 0;
  const w = buf.shape[1] ?? 0;
  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    const base = r * w;
    for (let c = 0; c < w; c++) row[c] = buf.data[base + c];
    out[r] = row;
  }
  return out;
}

/** Reassemble channel planes `[C][H][W]` back into `[H][W]` or `[H][W][C]` (or `ImageObject`). */
export function assemblePlanes(
  planes: readonly (readonly (readonly number[])[])[],
  wasImage: true,
  colorSpace?: ImageColorSpace
): ImageObject;
export function assemblePlanes(
  planes: readonly (readonly (readonly number[])[])[],
  wasImage: boolean,
  colorSpace?: ImageColorSpace
): number[][] | number[][][] | ImageObject;
export function assemblePlanes(
  planes: readonly (readonly (readonly number[])[])[],
  wasImage: boolean,
  colorSpace: ImageColorSpace = 'Grayscale'
): number[][] | number[][][] | ImageObject {
  const channels = planes.length;
  const height = planes[0].length;
  const width = planes[0][0].length;
  let data: number[][] | number[][][];
  if (channels === 1 && colorSpace === 'Grayscale') {
    data = planes[0].map((row) => row.slice());
  } else {
    const color: number[][][] = new Array(height);
    for (let r = 0; r < height; r++) {
      const row: number[][] = new Array(width);
      for (let c = 0; c < width; c++) {
        const px = new Array<number>(channels);
        for (let ch = 0; ch < channels; ch++) px[ch] = planes[ch][r][c];
        row[c] = px;
      }
      color[r] = row;
    }
    data = color;
  }
  if (!wasImage) return data;
  return {
    kind: 'Image',
    data,
    width,
    height,
    channels,
    colorSpace,
  };
}
