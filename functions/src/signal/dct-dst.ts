/**
 * Discrete Cosine Transform (DCT-I..IV) and Discrete Sine Transform (DST-I..IV)
 * in 1-D and N-D, matching `scipy.fft.dct`/`idct`/`dctn`/`idctn` and
 * `scipy.fft.dst`/`idst`/`dstn`/`idstn` to machine precision.
 *
 * All 8 kernels run in O(N log N) time on top of {@link fftExactFloat64}.
 *
 * @packageDocumentation
 */
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { fftExactFloat64 } from './transforms/fft-core-f64.js';
import {
  axisStrides,
  checkNonNegInt,
  isPlainObject,
  normalizeSignalAxis,
  parseNorm,
  reshapeToNested,
  resolveAxesAndShape,
  unwrapRealND,
  type FftNorm,
  type NdRealBuffer,
} from './nd-fft-core.js';

/** Supported DCT / DST transform types (Types I through IV). */
export type DctType = 1 | 2 | 3 | 4;

/** Options for 1-D (or single-axis) DCT / DST functions (`dct`, `idct`, `dst`, `idst`). */
export interface DctOptions {
  /** Transform type: `1 | 2 | 3 | 4` (default `2`). */
  type?: DctType;
  /** Length of the transformed axis (zero-padded or cropped). */
  n?: number;
  /** Axis along which to compute the transform (default `-1`). */
  axis?: number;
  /** Normalization mode: `'backward' | 'ortho' | 'forward'`. */
  norm?: FftNorm;
}

/** Options for N-D DCT / DST functions (`dctn`, `idctn`, `dstn`, `idstn`). */
export interface DctnOptions {
  /** Transform type: `1 | 2 | 3 | 4` (default `2`). */
  type?: DctType;
  /** Target lengths per transformed axis (zero-padded or cropped). */
  s?: readonly number[];
  /** Axes over which to compute the transform (default: all axes). */
  axes?: readonly number[];
  /** Normalization mode: `'backward'` (default), `'ortho'`, or `'forward'`. */
  norm?: FftNorm;
}

/** Validate DCT/DST type parameter. */
export function parseDctType(fn: string, type: unknown): DctType {
  if (type === undefined) return 2;
  if (type === 1 || type === 2 || type === 3 || type === 4) return type;
  throw new RangeError(`${fn}: type must be 1, 2, 3, or 4 (got ${String(type)})`);
}

function dctRaw1D(x: Float64Array, type: DctType, ortho: boolean): Float64Array {
  const N = x.length;
  if (N === 0) return new Float64Array(0);
  if (N === 1) {
    if (type === 1) {
      throw new RangeError('dct: type 1 requires transform length >= 2');
    }
    const x0 = x[0];
    if (ortho) return new Float64Array([x0]);
    if (type === 2) return new Float64Array([2 * x0]);
    if (type === 3) return new Float64Array([x0]);
    return new Float64Array([Math.SQRT2 * x0]);
  }

  const out = new Float64Array(N);
  if (type === 1) {
    const M = 2 * (N - 1);
    const v = new Float64Array(M);
    for (let i = 0; i < N; i++) v[i] = x[i];
    if (ortho) {
      v[0] *= Math.SQRT2;
      v[N - 1] *= Math.SQRT2;
    }
    for (let i = 1; i < N - 1; i++) v[M - i] = v[i];
    const spec = fftExactFloat64(v, undefined, false);
    for (let k = 0; k < N; k++) out[k] = spec.real[k];
    if (ortho) {
      out[0] /= Math.SQRT2;
      out[N - 1] /= Math.SQRT2;
      const scale = 1 / Math.sqrt(2 * (N - 1));
      for (let k = 0; k < N; k++) out[k] *= scale;
    }
    return out;
  }

  if (type === 2) {
    const v = new Float64Array(2 * N);
    for (let i = 0; i < N; i++) v[i] = x[i];
    const spec = fftExactFloat64(v, undefined, false);
    const factor = Math.PI / (2 * N);
    for (let k = 0; k < N; k++) {
      const ang = -factor * k;
      out[k] = 2 * (spec.real[k] * Math.cos(ang) - spec.imag[k] * Math.sin(ang));
    }
    if (ortho) {
      out[0] /= Math.sqrt(4 * N);
      const scale = 1 / Math.sqrt(2 * N);
      for (let k = 1; k < N; k++) out[k] *= scale;
    }
    return out;
  }

  if (type === 3) {
    const vRe = new Float64Array(2 * N);
    const vIm = new Float64Array(2 * N);
    vRe[0] = x[0] * (ortho ? Math.SQRT2 : 1);
    const factor = Math.PI / (2 * N);
    for (let n = 1; n < N; n++) {
      const ang = -factor * n;
      vRe[n] = 2 * x[n] * Math.cos(ang);
      vIm[n] = 2 * x[n] * Math.sin(ang);
    }
    const spec = fftExactFloat64(vRe, vIm, false);
    const scale = ortho ? 1 / Math.sqrt(2 * N) : 1;
    for (let k = 0; k < N; k++) out[k] = spec.real[k] * scale;
    return out;
  }

  // type === 4
  const vRe = new Float64Array(2 * N);
  const vIm = new Float64Array(2 * N);
  const factor4 = Math.PI / (4 * N);
  const factor2 = Math.PI / (2 * N);
  for (let n = 0; n < N; n++) {
    const ang = -factor4 * (2 * n + 1);
    vRe[n] = x[n] * Math.cos(ang);
    vIm[n] = x[n] * Math.sin(ang);
  }
  const spec = fftExactFloat64(vRe, vIm, false);
  const scale = ortho ? 2 / Math.sqrt(2 * N) : 2;
  for (let k = 0; k < N; k++) {
    const ang = -factor2 * k;
    out[k] = scale * (spec.real[k] * Math.cos(ang) - spec.imag[k] * Math.sin(ang));
  }
  return out;
}

