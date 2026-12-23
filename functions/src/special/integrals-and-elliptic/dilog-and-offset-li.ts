/**
 * The dilogarithm in the convention of MATLAB, Maple and SciPy, and the offset logarithmic integral.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { logIntegral } from '../../typed/special/lambert-integrals-airy.js';
import { spenceScalar } from '../gamma-zeta/everyday-scalars.js';

/** `li(2)`. */
const LI_OF_TWO = 1.045163780117493;

/**
 * The dilogarithm `dilog(x) = integral from 1 to x of log(t)/(1 - t) dt = Li_2(1 - x)`, the convention
 * of MATLAB and Maple, and `scipy.special.spence`. The polylogarithm `Li_2(x)` is `polylog(2, x)`.
 *
 * @param x - A real number
 * @returns The value; a `Complex` for `x < 0`, on the lower side of the cut of `Li_2`
 *
 * @example
 * dilog(0)  // => 1.6449340668482264, pi^2/6
 * dilog(-1) // => 2.4674011002723395 - 2.177586090303602i
 */
export function dilog(x: number): number | Complex {
  if (typeof x !== 'number') throw new TypeError('dilog: x must be a number');
  // The limits: -log(x)^2/2 above, with -i*pi*log(|x|) below.
  if (x === Infinity) return -Infinity;
  if (x === -Infinity) return new Complex(-Infinity, -Infinity);
  if (!(x < 0)) return spenceScalar(x);
  // Li_2(z) = pi^2/3 - log(z)^2/2 - Li_2(1/z) - i*pi*log(z) for z = 1 - x > 1.
  const l = Math.log1p(-x);
  const inverse = spenceScalar(-x / (1 - x));
  return new Complex((Math.PI * Math.PI) / 3 - (l * l) / 2 - inverse, -Math.PI * l);
}

/**
 * The offset logarithmic integral `Li(x) = li(x) - li(2) = integral from 2 to x of dt/log(t)`
 * (Mathcad `Li`). (`logIntegral` is `li`.)
 *
 * @param x - A real number `x >= 0`; other values give NaN, and `x = 1` gives `-Infinity`
 *
 * @example
 * Li(2)  // => 0
 * Li(10) // => 5.120435724669805
 */
export function Li(x: number): number {
  if (typeof x !== 'number') throw new TypeError('Li: x must be a number');
  if (x === 2) return 0;
  return (logIntegral(x) as number) - LI_OF_TWO;
}
