/**
 * Positive zeros of the Bessel function of the second kind `Y_nu(x)` (Mathematica `BesselYZero`).
 *
 * Uses Olver's uniform Airy asymptotic expansion (DLMF §10.21.40) for small `k` at large `nu`,
 * McMahon's asymptotic expansion (DLMF §10.21.19) for large `k`, and third-order Halley
 * refinement using `Y'_nu(x) = Y_{nu-1}(x) - (nu/x) Y_nu(x)` and Bessel's ODE for `Y''_nu(x)`.
 *
 * @packageDocumentation
 */

import { airyBiScalar, besselYScalar } from '@danielsimonjr/mathts-core/special';
import { everydayAiryBiPrimeScalar } from '../gamma-zeta/everyday-scalars.js';
import { assertLoopOrder } from '../../shared/limits.js';

/** Largest zero index accepted by `BesselYZero`. */
const MAX_Y_ZEROS_COUNT = 7_000_000;

/** Largest `k * max(1, |nu|)` work budget accepted by `BesselYZero`. */
const MAX_Y_ZEROS_WORK = 100_000_000;

/** First 10 negative zeros `b_k` of `Bi(x)` (DLMF §9.9, stored as positive magnitudes `|b_k|`). */
const AIRY_BI_ZERO_MAG: readonly number[] = [
  1.1737132227091278, 3.271093302836353, 4.830737841662016, 6.169852128310251, 7.376762079367764,
  8.491948846509388, 9.538194379346239, 10.529913506705357, 11.476953551278779, 12.38641713858274,
];

/** Magnitude `|b_k|` of the `k`-th negative zero of `Bi(x)` (`k >= 1`). */
function airyBiZeroMag(k: number): number {
  if (k <= AIRY_BI_ZERO_MAG.length) {
    return AIRY_BI_ZERO_MAG[k - 1];
  }
  // Asymptotic seed (DLMF §9.9.6) refined by 3 Newton steps on Bi(-t)
  const t0 = (3 * Math.PI * (4 * k - 3)) / 8;
  let t = Math.pow(t0, 2 / 3);
  for (let i = 0; i < 4; i++) {
    const f = airyBiScalar(-t);
    const fp = -everydayAiryBiPrimeScalar(-t);
    const dt = f / fp;
    t -= dt;
    if (Math.abs(dt) <= 1e-14 * t) break;
  }
  return t;
}

/**
 * Derivative `Y'_nu(x)` via `Y'_0(x) = -Y_1(x)` and `Y'_nu(x) = Y_{nu-1}(x) - (nu/x) Y_nu(x)`
 * (DLMF §10.6.2).
 */
function besselYDerivative(nu: number, x: number, yNu: number): number {
  if (nu === 0) {
    return -besselYScalar(1, x);
  }
  return besselYScalar(nu - 1, x) - (nu / x) * yNu;
}

/** Initial guess for the `k`-th positive zero `y_{nu, k}` of `Y_nu(x)` (`nu >= 0`, `k >= 1`). */
function initialGuessBesselYZero(nu: number, k: number): number {
  if (k === 1 && nu < 1) {
    // Smooth interpolation between y_{0,1} ≈ 0.893577 and y_{1,1} ≈ 2.197141
    return 0.8935769662791675 + 1.3035643597518496 * nu;
  }
  const beta = (k + 0.5 * nu - 0.75) * Math.PI;
  if (nu >= 2 && beta < 2.5 * nu + 3) {
    // Olver's uniform Airy asymptotic (DLMF §10.21.40)
    const bk = airyBiZeroMag(k);
    const cbrtNu = Math.cbrt(nu);
    const c1 = Math.pow(2, -1 / 3);
    const c2 = 0.3 * Math.pow(2, -2 / 3);
    return nu + bk * c1 * cbrtNu + (bk * bk * c2) / cbrtNu;
  }
  // McMahon asymptotic expansion (DLMF §10.21.19)
  const mu = 4 * nu * nu;
  const b8 = 8 * beta;
  const b82 = b8 * b8;
  const m1 = mu - 1;
  return (
    beta -
    m1 / b8 -
    (4 * m1 * (7 * mu - 31)) / (3 * b8 * b82) -
    (32 * m1 * (83 * mu * mu - 982 * mu + 3779)) / (15 * b8 * b82 * b82)
  );
}

