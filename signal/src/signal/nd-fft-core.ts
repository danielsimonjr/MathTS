/**
 * Shared N-dimensional FFT / RFFT / HFFT engine built on {@link fftExactFloat64}.
 *
 * Powers `rfft`, `irfft`, `fftn`, `ifftn`, `fft2`, `ifft2`, `rfft2`, `irfft2`,
 * `rfftn`, `irfftn`, `hfft`, `ihfft`, `hfft2`, `ihfft2`, `hfftn`, and `ihfftn`
 * with unified `n`/`s`, `axis`/`axes`, and `norm` (`'backward' | 'ortho' | 'forward'`)
 * handling matching `numpy.fft` / `scipy.fft`.
 *
 * Internal. Not exported directly from the package barrel.
 *
 * @packageDocumentation
 */
import { fftExactFloat64 } from './transforms/fft-core-f64.js';
import {
  axisStrides,
  checkNonNegInt,
  isPlainObject,
  normalizeSignalAxis,
  normScale,
  parseNorm,
  transformAxisComplex,
  unwrapComplexND,
  unwrapRealND,
  type ComplexSplit,
  type FftNorm,
  type NdComplexBuffer,
  type NdRealBuffer,
} from './fft-axis-core.js';

export {
  axisStrides,
  boxComplexND,
  checkNonNegInt,
  inferShape,
  isPlainObject,
  normalizeSignalAxis,
  normScale,
  parseFft1DArgs,
  parseNorm,
  runBoxedFft1D,
  shapeSize,
  transformAxisComplex,
  unwrapComplexND,
  unwrapRealND,
  unwrapToNestedArray,
  type ComplexSplit,
  type Fft1DOptions,
  type FftNorm,
  type NdComplexBuffer,
  type NdRealBuffer,
} from './fft-axis-core.js';

/** Options for N-D / 2-D Fourier transforms (`fftn`, `ifftn`, `fft2`, `ifft2`, `rfft2`, `irfft2`, `rfftn`, `irfftn`, `hfft2`, `ihfft2`, `hfftn`, `ihfftn`). */
export interface FftNDOptions {
  /** Shape (lengths) of each transformed axis (zero-padded or cropped). */
  s?: readonly number[];
  /** Axes over which to compute the transform. */
  axes?: readonly number[];
  /** Normalization mode: `'backward'` (default), `'ortho'`, or `'forward'`. */
  norm?: FftNorm;
}

/** Swap `'backward'` and `'forward'` norms (used by Hermitian transforms `hfft*`/`ihfft*`). */
export function swapNorm(norm: FftNorm): FftNorm {
  if (norm === 'backward') return 'forward';
  if (norm === 'forward') return 'backward';
  return 'ortho';
}