function dstRaw1D(x: Float64Array, type: DctType, ortho: boolean): Float64Array {
  const N = x.length;
  if (N === 0) return new Float64Array(0);
  if (N === 1) {
    const x0 = x[0];
    if (ortho) return new Float64Array([x0]);
    if (type === 1 || type === 2) return new Float64Array([2 * x0]);
    if (type === 3) return new Float64Array([x0]);
    return new Float64Array([Math.SQRT2 * x0]);
  }

  const out = new Float64Array(N);
  if (type === 1) {
    const M = 2 * (N + 1);
    const v = new Float64Array(M);
    for (let i = 0; i < N; i++) {
      v[i + 1] = x[i];
      v[M - 1 - i] = -x[i];
    }
    const spec = fftExactFloat64(v, undefined, false);
    const scale = ortho ? -1 / Math.sqrt(2 * (N + 1)) : -1;
    for (let k = 0; k < N; k++) out[k] = spec.imag[k + 1] * scale;
    return out;
  }

  if (type === 2) {
    const v = new Float64Array(2 * N);
    for (let i = 0; i < N; i++) v[i] = x[i];
    const spec = fftExactFloat64(v, undefined, false);
    const factor = Math.PI / (2 * N);
    for (let k = 0; k < N; k++) {
      const ang = -factor * (k + 1);
      const im = spec.real[k + 1] * Math.sin(ang) + spec.imag[k + 1] * Math.cos(ang);
      out[k] = -2 * im;
    }
    if (ortho) {
      const scale = 1 / Math.sqrt(2 * N);
      for (let k = 0; k < N - 1; k++) out[k] *= scale;
      out[N - 1] /= Math.sqrt(4 * N);
    }
    return out;
  }

  if (type === 3) {
    const vRe = new Float64Array(2 * N);
    const vIm = new Float64Array(2 * N);
    const factor = Math.PI / (2 * N);
    for (let n = 0; n < N - 1; n++) {
      const ang = -factor * (n + 1);
      vRe[n + 1] = 2 * x[n] * Math.cos(ang);
      vIm[n + 1] = 2 * x[n] * Math.sin(ang);
    }
    const spec = fftExactFloat64(vRe, vIm, false);
    const lastWeight = x[N - 1] * (ortho ? Math.SQRT2 : 1);
    const scale = ortho ? 1 / Math.sqrt(2 * N) : 1;
    for (let k = 0; k < N; k++) {
      const sign = k % 2 === 0 ? 1 : -1;
      out[k] = (sign * lastWeight - spec.imag[k]) * scale;
    }
    return out;
  }

  // type === 4
  const vRe = new Float64Array(2 * N);
  const vIm = new Float64Array(2 * N);
  const factor4 = Math.PI / (4 * N);
  const factor2 = Math.PI / (2 * N);
  for (let n = 0; n < N; n++) {
    const ang = -factor4 * (2 * n + 1);
    vRe[n] = x[n] * Math.cos(ang);
    vIm[n] = x[n] * Math.sin(ang);
  }
  const spec = fftExactFloat64(vRe, vIm, false);
  const scale = ortho ? -2 / Math.sqrt(2 * N) : -2;
  for (let k = 0; k < N; k++) {
    const ang = -factor2 * k;
    const im = spec.real[k] * Math.sin(ang) + spec.imag[k] * Math.cos(ang);
    out[k] = scale * im;
  }
  return out;
}

