/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped, Complex, type BigNumber, type Fraction } from '@danielsimonjr/mathts-core';
import { ellipticECx, ellipticKCx } from '@danielsimonjr/mathts-core/special';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from '../fast-paths/parallel-map.js';
import type { registerWorkerKernels } from '../fast-paths/worker-kernels.js';
import { ellipticKScalar, ellipticECompleteScalar } from '../../wasm/special/scalars.js';
import {
  WASM_SPECIAL_THRESHOLD,
  ellipticKDispatch,
  ellipticEDispatch,
} from '../../wasm/special/wasm-bridge.js';

/** 64-bit float (default for decimals) */
type f64 = number;

// Complete elliptic integrals K(m) and E(m) — ellipticKScalar /
// ellipticECompleteScalar — live in @danielsimonjr/mathts-core/special (shared with the
// WASM-bridge JS fallbacks). The 2-arg Simpson form below is local to this module.

/** Incomplete elliptic integral of the second kind E(phi, m) via Simpson's rule. */
function ellipticEScalar(phi: f64, m: f64): f64 {
  const n = 100;
  const h = phi / n;
  const sinSq = (v: f64) => {
    const s = Math.sin(v);
    return s * s;
  };
  let sum = Math.sqrt(1 - m * sinSq(0)) + Math.sqrt(1 - m * sinSq(phi));
  for (let i = 1; i < n; i++) {
    const t = i * h;
    const weight = i % 2 === 0 ? 2 : 4;
    sum += weight * Math.sqrt(1 - m * sinSq(t));
  }
  return (h / 3) * sum;
}

// =============================================================================
// Elliptic Integrals
// =============================================================================

/**
 * Complete elliptic integral of the first kind `K(m)`.
 *
 * Supports all real `m < 1` (including `m < 0` via DLMF §19.7.3), complex `m`
 * (via the complex AGM, branch cut along `(1, +inf)`), and `Float64Array`.
 *
 * @param m - Parameter (`m < 1` for real, arbitrary `Complex`, or `Float64Array`)
 * @returns `K(m)`
 */
export const ellipticK = mathTyped('ellipticK', {
  number: ellipticKScalar,
  bigint: (m: bigint): f64 => ellipticKScalar(Number(m)),
  Fraction: (m: Fraction): f64 => ellipticKScalar(m.valueOf()),
  BigNumber: (m: BigNumber): f64 => ellipticKScalar(m.toNumber()),
  Complex: (m: Complex): Complex => {
    const r = ellipticKCx({ re: m.re, im: m.im });
    return new Complex(r.re, r.im);
  },
  Float64Array: (m: Float64Array): Float64Array => {
    if (m.length >= WASM_SPECIAL_THRESHOLD) {
      return ellipticKDispatch(m);
    }
    return f64Unary(m, ellipticKScalar);
  },
});

/**
 * Elliptic integral of the second kind `E(phi, m)` or complete form `E(m)`.
 *
 * Supports all real `m <= 1` (including `m < 0` via DLMF §19.7.3), complex `m`
 * (via the complex AGM, branch cut along `(1, +inf)`), and `Float64Array`.
 *
 * @param phi - Amplitude (radians), or parameter `m` / `Complex` / `Float64Array` for complete form
 * @param m - Parameter (for 2-arg incomplete form)
 * @returns `E(phi, m)`, or `E(m)` for the single-argument / complex / array form
 */
export const ellipticE = mathTyped('ellipticE', {
  'number, number': ellipticEScalar,
  number: ellipticECompleteScalar,
  bigint: (m: bigint): f64 => ellipticECompleteScalar(Number(m)),
  Fraction: (m: Fraction): f64 => ellipticECompleteScalar(m.valueOf()),
  BigNumber: (m: BigNumber): f64 => ellipticECompleteScalar(m.toNumber()),
  Complex: (m: Complex): Complex => {
    const r = ellipticECx({ re: m.re, im: m.im });
    return new Complex(r.re, r.im);
  },
  Float64Array: (m: Float64Array): Float64Array => {
    if (m.length >= WASM_SPECIAL_THRESHOLD) {
      return ellipticEDispatch(m);
    }
    return f64Unary(m, ellipticECompleteScalar);
  },
});

export default {
  ellipticK: [0, 0, () => kernelSource([ellipticKScalar], '(m) => ellipticKScalar(m)')],
  ellipticE: [
    0,
    0,
    () =>
      kernelSource([ellipticEScalar, ellipticECompleteScalar], '(m) => ellipticECompleteScalar(m)'),
  ],
} satisfies Parameters<typeof registerWorkerKernels>[0];
