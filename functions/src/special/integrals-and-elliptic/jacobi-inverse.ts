/**
 * The twelve inverse Jacobi elliptic functions `InverseJacobiPQ(v, m)` (Wolfram Language names,
 * parameter `m = k²`).
 *
 * Each inverse is one Carlson integral: with `s² = sn²(u)` written in terms of `v = pq(u)`,
 * `u = s R_F(1 - s², 1 - m s², 1)`, and the homogeneity of `R_F` removes the divisions
 * (DLMF 19.25(v)). `R_F` is computed by the duplication algorithm for complex arguments.
 *
 * Values, for a real `v` in the range of `pq` and `0 <= m <= 1`:
 *
 * - `sn`, `ns`, `sc`, `cs`, `sd`, `ds` are odd; the result is in `[-K(m), K(m)]`.
 * - `cn`, `nc`, `cd`, `dc` give a result in `[0, 2K(m)]`; `dn`, `nd` one in `[0, K(m)]`.
 *
 * Any other `v` or `m` gives a `Complex` principal value `u` with `pq(u, m) = v`. On a branch cut
 * the values reduce at `m = 0` to those of the Wolfram inverse trigonometric functions,
 * `InverseJacobiSN(2, 0) = ArcSin[2] = π/2 - 1.317i` and `InverseJacobiCN(2, 0) = ArcCos[2] =
 * 1.317i`, and the inverse of a reciprocal is taken at `1/v`: `InverseJacobiNS(v, m) =
 * InverseJacobiSN(1/v, m)`.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxIsNaN,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  ellipticKCx,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { fromCx, toCx, type ScalarOrComplex } from '../elementwise-args.js';

const ONE: Cx = { re: 1, im: 0 };

/** Replace a negative zero imaginary part, so that a principal root is taken from above. */
function real0(z: Cx): Cx {
  return z.im === 0 ? { re: z.re, im: 0 } : z;
}

/** Carlson `R_F(x, y, z)` for complex arguments in the cut plane (Carlson 1995, algorithm 1). */
function carlsonRFCx(x: Cx, y: Cx, z: Cx): Cx {
  const zeros = [x, y, z].filter((v) => v.re === 0 && v.im === 0).length;
  if (zeros > 1) return { re: Infinity, im: 0 };
  let [a, b, c] = [real0(x), real0(y), real0(z)];
  for (let i = 0; i < 60; i++) {
    const mean = cxScale(cxAdd(cxAdd(a, b), c), 1 / 3);
    const dx = cxSub(ONE, cxDiv(a, mean));
    const dy = cxSub(ONE, cxDiv(b, mean));
    const dz: Cx = { re: -dx.re - dy.re, im: -dx.im - dy.im };
    const size = Math.max(cxAbs(dx), cxAbs(dy), cxAbs(dz));
    if (size < 3e-3 || Number.isNaN(size)) {
      const xy = cxMul(dx, dy);
      const e2 = cxSub(xy, cxMul(dz, dz));
      const e3 = cxMul(xy, dz);
      // DLMF 19.36.1; the first omitted term is of order size^6 / 10^2.
      let sum = cxAdd(ONE, cxScale(e2, -1 / 10));
      sum = cxAdd(sum, cxScale(e3, 1 / 14));
      sum = cxAdd(sum, cxScale(cxMul(e2, e2), 1 / 24));
      sum = cxAdd(sum, cxScale(cxMul(e2, e3), -3 / 44));
      return cxDiv(sum, cxSqrt(mean));
    }
    const [ra, rb, rc] = [cxSqrt(a), cxSqrt(b), cxSqrt(c)];
    const lambda = cxAdd(cxAdd(cxMul(ra, rb), cxMul(rb, rc)), cxMul(rc, ra));
    a = cxScale(cxAdd(a, lambda), 0.25);
    b = cxScale(cxAdd(b, lambda), 0.25);
    c = cxScale(cxAdd(c, lambda), 0.25);
  }
  return { re: NaN, im: NaN };
}

/** `1 - v²` without the cancellation near `v = 1`. */
function oneMinusSquare(v: Cx): Cx {
  return real0(cxMul({ re: 1 - v.re, im: -v.im }, { re: 1 + v.re, im: v.im }));
}

/** `sqrt(v² - 1)` from `w = 1 - v²`, with a positive imaginary part for a real `|v| < 1`. */
function rootOfNegative(w: Cx): Cx {
  return cxSqrt(real0({ re: -w.re, im: -w.im }));
}

/** The names of the twelve functions, without the prefix. */
type JacobiKind = 'sn' | 'cn' | 'dn' | 'ns' | 'nc' | 'nd' | 'sc' | 'sd' | 'cs' | 'cd' | 'ds' | 'dc';

