/**
 * Bessel J/Y, Airy Ai/Bi, lgamma — AssemblyScript parity port.
 *
 * AssemblyScript implementations of:
 *   Bessel/lgamma scalars
 *   Bessel array kernels
 *   Airy scalars
 *
 * All exported functions accept / return Float64Array and use the same
 * typed-array calling convention as the other AS kernels (tridiag.ts, poly.ts).
 *
 * Bessel J0/J1/Y0/Y1: ascending series for |x| <= 4, CF1 and Steed's CF2 below
 *   17, the Hankel expansion with the exact phase above; Jn via Miller backward / forward recurrence, Yn via forward
 *   recurrence. Validated to <1e-9 vs mpmath (tests/diff-special.test.mjs).
 * Airy Ai/Bi: convergent series for |x| <= 5, asymptotic (with in-loop
 *   generated u_k coefficients) beyond. Validated to <1e-9 vs mpmath.
 *
 * Slice 4.9 — companion to Slice 3.10c-1.
 * Slice 5.8 — adds lgamma array kernel.
 */

export { lgamma_f64 } from './specfun/lgamma';
export {
  bessel_j0_f64,
  bessel_j1_f64,
  bessel_jn_f64,
  bessel_y0_f64,
  bessel_y1_f64,
  bessel_yn_f64,
  bessel_j_f64,
  bessel_y_f64,
} from './specfun/bessel';
export { airy_ai_f64, airy_bi_f64 } from './specfun/airy';
export {
  elliptic_k_f64,
  elliptic_e_f64,
  carlson_rc_f64,
  carlson_rf_f64,
  carlson_rd_f64,
  carlson_rj_f64,
  elliptic_f_incomplete_f64,
  elliptic_e_incomplete_f64,
  elliptic_pi_incomplete_f64,
} from './specfun/elliptic-carlson';
