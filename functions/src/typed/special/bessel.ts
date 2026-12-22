/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped, Complex, type BigNumber, type Fraction } from '@danielsimonjr/mathts-core';
import {
  besselJCx,
  besselYCx,
  besselICx,
  besselKCx,
  besselJeCx,
  besselYeCx,
  besselIeCx,
  besselKeCx,
  besselJeScalar,
  besselYeScalar,
  besselIeScalar,
  besselKeScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from '../fast-paths/parallel-map.js';
import { numberLiteral, type registerWorkerKernels } from '../fast-paths/worker-kernels.js';
import {
  _lgamma,
  sinPiScalar,
  cosPiScalar,
  besselJ0Series,
  besselJ1Series,
  besselY0Series,
  besselY1Series,
  besselJRealOrder,
  besselYRealOrder,
  besselHankelReal,
  besselGammaAux,
  besselJYTemme,
  besselJYLarge,
  besselUniformJY,
  besselJSeriesReal,
  besselYTemmeSmall,
  besselYTemmeStart,
  besselYUpward,
  besselCF1,
  besselJUnderflows,
  besselYLogBound,
  rgammaScalar,
  airyUCoeffs,
  airyAsymPQ,
  airyScalar,
  besselIScalar,
  besselIPlan,
  besselIPositive,
  besselKGate,
  besselKReal,
  besselKScalar,
  besselUniformExponent,
  besselJ0Scalar,
  besselJ1Scalar,
  besselY0Scalar,
  besselY1Scalar,
  besselJScalar,
  besselYScalar,
  airyAiScalar,
  airyBiScalar,
} from '../../wasm/special/scalars.js';
import {
  WASM_SPECIAL_THRESHOLD,
  besselJ0Dispatch,
  besselJ1Dispatch,
  besselJDispatch,
  besselY0Dispatch,
  besselY1Dispatch,
  besselYDispatch,
  assertBesselArrayWork,
  assertBesselIArrayWork,
  assertBesselKArrayWork,
} from '../../wasm/special/wasm-bridge.js';

/** 64-bit float (default for decimals) */
type f64 = number;
type RealScalarInput = number | bigint | Fraction | BigNumber;

function toRealNumber(x: RealScalarInput): f64 {
  if (typeof x === 'number') return x;
  if (typeof x === 'bigint') return Number(x);
  return x.toNumber();
}

function toCx(v: number | Complex): Cx {
  return typeof v === 'number' ? { re: v, im: 0 } : { re: v.re, im: v.im };
}

function fromCx(c: Cx): Complex {
  return new Complex(c.re, c.im);
}

/** Validate MATLAB-compatible Bessel scale flag (`0 | false` unscaled, `1 | true` scaled). */
function resolveBesselScale(name: string, scale: number | boolean): boolean {
  if (typeof scale === 'boolean') return scale;
  if (scale === 0) return false;
  if (scale === 1) return true;
  if (Number.isNaN(scale)) return false;
  throw new RangeError(`${name}: scale must be 0, 1, false, or true (got ${scale})`);
}

// =============================================================================
// Bessel Functions
// =============================================================================

/**
 * Bessel function of the first kind, order 0: J0(x).
 *
 * Supports real numbers, `Complex` values, and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns J0(x)
 */
export const besselJ0 = mathTyped('besselJ0', {
  number: besselJ0Scalar,
  bigint: (x: bigint): f64 => besselJ0Scalar(Number(x)),
  Fraction: (x: Fraction): f64 => besselJ0Scalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => besselJ0Scalar(x.toNumber()),
  Complex: (z: Complex): Complex => fromCx(besselJCx({ re: 0, im: 0 }, toCx(z))),
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJ0Dispatch(x);
    }
    return f64Unary(x, besselJ0Scalar);
  },
});

/**
 * Bessel function of the first kind, order 1: J1(x).
 *
 * Supports real numbers, `Complex` values, and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns J1(x)
 */
export const besselJ1 = mathTyped('besselJ1', {
  number: besselJ1Scalar,
  bigint: (x: bigint): f64 => besselJ1Scalar(Number(x)),
  Fraction: (x: Fraction): f64 => besselJ1Scalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => besselJ1Scalar(x.toNumber()),
  Complex: (z: Complex): Complex => fromCx(besselJCx({ re: 1, im: 0 }, toCx(z))),
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJ1Dispatch(x);
    }
    return f64Unary(x, besselJ1Scalar);
  },
});

/**
 * Bessel function of the second kind, order 0: Y0(x).
 *
 * Supports real numbers, `Complex` values, and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns Y0(x)
 */
