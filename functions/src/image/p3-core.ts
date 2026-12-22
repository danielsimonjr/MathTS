/**
 * Internal shared core utilities and public TypeScript interfaces for
 * image processing parity part 3 (`FN-IMG-1-p3`, #1673).
 *
 * All helper symbols are prefixed with `imgP3` and public types with `ImgP3`
 * to stay conflict-free across image-processing parity slices.
 */

/** Supported boundary extension modes matching `scipy.ndimage`. */
export type ImgP3BoundaryMode = 'reflect' | 'constant' | 'nearest' | 'mirror' | 'wrap';

/** Extended boundary mode including `'valid'` (used by `vectorizedFilter`). */
export type ImgP3VectorizedMode = ImgP3BoundaryMode | 'valid';

/** Read-only 2-D grayscale image (`rows x cols`). */
export type ImgP3Image2D = readonly (readonly number[])[];

/** Read-only 3-D multi-channel image (`rows x cols x channels`). */
export type ImgP3Image3D = readonly (readonly (readonly number[])[])[];

/** Read-only 2-D grayscale or 3-D multi-channel image. */
export type ImgP3Image = ImgP3Image2D | ImgP3Image3D;

/** Mutable 2-D grayscale image (`rows x cols`). */
export type ImgP3MutImage2D = number[][];

/** Mutable 3-D multi-channel image (`rows x cols x channels`). */
export type ImgP3MutImage3D = number[][][];

/** Mutable 2-D or 3-D image. */
export type ImgP3MutImage = ImgP3MutImage2D | ImgP3MutImage3D;

/** Read-only recursive N-D numeric array. */
export type ImgP3NDArray = number | readonly ImgP3NDArray[];

/** Mutable recursive N-D numeric array. */
export type ImgP3MutNDArray = number | ImgP3MutNDArray[];

/** Read-only recursive N-D boolean array. */
export type ImgP3BoolNDArray = boolean | readonly ImgP3BoolNDArray[];

/** Mutable recursive N-D boolean array. */
export type ImgP3MutBoolNDArray = boolean | ImgP3MutBoolNDArray[];

/** Options for N-D filters along arbitrary axes (`ndLaplace`, etc.). */
export interface ImgP3FilterOptions {
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Axis or axes to filter (default all axes). */
  readonly axes?: number | readonly number[];
}

/** Options for 1-D axis filters (`uniformFilter1d`, `maximumFilter1d`, `minimumFilter1d`). */
export interface ImgP3AxisFilterOptions {
  /** Axis along which to filter (default `-1`, last axis). */
  readonly axis?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Filter origin shift along the filtered axis (default `0`). */
  readonly origin?: number;
}

/** Options for `rankFilter` and `percentileFilter`. */
export interface ImgP3RankFilterOptions {
  /** Filter window size (scalar or per-axis tuple). Required if `footprint` is omitted. */
  readonly size?: number | readonly number[];
  /** Boolean/numeric footprint mask selecting active neighborhood offsets. */
  readonly footprint?: ImgP3BoolNDArray | ImgP3NDArray;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Filter origin shift (scalar or per-axis tuple, default `0`). */
  readonly origin?: number | readonly number[];
  /** Axes along which to apply the filter (default all axes). */
  readonly axes?: number | readonly number[];
}

/** Options for `whiteTophat`. */
export interface ImgP3TophatOptions {
  /** Flat structuring element size (scalar or per-axis tuple). */
  readonly size?: number | readonly number[];
  /** Boolean footprint mask. */
  readonly footprint?: ImgP3BoolNDArray | ImgP3NDArray;
  /** Non-flat additive structuring element. */
  readonly structure?: ImgP3NDArray;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Filter origin shift (scalar or per-axis tuple, default `0`). */
  readonly origin?: number | readonly number[];
  /** Axes along which to apply the filter (default all axes). */
  readonly axes?: number | readonly number[];
}

/** Options for `vectorizedFilter`. */
export interface ImgP3VectorizedFilterOptions {
  /** Window size (scalar or per-axis tuple). Required if `footprint` is omitted. */
  readonly size?: number | readonly number[];
  /** Boolean/numeric footprint mask selecting active window elements. */
  readonly footprint?: ImgP3BoolNDArray | ImgP3NDArray;
  /** Boundary extension mode including `'valid'` (default `'reflect'`). */
  readonly mode?: ImgP3VectorizedMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Filter origin shift (scalar or per-axis tuple, default `0`). */
  readonly origin?: number | readonly number[];
  /** Axes along which to apply the filter (default all axes). */
  readonly axes?: number | readonly number[];
}

/** Options for `prewitt`. */
export interface ImgP3PrewittOptions {
  /** Axis along which to compute the Prewitt gradient (default `-1`). */
  readonly axis?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** When `true` on 2-D images, return Mathcad gradient magnitude sqrt(Gx^2 + Gy^2) (default `false`). */
  readonly magnitude?: boolean;
}

/** Color-range convention for YCbCr conversions. */
export type ImgP3ColorRange = 'unit' | '8bit';

/** Result of 1-D image histogram (`imhist`). */
export interface ImgP3HistResult {
  /** Bin counts (length `bins`). */
  readonly counts: number[];
  /** Bin edge values (length `bins + 1`). */
  readonly edges: number[];
}

/** Result of 2-D joint image histogram (`imhist2`). */
export interface ImgP3Hist2Result {
  /** 2-D bin counts (`xBins x yBins`). */
  readonly counts: number[][];
  /** Bin edges along the first image (length `xBins + 1`). */
  readonly xEdges: number[];
  /** Bin edges along the second image (length `yBins + 1`). */
  readonly yEdges: number[];
}

/** Selectable connected-component property names. */
export type ImgP3ComponentProperty =
  'area' | 'centroid' | 'boundingBox' | 'perimeter' | 'meanIntensity';