/** 1-D DCT or DST kernel (forward or inverse, types 1-4, norms `'backward' | 'ortho' | 'forward'`). */
export function realOrthogonal1D(
  x: Float64Array,
  kind: 'dct' | 'dst',
  type: DctType,
  norm: FftNorm,
  inverse: boolean
): Float64Array {
  const N = x.length;
  if (N === 0) return new Float64Array(0);
  if (kind === 'dct' && type === 1 && N < 2) {
    throw new RangeError(`${inverse ? 'idct' : 'dct'}: type 1 requires length >= 2 (got ${N})`);
  }
  for (let i = 0; i < N; i++) {
    if (x[i] !== x[i]) {
      const nanOut = new Float64Array(N);
      nanOut.fill(NaN);
      return nanOut;
    }
  }

  const effectiveType: DctType = inverse ? (type === 2 ? 3 : type === 3 ? 2 : type) : type;
  const ortho = norm === 'ortho';
  const raw =
    kind === 'dct' ? dctRaw1D(x, effectiveType, ortho) : dstRaw1D(x, effectiveType, ortho);
  if (ortho) return raw;

  const denom = type === 1 ? (kind === 'dct' ? 2 * (N - 1) : 2 * (N + 1)) : 2 * N;
  const shouldDivide = (!inverse && norm === 'forward') || (inverse && norm === 'backward');
  if (shouldDivide) {
    for (let i = 0; i < N; i++) raw[i] /= denom;
  }
  return raw;
}

function transformRealAxis(
  buf: NdRealBuffer,
  axis: number,
  targetLen: number,
  kind: 'dct' | 'dst',
  type: DctType,
  norm: FftNorm,
  inverse: boolean
): NdRealBuffer {
  const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
  const outShape = buf.shape.slice();
  outShape[axis] = targetLen;
  const total = outer * targetLen * inner;
  const out = new Float64Array(total);
  if (total === 0) return { shape: outShape, data: out };

  const copyLen = Math.min(axisLen, targetLen);
  const lane = new Float64Array(targetLen);

  for (let o = 0; o < outer; o++) {
    const inOuter = o * axisLen * inner;
    const outOuter = o * targetLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < copyLen; k++) lane[k] = buf.data[inOuter + k * inner + i];
      for (let k = copyLen; k < targetLen; k++) lane[k] = 0;
      const res = realOrthogonal1D(lane, kind, type, norm, inverse);
      for (let k = 0; k < targetLen; k++) out[outOuter + k * inner + i] = res[k];
    }
  }
  return { shape: outShape, data: out };
}