/** The kind whose value is the reciprocal; the inverse at an infinite `v` is its inverse at 0. */
const RECIPROCAL: Record<JacobiKind, JacobiKind> = {
  sn: 'ns',
  ns: 'sn',
  cn: 'nc',
  nc: 'cn',
  dn: 'nd',
  nd: 'dn',
  sc: 'cs',
  cs: 'sc',
  sd: 'ds',
  ds: 'sd',
  cd: 'dc',
  dc: 'cd',
};

/** Above this modulus `v²` loses the other terms, and the reciprocal function is used. */
const LARGE_ARGUMENT = 1e8;

/** The principal inverse for `Re v >= 0`. */
function inverseRightHalf(kind: JacobiKind, v: Cx, m: Cx): Cx {
  const v2 = cxMul(v, v);
  const m1: Cx = { re: 1 - m.re, im: -m.im };
  const w = oneMinusSquare(v);
  const mw = cxMul(m, w);
  const m1v2 = cxMul(m1, v2);
  switch (kind) {
    case 'sn':
      // 1 - m v² = (1 - m) + m (1 - v²)
      return cxMul(v, carlsonRFCx(w, cxAdd(m1, mw), ONE));
    case 'ns':
      return carlsonRFCx({ re: -w.re, im: -w.im }, cxSub(v2, m), v2);
    case 'cs':
      return carlsonRFCx(v2, cxAdd(v2, m1), cxAdd(v2, ONE));
    case 'sc':
      return cxMul(v, carlsonRFCx(ONE, cxAdd(ONE, m1v2), cxAdd(ONE, v2)));
    case 'ds':
      return carlsonRFCx(cxSub(v2, m1), v2, cxAdd(v2, m));
    case 'sd':
      return cxMul(v, carlsonRFCx(cxSub(ONE, m1v2), ONE, cxAdd(ONE, cxMul(m, v2))));
    case 'cn':
      return cxMul(cxSqrt(w), carlsonRFCx(v2, cxAdd(m1, cxMul(m, v2)), ONE));
    case 'nc':
      return cxMul(rootOfNegative(w), carlsonRFCx(ONE, cxAdd(m1v2, m), v2));
    case 'cd':
      return cxMul(cxSqrt(w), carlsonRFCx(m1v2, m1, cxAdd(m1, mw)));
    case 'dc':
      return cxMul(rootOfNegative(w), carlsonRFCx(m1, m1v2, cxSub(v2, m)));
    case 'dn': {
      const s2 = real0(cxDiv(w, m));
      return cxMul(cxSqrt(s2), carlsonRFCx(cxDiv(cxSub(v2, m1), m), v2, ONE));
    }
    case 'nd': {
      const s2 = real0(cxDiv({ re: -w.re, im: -w.im }, m));
      return cxMul(cxSqrt(s2), carlsonRFCx(cxDiv(cxSub(ONE, m1v2), m), ONE, v2));
    }
  }
}

/** The principal inverse for any `v`. */
function inverseJacobiCx(kind: JacobiKind, v: Cx, m: Cx): Cx {
  if (cxIsNaN(v) || cxIsNaN(m)) return { re: NaN, im: NaN };
  const size = cxAbs(v);
  if (size > LARGE_ARGUMENT) {
    return inverseJacobiCx(
      RECIPROCAL[kind],
      size === Infinity ? { re: 0, im: 0 } : cxDiv(ONE, v),
      m
    );
  }
  if (v.re > 0 || (v.re === 0 && v.im >= 0)) return inverseRightHalf(kind, v, m);
  const u = inverseRightHalf(kind, { re: -v.re, im: -v.im }, m);
  if (kind === 'dn' || kind === 'nd') {
    // dn(u + 2iK') = -dn(u)
    const kPrime = ellipticKCx({ re: 1 - m.re, im: -m.im });
    return { re: u.re - 2 * kPrime.im, im: u.im + 2 * kPrime.re };
  }
  if (kind === 'cn' || kind === 'nc' || kind === 'cd' || kind === 'dc') {
    // cn(2K - u) = -cn(u); at m = 1, where K is infinite, sech(u + iπ) = -sech(u).
    if (m.re === 1 && m.im === 0) return { re: u.re, im: u.im + Math.PI };
    return cxSub(cxScale(ellipticKCx(m), 2), u);
  }
  return { re: -u.re, im: -u.im };
}