/** Summary descriptors for one labeled connected component. */
export interface ImgP3ComponentInfo {
  /** Positive integer component label. */
  readonly label: number;
  /** Number of pixels in the component. */
  readonly area: number;
  /** Mean `[row, col]` coordinate of pixels in the component. */
  readonly centroid: [number, number];
  /** Inclusive `[minRow, minCol, maxRow, maxCol]` bounding box. */
  readonly boundingBox: [number, number, number, number];
  /** Count of boundary pixels in the component. */
  readonly perimeter: number;
  /** Mean intensity over the component (1 when no intensity image is provided). */
  readonly meanIntensity: number;
}

/** Result of the parallel-beam Radon transform (`radon`). */
export interface ImgP3RadonResult {
  /** Sinogram matrix of shape `[numOffsets, numAngles]`. */
  readonly sinogram: number[][];
  /** Projection angles in radians. */
  readonly angles: number[];
  /** Detector radial offset coordinates in pixels. */
  readonly offsets: number[];
}

/** Canonical Wolfram-style image storage type name. */
export type ImgP3ImageTypeName = 'Bit' | 'Byte' | 'Bit16' | 'Real';

/** Procedural pattern kinds supported by `imageSynthesize`. */
export type ImgP3SynthesizeKind =
  'checkerboard' | 'stripes' | 'gradient' | 'radial' | 'gaussian' | 'sine' | 'noise' | 'voronoi';

/** Distributions supported by `randomImage`. */
export type ImgP3RandomDist = 'uniform' | 'normal' | 'bernoulli' | 'poisson' | 'exponential';

/** Flattened N-D numeric tensor layout. */
export interface ImgP3FlatND {
  readonly data: Float64Array;
  readonly shape: number[];
  readonly strides: number[];
}

/** Flattened N-D boolean tensor layout. */
export interface ImgP3FlatBoolND {
  readonly data: Uint8Array;
  readonly shape: number[];
  readonly strides: number[];
}

/** Inspected image geometry metadata. */
export interface ImgP3ImageMeta {
  readonly height: number;
  readonly width: number;
  readonly channels: number;
  readonly is3D: boolean;
}

const IMG_P3_BOUNDARY_MODES = new Set<string>(['reflect', 'constant', 'nearest', 'mirror', 'wrap']);

/** Validate that a value is a finite number. */
export function imgP3AssertFiniteNumber(value: unknown, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
  return value;
}

/** Validate that a value is a positive integer. */
export function imgP3AssertPositiveInt(value: unknown, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be an integer`);
  }
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${name} must be a positive integer`);
  }
  return value;
}

/** Validate that a value is a non-negative integer. */
export function imgP3AssertNonNegativeInt(value: unknown, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be an integer`);
  }
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer`);
  }
  return value;
}

/** Validate a boundary mode string. */
export function imgP3AssertBoundaryMode(mode: unknown, name = 'mode'): ImgP3BoundaryMode {
  if (typeof mode !== 'string') {
    throw new TypeError(`${name} must be a string`);
  }
  if (!IMG_P3_BOUNDARY_MODES.has(mode)) {
    throw new RangeError(
      `${name} must be one of 'reflect', 'constant', 'nearest', 'mirror', 'wrap'`
    );
  }
  switch (mode) {
    case 'reflect':
    case 'constant':
    case 'nearest':
    case 'mirror':
    case 'wrap':
      return mode;
    default:
      throw new RangeError(`Unsupported boundary mode: ${mode}`);
  }
}

/** Validate an extended boundary mode (including `'valid'`). */
export function imgP3AssertVectorizedMode(mode: unknown, name = 'mode'): ImgP3VectorizedMode {
  if (mode === 'valid') {
    return 'valid';
  }
  return imgP3AssertBoundaryMode(mode, name);
}

/** Compute row-major strides for a tensor shape. */
export function imgP3ComputeStrides(shape: readonly number[]): number[] {
  const ndim = shape.length;
  const strides = new Array<number>(ndim);
  let acc = 1;
  for (let d = ndim - 1; d >= 0; d -= 1) {
    strides[d] = acc;
    acc *= shape[d] ?? 1;
  }
  return strides;
}

/** Inspect and flatten a nested numeric N-D array without casts. */
export function imgP3ParseND(input: unknown, name = 'input', allowNonFinite = false): ImgP3FlatND {
  if (typeof input === 'number') {
    if (!allowNonFinite && !Number.isFinite(input)) {
      throw new RangeError(`${name} must contain finite numbers`);
    }
    const data = new Float64Array(1);
    data[0] = input;
    return { data, shape: [], strides: [] };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${name} must be a number or nested array of numbers`);
  }

  const shape: number[] = [];
  let cursor: unknown = input;
  while (Array.isArray(cursor)) {
    shape.push(cursor.length);
    if (cursor.length === 0) {
      break;
    }
    cursor = cursor[0];
  }

  const total = shape.reduce((acc, dim) => acc * dim, 1);
  const data = new Float64Array(total);
  let offset = 0;

  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${name} must contain only numbers`);
      }
      if (!allowNonFinite && !Number.isFinite(node)) {
        throw new RangeError(`${name} must contain finite numbers`);
      }
      data[offset] = node;
      offset += 1;
      return;
    }
    if (!Array.isArray(node)) {
      throw new TypeError(`${name} must be a rectangular N-D array`);
    }
    const expected = shape[depth] ?? 0;
    if (node.length !== expected) {
      throw new RangeError(`${name} has ragged dimensions at depth ${String(depth)}`);
    }
    for (let i = 0; i < node.length; i += 1) {
      walk(node[i], depth + 1);
    }
  };

  if (total > 0) {
    walk(input, 0);
  }
  return { data, shape, strides: imgP3ComputeStrides(shape) };
}

