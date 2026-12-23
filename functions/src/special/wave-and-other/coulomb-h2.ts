/**
 * Incoming Coulomb wave function `H-` (Mathematica `CoulombH2`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { realArgument } from '../broadcast-kernel.js';
import { coulombF, coulombFG } from './wave-functions.js';

/**
 * `G_L(eta, rho)` below the turning point: Taylor steps of
 * `rho^2 G'' = (rho (2 eta - rho) + L (L + 1)) G` from the turning point inward, where Steed's
 * method is accurate and `G` is the growing solution, so the steps are stable.
 */
function irregularInward(L: number, eta: number, turning: number, rho: number): number {
  const start = coulombFG(L, eta, turning);
  let at = turning;
  let g = start.G;
  let slope = start.Gp;
  const centrifugal = L * (L + 1);
  while (at > rho) {
    // The series has radius `at` (the singular point is 0).
    const h = -Math.min(at - rho, 0.4 * at);
    const c0 = at * (2 * eta - at) + centrifugal;
    const c1 = 2 * eta - 2 * at;
    // sum over a_k s^k: at^2 (k+2)(k+1) a_{k+2} + 2 at (k+1) k a_{k+1} + k (k-1) a_k
    //   = c0 a_k + c1 a_{k-1} - a_{k-2}
    const a = [g, slope];
    let value = g + slope * h;
    let derivative = slope;
    let power = h;
    for (let k = 0; k < 200; k++) {
      const right =
        (c0 - k * (k - 1)) * a[k] +
        (k >= 1 ? c1 * a[k - 1] : 0) -
        (k >= 2 ? a[k - 2] : 0) -
        2 * at * (k + 1) * k * a[k + 1];
      const next = right / (at * at * (k + 2) * (k + 1));
      a.push(next);
      derivative += (k + 2) * next * power;
      power *= h;
      value += next * power;
      if (k > 4 && Math.abs(next * power * (k + 2)) < 1e-18 * Math.abs(value)) break;
    }
    g = value;
    slope = derivative;
    at = h === rho - at ? rho : at + h;
  }
  return g;
}

/**
 * Incoming irregular Coulomb wave function `H-_L(eta, rho) = G_L(eta, rho) - i F_L(eta, rho)`
 * (Mathematica `CoulombH2[l, eta, r]`, DLMF 33.2.7).
 *
 * @param L - Angular momentum, real and `>= 0`
 * @param eta - Sommerfeld parameter
 * @param rho - Radial variable, `> 0`
 *
 * @example
 * CoulombH2(0, 0, 1) // exp(-i) = 0.5403023058681398 - 0.8414709848078965i
 */
export function CoulombH2(L: number, eta: number, rho: number): Complex {
  const args = [
    realArgument('CoulombH2', 'L', L),
    realArgument('CoulombH2', 'eta', eta),
    realArgument('CoulombH2', 'rho', rho),
  ];
  if (args.some(Number.isNaN)) return new Complex(NaN, NaN);
  if (!args.every(Number.isFinite)) throw new RangeError('CoulombH2: the arguments must be finite');
  if (L < 0) throw new RangeError('CoulombH2: L must be >= 0');
  if (rho <= 0) throw new RangeError('CoulombH2: rho must be > 0');
  const turning = eta + Math.sqrt(eta * eta + L * (L + 1));
  if (rho >= turning) {
    const { F, G } = coulombFG(L, eta, rho);
    return new Complex(G, -F);
  }
  // Below the turning point the ascending series of F has no cancellation.
  return new Complex(irregularInward(L, eta, turning, rho), -coulombF(L, eta, rho));
}