/** Parse positional or options-object arguments for N-D / 2-D FFT family functions. */
export function parseFftNDArgs(
  fn: string,
  arg1?: readonly number[] | FftNDOptions,
  arg2?: readonly number[] | FftNDOptions,
  arg3?: FftNorm
): { s?: number[]; axes?: number[]; norm: FftNorm } {
  let sRaw: unknown;
  let axesRaw: unknown;
  let normRaw: unknown;

  if (isPlainObject(arg1)) {
    sRaw = arg1.s;
    axesRaw = arg1.axes;
    normRaw = arg1.norm;
  } else {
    sRaw = arg1;
    if (isPlainObject(arg2)) {
      if (arg2.s !== undefined && sRaw === undefined) sRaw = arg2.s;
      axesRaw = arg2.axes;
      normRaw = arg2.norm;
    } else {
      axesRaw = arg2;
      normRaw = arg3;
    }
  }

  let s: number[] | undefined;
  if (sRaw !== undefined) {
    if (!Array.isArray(sRaw)) {
      throw new TypeError(`${fn}: s must be an array of non-negative integers`);
    }
    s = sRaw.map((v) => checkNonNegInt(fn, 's element', v)!);
  }

  let axes: number[] | undefined;
  if (axesRaw !== undefined) {
    if (!Array.isArray(axesRaw)) {
      throw new TypeError(`${fn}: axes must be an array of integers`);
    }
    axes = axesRaw.map((v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: axes entries must be integers (got ${typeof v})`);
      }
      if (!Number.isInteger(v)) {
        throw new RangeError(`${fn}: axes entries must be integers (got ${v})`);
      }
      return v;
    });
  }

  return { s, axes, norm: parseNorm(fn, normRaw) };
}

/** Reshape a flat row-major `Float64Array` into nested JS arrays matching `shape`. */
export function reshapeToNested(data: Float64Array, shape: readonly number[]): unknown {
  if (shape.length === 0) return data[0];
  let offset = 0;
  function build(depth: number): unknown[] {
    const len = shape[depth];
    if (depth === shape.length - 1) {
      const out = new Array<number>(len);
      for (let i = 0; i < len; i++) out[i] = data[offset++];
      return out;
    }
    const out = new Array<unknown>(len);
    for (let i = 0; i < len; i++) out[i] = build(depth + 1);
    return out;
  }
  return build(0);
}

/** Resolve `(s, axes)` against `inShape`, validating bounds and uniqueness. */
export function resolveAxesAndShape(
  fn: string,
  inShape: readonly number[],
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  defaultLastAxes?: number
): { axes: number[]; lengths: number[] } {
  const ndim = inShape.length;
  let resolvedAxes: number[];

  if (axes !== undefined) {
    resolvedAxes = axes.map((a) => normalizeSignalAxis(fn, a, ndim));
    const seen = new Set<number>();
    for (const a of resolvedAxes) {
      if (seen.has(a)) {
        throw new RangeError(`${fn}: duplicate axis ${a}`);
      }
      seen.add(a);
    }
    if (s !== undefined && s.length !== resolvedAxes.length) {
      throw new RangeError(
        `${fn}: shape s (length ${s.length}) and axes (length ${resolvedAxes.length}) must have the same length`
      );
    }
  } else if (s !== undefined) {
    if (s.length > ndim) {
      throw new RangeError(
        `${fn}: shape s has ${s.length} entries, exceeding ${ndim}-D input rank`
      );
    }
    resolvedAxes = Array.from({ length: s.length }, (_, i) => ndim - s.length + i);
  } else if (defaultLastAxes !== undefined) {
    if (ndim < defaultLastAxes) {
      throw new RangeError(`${fn}: expected at least ${defaultLastAxes}-D input (got ${ndim}-D)`);
    }
    resolvedAxes = Array.from({ length: defaultLastAxes }, (_, i) => ndim - defaultLastAxes + i);
  } else {
    resolvedAxes = Array.from({ length: ndim }, (_, i) => i);
  }

  const lengths = resolvedAxes.map((ax, idx) => (s !== undefined ? s[idx] : inShape[ax]));
  return { axes: resolvedAxes, lengths };
}

/** Transform a single real axis into its Hermitian half-spectrum (`floor(n/2)+1` bins). */
export function transformAxisRfft(
  buf: NdRealBuffer,
  axis: number,
  targetLen: number,
  norm: FftNorm
): NdComplexBuffer {
  const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
  const outAxisLen = targetLen === 0 ? 0 : Math.floor(targetLen / 2) + 1;
  const outShape = buf.shape.slice();
  outShape[axis] = outAxisLen;
  const total = outer * outAxisLen * inner;
  const outRe = new Float64Array(total);
  const outIm = new Float64Array(total);
  if (total === 0) return { shape: outShape, re: outRe, im: outIm };

  const scale = normScale(targetLen, norm, false);
  const copyLen = Math.min(axisLen, targetLen);
  const lane = new Float64Array(targetLen);

  for (let o = 0; o < outer; o++) {
    const inOuter = o * axisLen * inner;
    const outOuter = o * outAxisLen * inner;
    for (let i = 0; i < inner; i++) {
      let hasNaN = false;
      for (let k = 0; k < copyLen; k++) {
        const v = buf.data[inOuter + k * inner + i];
        lane[k] = v;
        if (v !== v) hasNaN = true;
      }
      for (let k = copyLen; k < targetLen; k++) lane[k] = 0;

      if (hasNaN) {
        for (let k = 0; k < outAxisLen; k++) {
          const outIdx = outOuter + k * inner + i;
          outRe[outIdx] = NaN;
          outIm[outIdx] = NaN;
        }
      } else {
        const spec = fftExactFloat64(lane, undefined, false);
        for (let k = 0; k < outAxisLen; k++) {
          const outIdx = outOuter + k * inner + i;
          outRe[outIdx] = spec.real[k] * scale;
          outIm[outIdx] = spec.imag[k] * scale;
        }
      }
    }
  }

  return { shape: outShape, re: outRe, im: outIm };
}

/** Inverse-transform a Hermitian half-spectrum axis back to a real axis of length `targetLen`. */
export function transformAxisIrfft(
  buf: NdComplexBuffer,
  axis: number,
  targetLen: number,
  norm: FftNorm
): NdRealBuffer {
  const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
  const outShape = buf.shape.slice();
  outShape[axis] = targetLen;
  const total = outer * targetLen * inner;
  const out = new Float64Array(total);
  if (total === 0) return { shape: outShape, data: out };

  const scale = normScale(targetLen, norm, true);
  const halfLen = Math.floor(targetLen / 2) + 1;
  const copyLen = Math.min(axisLen, halfLen);
  const fullRe = new Float64Array(targetLen);
  const fullIm = new Float64Array(targetLen);

  for (let o = 0; o < outer; o++) {
    const inOuter = o * axisLen * inner;
    const outOuter = o * targetLen * inner;
    for (let i = 0; i < inner; i++) {
      let hasNaN = false;
      for (let k = 0; k < copyLen; k++) {
        const idx = inOuter + k * inner + i;
        const r = buf.re[idx];
        const m = buf.im[idx];
        fullRe[k] = r;
        // NumPy/SciPy ignore imaginary parts of DC (k=0) and Nyquist (k=n/2 when n is even).
        const isRealBin = k === 0 || (targetLen % 2 === 0 && k === targetLen / 2);
        fullIm[k] = isRealBin ? 0 : m;
        if (r !== r || (!isRealBin && m !== m)) hasNaN = true;
      }
      for (let k = copyLen; k < halfLen; k++) {
        fullRe[k] = 0;
        fullIm[k] = 0;
      }
      if (hasNaN) {
        for (let k = 0; k < targetLen; k++) out[outOuter + k * inner + i] = NaN;
      } else {
        for (let k = halfLen; k < targetLen; k++) {
          fullRe[k] = fullRe[targetLen - k];
          fullIm[k] = -fullIm[targetLen - k];
        }
        const inv = fftExactFloat64(fullRe, fullIm, true);
        for (let k = 0; k < targetLen; k++) {
          out[outOuter + k * inner + i] = inv.real[k] * scale;
        }
      }
    }
  }

  return { shape: outShape, data: out };
}

/** Negate imaginary parts of a complex buffer in place. */
function conjugateInPlace(buf: NdComplexBuffer): NdComplexBuffer {
  for (let i = 0; i < buf.im.length; i++) buf.im[i] = -buf.im[i];
  return buf;
}

/** Package a complex N-D buffer into `{ re, im }` nested arrays. */
export function packComplexSplit(buf: NdComplexBuffer): ComplexSplit {
  return {
    re: reshapeToNested(buf.re, buf.shape),
    im: reshapeToNested(buf.im, buf.shape),
  };
}

/** Run N-D forward or inverse complex FFT (`fftn`, `ifftn`, `fft2`, `ifft2`). */
export function runFftND(
  fn: string,
  x: unknown,
  inverse: boolean,
  defaultLastAxes: number | undefined,
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  norm: FftNorm
): ComplexSplit {
  let buf = unwrapComplexND(fn, x);
  const { axes: axList, lengths } = resolveAxesAndShape(fn, buf.shape, s, axes, defaultLastAxes);
  for (let i = 0; i < axList.length; i++) {
    buf = transformAxisComplex(buf, axList[i], lengths[i], inverse, norm);
  }
  return packComplexSplit(buf);
}

/** Run 1-D (single-axis) real FFT (`rfft`). */
export function runRfft1D(
  fn: string,
  x: unknown,
  n: number | undefined,
  axis: number | undefined,
  norm: FftNorm
): ComplexSplit {
  const buf = unwrapRealND(fn, x);
  const ax = normalizeSignalAxis(fn, axis ?? -1, buf.shape.length);
  const targetLen = n ?? buf.shape[ax];
  const out = transformAxisRfft(buf, ax, targetLen, norm);
  return packComplexSplit(out);
}

/** Run 1-D (single-axis) inverse real FFT (`irfft`). */
export function runIrfft1D(
  fn: string,
  spec: unknown,
  n: number | undefined,
  axis: number | undefined,
  norm: FftNorm
): unknown {
  const buf = unwrapComplexND(fn, spec);
  const ax = normalizeSignalAxis(fn, axis ?? -1, buf.shape.length);
  const m = buf.shape[ax];
  const targetLen = n ?? (m === 0 ? 0 : 2 * (m - 1));
  if (n === undefined && m === 1) {
    throw new RangeError(
      `${fn}: cannot infer output length for a 1-bin spectrum; pass n explicitly`
    );
  }
  const out = transformAxisIrfft(buf, ax, targetLen, norm);
  return reshapeToNested(out.data, out.shape);
}

/** Run N-D real FFT (`rfft2`, `rfftn`). */
export function runRfftND(
  fn: string,
  x: unknown,
  defaultLastAxes: number | undefined,
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  norm: FftNorm
): ComplexSplit {
  const realBuf = unwrapRealND(fn, x);
  const { axes: axList, lengths } = resolveAxesAndShape(
    fn,
    realBuf.shape,
    s,
    axes,
    defaultLastAxes
  );
  if (axList.length === 0) {
    return packComplexSplit({
      shape: realBuf.shape,
      re: realBuf.data,
      im: new Float64Array(realBuf.data.length),
    });
  }
  const lastIdx = axList.length - 1;
  let buf = transformAxisRfft(realBuf, axList[lastIdx], lengths[lastIdx], norm);
  for (let i = 0; i < lastIdx; i++) {
    buf = transformAxisComplex(buf, axList[i], lengths[i], false, norm);
  }
  return packComplexSplit(buf);
}

/** Run N-D inverse real FFT (`irfft2`, `irfftn`). */
export function runIrfftND(
  fn: string,
  spec: unknown,
  defaultLastAxes: number | undefined,
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  norm: FftNorm
): unknown {
  let buf = unwrapComplexND(fn, spec);
  const { axes: axList, lengths } = resolveAxesAndShape(fn, buf.shape, s, axes, defaultLastAxes);
  if (axList.length === 0) {
    return reshapeToNested(buf.re, buf.shape);
  }
  const lastIdx = axList.length - 1;
  for (let i = 0; i < lastIdx; i++) {
    buf = transformAxisComplex(buf, axList[i], lengths[i], true, norm);
  }
  const lastAx = axList[lastIdx];
  const m = buf.shape[lastAx];
  const targetLen = s !== undefined ? lengths[lastIdx] : m === 0 ? 0 : 2 * (m - 1);
  if (s === undefined && m === 1) {
    throw new RangeError(
      `${fn}: cannot infer last-axis output length for a 1-bin spectrum; pass s explicitly`
    );
  }
  const out = transformAxisIrfft(buf, lastAx, targetLen, norm);
  return reshapeToNested(out.data, out.shape);
}

/** Run 1-D (single-axis) Hermitian FFT (`hfft`): `irfft(conj(x), n, axis, swapNorm(norm))`. */
export function runHfft1D(
  fn: string,
  x: unknown,
  n: number | undefined,
  axis: number | undefined,
  norm: FftNorm
): unknown {
  const buf = conjugateInPlace(unwrapComplexND(fn, x));
  const ax = normalizeSignalAxis(fn, axis ?? -1, buf.shape.length);
  const m = buf.shape[ax];
  const targetLen = n ?? (m === 0 ? 0 : 2 * (m - 1));
  if (n === undefined && m === 1) {
    throw new RangeError(
      `${fn}: cannot infer output length for a 1-element Hermitian input; pass n explicitly`
    );
  }
  const out = transformAxisIrfft(buf, ax, targetLen, swapNorm(norm));
  return reshapeToNested(out.data, out.shape);
}

/** Run 1-D (single-axis) inverse Hermitian FFT (`ihfft`): `conj(rfft(x, n, axis, swapNorm(norm)))`. */
export function runIhfft1D(
  fn: string,
  x: unknown,
  n: number | undefined,
  axis: number | undefined,
  norm: FftNorm
): ComplexSplit {
  const buf = unwrapRealND(fn, x);
  const ax = normalizeSignalAxis(fn, axis ?? -1, buf.shape.length);
  const targetLen = n ?? buf.shape[ax];
  const out = conjugateInPlace(transformAxisRfft(buf, ax, targetLen, swapNorm(norm)));
  return packComplexSplit(out);
}

/** Run N-D Hermitian FFT (`hfft2`, `hfftn`), matching `scipy.fft.hfft2`/`hfftn`. */
export function runHfftND(
  fn: string,
  x: unknown,
  defaultLastAxes: number | undefined,
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  norm: FftNorm
): unknown {
  let buf = unwrapComplexND(fn, x);
  const { axes: axList, lengths } = resolveAxesAndShape(fn, buf.shape, s, axes, defaultLastAxes);
  if (axList.length === 0) {
    return reshapeToNested(buf.re, buf.shape);
  }
  const lastIdx = axList.length - 1;
  for (let i = 0; i < lastIdx; i++) {
    buf = transformAxisComplex(buf, axList[i], lengths[i], false, norm);
  }
  conjugateInPlace(buf);
  const lastAx = axList[lastIdx];
  const m = buf.shape[lastAx];
  const targetLen = s !== undefined ? lengths[lastIdx] : m === 0 ? 0 : 2 * (m - 1);
  if (s === undefined && m === 1) {
    throw new RangeError(
      `${fn}: cannot infer last-axis output length for a 1-element Hermitian input; pass s explicitly`
    );
  }
  const out = transformAxisIrfft(buf, lastAx, targetLen, swapNorm(norm));
  return reshapeToNested(out.data, out.shape);
}

/** Run N-D inverse Hermitian FFT (`ihfft2`, `ihfftn`), matching `scipy.fft.ihfft2`/`ihfftn`. */
export function runIhfftND(
  fn: string,
  x: unknown,
  defaultLastAxes: number | undefined,
  s: readonly number[] | undefined,
  axes: readonly number[] | undefined,
  norm: FftNorm
): ComplexSplit {
  const realBuf = unwrapRealND(fn, x);
  const { axes: axList, lengths } = resolveAxesAndShape(
    fn,
    realBuf.shape,
    s,
    axes,
    defaultLastAxes
  );
  if (axList.length === 0) {
    return packComplexSplit({
      shape: realBuf.shape,
      re: realBuf.data,
      im: new Float64Array(realBuf.data.length),
    });
  }
  const lastIdx = axList.length - 1;
  let buf = conjugateInPlace(
    transformAxisRfft(realBuf, axList[lastIdx], lengths[lastIdx], swapNorm(norm))
  );
  for (let i = 0; i < lastIdx; i++) {
    buf = transformAxisComplex(buf, axList[i], lengths[i], true, norm);
  }
  return packComplexSplit(buf);
}
