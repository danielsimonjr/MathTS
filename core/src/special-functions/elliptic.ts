/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Elliptic Integrals — complete K(m) / E(m) via AGM
// =============================================================================

/**
 * Complete elliptic integral of the first kind K(m) via AGM.
 *
 * Supports all real m < 1 (including m < 0 via DLMF §19.7.3:
 * K(-p) = K(p / (1 + p)) / sqrt(1 + p) = pi / (2 * agm(1, sqrt(1 + p)))).
 * K(1) = +Infinity, K(-Infinity) = 0, and m > 1 or NaN returns NaN.
 */
export function ellipticKScalar(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m > 1) return NaN;
  if (m === 1) return Infinity;
  if (m === 0) return Math.PI / 2;
  if (m === -Infinity) return 0;

  // For both m in (0, 1) and m < 0, 1 - m > 0 so agm(1, sqrt(1 - m)) is well-defined.
  // For m < 0 with large |m|, scale by 1/sqrt(1 - m) to avoid sqrt overflow and match
  // K(-p) = K(p / (1 + p)) / sqrt(1 + p) directly with b0 = 1 / sqrt(1 + p).
  let a: f64 = 1;
  let b: f64;
  let invScale: f64 = 1;
  if (m < 0) {
    const p = -m;
    const root = Math.sqrt(1 + p);
    if (!Number.isFinite(root)) {
      // p > 1e308: K(-p) ~ ln(16 * p) / (2 * sqrt(p)) -> 0 as p -> Inf, but finite for p <= MAX_VALUE
      const sp = Math.sqrt(p);
      return (Math.log(p) + 4 * Math.LN2) / (2 * sp);
    }
    b = 1 / root;
    invScale = root;
  } else {
    b = Math.sqrt(1 - m);
  }
  for (let i = 0; i < 60; i++) {
    const aNew = (a + b) / 2;
    const bNew = Math.sqrt(a * b);
    if (Math.abs(aNew - bNew) < 1e-16 * aNew) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
  }
  return Math.PI / (2 * a * invScale);
}

/**
 * Complete elliptic integral of the second kind E(m) via Carlson-Bulirsch AGM.
 *
 * Supports all real m <= 1 (including m < 0 via DLMF §19.7.3:
 * E(-p) = sqrt(1 + p) * E(p / (1 + p)), starting with b0 = 1 / sqrt(1 + p)
 * to avoid cancellation when p is large).
 * E(1) = 1, E(-Infinity) = +Infinity, and m > 1 or NaN returns NaN.
 */
export function ellipticECompleteScalar(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m > 1) return NaN;
  if (m === 0) return Math.PI / 2;
  if (m === 1) return 1.0;
  if (m === -Infinity) return Infinity;

  let a: f64 = 1;
  let b: f64;
  let sum: f64;
  let scale: f64 = 1;
  if (m < 0) {
    const p = -m;
    const root = Math.sqrt(1 + p);
    if (!Number.isFinite(root)) return Math.sqrt(p);
    b = 1 / root;
    // c_0^2 = t = p / (1 + p); compute as 1 - 1/(1+p) when p is large to avoid Inf/Inf.
    sum = p > 1e150 ? 1 : p / (1 + p);
    scale = root;
  } else {
    b = Math.sqrt(1 - m);
    sum = m; // 2^0 · c_0² = m
  }
  let pow2: f64 = 1;
  for (let i = 0; i < 60; i++) {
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
  return scale * k * (1 - 0.5 * sum);
}
