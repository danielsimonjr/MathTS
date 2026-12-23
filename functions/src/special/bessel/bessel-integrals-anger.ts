/**
 * Derivatives of the Hankel function `H1`, the weighted integral `besselpoly`, and the Anger
 * function.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  besselJCx,
  besselJScalar,
  besselKCx,
  besselYCx,
  cxAbs,
  cxAdd,
  cxCos,
  cxDiv,
  cxMul,
  cxPow,
  cxRgamma,
  cxScale,
  cxSub,
  rgammaScalar,
  sinPiScalar,
  cosPiScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { realUfunc } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { rootsLegendre } from '../../numeric/quadrature/gauss-nodes.js';

function toCx(name: string, value: unknown): Cx {
  if (typeof value === 'number') return { re: value, im: 0 };
  if (isComplex(value)) return { re: value.re, im: value.im };
  throw new TypeError(`${name}: z must be a number or Complex, got ${typeof value}`);
}

function checkOrder(name: string, value: unknown): asserts value is number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: the order must be a number, got ${typeof value}`);
  }
}

/** `H1_nu(z)`; off the real axis in the upper half-plane through K, where `J + iY` cancels. */
function hankelFirst(nu: number, z: Cx): Cx {
  if (nu < 0) {
    const h = hankelFirst(-nu, z);
    return cxMul({ re: cosPiScalar(-nu), im: sinPiScalar(-nu) }, h);
  }
  const order: Cx = { re: nu, im: 0 };
  if (z.im > 0) {
    // H1_nu(z) = 2 / (pi i) exp(-i pi nu / 2) K_nu(-i z) (DLMF 10.27.8)
    const k = besselKCx(order, { re: z.im, im: -z.re });
    const phase: Cx = { re: cosPiScalar(nu / 2), im: -sinPiScalar(nu / 2) };
    const v = cxScale(cxMul(phase, k), 2 / Math.PI);
    return { re: v.im, im: -v.re };
  }
  const j = besselJCx(order, z);
  const y = besselYCx(order, z);
  return { re: j.re - y.im, im: j.im + y.re };
}

/**
 * `n`-th derivative of the Hankel function `H1_nu(z)` with respect to `z`
 * (`scipy.special.h1vp(v, z, n = 1)`):
 * `2^-n sum_k (-1)^k binom(n, k) H1_{nu - n + 2k}(z)` (DLMF 10.6.7).
 *
 * @param nu - Real order
 * @param z - Real or complex argument
 * @param n - Order of the derivative (default 1; 0 gives `H1_nu(z)`)
 *
 * @example
 * h1vp(0, 1) // -H1_1(1) = -0.44005058574493355 + 0.7812128213002887i
 */
export function h1vp(nu: number, z: number | Complex, n = 1): Complex {
  checkOrder('h1vp', nu);
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`h1vp: n must be a non-negative integer, got ${n}`);
  }
  const zc = toCx('h1vp', z);
  let sum: Cx = { re: 0, im: 0 };
  let binomial = 1;
  for (let k = 0; k <= n; k++) {
    const term = cxScale(hankelFirst(nu - n + 2 * k, zc), k % 2 === 0 ? binomial : -binomial);
    sum = cxAdd(sum, term);
    binomial = (binomial * (n - k)) / (k + 1);
  }
  const value = cxScale(sum, Math.pow(2, -n));
  return new Complex(value.re, value.im);
}

const GAUSS_POINTS = 24;
let gaussRule: { nodes: readonly number[]; weights: readonly number[] } | undefined;

function gaussLegendre(): { nodes: readonly number[]; weights: readonly number[] } {
  gaussRule ??= rootsLegendre(GAUSS_POINTS);
  return gaussRule;
}