/** Parse positional or options-object arguments for `dct`/`idct`/`dst`/`idst`. */
export function parseDct1DArgs(
  fn: string,
  defaultNorm: FftNorm,
  arg1?: DctType | DctOptions,
  arg2?: number | DctOptions,
  arg3?: number,
  arg4?: FftNorm
): { type: DctType; n?: number; axis?: number; norm: FftNorm } {
  let typeRaw: unknown;
  let nRaw: unknown;
  let axisRaw: unknown;
  let normRaw: unknown;

  if (isPlainObject(arg1)) {
    typeRaw = arg1.type;
    nRaw = arg1.n;
    axisRaw = arg1.axis;
    normRaw = arg1.norm;
  } else {
    typeRaw = arg1;
    if (isPlainObject(arg2)) {
      if (arg2.type !== undefined && typeRaw === undefined) typeRaw = arg2.type;
      nRaw = arg2.n;
      axisRaw = arg2.axis;
      normRaw = arg2.norm;
    } else {
      nRaw = arg2;
      axisRaw = arg3;
      normRaw = arg4;
    }
  }

  const type = parseDctType(fn, typeRaw);
  const n = checkNonNegInt(fn, 'n', nRaw);
  let axis: number | undefined;
  if (axisRaw !== undefined) {
    if (typeof axisRaw !== 'number' || !Number.isInteger(axisRaw)) {
      throw new RangeError(`${fn}: axis must be an integer (got ${String(axisRaw)})`);
    }
    axis = axisRaw;
  }
  const norm = normRaw === undefined ? defaultNorm : parseNorm(fn, normRaw);
  return { type, n, axis, norm };
}

/** Run 1-D (single-axis) DCT/IDCT/DST/IDST on a nested array or vector. */
export function runDct1D(
  fn: string,
  x: unknown,
  kind: 'dct' | 'dst',
  inverse: boolean,
  defaultNorm: FftNorm,
  arg1?: DctType | DctOptions,
  arg2?: number | DctOptions,
  arg3?: number,
  arg4?: FftNorm
): unknown {
  const { type, n, axis, norm } = parseDct1DArgs(fn, defaultNorm, arg1, arg2, arg3, arg4);
  if (axis === undefined) {
    const samples = toSamples(fn, x);
    const buf: NdRealBuffer = { shape: [samples.length], data: samples };
    const targetLen = n ?? samples.length;
    const out = transformRealAxis(buf, 0, targetLen, kind, type, norm, inverse);
    return Array.from(out.data);
  }
  const buf = unwrapRealND(fn, x);
  const ax = normalizeSignalAxis(fn, axis, buf.shape.length);
  const targetLen = n ?? buf.shape[ax];
  const out = transformRealAxis(buf, ax, targetLen, kind, type, norm, inverse);
  return reshapeToNested(out.data, out.shape);
}

function parseDctnArgs(
  fn: string,
  arg1?: DctType | DctnOptions,
  arg2?: readonly number[] | DctnOptions,
  arg3?: readonly number[],
  arg4?: FftNorm
): { type: DctType; s?: number[]; axes?: number[]; norm: FftNorm } {
  let typeRaw: unknown;
  let sRaw: unknown;
  let axesRaw: unknown;
  let normRaw: unknown;

  if (isPlainObject(arg1)) {
    typeRaw = arg1.type;
    sRaw = arg1.s;
    axesRaw = arg1.axes;
    normRaw = arg1.norm;
  } else {
    typeRaw = arg1;
    if (isPlainObject(arg2)) {
      if (arg2.type !== undefined && typeRaw === undefined) typeRaw = arg2.type;
      sRaw = arg2.s;
      axesRaw = arg2.axes;
      normRaw = arg2.norm;
    } else {
      sRaw = arg2;
      axesRaw = arg3;
      normRaw = arg4;
    }
  }

  const type = parseDctType(fn, typeRaw);
  let s: number[] | undefined;
  if (sRaw !== undefined) {
    if (!Array.isArray(sRaw)) throw new TypeError(`${fn}: s must be an array of integers`);
    s = sRaw.map((v) => checkNonNegInt(fn, 's element', v)!);
  }
  let axes: number[] | undefined;
  if (axesRaw !== undefined) {
    if (!Array.isArray(axesRaw)) throw new TypeError(`${fn}: axes must be an array of integers`);
    axes = axesRaw.map((v) => {
      if (typeof v !== 'number' || !Number.isInteger(v)) {
        throw new RangeError(`${fn}: axes entries must be integers (got ${String(v)})`);
      }
      return v;
    });
  }
  return { type, s, axes, norm: parseNorm(fn, normRaw) };
}

