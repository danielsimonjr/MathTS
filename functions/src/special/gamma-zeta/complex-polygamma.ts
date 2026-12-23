/**
 * The polygamma functions at a complex argument (#1622): sums of `1/(k^2 + a^2)` have them in
 * their closed forms.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';

/** Bernoulli numbers `B_2, B_4, ..., B_20`. */
const evenBernoulli = (): number[] => [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
  43867 / 798,
  -174611 / 330,
];

/** The largest number of recurrence steps. */
const MAX_SHIFT = 10_000_000;

/** `z^(-m)` by repeated multiplication. */
function reciprocalPower(z: Complex, m: number): Complex {
  const w = new Complex(1, 0).div(z);
  let out = new Complex(1, 0);
  for (let i = 0; i < m; i++) out = out.mul(w);
  return out;
}

/**
 * `psi^(m)(z)` for complex `z`, by the recurrence up to a large real part and the asymptotic
 * series (DLMF 5.11.2 and 5.15.8).
 *
 * @param m - the order, a non-negative integer
 * @param z - the argument
 * @returns the value; a complex NaN at a pole
 * @throws {RangeError} when the real part is below about -1e7
 */
export function complexPolygamma(m: number, z: Complex): Complex {
  const pole = z.im === 0 && z.re <= 0 && Number.isInteger(z.re);
  if (pole || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return new Complex(NaN, NaN);
  const goal = 15 + m;
  const steps = Math.max(0, Math.ceil(goal - z.re));
  if (steps > MAX_SHIFT) {
    throw new RangeError(`polygamma: the real part ${z.re} is too far below 0`);
  }
  let factorial = 1;
  for (let i = 2; i <= m; i++) factorial *= i;
  let tail = new Complex(0, 0);
  for (let k = steps - 1; k >= 0; k--) {
    tail = tail.add(reciprocalPower(new Complex(z.re + k, z.im), m + 1));
  }
  const top = new Complex(z.re + steps, z.im);
  let sum = tail.mul(new Complex(factorial, 0));
  sum = sum.add(reciprocalPower(top, m + 1).mul(new Complex(factorial / 2, 0)));
  // (2j + m - 1)!/(2j)! for the current j, by a running product.
  let ratio = 1;
  for (let i = 1; i < m; i++) ratio *= i;
  if (m > 0) sum = sum.add(reciprocalPower(top, m).mul(new Complex(ratio, 0)));
  evenBernoulli().forEach((b, index) => {
    const j = 2 * (index + 1);
    let weight = 1 / j;
    if (m > 0) {
      weight = 1;
      for (let i = 1; i < m; i++) weight *= j + i;
    }
    sum = sum.add(reciprocalPower(top, j + m).mul(new Complex(b * weight, 0)));
  });
  const signed = sum.mul(new Complex(m % 2 === 1 ? 1 : -1, 0));
  return m === 0 ? signed.add(top.log()) : signed;
}