/** `integral_0^c t^lmb J_nu(t) dt` by the power series, for a small `c`. */
function besselMomentSeries(c: number, lmb: number, nu: number): number {
  const q = -(c * c) / 4;
  let term = Math.pow(c / 2, nu) * rgammaScalar(nu + 1);
  // A negative integer order starts with zero terms, so the recurrence starts after them.
  let m = 0;
  if (Number.isInteger(nu) && nu < 0) {
    m = -nu;
    term = (m % 2 === 0 ? 1 : -1) * Math.pow(c / 2, m) * rgammaScalar(m + 1);
  }
  let sum = 0;
  for (; m < 500; m++) {
    const part = term / (2 * m + nu + lmb + 1);
    sum += part;
    if (Math.abs(part) < 1e-17 * Math.abs(sum)) break;
    term *= q / ((m + 1) * (m + 1 + nu));
  }
  return sum * Math.pow(c, lmb + 1);
}

/**
 * Weighted integral of a Bessel function, `integral_0^1 x^lmb J_nu(2 a x) dx`
 * (`scipy.special.besselpoly(a, lmb, nu)`).
 *
 * The integral needs `lmb + nu > -1` (for a negative integer `nu`, `lmb + |nu| > -1`); without it
 * the result is NaN. NaN also for `a < 0` with a non-integer `nu`.
 *
 * @example
 * besselpoly(1, 0, 0) // integral_0^1 J_0(2x) dx = 0.7128851465985135
 */
export const besselpoly = /* @__PURE__ */ realUfunc(
  'besselpoly',
  (a: number, lmb: number, nu: number): number => {
    if (![a, lmb, nu].every((v) => Number.isFinite(v))) return NaN;
    const integer = Number.isInteger(nu);
    if (!(lmb + (integer ? Math.abs(nu) : nu) > -1)) return NaN;
    if (a < 0) return integer ? (nu % 2 === 0 ? 1 : -1) * besselpoly(-a, lmb, nu) : NaN;
    if (a === 0) return nu === 0 ? 1 / (lmb + 1) : 0;
    // With t = 2 a x: (2a)^-(lmb+1) integral_0^{2a} t^lmb J_nu(t) dt.
    const end = 2 * a;
    const split = Math.min(end, 6 + Math.abs(nu) / 2);
    if (split === end) {
      // The scaled series: the factor (2a)^-(lmb+1) cancels analytically.
      return besselMomentSeries(end, lmb, nu) * Math.pow(end, -lmb - 1);
    }
    let sum = besselMomentSeries(split, lmb, nu);
    const panels = Math.ceil((end - split) / 8);
    const h = (end - split) / panels;
    const { nodes, weights } = gaussLegendre();
    for (let p = 0; p < panels; p++) {
      const mid = split + (p + 0.5) * h;
      let part = 0;
      for (let i = 0; i < GAUSS_POINTS; i++) {
        const t = mid + (h / 2) * nodes[i];
        part += weights[i] * Math.pow(t, lmb) * besselJScalar(nu, t);
      }
      sum += (part * h) / 2;
    }
    return sum * Math.pow(end, -lmb - 1);
  }
);

/** `cos(pi nu / 2) S1 + sin(pi nu / 2) S2`, the ascending series (DLMF 11.10.8-9). */
function angerSeries(nu: number, z: Cx): Cx {
  const half = cxScale(z, 0.5);
  const q = cxScale(cxMul(half, half), -1);
  const part = (start: Cx, up: number, down: number): Cx => {
    let term = cxMul(start, cxMul(cxRgamma({ re: up, im: 0 }), cxRgamma({ re: down, im: 0 })));
    let sum = term;
    // An integer nu can make the first terms exactly 0; restart the product from 1/Gamma.
    for (let k = 1; k < 400; k++) {
      const u = up + k;
      const d = down + k;
      if (term.re === 0 && term.im === 0) {
        term = cxMul(
          cxMul(start, cxPow(q, { re: k, im: 0 })),
          cxMul(cxRgamma({ re: u, im: 0 }), cxRgamma({ re: d, im: 0 }))
        );
      } else {
        term = cxScale(cxMul(term, q), 1 / ((u - 1) * (d - 1)));
      }
      sum = cxAdd(sum, term);
      if (k > Math.abs(nu) / 2 + 2 && cxAbs(term) <= 1e-17 * cxAbs(sum)) break;
    }
    return sum;
  };
  const s1 = part({ re: 1, im: 0 }, 1 + nu / 2, 1 - nu / 2);
  const s2 = part(half, 1.5 + nu / 2, 1.5 - nu / 2);
  return cxAdd(cxScale(s1, cosPiScalar(nu / 2)), cxScale(s2, sinPiScalar(nu / 2)));
}