function runDctND(
  fn: string,
  x: unknown,
  kind: 'dct' | 'dst',
  inverse: boolean,
  arg1?: DctType | DctnOptions,
  arg2?: readonly number[] | DctnOptions,
  arg3?: readonly number[],
  arg4?: FftNorm
): unknown {
  const { type, s, axes, norm } = parseDctnArgs(fn, arg1, arg2, arg3, arg4);
  let buf = unwrapRealND(fn, x);
  const { axes: axList, lengths } = resolveAxesAndShape(fn, buf.shape, s, axes);
  for (let i = 0; i < axList.length; i++) {
    buf = transformRealAxis(buf, axList[i], lengths[i], kind, type, norm, inverse);
  }
  return reshapeToNested(buf.data, buf.shape);
}

/**
 * N-dimensional Discrete Cosine Transform (Types I–IV), matching `scipy.fft.dctn`.
 *
 * Defaults to Type II with `norm = 'backward'` (SciPy convention).
 *
 * @param x - Real N-D input array or Matrix
 * @param typeOrOpts - DCT type (`1 | 2 | 3 | 4`) or `{ type?, s?, axes?, norm? }`
 * @param sOrOpts - Target shape `s` per axis, or `{ s?, axes?, norm? }`
 * @param axes - Axes over which to compute the transform (default: all axes)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns N-D DCT coefficients as nested arrays
 */
export function dctn(
  x: number[],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[];
export function dctn(
  x: number[][],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[][];
export function dctn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown;
export function dctn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown {
  return runDctND('dctn', x, 'dct', false, typeOrOpts, sOrOpts, axes, norm);
}

/**
 * N-dimensional Inverse Discrete Cosine Transform (Types I–IV), matching `scipy.fft.idctn`.
 *
 * Defaults to Type II with `norm = 'backward'` (SciPy convention).
 *
 * @param x - Real N-D DCT coefficients
 * @param typeOrOpts - DCT type (`1 | 2 | 3 | 4`) or `{ type?, s?, axes?, norm? }`
 * @param sOrOpts - Target shape `s` per axis, or `{ s?, axes?, norm? }`
 * @param axes - Axes over which to compute the transform (default: all axes)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Reconstructed N-D real nested array
 */
export function idctn(
  x: number[],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[];
export function idctn(
  x: number[][],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[][];
export function idctn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown;
export function idctn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown {
  return runDctND('idctn', x, 'dct', true, typeOrOpts, sOrOpts, axes, norm);
}

/**
 * N-dimensional Discrete Sine Transform (Types I–IV), matching `scipy.fft.dstn`.
 *
 * Defaults to Type II with `norm = 'backward'` (SciPy convention).
 *
 * @param x - Real N-D input array or Matrix
 * @param typeOrOpts - DST type (`1 | 2 | 3 | 4`) or `{ type?, s?, axes?, norm? }`
 * @param sOrOpts - Target shape `s` per axis, or `{ s?, axes?, norm? }`
 * @param axes - Axes over which to compute the transform (default: all axes)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns N-D DST coefficients as nested arrays
 */
export function dstn(
  x: number[],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[];
export function dstn(
  x: number[][],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[][];
export function dstn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown;
export function dstn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown {
  return runDctND('dstn', x, 'dst', false, typeOrOpts, sOrOpts, axes, norm);
}

/**
 * N-dimensional Inverse Discrete Sine Transform (Types I–IV), matching `scipy.fft.idstn`.
 *
 * Defaults to Type II with `norm = 'backward'` (SciPy convention).
 *
 * @param x - Real N-D DST coefficients
 * @param typeOrOpts - DST type (`1 | 2 | 3 | 4`) or `{ type?, s?, axes?, norm? }`
 * @param sOrOpts - Target shape `s` per axis, or `{ s?, axes?, norm? }`
 * @param axes - Axes over which to compute the transform (default: all axes)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Reconstructed N-D real nested array
 */
export function idstn(
  x: number[],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[];
export function idstn(
  x: number[][],
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): number[][];
export function idstn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown;
export function idstn(
  x: unknown,
  typeOrOpts?: DctType | DctnOptions,
  sOrOpts?: readonly number[] | DctnOptions,
  axes?: readonly number[],
  norm?: FftNorm
): unknown {
  return runDctND('idstn', x, 'dst', true, typeOrOpts, sOrOpts, axes, norm);
}
