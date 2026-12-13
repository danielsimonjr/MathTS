/**
 * complex.js 2.4.3 `pow` for Complex^Complex on the compat instance only (#1589).
 * Port of `complex.js` `pow` + `logHypot` (no runtime `mathjs` import).
 *
 * #2669 class: differs by design. Measured 2026-12-11 against core `Complex#pow` over
 * re/im in {0, -0, +-1, +-2, +-0.5, 3, 4, 5, 1e-300, 1e300, 3000, -3001, +-Infinity, NaN,
 * 1.5, -2.5, 7}^4: 12,610 of 194,481 results differ (Object.is on re and im), all at a
 * zero, infinite or NaN operand: 0^-1 is complex.js `(0, -Infinity)` and core
 * `(Infinity, 0)`; 0^2 is `(-0, 0)` vs `(0, 0)`; 0^-0.5 is `NaN` vs `Infinity`. The port
 * stays; `compat/tests/complex/compat-pow-oracle-2669.test.ts` pins it to mathjs 15.3.0 and pins
 * those native differences.
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { logHypotComplexJs as logHypot } from './complex-js-inverse-hyperbolic.js';

/**
 * Raise `base` to `exponent` with complex.js 2.4.3 semantics (quirks included).
 */
export function compatComplexPow(base: Complex, exponent: Complex): Complex {
  const tIsZero = base.re === 0 && base.im === 0;
  const zIsZero = exponent.re === 0 && exponent.im === 0;
  if (zIsZero) return new Complex(1, 0);
  if (exponent.im === 0) {
    if (base.im === 0 && base.re > 0) {
      return new Complex(Math.pow(base.re, exponent.re), 0);
    }
    if (base.re === 0) {
      switch (((exponent.re % 4) + 4) % 4) {
        case 0:
          return new Complex(Math.pow(base.im, exponent.re), 0);
        case 1:
          return new Complex(0, Math.pow(base.im, exponent.re));
        case 2:
          return new Complex(-Math.pow(base.im, exponent.re), 0);
        case 3:
          return new Complex(0, -Math.pow(base.im, exponent.re));
        default:
          break;
      }
    }
  }
  if (tIsZero && exponent.re > 0) return new Complex(0, 0);
  const arg = Math.atan2(base.im, base.re);
  const loh = logHypot(base.re, base.im);
  const re = Math.exp(exponent.re * loh - exponent.im * arg);
  const im = exponent.im * loh + exponent.re * arg;
  return new Complex(re * Math.cos(im), re * Math.sin(im));
}