/** `J_nu(z) + sin(pi nu) / (pi z) (sum F_k / z^2k - nu / z sum G_k / z^2k)` (DLMF 11.11.2). */
function angerAsymptotic(nu: number, z: Cx): Cx {
  const v = cxDiv({ re: 1, im: 0 }, cxMul(z, z));
  const sum = (offset: number): Cx => {
    let term: Cx = { re: 1, im: 0 };
    let total = term;
    let size = 1;
    for (let k = 1; k < 60; k++) {
      const j = 2 * k - offset;
      const next = cxScale(cxMul(term, v), nu * nu - j * j);
      const nextSize = cxAbs(next);
      if (nextSize >= size) break;
      term = next;
      size = nextSize;
      total = cxAdd(total, term);
      if (size < 1e-17) break;
    }
    return total;
  };
  const correction = cxSub(sum(1), cxMul(cxDiv({ re: nu, im: 0 }, z), sum(0)));
  const lead = cxDiv({ re: sinPiScalar(nu) / Math.PI, im: 0 }, z);
  return cxAdd(besselJCx({ re: nu, im: 0 }, z), cxMul(lead, correction));
}

/** `(1 / pi) integral_0^pi cos(nu t - z sin t) dt` by Gauss-Legendre panels. */
function angerQuadrature(nu: number, z: Cx): Cx {
  const panels = Math.ceil((cxAbs(z) + Math.abs(nu)) / 6) + 1;
  const h = Math.PI / panels;
  const { nodes, weights } = gaussLegendre();
  let sum: Cx = { re: 0, im: 0 };
  for (let p = 0; p < panels; p++) {
    for (let i = 0; i < GAUSS_POINTS; i++) {
      const t = (p + 0.5 + nodes[i] / 2) * h;
      const s = Math.sin(t);
      const value = cxCos({ re: nu * t - z.re * s, im: -z.im * s });
      sum = cxAdd(sum, cxScale(value, weights[i]));
    }
  }
  return cxScale(sum, h / 2 / Math.PI);
}

function anger(nu: number, z: Cx): Cx {
  if (![nu, z.re, z.im].every((v) => Number.isFinite(v))) return { re: NaN, im: NaN };
  if (Number.isInteger(nu)) return besselJCx({ re: nu, im: 0 }, z);
  const size = cxAbs(z);
  if (size <= 2) return angerSeries(nu, z);
  if (size > 40 + nu * nu) {
    // J_nu(-z) = J_{-nu}(z) for the Anger function.
    return z.re >= 0 ? angerAsymptotic(nu, z) : angerAsymptotic(-nu, { re: -z.re, im: -z.im });
  }
  return angerQuadrature(nu, z);
}

/**
 * Anger function `J_nu(z) = (1 / pi) integral_0^pi cos(nu t - z sin t) dt` (Mathematica
 * `AngerJ[nu, z]`, DLMF 11.10.1). It is entire in `z`, and equal to the Bessel function for an
 * integer `nu`.
 *
 * @param nu - Real order
 * @param z - Real or complex argument
 * @returns A `number` for a real `z`, a `Complex` for a complex one
 *
 * @example
 * AngerJ(0.5, 1) // 0.855165309679262
 */
export function AngerJ(nu: number, z: number): number;
export function AngerJ(nu: number, z: Complex): Complex;
export function AngerJ(nu: number, z: number | Complex): number | Complex;
export function AngerJ(nu: number, z: number | Complex): number | Complex {
  checkOrder('AngerJ', nu);
  const value = anger(nu, toCx('AngerJ', z));
  return typeof z === 'number' ? value.re : new Complex(value.re, value.im);
}