/**
 * Compute the `k`-th positive zero `y_{nu, k}` of the Bessel function of the second kind `Y_nu(x)`
 * (Mathematica `BesselYZero`).
 *
 * Supports all non-negative real orders `nu >= 0` as well as negative integer orders (via
 * `Y_{-n}(x) = (-1)^n Y_n(x)`).
 *
 * @param nu - Real order (`nu >= 0` or negative integer)
 * @param k - 1-based zero index (positive integer `k >= 1`)
 * @returns The `k`-th positive zero `y_{nu, k}` of `Y_nu(x)`
 * @throws TypeError if `nu` or `k` is not a number
 * @throws RangeError if `k` is not a positive integer, exceeds work limits, or `nu` is a negative non-integer
 *
 * @example
 * BesselYZero(0, 1) // 0.8935769662791675
 * BesselYZero(0, 2) // 3.957678419314858
 * BesselYZero(1, 1) // 2.197141326031017
 */
export function BesselYZero(nu: number, k: number): number {
  if (typeof nu !== 'number' || typeof k !== 'number') {
    throw new TypeError('BesselYZero: expected numeric arguments (nu, k)');
  }
  if (Number.isNaN(nu) || Number.isNaN(k)) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (!Number.isInteger(k) || k < 1) {
    throw new RangeError('BesselYZero: k must be a positive integer');
  }
  let order = nu;
  if (order < 0) {
    if (Number.isInteger(order)) {
      order = -order;
    } else {
      throw new RangeError('BesselYZero: nu must be >= 0 or a negative integer');
    }
  }

  assertLoopOrder('BesselYZero', 'k', k, MAX_Y_ZEROS_COUNT);
  assertLoopOrder(
    'BesselYZero',
    'k * max(1, |nu|)',
    k * Math.max(1, Math.abs(order)),
    MAX_Y_ZEROS_WORK
  );

  let x = initialGuessBesselYZero(order, k);
  if (!(x > 0)) x = 0.5;

  // Expected sign of Y'_nu at y_{nu, k}: +1 for odd k, -1 for even k
  const expectedSlopeSign = k % 2 === 1 ? 1 : -1;

  for (let iter = 0; iter < 50; iter++) {
    const y = besselYScalar(order, x);
    const yp = besselYDerivative(order, x, y);
    if (y === 0) break;
    if (!Number.isFinite(y) || !Number.isFinite(yp) || yp === 0) break;

    // From Bessel's ODE: x^2 y'' + x y' + (x^2 - nu^2) y = 0
    // => y'' = -y'/x - (1 - nu^2 / x^2) y
    const ypp = -yp / x - (1 - (order * order) / (x * x)) * y;
    const newton = y / yp;
    const denom = 1 - 0.5 * newton * (ypp / yp);
    let step = Math.abs(denom) > 0.25 ? newton / denom : newton;
    // Clamp step to stay positive and avoid jumping across adjacent zeros (spacing ~ pi)
    if (Math.abs(step) > 1.0) {
      step = Math.sign(step) * 1.0;
    }
    if (x - step <= 0) {
      step = 0.5 * x;
    }
    x -= step;
    if (Math.abs(step) <= 1e-15 * Math.max(1, x)) break;
  }

  // Verify slope sign matches the k-th zero (guards against rare asymptotic drift)
  const finalY = besselYScalar(order, x);
  const finalYp = besselYDerivative(order, x, finalY);
  if (Math.sign(finalYp) !== expectedSlopeSign && Math.abs(finalY) > 1e-10) {
    // Fallback: bracket near x with step pi/4
    let lo = Math.max(1e-6, x - 1.5);
    let hi = x + 1.5;
    let flo = besselYScalar(order, lo);
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      const fm = besselYScalar(order, mid);
      if (fm === 0 || hi - lo <= 1e-15 * Math.max(1, mid)) {
        x = mid;
        break;
      }
      if (Math.sign(fm) === Math.sign(flo)) {
        lo = mid;
        flo = fm;
      } else {
        hi = mid;
      }
    }
  }

  return x;
}