export const besselY0 = mathTyped('besselY0', {
  number: besselY0Scalar,
  bigint: (x: bigint): f64 => besselY0Scalar(Number(x)),
  Fraction: (x: Fraction): f64 => besselY0Scalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => besselY0Scalar(x.toNumber()),
  Complex: (z: Complex): Complex => fromCx(besselYCx({ re: 0, im: 0 }, toCx(z))),
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselY0Dispatch(x);
    }
    return f64Unary(x, besselY0Scalar);
  },
});

/**
 * Bessel function of the second kind, order 1: Y1(x).
 *
 * Supports real numbers, `Complex` values, and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns Y1(x)
 */
export const besselY1 = mathTyped('besselY1', {
  number: besselY1Scalar,
  bigint: (x: bigint): f64 => besselY1Scalar(Number(x)),
  Fraction: (x: Fraction): f64 => besselY1Scalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => besselY1Scalar(x.toNumber()),
  Complex: (z: Complex): Complex => fromCx(besselYCx({ re: 1, im: 0 }, toCx(z))),
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselY1Dispatch(x);
    }
    return f64Unary(x, besselY1Scalar);
  },
});

/**
 * Bessel function of the first kind `J_nu(z)` for real or complex order `nu` and argument `z`,
 * with optional MATLAB-compatible scale flag (`0`/`false` unscaled, `1`/`true` for `exp(-|Im(z)|)*J_nu(z)`).
 */
export const besselJ = mathTyped('besselJ', {
  'number, number': besselJScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselJScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselJScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselJScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselJCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselJCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselJCx(toCx(n), toCx(z))),
  'number, number, number | boolean': (n: f64, x: f64, scale: f64 | boolean): f64 => {
    if (Number.isNaN(n) || Number.isNaN(x) || (typeof scale === 'number' && Number.isNaN(scale))) {
      return NaN;
    }
    return resolveBesselScale('besselJ', scale) ? besselJeScalar(n, x) : besselJScalar(n, x);
  },
  'number, Complex, number | boolean': (n: f64, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselJ', scale)
      ? fromCx(besselJeCx(toCx(n), toCx(z)))
      : fromCx(besselJCx(toCx(n), toCx(z)));
  },
  'Complex, number, number | boolean': (n: Complex, x: f64, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselJ', scale)
      ? fromCx(besselJeCx(toCx(n), toCx(x)))
      : fromCx(besselJCx(toCx(n), toCx(x)));
  },
  'Complex, Complex, number | boolean': (n: Complex, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselJ', scale)
      ? fromCx(besselJeCx(toCx(n), toCx(z)))
      : fromCx(besselJCx(toCx(n), toCx(z)));
  },
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselJ', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJDispatch(n, x);
    }
    return f64Unary(x, (v) => besselJScalar(n, v));
  },
  'number, Float64Array, number | boolean': (
    n: f64,
    x: Float64Array,
    scale: f64 | boolean
  ): Float64Array => {
    if (resolveBesselScale('besselJ', scale)) return f64Unary(x, (v) => besselJeScalar(n, v));
    assertBesselArrayWork('besselJ', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) return besselJDispatch(n, x);
    return f64Unary(x, (v) => besselJScalar(n, v));
  },
});

/**
 * Exponentially scaled Bessel function of the first kind `jve(nu, z) = exp(-|Im(z)|) * J_nu(z)`,
 * matching `scipy.special.jve`.
 */
export const besselJe = mathTyped('besselJe', {
  'number, number': besselJeScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselJeScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselJeScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselJeScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselJeCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselJeCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselJeCx(toCx(n), toCx(z))),
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => besselJeScalar(n, v)),
});

/**
 * Bessel function of the second kind `Y_nu(z)` for real or complex order `nu` and argument `z`,
 * with optional MATLAB-compatible scale flag (`0`/`false` unscaled, `1`/`true` for `exp(-|Im(z)|)*Y_nu(z)`).
 */
export const besselY = mathTyped('besselY', {
  'number, number': besselYScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselYScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselYScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselYScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselYCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselYCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselYCx(toCx(n), toCx(z))),
  'number, number, number | boolean': (n: f64, x: f64, scale: f64 | boolean): f64 => {
    if (Number.isNaN(n) || Number.isNaN(x) || (typeof scale === 'number' && Number.isNaN(scale))) {
      return NaN;
    }
    return resolveBesselScale('besselY', scale) ? besselYeScalar(n, x) : besselYScalar(n, x);
  },
  'number, Complex, number | boolean': (n: f64, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselY', scale)
      ? fromCx(besselYeCx(toCx(n), toCx(z)))
      : fromCx(besselYCx(toCx(n), toCx(z)));
  },
  'Complex, number, number | boolean': (n: Complex, x: f64, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselY', scale)
      ? fromCx(besselYeCx(toCx(n), toCx(x)))
      : fromCx(besselYCx(toCx(n), toCx(x)));
  },
  'Complex, Complex, number | boolean': (n: Complex, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselY', scale)
      ? fromCx(besselYeCx(toCx(n), toCx(z)))
      : fromCx(besselYCx(toCx(n), toCx(z)));
  },
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselY', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselYDispatch(n, x);
    }
    return f64Unary(x, (v) => besselYScalar(n, v));
  },
  'number, Float64Array, number | boolean': (
    n: f64,
    x: Float64Array,
    scale: f64 | boolean
  ): Float64Array => {
    if (resolveBesselScale('besselY', scale)) return f64Unary(x, (v) => besselYeScalar(n, v));
    assertBesselArrayWork('besselY', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) return besselYDispatch(n, x);
    return f64Unary(x, (v) => besselYScalar(n, v));
  },
});