/** Validate the arguments and give a real result as a number. */
function inverseJacobi(fn: string, kind: JacobiKind, v: unknown, m: unknown): ScalarOrComplex {
  const vc = toCx(fn, 'v', v);
  const mc = toCx(fn, 'm', m);
  if ((kind === 'dn' || kind === 'nd') && mc.re === 0 && mc.im === 0) {
    throw new RangeError(`${fn}: at m = 0 the function is the constant 1 and has no inverse`);
  }
  if ((kind === 'cd' || kind === 'dc') && mc.re === 1 && mc.im === 0) {
    throw new RangeError(`${fn}: at m = 1 the function is the constant 1 and has no inverse`);
  }
  const u = inverseJacobiCx(kind, vc, mc);
  // An infinite R_F, for example at sn = 1 with m = 1, has no imaginary part.
  if (Math.abs(u.re) === Infinity && Number.isNaN(u.im)) u.im = 0;
  const realInput = typeof v === 'number' && typeof m === 'number';
  if (realInput && (u.im === 0 || Number.isNaN(u.re))) return u.re === 0 ? 0 : u.re;
  return fromCx(u);
}

/**
 * Inverse Jacobi elliptic function `sn⁻¹(v | m)` (Wolfram `InverseJacobiSN`): the `u` with
 * `sn(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `-1 <= v <= 1`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiSN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiSN', 'sn', v, m);
}

/**
 * Inverse Jacobi elliptic function `cn⁻¹(v | m)` (Wolfram `InverseJacobiCN`): the `u` with
 * `cn(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `-1 <= v <= 1`, a number in `[0, 2K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiCN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiCN', 'cn', v, m);
}

/**
 * Inverse Jacobi elliptic function `dn⁻¹(v | m)` (Wolfram `InverseJacobiDN`): the `u` with
 * `dn(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `√(1-m) <= v <= 1`, a number in `[0, K(m)]`; otherwise a principal `Complex` value
 * @throws RangeError at `m = 0`, where the function is constant
 */
export function InverseJacobiDN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiDN', 'dn', v, m);
}

/**
 * Inverse Jacobi elliptic function `ns⁻¹(v | m)` (Wolfram `InverseJacobiNS`): the `u` with
 * `ns(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `|v| >= 1`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiNS(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiNS', 'ns', v, m);
}

/**
 * Inverse Jacobi elliptic function `nc⁻¹(v | m)` (Wolfram `InverseJacobiNC`): the `u` with
 * `nc(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `|v| >= 1`, a number in `[0, 2K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiNC(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiNC', 'nc', v, m);
}

/**
 * Inverse Jacobi elliptic function `nd⁻¹(v | m)` (Wolfram `InverseJacobiND`): the `u` with
 * `nd(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `1 <= v <= 1/√(1-m)`, a number in `[0, K(m)]`; otherwise a principal `Complex` value
 * @throws RangeError at `m = 0`, where the function is constant
 */
export function InverseJacobiND(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiND', 'nd', v, m);
}

/**
 * Inverse Jacobi elliptic function `sc⁻¹(v | m)` (Wolfram `InverseJacobiSC`): the `u` with
 * `sc(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and every real `v`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiSC(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiSC', 'sc', v, m);
}

/**
 * Inverse Jacobi elliptic function `sd⁻¹(v | m)` (Wolfram `InverseJacobiSD`): the `u` with
 * `sd(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `|v| <= 1/√(1-m)`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiSD(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiSD', 'sd', v, m);
}

/**
 * Inverse Jacobi elliptic function `cs⁻¹(v | m)` (Wolfram `InverseJacobiCS`): the `u` with
 * `cs(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and every real `v`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiCS(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiCS', 'cs', v, m);
}

/**
 * Inverse Jacobi elliptic function `cd⁻¹(v | m)` (Wolfram `InverseJacobiCD`): the `u` with
 * `cd(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `-1 <= v <= 1`, a number in `[0, 2K(m)]`; otherwise a principal `Complex` value
 * @throws RangeError at `m = 1`, where the function is constant
 */
export function InverseJacobiCD(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiCD', 'cd', v, m);
}

/**
 * Inverse Jacobi elliptic function `ds⁻¹(v | m)` (Wolfram `InverseJacobiDS`): the `u` with
 * `ds(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `|v| >= √(1-m)`, a number in `[-K(m), K(m)]`; otherwise a principal `Complex` value
 */
export function InverseJacobiDS(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiDS', 'ds', v, m);
}

/**
 * Inverse Jacobi elliptic function `dc⁻¹(v | m)` (Wolfram `InverseJacobiDC`): the `u` with
 * `dc(u | m) = v`.
 *
 * @param v - Function value, real or complex
 * @param m - Parameter `m = k²`, real or complex
 * @returns For `0 <= m <= 1` and `|v| >= 1`, a number in `[0, 2K(m)]`; otherwise a principal `Complex` value
 * @throws RangeError at `m = 1`, where the function is constant
 */
export function InverseJacobiDC(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex {
  return inverseJacobi('InverseJacobiDC', 'dc', v, m);
}
