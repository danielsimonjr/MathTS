import { _lgamma } from '../../wasm/special/scalars.js';
import { erfcScalar } from '../special/error-beta-gamma.js';
import { type f64 } from './types.js';

// ======================================================================// Internal Helpers
// ======================================================================
export const SQRT_2PI = Math.sqrt(2 * Math.PI);

/**
 * Standard-normal CDF Φ(z) = ½·erfc(−z/√2), using the package's accurate
 * `erfcScalar` (continued-fraction tail) so deep tails stay precise — the old
 * Abramowitz-&-Stegun `_erf` was only ~7 digits and collapsed to 0 in the tail.
 */
export function _normalCdfStd(z: f64): f64 {
  return 0.5 * erfcScalar(-z / Math.SQRT2);
}

/**
 * Inverse standard-normal Φ⁻¹(p) via Acklam's rational approximation refined by
 * one Halley step against the accurate CDF — full double precision (~1e-15),
 * replacing the old Winitzki `_erfInv` (~1e-3).
 */
export function _normalQuantileStd(p: f64): f64 {
  if (p !== p) return NaN;
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let x: f64;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // One Halley refinement: e = Φ(x) − p, u = e·√(2π)·exp(x²/2).
  const e = _normalCdfStd(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

/** Evaluate the gamma function from the log-gamma kernel. */
export function _gamma(x: f64): f64 {
  return Math.exp(_lgamma(x));
}

/**
 * Log-factorial using Stirling for large n.
 */
export function _logFactorial(n: number): f64 {
  if (n <= 1) return 0;
  if (n <= 20) {
    let result = 0;
    for (let i = 2; i <= n; i++) result += Math.log(i);
    return result;
  }
  return 0.5 * Math.log(2 * Math.PI * n) + n * Math.log(n) - n + 1 / (12 * n);
}
