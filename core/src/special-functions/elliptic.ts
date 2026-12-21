/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Elliptic Integrals — complete K(m) / E(m) via AGM
// =============================================================================

/** Complete elliptic integral of the first kind K(m) via AGM. */
export function ellipticKScalar(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m < 0 || m > 1) return NaN;
  if (m === 1) return Infinity;
  if (m === 0) return Math.PI / 2;

  let a: f64 = 1;
  let b: f64 = Math.sqrt(1 - m);
  for (let i = 0; i < 50; i++) {
    const aNew = (a + b) / 2;
    const bNew = Math.sqrt(a * b);
    if (Math.abs(aNew - bNew) < 1e-16 * aNew) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
  }
  return Math.PI / (2 * a);
}

/** Complete elliptic integral of the second kind E(m) via Carlson-Bulirsch AGM. */
export function ellipticECompleteScalar(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m < 0 || m > 1) return NaN;
  if (m === 0) return Math.PI / 2;
  if (m === 1) return 1.0;

  let a: f64 = 1;
  let b: f64 = Math.sqrt(1 - m);
  let sum: f64 = m; // 2^0 · c_0² = m
  let pow2: f64 = 1;
  for (let i = 0; i < 50; i++) {
    const aNew = (a + b) / 2;
    const bNew = Math.sqrt(a * b);
    const cNew = (a - b) / 2;
    pow2 *= 2;
    sum += pow2 * cNew * cNew;
    if (Math.abs(cNew) < 1e-16 * aNew) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
  }
  const k = Math.PI / (2 * a);
  return k * (1 - 0.5 * sum);
}
