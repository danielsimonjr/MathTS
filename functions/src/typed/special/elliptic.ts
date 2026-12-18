/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped } from '@danielsimonjr/mathts-core';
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
// ellipticECompleteScalar — live in ../../wasm/special/elliptic.ts (shared with the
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
 * Complete elliptic integral of the first kind K(m).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; elliptic
 * kernels are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm: AGM (arithmetic-geometric mean) — K = π / (2·agm(1, √(1−m))).
 * Converges quadratically; ~10 iterations for full f64 precision.
 *
 * Domain: m ∈ [0, 1).  K(1) = +∞.  m < 0 or m > 1 → NaN.
 *
 * Reference values (DLMF §19.6):
 *   K(0) = π/2 ≈ 1.5707963267948966
 *   K(0.5) ≈ 1.8540746773013719
 *   K(0.99) ≈ 3.6956373629898747
 *
 * @param m - Parameter (0 <= m < 1), or Float64Array of parameters
 * @returns K(m)
 */
export const ellipticK = mathTyped('ellipticK', {
  number: ellipticKScalar,
  Float64Array: (m: Float64Array): Float64Array => {
    if (m.length >= WASM_SPECIAL_THRESHOLD) {
      return ellipticKDispatch(m);
    }
    return f64Unary(m, ellipticKScalar);
  },
});

/**
 * Elliptic integral of the second kind E(phi, m) or complete form E(m).
 *
 * With one number argument, returns the complete integral E(m).
 * With a Float64Array, dispatches the complete integral E(m) across the array.
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; elliptic
 * kernels are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm: Carlson-Bulirsch AGM variant (complete form).
 * Domain: m ∈ [0, 1].  E(0) = π/2, E(1) = 1.  m < 0 or m > 1 → NaN.
 *
 * Reference values (DLMF §19.6):
 *   E(0) = π/2 ≈ 1.5707963267948966
 *   E(0.5) ≈ 1.3506438810476755
 *   E(1) = 1.0
 *
 * @param phi - Amplitude (radians), or Float64Array of m-values for complete form
 * @param m - Parameter (0 <= m <= 1)
 * @returns E(phi, m), or E(m) for the single-argument / array form
 */
export const ellipticE = mathTyped('ellipticE', {
  'number, number': ellipticEScalar,
  number: ellipticECompleteScalar,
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