/**
 * Exponentially scaled Bessel function of the second kind `yve(nu, z) = exp(-|Im(z)|) * Y_nu(z)`,
 * matching `scipy.special.yve`.
 */
export const besselYe = mathTyped('besselYe', {
  'number, number': besselYeScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselYeScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselYeScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselYeScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselYeCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselYeCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselYeCx(toCx(n), toCx(z))),
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => besselYeScalar(n, v)),
});

/**
 * Modified Bessel function of the first kind `I_nu(z)` for real or complex order `nu` and argument `z`,
 * with optional MATLAB-compatible scale flag (`0`/`false` unscaled, `1`/`true` for `exp(-|Re(z)|)*I_nu(z)`).
 */
export const besselI = mathTyped('besselI', {
  'number, number': besselIScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselIScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselIScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselIScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselICx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselICx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselICx(toCx(n), toCx(z))),
  'number, number, number | boolean': (n: f64, x: f64, scale: f64 | boolean): f64 => {
    if (Number.isNaN(n) || Number.isNaN(x) || (typeof scale === 'number' && Number.isNaN(scale))) {
      return NaN;
    }
    return resolveBesselScale('besselI', scale) ? besselIeScalar(n, x) : besselIScalar(n, x);
  },
  'number, Complex, number | boolean': (n: f64, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselI', scale)
      ? fromCx(besselIeCx(toCx(n), toCx(z)))
      : fromCx(besselICx(toCx(n), toCx(z)));
  },
  'Complex, number, number | boolean': (n: Complex, x: f64, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselI', scale)
      ? fromCx(besselIeCx(toCx(n), toCx(x)))
      : fromCx(besselICx(toCx(n), toCx(x)));
  },
  'Complex, Complex, number | boolean': (n: Complex, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselI', scale)
      ? fromCx(besselIeCx(toCx(n), toCx(z)))
      : fromCx(besselICx(toCx(n), toCx(z)));
  },
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselIArrayWork(n, x);
    return f64Unary(x, (v) => besselIScalar(n, v));
  },
  'number, Float64Array, number | boolean': (
    n: f64,
    x: Float64Array,
    scale: f64 | boolean
  ): Float64Array => {
    if (resolveBesselScale('besselI', scale)) return f64Unary(x, (v) => besselIeScalar(n, v));
    assertBesselIArrayWork(n, x);
    return f64Unary(x, (v) => besselIScalar(n, v));
  },
});

/**
 * Exponentially scaled modified Bessel function of the first kind `ive(nu, z) = exp(-|Re(z)|) * I_nu(z)`,
 * matching `scipy.special.ive` and MATLAB `besseli(nu, z, 1)`.
 */
export const besselIe = mathTyped('besselIe', {
  'number, number': besselIeScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselIeScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselIeScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselIeScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselIeCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselIeCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselIeCx(toCx(n), toCx(z))),
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => besselIeScalar(n, v)),
});

/**
 * Modified Bessel function of the second kind `K_nu(z)` for real or complex order `nu` and argument `z`,
 * with optional MATLAB-compatible scale flag (`0`/`false` unscaled, `1`/`true` for `exp(z)*K_nu(z)`).
 */
