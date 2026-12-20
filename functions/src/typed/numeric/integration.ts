import type { UnitInstance } from '@danielsimonjr/mathts-core';
import { quadValue } from '../../numeric/quadrature/adaptive-quad.js';
type f64 = number;
type i32 = number;
type QuadScalar = f64 | UnitInstance;

// =============================================================================
// Integration (Wrappers)
// =============================================================================

/**
 * Adaptive numerical integration via Gauss-Kronrod (G7-K15) quadrature (see
 * {@link quad} in `../numeric/quadrature/adaptive-quad.js`). Previously used a fixed
 * 5-point Gauss-Legendre panel with Richardson-extrapolation adaptivity,
 * which converged slowly on endpoint singularities (e.g. `x^-1/2` near 0,
 * ~1.7e-6 error); G7-K15's embedded error estimate resolves those panels
 * directly, down to ~1e-10.
 *
 * @param f - Function to integrate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param opts - Options (tol, maxDepth for max subdivisions, maxPanels for the most
 *   Gauss-Kronrod panels in total; default 100000)
 * @returns Approximate integral
 * @throws RangeError when the result is not finite or the integral does not converge
 *   (a divergent integrand, a NaN integrand, or a `maxDepth` or `maxPanels` that leaves
 *   unresolved error)
 */
export function nintegrate(
  f: (x: f64) => f64,
  a: f64,
  b: f64,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64;
export function nintegrate(
  f: (x: UnitInstance) => UnitInstance,
  a: UnitInstance,
  b: UnitInstance,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 | UnitInstance;
export function nintegrate(
  f: (x: UnitInstance) => f64,
  a: UnitInstance,
  b: UnitInstance,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 | UnitInstance;
export function nintegrate(
  f: (x: f64) => UnitInstance,
  a: f64,
  b: f64,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 | UnitInstance;
export function nintegrate(
  f: (x: QuadScalar) => QuadScalar,
  a: QuadScalar,
  b: QuadScalar,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 | UnitInstance;
export function nintegrate(
  f: (x: never) => unknown,
  a: QuadScalar,
  b: QuadScalar,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 | UnitInstance {
  return quadValue('nintegrate', f as (x: QuadScalar) => QuadScalar, a, b, opts);
}

/**
 * Simpson's 1/3 rule (convenience alias).
 *
 * @param f - Function to integrate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param n - Number of subintervals (even, default 100)
 * @returns Approximate integral
 */
export function simpsons(f: (x: f64) => f64, a: f64, b: f64, n: i32 = 100): f64 {
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  return (h / 3) * sum;
}
