/**
 * The hyperfactorial `H(z) = Π k^k` and its continuation (Wolfram Language `Hyperfactorial`).
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxIsFinite,
  cxIsNaN,
  cxLog,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { fromCx, toCx, type ScalarOrComplex } from '../elementwise-args.js';

/** `ln A`, where `A` is the Glaisher-Kinkelin constant. */
const LN_GLAISHER = 0.24875447703378425;
/** The Stirling-type series is used for `|z|` from this value, in the right half plane. */
const ASYMPTOTIC_MODULUS = 12;
/** `B_{2k+2} / (2k (2k+1) (2k+2))` for `k = 1, 2, ...`. */
const ASYMPTOTIC_COEFFICIENTS = [
  -1 / 720,
  1 / 5040,
  -1 / 10080,
  1 / 9504,
  -691 / 3603600,
  1 / 1872,
  -3617 / 1713600,
  43867 / 3907008,
  -174611 / 2257200,
];

/** `z ln z`, 0 at the origin. */
function zLogZ(z: Cx): Cx {
  return cxAbs(z) === 0 ? { re: 0, im: 0 } : cxMul(z, cxLog(z));
}

/** `ln H(z)` for `Re z >= 0` and `|z| >= 12` (DLMF 5.17.5 with `ln H = z ln Γ(z+1) - ln G(z+1)`). */
function logAsymptotic(z: Cx): Cx {
  const square = cxMul(z, z);
  const factor = cxAdd(cxScale(square, 0.5), { re: z.re / 2 + 1 / 12, im: z.im / 2 });
  let sum = cxSub(cxMul(factor, cxLog(z)), cxScale(square, 0.25));
  let power: Cx = { re: 1, im: 0 };
  for (const c of ASYMPTOTIC_COEFFICIENTS) {
    power = cxDiv(power, square);
    sum = cxSub(sum, cxScale(power, c));
  }
  return { re: sum.re + LN_GLAISHER, im: sum.im };
}

/** `H(n)` for an integer `n`; `H(-n-1) = ±H(n)`. */
function atInteger(n: number): number {
  if (n < 0) {
    const mirror = -n - 1;
    const value = atInteger(mirror);
    return Math.ceil(mirror / 2) % 2 === 1 ? -value : value;
  }
  let exact = 1n;
  // H(20) is above 1e243 and H(27) is the last finite value.
  if (n > 27) return Infinity;
  for (let k = 2; k <= n; k++) exact *= BigInt(k) ** BigInt(k);
  return Number(exact);
}

function hyperfactorialCx(z: Cx): Cx {
  // H(w) = H(w - 1) w^w moves the argument to the half plane of the series.
  let w = z;
  let log: Cx = { re: 0, im: 0 };
  while (w.re < 0 || cxAbs(w) < ASYMPTOTIC_MODULUS) {
    w = { re: w.re + 1, im: w.im };
    log = cxSub(log, zLogZ(w));
  }
  return cxExp(cxAdd(log, logAsymptotic(w)));
}

/**
 * Hyperfactorial `H(z)`: `Π_{k=1}^n k^k` for an integer `n >= 0`, and in general
 * `exp(z ln Γ(z+1)) / G(z+1)` with the Barnes function `G` (Wolfram `Hyperfactorial`).
 *
 * It satisfies `H(z) = z^z H(z - 1)`. The branch cut of a complex `z` is `(-∞, -1]`; on the cut
 * the value is the limit from above, and at a negative integer `H(-n-1) = ±H(n)` is real.
 *
 * @param z - Real or complex argument
 * @returns A number for a real `z >= -1` and for a negative integer, otherwise a `Complex`;
 *   `Infinity` when `H(z)` is above the double range (`z` above about 27.6)
 * @throws RangeError for a non-finite complex argument, `-Infinity`, or `Re z < -10000`
 * @example
 * Hyperfactorial(4) // 27648 = 2^2 · 3^3 · 4^4
 */
export function Hyperfactorial(z: ScalarOrComplex): number | Complex {
  const w = toCx('Hyperfactorial', 'z', z);
  const real = typeof z === 'number';
  if (cxIsNaN(w)) return real ? NaN : fromCx({ re: NaN, im: NaN });
  if (z === Infinity) return Infinity;
  if (!cxIsFinite(w) || w.re < -10_000) {
    throw new RangeError('Hyperfactorial: z must be finite, with a real part of at least -10000');
  }
  if (w.im === 0 && Number.isInteger(w.re)) {
    const value = atInteger(w.re);
    return real ? value : fromCx({ re: value, im: 0 });
  }
  if (real && z > 40) return Infinity;
  const value = hyperfactorialCx(w);
  return real && z >= -1 ? value.re : fromCx(value);
}
