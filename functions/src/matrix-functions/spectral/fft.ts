import { Complex } from '@danielsimonjr/mathts-core';
import { arraySize, validate, isFraction, factory } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { runBoxedFft1D, type Fft1DOptions, type FftNorm } from '../../signal/fft-axis-core.js';
import { complexToSplit } from './complex-to-interleaved.js';

// Below this length the recursive path runs, so short inputs keep the values they had before
// the flat kernel existed. From this length on, `fft` calls the flat kernel.
const FAST_FFT_THRESHOLD = 64;

/**
 * Box a split spectrum into `Complex` values. This is the only per-element work after the
 * transform: the result type of `fft` is an array of `Complex`, so the objects are made once,
 * here, from the kernel's own output buffers.
 */
function boxSpectrum(
  real: Float64Array,
  imag: Float64Array,
  complex: (re: number, im?: number) => unknown
): unknown[] {
  const n = real.length;
  const result = new Array<unknown>(n);
  for (let i = 0; i < n; i++) result[i] = complex(real[i], imag[i]);
  return result;
}

// WASM integration for FFT is complex due to complex number format differences
// See note above dependencies array for details

// Type definitions for FFT operations
type ComplexNumber = { re: number; im: number } | number;
/** Complex/number values flow through dynamically-dispatched scalar ops */
type ComplexArray = unknown[];
type ComplexArrayND = unknown;

/** A copy of every nested array level, so a result row never aliases an input row. */
const copyNested = (x: unknown): unknown => (Array.isArray(x) ? x.map(copyNested) : x);
/**
 * True when a value is NaN: a NaN number, or a value whose own `isNaN()` says so (a Complex
 * with a NaN part, a NaN BigNumber).
 */
const isNaNValue = (v: unknown): boolean => {
  if (typeof v === 'number') return v !== v;
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const isNaNMethod = (v as { isNaN?: unknown }).isNaN;
  return typeof isNaNMethod === 'function' && (isNaNMethod as () => boolean).call(v) === true;
};

/** True when any leaf of a nested array is NaN (in either part of a Complex). */
function hasNaN(x: unknown): boolean {
  if (!Array.isArray(x)) return isNaNValue(x);
  // A plain loop: `x.some(hasNaN)` costs a callback per element on a path every call takes.
  // A number is tested in place: a call per number measured 62 ms at 2^20 values, this 4 ms.
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (typeof v === 'number') {
      if (v !== v) return true;
    } else if (hasNaN(v)) return true;
  }
  return false;
}

/**
 * Same shape as the nested array `x`, with every leaf replaced by `map(leaf)`.
 */
const mapLeaves = (x: unknown, map: (leaf: unknown) => unknown): unknown =>
  Array.isArray(x) ? x.map((v) => mapLeaves(v, map)) : map(x);

// The MathJS empty transform raises the engine's stack-limit diagnostic.
function throwEmptyTransformError(): never {
  throw new RangeError('Maximum call stack size exceeded' + ('Bun' in globalThis ? '.' : ''));
}

/** A scalar operation resolved from a typed-function */
type ScalarFn = (...args: unknown[]) => unknown;

interface Matrix {
  _data?: unknown[] | unknown[][];
  _values?: unknown[];
  _index?: number[];
  _ptr?: number[];
  _size: number[];
  _datatype?: string;
  storage(): 'dense' | 'sparse';
  size(): number[];
  getDataType(): string;
  create(data: unknown[], datatype?: string): Matrix;
  clone(): Matrix;
  valueOf(): unknown[] | unknown[][];
}

interface Dependencies {
  typed: TypedFunction;
  matrix: (data: unknown[], storage?: 'dense' | 'sparse') => Matrix;
  addScalar: ScalarFn;
  multiplyScalar: ScalarFn;
  divideScalar: ScalarFn;
  exp: ScalarFn;
  tau: number;
  i: ComplexNumber;
  dotDivide: ScalarFn;
  conj: ScalarFn;
  pow: ScalarFn;
  ceil: ScalarFn;
  log2: ScalarFn;
  complex: (re: number, im?: number) => unknown;
}

// FFT WASM integration note:
// The WASM fft function expects interleaved complex numbers [re, im, re, im, ...]
// while mathjs uses Complex objects with {re, im} properties.
// Full WASM acceleration requires format conversion which may negate benefits
// for small arrays. The existing JavaScript implementation with Chirp-Z transform
// is already well-optimized. WASM acceleration is most beneficial for large
// power-of-2 sized arrays with pure number inputs.

