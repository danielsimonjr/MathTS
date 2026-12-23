import { type f64 } from '../types.js';

/**
 * Exponentially scaled modified Bessel function `exp(-|x|) I_order(x)` for order 0 or 1,
 * finite for every `x`. Power series up to 15, asymptotic series above.
 */
export function besselIScaled(order: 0 | 1, x: f64): f64 {
  const ax = Math.abs(x);
  const sign = order === 1 && x < 0 ? -1 : 1;
  if (ax <= 15) {
    const q = (ax * ax) / 4;
    let term = order === 0 ? 1 : ax / 2;
    let sum = term;
    for (let m = 1; m < 200; m++) {
      term *= q / (m * (m + order));
      sum += term;
      if (term < sum * 1e-17) break;
    }
    return sign * sum * Math.exp(-ax);
  }
  // DLMF 10.40.1: sum of (-1)^k a_k(order) / x^k over sqrt(2 pi x).
  const mu = 4 * order * order;
  let term = 1;
  let sum = 1;
  for (let k = 1; k < 200; k++) {
    const odd = 2 * k - 1;
    const next = (-term * (mu - odd * odd)) / (k * 8 * ax);
    if (Math.abs(next) >= Math.abs(term)) break;
    term = next;
    sum += term;
    if (Math.abs(term) < 1e-17 * sum) break;
  }
  return (sign * sum) / Math.sqrt(2 * Math.PI * ax);
}