/** Rebuild a nested numeric N-D array from flat data and shape. */
export function imgP3BuildND(
  data: Float64Array | readonly number[],
  shape: readonly number[]
): ImgP3MutNDArray {
  if (shape.length === 0) {
    return data[0] ?? 0;
  }
  let offset = 0;
  const build = (depth: number): ImgP3MutNDArray[] => {
    const dim = shape[depth] ?? 0;
    const out = new Array<ImgP3MutNDArray>(dim);
    if (depth === shape.length - 1) {
      for (let i = 0; i < dim; i += 1) {
        out[i] = data[offset] ?? 0;
        offset += 1;
      }
      return out;
    }
    for (let i = 0; i < dim; i += 1) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Inspect and flatten a nested boolean or numeric N-D mask array. */
export function imgP3ParseBoolND(input: unknown, name = 'footprint'): ImgP3FlatBoolND {
  if (typeof input === 'boolean' || typeof input === 'number') {
    if (typeof input === 'number' && !Number.isFinite(input)) {
      throw new RangeError(`${name} must contain finite values`);
    }
    const data = new Uint8Array(1);
    data[0] = input ? 1 : 0;
    return { data, shape: [], strides: [] };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${name} must be a nested array of booleans or numbers`);
  }
  const shape: number[] = [];
  let cursor: unknown = input;
  while (Array.isArray(cursor)) {
    shape.push(cursor.length);
    if (cursor.length === 0) {
      break;
    }
    cursor = cursor[0];
  }
  const total = shape.reduce((acc, dim) => acc * dim, 1);
  const data = new Uint8Array(total);
  let offset = 0;
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node === 'boolean') {
        data[offset] = node ? 1 : 0;
      } else if (typeof node === 'number') {
        if (!Number.isFinite(node)) {
          throw new RangeError(`${name} must contain finite values`);
        }
        data[offset] = node !== 0 ? 1 : 0;
      } else {
        throw new TypeError(`${name} must contain only booleans or numbers`);
      }
      offset += 1;
      return;
    }
    if (!Array.isArray(node)) {
      throw new TypeError(`${name} must be a rectangular N-D array`);
    }
    if (node.length !== (shape[depth] ?? 0)) {
      throw new RangeError(`${name} has ragged dimensions at depth ${String(depth)}`);
    }
    for (let i = 0; i < node.length; i += 1) {
      walk(node[i], depth + 1);
    }
  };
  if (total > 0) {
    walk(input, 0);
  }
  return { data, shape, strides: imgP3ComputeStrides(shape) };
}

/** Rebuild a nested boolean N-D array from flat Uint8Array data and shape. */
export function imgP3BuildBoolND(data: Uint8Array, shape: readonly number[]): ImgP3MutBoolNDArray {
  if (shape.length === 0) {
    return (data[0] ?? 0) !== 0;
  }
  let offset = 0;
  const build = (depth: number): ImgP3MutBoolNDArray[] => {
    const dim = shape[depth] ?? 0;
    const out = new Array<ImgP3MutBoolNDArray>(dim);
    if (depth === shape.length - 1) {
      for (let i = 0; i < dim; i += 1) {
        out[i] = (data[offset] ?? 0) !== 0;
        offset += 1;
      }
      return out;
    }
    for (let i = 0; i < dim; i += 1) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Validate a 2-D numeric image and return `[rows, cols]`. */
export function imgP3AssertImage2D(
  image: unknown,
  name = 'image',
  allowEmpty = false,
  allowNonFinite = false
): { readonly rows: number; readonly cols: number; readonly grid: ImgP3MutImage2D } {
  if (!Array.isArray(image)) {
    throw new TypeError(`${name} must be a 2-D array of numbers`);
  }
  const rows = image.length;
  if (rows === 0) {
    if (allowEmpty) {
      return { rows: 0, cols: 0, grid: [] };
    }
    throw new RangeError(`${name} must not be empty`);
  }
  const firstRow: unknown = image[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${name} must be a 2-D array of numbers`);
  }
  const cols = firstRow.length;
  if (cols === 0) {
    if (allowEmpty) {
      return { rows, cols: 0, grid: Array.from({ length: rows }, () => []) };
    }
    throw new RangeError(`${name} must not have empty rows`);
  }
  const grid: ImgP3MutImage2D = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const row: unknown = image[r];
    if (!Array.isArray(row)) {
      throw new TypeError(`${name} must be a 2-D array of numbers`);
    }
    if (row.length !== cols) {
      throw new RangeError(`${name} must have uniform row lengths`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const val: unknown = row[c];
      if (typeof val !== 'number') {
        throw new TypeError(`${name} must contain only numbers`);
      }
      if (!allowNonFinite && !Number.isFinite(val)) {
        throw new RangeError(`${name} must contain finite numbers`);
      }
      copy[c] = val;
    }
    grid[r] = copy;
  }
  return { rows, cols, grid };
}

/** Type guard checking if an image is 3-D (`rows x cols x channels`). */
export function imgP3IsImage3D(image: unknown): image is ImgP3Image3D {
  if (!Array.isArray(image) || image.length === 0) {
    return false;
  }
  const row0: unknown = image[0];
  if (!Array.isArray(row0) || row0.length === 0) {
    return false;
  }
  return Array.isArray(row0[0]);
}

/** Validate a 3-D multi-channel image (`rows x cols x channels`). */
export function imgP3AssertImage3D(
  image: unknown,
  name = 'image',
  allowNonFinite = false
): {
  readonly rows: number;
  readonly cols: number;
  readonly channels: number;
  readonly grid: ImgP3MutImage3D;
} {
  if (!Array.isArray(image) || image.length === 0) {
    throw new TypeError(`${name} must be a non-empty 3-D array of numbers`);
  }
  const rows = image.length;
  const firstRow: unknown = image[0];
  if (!Array.isArray(firstRow) || firstRow.length === 0) {
    throw new TypeError(`${name} must be a non-empty 3-D array of numbers`);
  }
  const cols = firstRow.length;
  const firstPix: unknown = firstRow[0];
  if (!Array.isArray(firstPix) || firstPix.length === 0) {
    throw new TypeError(`${name} must be a 3-D array of channel vectors`);
  }
  const channels = firstPix.length;
  const grid: ImgP3MutImage3D = new Array<number[][]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const row: unknown = image[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${name} must have uniform row lengths`);
    }
    const rowOut = new Array<number[]>(cols);
    for (let c = 0; c < cols; c += 1) {
      const pix: unknown = row[c];
      if (!Array.isArray(pix) || pix.length !== channels) {
        throw new RangeError(`${name} must have uniform channel count`);
      }
      const pixOut = new Array<number>(channels);
      for (let ch = 0; ch < channels; ch += 1) {
        const val: unknown = pix[ch];
        if (typeof val !== 'number') {
          throw new TypeError(`${name} must contain only numbers`);
        }
        if (!allowNonFinite && !Number.isFinite(val)) {
          throw new RangeError(`${name} must contain finite numbers`);
        }
        pixOut[ch] = val;
      }
      rowOut[c] = pixOut;
    }
    grid[r] = rowOut;
  }
  return { rows, cols, channels, grid };
}

/** Extract single 2-D channel plane from a 3-D image. */
export function imgP3ExtractChannel(img: ImgP3Image3D, ch: number): ImgP3MutImage2D {
  const rows = img.length;
  const cols = img[0]?.length ?? 0;
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const row = img[r] ?? [];
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      outRow[c] = row[c]?.[ch] ?? 0;
    }
    out[r] = outRow;
  }
  return out;
}

/** Combine 2-D channel planes into a 3-D `rows x cols x channels` image. */
export function imgP3StackChannels(planes: readonly ImgP3MutImage2D[]): ImgP3MutImage3D {
  const channels = planes.length;
  const rows = planes[0]?.length ?? 0;
  const cols = planes[0]?.[0]?.length ?? 0;
  const out = new Array<number[][]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const row = new Array<number[]>(cols);
    for (let c = 0; c < cols; c += 1) {
      const pix = new Array<number>(channels);
      for (let ch = 0; ch < channels; ch += 1) {
        pix[ch] = planes[ch]?.[r]?.[c] ?? 0;
      }
      row[c] = pix;
    }
    out[r] = row;
  }
  return out;
}

/** Apply a 2-D grayscale transform to either a 2-D or 3-D image (channel-wise). */
export function imgP3ApplyPerChannel(
  image: ImgP3Image,
  fn: (plane: ImgP3MutImage2D) => ImgP3MutImage2D,
  name = 'image'
): ImgP3MutImage {
  if (imgP3IsImage3D(image)) {
    const parsed = imgP3AssertImage3D(image, name);
    const planes: ImgP3MutImage2D[] = [];
    for (let ch = 0; ch < parsed.channels; ch += 1) {
      planes.push(fn(imgP3ExtractChannel(parsed.grid, ch)));
    }
    return imgP3StackChannels(planes);
  }
  const parsed = imgP3AssertImage2D(image, name);
  return fn(parsed.grid);
}

/** Convert 2-D or 3-D image to 2-D luminance/grayscale plane. */
export function imgP3ToGray2D(image: ImgP3Image, name = 'image'): ImgP3MutImage2D {
  if (!imgP3IsImage3D(image)) {
    return imgP3AssertImage2D(image, name).grid;
  }
  const { rows, cols, channels, grid } = imgP3AssertImage3D(image, name);
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const row = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const pix = grid[r]?.[c] ?? [];
      if (channels >= 3) {
        row[c] = 0.299 * (pix[0] ?? 0) + 0.587 * (pix[1] ?? 0) + 0.114 * (pix[2] ?? 0);
      } else {
        let sum = 0;
        for (let ch = 0; ch < channels; ch += 1) {
          sum += pix[ch] ?? 0;
        }
        row[c] = sum / channels;
      }
    }
    out[r] = row;
  }
  return out;
}

/** Normalize a possibly negative axis index into `[0, ndim - 1]`. */
export function imgP3NormalizeAxis(axis: number, ndim: number): number {
  if (!Number.isInteger(axis)) {
    throw new TypeError('axis must be an integer');
  }
  const resolved = axis < 0 ? axis + ndim : axis;
  if (resolved < 0 || resolved >= ndim) {
    throw new RangeError(
      `axis ${String(axis)} is out of bounds for array of dimension ${String(ndim)}`
    );
  }
  return resolved;
}

/** Normalize an optional axis or axis list into unique non-negative indices. */
export function imgP3NormalizeAxes(
  axes: number | readonly number[] | undefined,
  ndim: number
): number[] {
  if (axes === undefined) {
    return Array.from({ length: ndim }, (_, i) => i);
  }
  const raw = typeof axes === 'number' ? [axes] : [...axes];
  const seen = new Set<number>();
  const out: number[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const ax = imgP3NormalizeAxis(raw[i] ?? 0, ndim);
    if (seen.has(ax)) {
      throw new RangeError(`Duplicate axis ${String(ax)}`);
    }
    seen.add(ax);
    out.push(ax);
  }
  return out;
}

/** Normalize a scalar or sequence parameter to exact length `len`. */
export function imgP3NormalizeSequence(
  val: number | readonly number[],
  len: number,
  name: string
): number[] {
  if (typeof val === 'number') {
    imgP3AssertFiniteNumber(val, name);
    return new Array<number>(len).fill(val);
  }
  if (!Array.isArray(val)) {
    throw new TypeError(`${name} must be a number or array of numbers`);
  }
  if (val.length !== len) {
    throw new RangeError(
      `${name} length (${String(val.length)}) must match axes length (${String(len)})`
    );
  }
  return val.map((v, i) => imgP3AssertFiniteNumber(v, `${name}[${String(i)}]`));
}

/**
 * Exact SciPy boundary index mapper.
 * Returns `-1` when `mode === 'constant'` and `index` is out of `[0, length - 1]`.
 */
export function imgP3SampleIndex(index: number, length: number, mode: ImgP3BoundaryMode): number {
  if (index >= 0 && index < length) {
    return index;
  }
  if (length <= 0) {
    return -1;
  }
  switch (mode) {
    case 'constant':
      return -1;
    case 'nearest':
      return index < 0 ? 0 : length - 1;
    case 'wrap': {
      const m = ((index % length) + length) % length;
      return m;
    }
    case 'reflect': {
      const period = 2 * length;
      const m = ((index % period) + period) % period;
      return m < length ? m : period - 1 - m;
    }
    case 'mirror': {
      if (length === 1) {
        return 0;
      }
      const period = 2 * (length - 1);
      const m = ((index % period) + period) % period;
      return m < length ? m : period - m;
    }
  }
}

/** Sample a 2-D plane at integer coordinates `(r, c)` with boundary mode. */
export function imgP3Sample2D(
  plane: ImgP3Image2D,
  r: number,
  c: number,
  mode: ImgP3BoundaryMode = 'reflect',
  cval = 0
): number {
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const rr = imgP3SampleIndex(r, rows, mode);
  const cc = imgP3SampleIndex(c, cols, mode);
  if (rr < 0 || cc < 0) {
    return cval;
  }
  return plane[rr]?.[cc] ?? cval;
}

/** Sample a 2-D plane with bilinear interpolation at floating-point `(r, c)`. */
export function imgP3SampleBilinear2D(
  plane: ImgP3Image2D,
  r: number,
  c: number,
  mode: ImgP3BoundaryMode = 'constant',
  cval = 0
): number {
  const r0 = Math.floor(r);
  const c0 = Math.floor(c);
  const dr = r - r0;
  const dc = c - c0;
  const v00 = imgP3Sample2D(plane, r0, c0, mode, cval);
  const v01 = imgP3Sample2D(plane, r0, c0 + 1, mode, cval);
  const v10 = imgP3Sample2D(plane, r0 + 1, c0, mode, cval);
  const v11 = imgP3Sample2D(plane, r0 + 1, c0 + 1, mode, cval);
  return (1 - dr) * (1 - dc) * v00 + (1 - dr) * dc * v01 + dr * (1 - dc) * v10 + dr * dc * v11;
}

/** Apply a 1-D correlation kernel along a single axis of a flat N-D tensor. */
export function imgP3Correlate1DND(
  src: Float64Array,
  shape: readonly number[],
  strides: readonly number[],
  axis: number,
  weights: readonly number[],
  mode: ImgP3BoundaryMode,
  cval: number,
  origin = 0
): Float64Array {
  const klen = weights.length;
  const center = Math.floor(klen / 2) + origin;
  if (center < 0 || center >= klen) {
    throw new RangeError('Invalid origin for filter kernel length');
  }
  const out = new Float64Array(src.length);
  const axisLen = shape[axis] ?? 0;
  if (src.length === 0 || axisLen === 0) {
    return out;
  }
  const axisStride = strides[axis] ?? 1;
  const outerCount = src.length / (axisLen * axisStride);
  const blockStride = axisLen * axisStride;
  const line = new Float64Array(axisLen);

  for (let outer = 0; outer < outerCount; outer += 1) {
    const outerBase = outer * blockStride;
    for (let inner = 0; inner < axisStride; inner += 1) {
      const base = outerBase + inner;
      for (let i = 0; i < axisLen; i += 1) {
        line[i] = src[base + i * axisStride] ?? 0;
      }
      for (let i = 0; i < axisLen; i += 1) {
        let sum = 0;
        for (let k = 0; k < klen; k += 1) {
          const idx = imgP3SampleIndex(i + k - center, axisLen, mode);
          const val = idx < 0 ? cval : (line[idx] ?? 0);
          sum += val * (weights[k] ?? 0);
        }
        out[base + i * axisStride] = sum;
      }
    }
  }
  return out;
}

/** Build a 1-D Gaussian or Gaussian-derivative kernel matching SciPy `_gaussian_kernel1d`. */
export function imgP3GaussianKernel1D(sigma: number, order: 0 | 1 | 2, truncate = 4): number[] {
  const sd = imgP3AssertFiniteNumber(sigma, 'sigma');
  if (sd <= 0) {
    throw new RangeError('sigma must be positive');
  }
  const radius = Math.max(1, Math.trunc(truncate * sd + 0.5));
  const sigma2 = sd * sd;
  const len = 2 * radius + 1;
  const phi = new Array<number>(len);
  let sum = 0;
  for (let i = -radius; i <= radius; i += 1) {
    const val = Math.exp((-0.5 * (i * i)) / sigma2);
    phi[i + radius] = val;
    sum += val;
  }
  for (let i = 0; i < len; i += 1) {
    phi[i] = (phi[i] ?? 0) / sum;
  }
  if (order === 0) {
    return phi;
  }
  const out = new Array<number>(len);
  for (let i = -radius; i <= radius; i += 1) {
    const g = phi[i + radius] ?? 0;
    if (order === 1) {
      out[i + radius] = (-i / sigma2) * g;
    } else {
      out[i + radius] = ((i * i - sigma2) / (sigma2 * sigma2)) * g;
    }
  }
  return out;
}

/** Separable 2-D correlation with horizontal and vertical 1-D kernels. */
export function imgP3SeparableCorrelate2D(
  plane: ImgP3Image2D,
  rowKernel: readonly number[],
  colKernel: readonly number[],
  mode: ImgP3BoundaryMode = 'reflect',
  cval = 0
): ImgP3MutImage2D {
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const colCenter = Math.floor(colKernel.length / 2);
  const rowCenter = Math.floor(rowKernel.length / 2);
  const temp = new Array<Float64Array>(rows);
  for (let r = 0; r < rows; r += 1) {
    const rowOut = new Float64Array(cols);
    const srcRow = plane[r] ?? [];
    for (let c = 0; c < cols; c += 1) {
      let acc = 0;
      for (let k = 0; k < colKernel.length; k += 1) {
        const idx = imgP3SampleIndex(c + k - colCenter, cols, mode);
        const val = idx < 0 ? cval : (srcRow[idx] ?? 0);
        acc += val * (colKernel[k] ?? 0);
      }
      rowOut[c] = acc;
    }
    temp[r] = rowOut;
  }
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let acc = 0;
      for (let k = 0; k < rowKernel.length; k += 1) {
        const idx = imgP3SampleIndex(r + k - rowCenter, rows, mode);
        const val = idx < 0 ? cval : (temp[idx]?.[c] ?? 0);
        acc += val * (rowKernel[k] ?? 0);
      }
      outRow[c] = acc;
    }
    out[r] = outRow;
  }
  return out;
}

/** 2-D spatial correlation with an arbitrary 2-D kernel. */
export function imgP3Correlate2D(
  plane: ImgP3Image2D,
  kernel: ImgP3Image2D,
  mode: ImgP3BoundaryMode = 'reflect',
  cval = 0
): ImgP3MutImage2D {
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const kr = kernel.length;
  const kc = kernel[0]?.length ?? 0;
  const cr = Math.floor(kr / 2);
  const cc = Math.floor(kc / 2);
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let sum = 0;
      for (let i = 0; i < kr; i += 1) {
        const kRow = kernel[i] ?? [];
        for (let j = 0; j < kc; j += 1) {
          const w = kRow[j] ?? 0;
          if (w !== 0) {
            sum += imgP3Sample2D(plane, r + i - cr, c + j - cc, mode, cval) * w;
          }
        }
      }
      outRow[c] = sum;
    }
    out[r] = outRow;
  }
  return out;
}

/** Separable 2-D Gaussian blur. */
export function imgP3GaussianBlur2D(
  plane: ImgP3Image2D,
  sigma: number,
  mode: ImgP3BoundaryMode = 'reflect',
  cval = 0,
  truncate = 4
): ImgP3MutImage2D {
  const k = imgP3GaussianKernel1D(sigma, 0, truncate);
  return imgP3SeparableCorrelate2D(plane, k, k, mode, cval);
}

/** Resolve active offset coordinates and optional additive weights for N-D morphology/rank filters. */
export interface ImgP3OffsetSpec {
  readonly offsets: number[][];
  readonly weights: number[] | null;
  readonly footprintShape: number[];
}

/** Expand per-axis sizes/footprint/structure across all tensor dimensions. */
export function imgP3BuildOffsetSpec(
  ndim: number,
  axes: readonly number[],
  size: number | readonly number[] | undefined,
  footprint: ImgP3BoolNDArray | ImgP3NDArray | undefined,
  structure: ImgP3NDArray | undefined,
  origin: number | readonly number[] | undefined,
  reverseForDilation = false
): ImgP3OffsetSpec {
  const numAxes = axes.length;
  const normOrigin =
    origin === undefined
      ? new Array<number>(numAxes).fill(0)
      : imgP3NormalizeSequence(origin, numAxes, 'origin');
  for (let i = 0; i < normOrigin.length; i += 1) {
    if (!Number.isInteger(normOrigin[i])) {
      throw new TypeError('origin entries must be integers');
    }
  }

  let fpShape: number[];
  let fpMask: Uint8Array;
  let structData: Float64Array | null = null;

  if (footprint !== undefined) {
    const parsed = imgP3ParseBoolND(footprint, 'footprint');
    if (parsed.shape.length !== numAxes) {
      throw new RangeError(
        `footprint ndim (${String(parsed.shape.length)}) must match axes length (${String(numAxes)})`
      );
    }
    fpShape = parsed.shape;
    fpMask = parsed.data;
  } else if (structure !== undefined) {
    const parsed = imgP3ParseND(structure, 'structure');
    if (parsed.shape.length !== numAxes) {
      throw new RangeError(
        `structure ndim (${String(parsed.shape.length)}) must match axes length (${String(numAxes)})`
      );
    }
    fpShape = parsed.shape;
    fpMask = new Uint8Array(parsed.data.length).fill(1);
    structData = parsed.data;
  } else if (size !== undefined) {
    const sizes = imgP3NormalizeSequence(size, numAxes, 'size');
    fpShape = sizes.map((s, i) => imgP3AssertPositiveInt(s, `size[${String(i)}]`));
    const total = fpShape.reduce((acc, d) => acc * d, 1);
    fpMask = new Uint8Array(total).fill(1);
  } else {
    throw new RangeError('size, footprint, or structure must be specified');
  }

  if (structure !== undefined && footprint !== undefined) {
    const parsedStruct = imgP3ParseND(structure, 'structure');
    if (
      parsedStruct.shape.length !== fpShape.length ||
      parsedStruct.shape.some((d, i) => d !== fpShape[i])
    ) {
      throw new RangeError('structure shape must match footprint shape');
    }
    structData = parsedStruct.data;
  }

  // Apply SciPy grey_dilation reversal & even-size origin shift when requested.
  const effectiveOrigin = new Array<number>(numAxes);
  for (let i = 0; i < numAxes; i += 1) {
    const sz = fpShape[i] ?? 1;
    let o = normOrigin[i] ?? 0;
    if (reverseForDilation) {
      o = -o;
      if ((sz & 1) === 0) {
        o -= 1;
      }
    }
    const center = Math.floor(sz / 2) + o;
    if (center < 0 || center >= sz) {
      throw new RangeError(`invalid origin ${String(o)} for filter size ${String(sz)}`);
    }
    effectiveOrigin[i] = o;
  }

  const fpStrides = imgP3ComputeStrides(fpShape);
  const total = fpMask.length;
  const offsets: number[][] = [];
  const weights: number[] | null = structData !== null ? [] : null;

  for (let flat = 0; flat < total; flat += 1) {
    const lookupIdx = reverseForDilation ? total - 1 - flat : flat;
    if ((fpMask[lookupIdx] ?? 0) === 0) {
      continue;
    }
    const off = new Array<number>(ndim).fill(0);
    let rem = flat;
    for (let i = 0; i < numAxes; i += 1) {
      const st = fpStrides[i] ?? 1;
      const coord = Math.floor(rem / st);
      rem %= st;
      const sz = fpShape[i] ?? 1;
      const center = Math.floor(sz / 2) + (effectiveOrigin[i] ?? 0);
      const ax = axes[i] ?? 0;
      off[ax] = coord - center;
    }
    offsets.push(off);
    if (weights !== null && structData !== null) {
      weights.push(structData[lookupIdx] ?? 0);
    }
  }

  if (offsets.length === 0) {
    throw new RangeError('footprint must contain at least one truthy element');
  }

  return { offsets, weights, footprintShape: fpShape };
}

/** N-D grayscale erosion (`isErosion = true`) or dilation (`isErosion = false`) matching SciPy. */
export function imgP3GreyMorphND(
  flat: ImgP3FlatND,
  isErosion: boolean,
  options: ImgP3TophatOptions
): Float64Array {
  const ndim = flat.shape.length;
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const axes = imgP3NormalizeAxes(options.axes, ndim);
  const spec = imgP3BuildOffsetSpec(
    ndim,
    axes,
    options.size,
    options.footprint,
    options.structure,
    options.origin,
    !isErosion
  );

  const total = flat.data.length;
  const out = new Float64Array(total);
  if (total === 0) {
    return out;
  }
  const coords = new Array<number>(ndim).fill(0);
  const sign = isErosion ? -1 : 1;

  for (let idx = 0; idx < total; idx += 1) {
    let rem = idx;
    for (let d = 0; d < ndim; d += 1) {
      const st = flat.strides[d] ?? 1;
      coords[d] = Math.floor(rem / st);
      rem %= st;
    }
    let best = isErosion ? Infinity : -Infinity;
    for (let k = 0; k < spec.offsets.length; k += 1) {
      const off = spec.offsets[k] ?? [];
      let inBounds = true;
      let flatSrc = 0;
      for (let d = 0; d < ndim; d += 1) {
        const mapped = imgP3SampleIndex((coords[d] ?? 0) + (off[d] ?? 0), flat.shape[d] ?? 0, mode);
        if (mapped < 0) {
          inBounds = false;
          break;
        }
        flatSrc += mapped * (flat.strides[d] ?? 1);
      }
      const baseVal = inBounds ? (flat.data[flatSrc] ?? 0) : cval;
      const w = spec.weights !== null ? (spec.weights[k] ?? 0) : 0;
      const candidate = baseVal + sign * w;
      if (isErosion ? candidate < best : candidate > best) {
        best = candidate;
      }
    }
    out[idx] = best;
  }
  return out;
}

/** 2-D grayscale erosion or dilation with a flat binary structuring element. */
export function imgP3GrayMorph2D(
  plane: ImgP3Image2D,
  kernel: ImgP3Image2D,
  isErosion: boolean,
  mode: ImgP3BoundaryMode = 'nearest',
  cval = 0
): ImgP3MutImage2D {
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const kr = kernel.length;
  const kc = kernel[0]?.length ?? 0;
  const cr = Math.floor(kr / 2);
  const cc = Math.floor(kc / 2);
  const active: [number, number][] = [];
  for (let i = 0; i < kr; i += 1) {
    for (let j = 0; j < kc; j += 1) {
      const v = isErosion ? (kernel[i]?.[j] ?? 0) : (kernel[kr - 1 - i]?.[kc - 1 - j] ?? 0);
      if (v !== 0) {
        active.push([i - cr, j - cc]);
      }
    }
  }
  if (active.length === 0) {
    throw new RangeError('Structuring element must have at least one non-zero entry');
  }
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let best = isErosion ? Infinity : -Infinity;
      for (let k = 0; k < active.length; k += 1) {
        const pair = active[k];
        if (!pair) continue;
        const val = imgP3Sample2D(plane, r + pair[0], c + pair[1], mode, cval);
        if (isErosion ? val < best : val > best) {
          best = val;
        }
      }
      outRow[c] = best;
    }
    out[r] = outRow;
  }
  return out;
}

/** Compute Otsu's global threshold for a 2-D grayscale image. */
export function imgP3OtsuThreshold(plane: ImgP3Image2D, bins = 256): number {
  let minV = Infinity;
  let maxV = -Infinity;
  let count = 0;
  for (let r = 0; r < plane.length; r += 1) {
    const row = plane[r] ?? [];
    for (let c = 0; c < row.length; c += 1) {
      const v = row[c] ?? 0;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
      count += 1;
    }
  }
  if (count === 0 || maxV <= minV) {
    return minV;
  }
  const hist = new Float64Array(bins);
  const scale = (bins - 1) / (maxV - minV);
  for (let r = 0; r < plane.length; r += 1) {
    const row = plane[r] ?? [];
    for (let c = 0; c < row.length; c += 1) {
      const idx = Math.min(bins - 1, Math.max(0, Math.floor(((row[c] ?? 0) - minV) * scale)));
      hist[idx] = (hist[idx] ?? 0) + 1;
    }
  }
  let sumTotal = 0;
  for (let i = 0; i < bins; i += 1) {
    sumTotal += i * (hist[i] ?? 0);
  }
  let wB = 0;
  let sumB = 0;
  let bestVar = -1;
  let bestBin = 0;
  for (let t = 0; t < bins; t += 1) {
    wB += hist[t] ?? 0;
    if (wB === 0) continue;
    const wF = count - wB;
    if (wF === 0) break;
    sumB += t * (hist[t] ?? 0);
    const mB = sumB / wB;
    const mF = (sumTotal - sumB) / wF;
    const diff = mB - mF;
    const betweenVar = wB * wF * diff * diff;
    if (betweenVar > bestVar) {
      bestVar = betweenVar;
      bestBin = t;
    }
  }
  return minV + (bestBin / (bins - 1)) * (maxV - minV);
}

/** 2-D connected-component labeling (4- or 8-connectivity) on binary foreground (`v !== 0`). */
export function imgP3Label2D(
  plane: ImgP3Image2D,
  connectivity: 4 | 8 = 8
): { readonly labels: ImgP3MutImage2D; readonly count: number } {
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const labels: ImgP3MutImage2D = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0)
  );
  const dr = connectivity === 4 ? [-1, 1, 0, 0] : [-1, -1, -1, 0, 0, 1, 1, 1];
  const dc = connectivity === 4 ? [0, 0, -1, 1] : [-1, 0, 1, -1, 1, -1, 0, 1];
  const queueR = new Int32Array(rows * cols);
  const queueC = new Int32Array(rows * cols);
  let nextLabel = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((plane[r]?.[c] ?? 0) === 0 || (labels[r]?.[c] ?? 0) !== 0) {
        continue;
      }
      nextLabel += 1;
      let head = 0;
      let tail = 0;
      const startRow = labels[r];
      if (startRow) startRow[c] = nextLabel;
      queueR[tail] = r;
      queueC[tail] = c;
      tail += 1;
      while (head < tail) {
        const cr = queueR[head] ?? 0;
        const cc = queueC[head] ?? 0;
        head += 1;
        for (let k = 0; k < dr.length; k += 1) {
          const nr = cr + (dr[k] ?? 0);
          const nc = cc + (dc[k] ?? 0);
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
            continue;
          }
          if ((plane[nr]?.[nc] ?? 0) !== 0 && (labels[nr]?.[nc] ?? 0) === 0) {
            const nRow = labels[nr];
            if (nRow) nRow[nc] = nextLabel;
            queueR[tail] = nr;
            queueC[tail] = nc;
            tail += 1;
          }
        }
      }
    }
  }
  return { labels, count: nextLabel };
}

/** 1-D squared Euclidean distance envelope (Felzenszwalb & Huttenlocher 2012). */
function imgP3Edt1D(f: Float64Array, n: number): Float64Array {
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q += 1) {
    let s = 0;
    while (true) {
      const vk = v[k] ?? 0;
      const fq = f[q] ?? Infinity;
      const fvk = f[vk] ?? Infinity;
      if (!Number.isFinite(fq) && !Number.isFinite(fvk)) {
        s = Infinity;
      } else {
        s = (fq + q * q - (fvk + vk * vk)) / (2 * q - 2 * vk);
      }
      if (s <= (z[k] ?? -Infinity)) {
        k -= 1;
        if (k < 0) {
          k = 0;
          break;
        }
      } else {
        break;
      }
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  const d = new Float64Array(n);
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while ((z[k + 1] ?? Infinity) < q) {
      k += 1;
    }
    const vk = v[k] ?? 0;
    const diff = q - vk;
    d[q] = diff * diff + (f[vk] ?? Infinity);
  }
  return d;
}

/** Exact O(H*W) 2-D Euclidean distance transform of foreground (`v !== 0`) to nearest zero pixel. */
export function imgP3EuclideanDistance2D(binary: ImgP3Image2D): ImgP3MutImage2D {
  const rows = binary.length;
  const cols = binary[0]?.length ?? 0;
  const inf = rows * rows + cols * cols + 1;
  const colPass = new Array<Float64Array>(rows);
  for (let r = 0; r < rows; r += 1) {
    colPass[r] = new Float64Array(cols);
  }
  const colBuf = new Float64Array(rows);
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      colBuf[r] = (binary[r]?.[c] ?? 0) === 0 ? 0 : inf;
    }
    const dt = imgP3Edt1D(colBuf, rows);
    for (let r = 0; r < rows; r += 1) {
      const targetRow = colPass[r];
      if (targetRow) targetRow[c] = dt[r] ?? inf;
    }
  }
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const dt = imgP3Edt1D(colPass[r] ?? new Float64Array(cols), cols);
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const sq = dt[c] ?? 0;
      outRow[c] = sq >= inf ? 0 : Math.sqrt(Math.max(0, sq));
    }
    out[r] = outRow;
  }
  return out;
}

/** Next power of two `>= n`. */
export function imgP3NextPow2(n: number): number {
  let p = 1;
  while (p < n) {
    p <<= 1;
  }
  return p;
}

/** In-place radix-2 Cooley-Tukey 1-D FFT (`inverse = true` divides by `n`). */
export function imgP3FftRadix2(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n <= 1) return;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; (j & bit) !== 0; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      const tr = re[i] ?? 0;
      re[i] = re[j] ?? 0;
      re[j] = tr;
      const ti = im[i] ?? 0;
      im[i] = im[j] ?? 0;
      im[j] = ti;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (sign * 2 * Math.PI) / len;
    const wReStep = Math.cos(ang);
    const wImStep = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j += 1) {
        const uRe = re[i + j] ?? 0;
        const uIm = im[i + j] ?? 0;
        const vRe0 = re[i + j + half] ?? 0;
        const vIm0 = im[i + j + half] ?? 0;
        const vRe = vRe0 * wRe - vIm0 * wIm;
        const vIm = vRe0 * wIm + vIm0 * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wReStep - wIm * wImStep;
        wIm = wRe * wImStep + wIm * wReStep;
        wRe = nextWRe;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i += 1) {
      re[i] = (re[i] ?? 0) / n;
      im[i] = (im[i] ?? 0) / n;
    }
  }
}

/** 2-D FFT on power-of-two `rows x cols` complex buffers stored row-major. */
export function imgP3Fft2DRadix2(
  re: Float64Array,
  im: Float64Array,
  rows: number,
  cols: number,
  inverse = false
): void {
  const rowRe = new Float64Array(cols);
  const rowIm = new Float64Array(cols);
  for (let r = 0; r < rows; r += 1) {
    const base = r * cols;
    for (let c = 0; c < cols; c += 1) {
      rowRe[c] = re[base + c] ?? 0;
      rowIm[c] = im[base + c] ?? 0;
    }
    imgP3FftRadix2(rowRe, rowIm, inverse);
    for (let c = 0; c < cols; c += 1) {
      re[base + c] = rowRe[c] ?? 0;
      im[base + c] = rowIm[c] ?? 0;
    }
  }
  const colRe = new Float64Array(rows);
  const colIm = new Float64Array(rows);
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      colRe[r] = re[r * cols + c] ?? 0;
      colIm[r] = im[r * cols + c] ?? 0;
    }
    imgP3FftRadix2(colRe, colIm, inverse);
    for (let r = 0; r < rows; r += 1) {
      re[r * cols + c] = colRe[r] ?? 0;
      im[r * cols + c] = colIm[r] ?? 0;
    }
  }
}
