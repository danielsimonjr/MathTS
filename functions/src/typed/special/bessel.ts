/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped } from '@danielsimonjr/mathts-core';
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

// ---------------------------------------------------------------------------
// Bessel J0/J1/Y0/Y1 scalars (besselHankelReal, besselJYTemme, besselJ*Series/besselY*Series and
// besselJ0/J1/Y0/Y1/J/Y scalars) live in ../../wasm/special/bessel.ts — single
// source of truth shared with the WASM-bridge JS fallbacks. They stay
// self-contained (inlined literals) so kernelSource can serialize them.
// ---------------------------------------------------------------------------

// Modified Bessel K_nu for a real order: `besselKScalar` and `besselKReal` in
// ../../wasm/special/gamma-beta.ts, next to the negative-order I that needs them. A kernel serializes a
// function with its source, so a scalar must call its helpers in its own module.

// =============================================================================
// Bessel Functions
// =============================================================================

/**
 * Bessel function of the first kind, order 0: J0(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value, or Float64Array of values
 * @returns J0(x)
 */
export const besselJ0 = mathTyped('besselJ0', {
  number: besselJ0Scalar,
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
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value, or Float64Array of values
 * @returns J1(x)
 */
export const besselJ1 = mathTyped('besselJ1', {
  number: besselJ1Scalar,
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
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y0(x)
 */
export const besselY0 = mathTyped('besselY0', {
  number: besselY0Scalar,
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
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y1(x)
 */
export const besselY1 = mathTyped('besselY1', {
  number: besselY1Scalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselY1Dispatch(x);
    }
    return f64Unary(x, besselY1Scalar);
  },
});

/**
 * Bessel function of the first kind, J_nu(x), for a real order.
 *
 * The zero bound of J runs before the order limit, so a huge order with a small x gives 0 at
 * once. An order above 2500000000 that passes the bound throws a RangeError, and one call near
 * that limit takes up to about 20 s. The array form counts the total steps of its elements
 * (`assertBesselArrayWork`). J_nu(x) of a negative real order at x = 0 is a signed Infinity.
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param n - Order (real)
 * @param x - Input value, or Float64Array of values
 * @returns J_n(x)
 */
export const besselJ = mathTyped('besselJ', {
  'number, number': besselJScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselJ', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJDispatch(n, x);
    }
    return f64Unary(x, (v) => besselJScalar(n, v));
  },
});

/**
 * Bessel function of the second kind, Y_nu(x), for a real order.
 *
 * The overflow bound of Y runs before the order limit: Y_n(x) below -1.8e308 is -Infinity at
 * once. An order above 2500000000 that passes the bound throws a RangeError, and one call near
 * that limit takes up to about 20 s. The array form counts the total steps of its elements
 * (`assertBesselArrayWork`).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param n - Order (real)
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y_n(x)
 */
export const besselY = mathTyped('besselY', {
  'number, number': besselYScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselY', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselYDispatch(n, x);
    }
    return f64Unary(x, (v) => besselYScalar(n, v));
  },
});

/**
 * Modified Bessel function of the first kind, I_nu(x), for a real order.
 *
 * A negative x gives (-1)^n I_n(|x|) for an integer order and NaN for any other order. The
 * work of one call is about nu + 2 m steps (m is the index of the largest term of the series);
 * a call above 2500000000 steps throws a RangeError, and the array form counts the total of its
 * elements (`besselIPlan`).
 *
 * @param n - Order (real)
 * @param x - Input value, or Float64Array of values
 * @returns I_nu(x)
 */
export const besselI = mathTyped('besselI', {
  'number, number': besselIScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselIArrayWork(n, x);
    return f64Unary(x, (v) => besselIScalar(n, v));
  },
});

/**
 * Modified Bessel function of the second kind, K_nu(x), for a real order (K_(-nu) = K_nu).
 *
 * A value far outside the double range returns 0 or Infinity at once (`besselKGate`). Otherwise
 * the work of one call is about |nu| steps; an order above 2500000000 throws a RangeError, and
 * the array form counts the total of its elements.
 *
 * @param n - Order (real)
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns K_n(x)
 */
export const besselK = mathTyped('besselK', {
  'number, number': besselKScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselKArrayWork(n, x);
    return f64Unary(x, (v) => besselKScalar(n, v));
  },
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