const name = 'fft';
const dependencies = [
  'typed',
  'matrix',
  'addScalar',
  'multiplyScalar',
  'divideScalar',
  'exp',
  'tau',
  'i',
  'dotDivide',
  'conj',
  'pow',
  'ceil',
  'log2',
  'complex',
];

function buildFft(
  {
    typed,
    matrix: _matrix,
    addScalar,
    multiplyScalar,
    divideScalar,
    exp,
    tau,
    i: I,
    dotDivide,
    conj,
    pow,
    ceil,
    log2,
    complex,
  }: Dependencies,
  boxedFft1D?: typeof runBoxedFft1D
) {
  const extended = boxedFft1D !== undefined;
  /**
   * Final shaping of a spectrum.
   *
   * - A NaN anywhere in the input makes every bin NaN in BOTH parts. The radix-2 recursion
   *   left imaginary parts of 0, 2, 0, -2 beside a NaN real part for short inputs, while
   *   inputs of 64 or more values (flat kernel) gave NaN in both. One rule now holds for
   *   every length (#1010).
   * - A one-element transform (every axis of length 1) returns its input value unchanged
   *   from the recursion base case, which can be a plain number. Every bin of the public
   *   result is a Complex (#1010). A BigNumber, a Fraction or a numeric string becomes a
   *   Complex too, as a longer input does. Other values (a Unit, a bigint, a boolean) stay as they are: a
   *   longer input of those either keeps no Complex meaning or throws. A transform along any longer axis already makes every
   *   bin a Complex, so only a result of one element is mapped.
   *
   * @param input  The nested input data
   * @param result The spectrum of `input`
   * @param size   The size of `input`, one entry per axis
   */
  function finish(input: unknown, result: unknown, size: number[]): unknown {
    // The selected compatibility factory exposes the scalar identity transform.
    if (!extended && size.every((n) => n === 1)) return result;
    if (hasNaN(input)) return mapLeaves(result, () => complex(NaN, NaN));
    if (size.some((n) => n !== 1)) return result;
    return mapLeaves(result, (v) =>
      typeof v === 'number'
        ? complex(v, 0)
        : isBigNumber(v) || isFraction(v) || typeof v === 'string'
          ? addScalar(v, complex(0, 0))
          : v
    );
  }

  /**
   * Calculate N-dimensional Fourier transform
   *
   * Syntax:
   *
   *     math.fft(arr)
   *
   * Examples:
   *
   *    math.fft([[1, 0], [1, 0]]) // returns [[{re:2, im:0}, {re:2, im:0}], [{re:0, im:0}, {re:0, im:0}]]
   *
   *
   * See Also:
   *
   *      ifft
   *
   * @param {Array | Matrix} arr    An array or matrix
   * @return {Array | Matrix}       N-dimensional Fourier transformation of the array
   */
  return typed(name, {
    Array: function (arr: ComplexArrayND): unknown {
      const input = arr as unknown[];
      if (input.length >= FAST_FFT_THRESHOLD) {
        const real = new Float64Array(input.length);
        let i = 0;
        let containsNaN = false;
        for (; i < input.length; i++) {
          const value = input[i];
          if (typeof value !== 'number') break;
          real[i] = value;
          if (Number.isNaN(value)) containsNaN = true;
        }
        if (i === input.length) {
          if (containsNaN) return Array.from({ length: i }, () => complex(NaN, NaN));
          const out = fftExactFloat64(real, undefined, false);
          return boxSpectrum(out.real, out.imag, complex);
        }
      }
      // `arraySize` reads the first row only, so `validate` rejects a jagged array
      // (a DimensionError) before any transform runs.
      const size = arraySize(arr);
      validate(arr as unknown[], size);
      // A zero-length dimension has no elements to transform, so the result keeps the shape.
      if (size.includes(0)) {
        if (!extended) throwEmptyTransformError();
        return copyNested(arr);
      }
      return finish(arr, _ndFft(arr), size);
    },
    Matrix: function (matrix: Matrix): Matrix {
      const size = matrix.size();
      if (size.includes(0)) {
        if (!extended) throwEmptyTransformError();
        return matrix.clone();
      }
      const data = matrix.valueOf();
      return matrix.create(finish(data, _ndFft(data), size) as unknown[], matrix._datatype);
    },
    ...(boxedFft1D !== undefined && {
      Float64Array: function (arr: Float64Array): unknown[] {
        const n = arr.length;
        if (n === 0) return [];
        // A plain loop: `arr.some(Number.isNaN)` measured 104 ms at n = 2^20, the loop 7 ms.
        for (let i = 0; i < n; i++) {
          if (arr[i] !== arr[i]) return Array.from({ length: n }, () => complex(NaN, NaN));
        }
        const out = fftExactFloat64(arr, undefined, false);
        return boxSpectrum(out.real, out.imag, complex);
      },
      'Array | Matrix | Float64Array, number | Object': function (
        arr: ComplexArrayND | Matrix | Float64Array,
        nOrOpts: number | Fft1DOptions
      ): unknown {
        const out = boxedFft1D('fft', arr, false, complex, nOrOpts);
        return isMatrixInput(arr) ? arr.create(out) : out;
      },
      'Array | Matrix | Float64Array, number, number | Object': function (
        arr: ComplexArrayND | Matrix | Float64Array,
        n: number,
        axisOrOpts: number | Fft1DOptions
      ): unknown {
        const out = boxedFft1D('fft', arr, false, complex, n, axisOrOpts);
        return isMatrixInput(arr) ? arr.create(out) : out;
      },
      'Array | Matrix | Float64Array, number, number, string': function (
        arr: ComplexArrayND | Matrix | Float64Array,
        n: number,
        axis: number,
        norm: FftNorm
      ): unknown {
        const out = boxedFft1D('fft', arr, false, complex, n, axis, norm);
        return isMatrixInput(arr) ? arr.create(out) : out;
      },
    }),
  });

  function isMatrixInput(value: unknown): value is Matrix {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as { create?: unknown }).create === 'function' &&
      typeof (value as { size?: unknown }).size === 'function'
    );
  }

  /**
   * Perform an N-dimensional Fourier transform
   *
   * @param {Array} arr      The array
   * @return {Array}         resulting array
   */
  function _ndFft(arr: ComplexArrayND): unknown {
    const size = arraySize(arr);
    if (size.length === 1) return _fft(arr as ComplexArray, size[0]);
    // ndFft along dimension 1,...,N-1 then 1dFft along dimension 0
    return _1dFft(
      (arr as unknown[]).map((slice) => _ndFft(slice)),
      0
    );
  }

  /**
   * Perform an 1-dimensional Fourier transform
   *
   * @param {Array} arr      The array
   * @param {number} dim     dimension of the array to perform on
   * @return {Array}         resulting array
   */
  function _1dFft(arr: ComplexArrayND, dim: number): unknown {
    const size = arraySize(arr);
    if (dim !== 0) {
      const result: unknown[] = [];
      for (let i = 0; i < size[0]; i++) {
        result.push(_1dFft((arr as unknown[])[i], dim - 1));
      }
      return result;
    }
    if (size.length === 1) return _fft(arr as ComplexArray);

    function _transpose(arr: unknown[]): unknown[] {
      // Swap first 2 dimensions
      const size = arraySize(arr);
      const result: unknown[] = [];
      for (let j = 0; j < size[1]; j++) {
        const row: unknown[] = [];
        for (let i = 0; i < size[0]; i++) {
          row.push((arr[i] as unknown[])[j]);
        }
        result.push(row);
      }
      return result;
    }

    return _transpose(_1dFft(_transpose(arr as unknown[]), 1) as unknown[]);
  }

  /**
   * Perform an 1-dimensional non-power-of-2 Fourier transform using Chirp-Z Transform
   *
   * @param {Array} arr      The array
   * @return {Array}         resulting array
   */
  function _czt(arr: ComplexArray): ComplexArray {
    const n = arr.length;
    const w = exp(divideScalar(multiplyScalar(-1, multiplyScalar(I, tau)), n));
    const chirp: unknown[] = [];
    for (let i = 1 - n; i < n; i++) {
      chirp.push(pow(w, divideScalar(pow(i, 2), 2)));
    }
    const N2 = pow(2, ceil(log2(n + n - 1))) as number;
    const xp: unknown[] = [];
    for (let i = 0; i < n; i++) {
      xp.push(multiplyScalar(arr[i], chirp[n - 1 + i]));
    }
    for (let i = 0; i < N2 - n; i++) {
      xp.push(0);
    }
    const ichirp: unknown[] = [];
    for (let i = 0; i < n + n - 1; i++) {
      ichirp.push(divideScalar(1, chirp[i]));
    }
    for (let i = 0; i < N2 - (n + n - 1); i++) {
      ichirp.push(0);
    }
    const fftXp = _fft(xp);
    const fftIchirp = _fft(ichirp);
    const fftProduct: unknown[] = [];
    for (let i = 0; i < N2; i++) {
      fftProduct.push(multiplyScalar(fftXp[i], fftIchirp[i]));
    }
    const ifftProduct = dotDivide(conj(_ndFft(conj(fftProduct))), N2) as unknown[];
    const ret: unknown[] = [];
    for (let i = n - 1; i < n + n - 1; i++) {
      ret.push(multiplyScalar(ifftProduct[i], chirp[i]));
    }
    return ret;
  }

  /**
   * Perform an 1-dimensional Fourier transform
   *
   * @param {Array} arr      The array
   * @param {number} len     Optional length override
   * @return {Array}         resulting array
   */
  function _fft(arr: ComplexArray, len?: number): ComplexArray {
    const length = len ?? arr.length;
    // Base case for an empty input. Without it, the JS fallback below halves 0 to 0 and
    // recurses on the same empty array forever (#988).
    if (length === 0) return [];
    if (length === 1) return [arr[0]];

    // FAST PATH — 1-D, at least FAST_FFT_THRESHOLD values, plain numeric/Complex data.
    // Power-of-two lengths run the radix-2 core. Other lengths run Bluestein, the same
    // kernel (`fftExactFloat64`) as the `Float64Array` signature, so `fft(number[])` and
    // `fft(Float64Array)` give bit-identical spectra.
    //
    // The recursive fallback below is a Cooley-Tukey built out of ARRAY SPREADS
    // (`[..._fft(even), ..._fft(odd)]`) whose scalar arithmetic goes through
    // typed-function dispatch on Complex objects. Measured, n=2^18:
    //
    //   recursive Complex path   14889 ms
    //   flat Float64Array core      33 ms      <- same transform, ~300x
    //
    // This used to route to the AssemblyScript WASM kernel instead, which is itself
    // ~6x SLOWER than the flat JS core (1039 ms vs 170 ms at n=2^20) — so the "fast
    // path" was a pessimisation on top of a pessimisation. It now uses the core that
    // `parallelFFT` uses.
    //
    // `complexToSplit` returns null for anything it cannot represent as f64
    // (BigNumber, Fraction, Unit), so those fall through to the general path below
    // and keep their exact semantics.
    // NOTE the guard. This used to read `len === undefined`, intended as "top-level call
    // only" — but `_ndFft` ALWAYS passes `len` for the 1-D case (`_fft(arr, size[0])`),
    // so the condition was never true and the fast path was DEAD. That is why the public
    // `fft` took ~15 s at n=2^18: it always fell through to the recursive Complex path.
    // Every call site passes `len === arr.length` (the recursion halves both together),
    // so the honest guard is simply "are we transforming the whole array".
    if (length === arr.length && length >= FAST_FFT_THRESHOLD) {
      const split = complexToSplit(arr);
      if (split) {
        const out = fftExactFloat64(split.real, split.imag, false);
        return boxSpectrum(out.real, out.imag, complex);
      }
    }

    // JavaScript fallback
    if (length % 2 === 0) {
      const ret: unknown[] = [
        ..._fft(
          arr.filter((_, i) => i % 2 === 0),
          length / 2
        ),
        ..._fft(
          arr.filter((_, i) => i % 2 === 1),
          length / 2
        ),
      ];
      for (let k = 0; k < length / 2; k++) {
        const p = ret[k];
        const q = multiplyScalar(
          ret[k + length / 2],
          exp(multiplyScalar(multiplyScalar(tau, I), divideScalar(-k, length)))
        );
        ret[k] = addScalar(p, q);
        ret[k + length / 2] = addScalar(p, multiplyScalar(-1, q));
      }
      return ret;
    } else {
      // use chirp-z transform for non-power-of-2 FFT
      return _czt(arr);
    }
    // throw new Error('Can only calculate FFT of power-of-two size')
  }
}

export const createFft = /* #__PURE__ */ factory(name, dependencies, (deps: Dependencies) =>
  buildFft(deps, runBoxedFft1D)
);

export const createSelectedFft = /* #__PURE__ */ factory(
  name,
  dependencies.filter((dependency) => dependency !== 'complex'),
  (deps: Omit<Dependencies, 'complex'>) =>
    buildFft({ ...deps, complex: (re, im) => new Complex(re, im) }, undefined)
);
