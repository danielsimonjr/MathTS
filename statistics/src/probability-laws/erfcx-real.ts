/**
 * Real-argument scaled complementary error function `erfcx(x) = e^{x²} erfc(x)`.
 *
 * A leaf module (it imports only from core) so the family tail helpers in
 * `families/family-core/tail-math.ts` can use it without importing
 * `erfinv-erfcx-dawson.ts`, whose `erfinv` seed depends on the normal family and
 * would otherwise close a runtime import cycle.
 */

import { erfcScalar } from '@danielsimonjr/mathts-core/special';

const SQRT_PI = Math.sqrt(Math.PI);

/** Largest argument for which `e^{x²}` stays finite. */
const ERFCX_OVERFLOW_NEG = -26.64;
/** Above this, the asymptotic expansion of `erfcx` is used. */
export const ERFCX_ASYMPTOTIC_MIN = 25;

/**
 * `erfcx(x)` for large positive x from the continued fraction (DLMF 7.9.2)
 *
 *   erfcx(x) = 1 / (x sqrt(pi)) / (1 + (1/2)/x^2 / (1 + 1/x^2 / (1 + (3/2)/x^2 / (1 + ...))))
 *
 * evaluated bottom-up. The former four-term asymptotic series was truncated at the
 * 1e-11 level for x near 26 (#1596 BUG-26).
 */
function erfcxAsymptotic(x: number): number {
  const inv2x2 = 1 / (2 * x * x);
  let value = 1;
  for (let k = 300; k >= 1; k--) {
    value = 1 + (k * inv2x2) / value;
  }
  return 1 / (x * SQRT_PI * value);
}

/**
 * Scaled complementary error function `erfcx(x) = e^{x²} erfc(x)` for a real `x`.
 *
 * @example
 * erfcxReal(0) // 1
 * erfcxReal(1) // 0.42758357615580705
 */
export function erfcxReal(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x < ERFCX_OVERFLOW_NEG) return Infinity;
  if (x > ERFCX_ASYMPTOTIC_MIN) return erfcxAsymptotic(x);
  return Math.exp(x * x) * erfcScalar(x);
}
