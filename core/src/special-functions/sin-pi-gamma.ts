/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */

import * as core from '@danielsimonjr/mathts-core/internal';

// Keep a local binding so Vite leaves the bare name in serialized callers.
// The worker receives the original named function via kernelSource.
const sinPiScalar = core.sinPiScalar;
export { sinPiScalar };

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// sin(pi x), cos(pi x) and 1/Gamma(x)
// =============================================================================

/**
 * cos(pi x) with the same exact reduction as `sinPiScalar`. The result is exactly 0 at a
 * half-integer and exactly +-1 at an integer. A non-finite x gives NaN. Standalone.
 */
export function cosPiScalar(x: f64): f64 {
  const a = Math.abs(x - 2 * Math.round(x / 2));
  if (a < 0.25) return Math.cos(Math.PI * a);
  if (a <= 0.75) return Math.sin(Math.PI * (0.5 - a));
  return -Math.cos(Math.PI * (1 - a));
}