export const besselK = mathTyped('besselK', {
  'number, number': besselKScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselKScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselKScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselKScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselKCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselKCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselKCx(toCx(n), toCx(z))),
  'number, number, number | boolean': (n: f64, x: f64, scale: f64 | boolean): f64 => {
    if (Number.isNaN(n) || Number.isNaN(x) || (typeof scale === 'number' && Number.isNaN(scale))) {
      return NaN;
    }
    return resolveBesselScale('besselK', scale) ? besselKeScalar(n, x) : besselKScalar(n, x);
  },
  'number, Complex, number | boolean': (n: f64, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselK', scale)
      ? fromCx(besselKeCx(toCx(n), toCx(z)))
      : fromCx(besselKCx(toCx(n), toCx(z)));
  },
  'Complex, number, number | boolean': (n: Complex, x: f64, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselK', scale)
      ? fromCx(besselKeCx(toCx(n), toCx(x)))
      : fromCx(besselKCx(toCx(n), toCx(x)));
  },
  'Complex, Complex, number | boolean': (n: Complex, z: Complex, scale: f64 | boolean): Complex => {
    if (typeof scale === 'number' && Number.isNaN(scale)) return new Complex(NaN, NaN);
    return resolveBesselScale('besselK', scale)
      ? fromCx(besselKeCx(toCx(n), toCx(z)))
      : fromCx(besselKCx(toCx(n), toCx(z)));
  },
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselKArrayWork(n, x);
    return f64Unary(x, (v) => besselKScalar(n, v));
  },
  'number, Float64Array, number | boolean': (
    n: f64,
    x: Float64Array,
    scale: f64 | boolean
  ): Float64Array => {
    if (resolveBesselScale('besselK', scale)) return f64Unary(x, (v) => besselKeScalar(n, v));
    assertBesselKArrayWork(n, x);
    return f64Unary(x, (v) => besselKScalar(n, v));
  },
});

/**
 * Exponentially scaled modified Bessel function of the second kind `kve(nu, z) = exp(z) * K_nu(z)`,
 * matching `scipy.special.kve` and MATLAB `besselk(nu, z, 1)`.
 */
export const besselKe = mathTyped('besselKe', {
  'number, number': besselKeScalar,
  'bigint | Fraction | BigNumber, number': (n: RealScalarInput, x: f64): f64 =>
    besselKeScalar(toRealNumber(n), x),
  'number, bigint | Fraction | BigNumber': (n: f64, x: RealScalarInput): f64 =>
    besselKeScalar(n, toRealNumber(x)),
  'bigint | Fraction | BigNumber, bigint | Fraction | BigNumber': (
    n: RealScalarInput,
    x: RealScalarInput
  ): f64 => besselKeScalar(toRealNumber(n), toRealNumber(x)),
  'number, Complex': (n: f64, z: Complex): Complex => fromCx(besselKeCx(toCx(n), toCx(z))),
  'Complex, number': (n: Complex, x: f64): Complex => fromCx(besselKeCx(toCx(n), toCx(x))),
  'Complex, Complex': (n: Complex, z: Complex): Complex => fromCx(besselKeCx(toCx(n), toCx(z))),
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => besselKeScalar(n, v)),
});

export default {
  besselJ0: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ0Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJ0Scalar,
        ],
        '(x) => besselJ0Scalar(x)'
      ),
  ],
  besselJ1: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ1Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJ1Scalar,
        ],
        '(x) => besselJ1Scalar(x)'
      ),
  ],
  besselY0: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ0Series,
          besselY0Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselY0Scalar,
        ],
        '(x) => besselY0Scalar(x)'
      ),
  ],
  besselY1: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ1Series,
          besselY1Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselY1Scalar,
        ],
        '(x) => besselY1Scalar(x)'
      ),
  ],
  besselJ: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          besselJ0Series,
          besselJ1Series,
          besselJ0Scalar,
          besselJ1Scalar,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          besselJYLarge,
          airyUCoeffs,
          airyAsymPQ,
          airyScalar,
          airyAiScalar,
          airyBiScalar,
          besselUniformJY,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJSeriesReal,
          besselJUnderflows,
          besselYLogBound,
          besselJRealOrder,
          besselJScalar,
        ],
        `(x) => besselJScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselY: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          besselJ0Series,
          besselJ1Series,
          besselY0Series,
          besselY1Series,
          besselJ0Scalar,
          besselJ1Scalar,
          besselY0Scalar,
          besselY1Scalar,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          besselJYLarge,
          airyUCoeffs,
          airyAsymPQ,
          airyScalar,
          airyAiScalar,
          airyBiScalar,
          besselUniformJY,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJSeriesReal,
          besselYTemmeSmall,
          besselJUnderflows,
          besselYLogBound,
          besselJRealOrder,
          besselYRealOrder,
          besselYScalar,
        ],
        `(x) => besselYScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselI: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          sinPiScalar,
          _lgamma,
          rgammaScalar,
          besselGammaAux,
          besselUniformExponent,
          besselKGate,
          besselKReal,
          besselIPlan,
          besselIPositive,
          besselIScalar,
        ],
        `(x) => besselIScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselK: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [besselGammaAux, besselUniformExponent, besselKGate, besselKReal, besselKScalar],
        `(x) => besselKScalar(${numberLiteral(n)}, x)`
      ),
  ],
} satisfies Parameters<typeof registerWorkerKernels>[0];
