/**
 * Neville theta functions and the modular lambda function (Wolfram `NevilleThetaC/D/N/S` and
 * `ModularLambda`, #1631).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAdd,
  cxCos,
  cxDiv,
  cxExp,
  cxMul,
  cxScale,
  cxSin,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { readScalar, requireNumber } from '../special-args.js';
import { ellipticCKScalar } from './elliptic-extended.js';

type NevilleKind = 'c' | 'd' | 'n' | 's';

const ONE: Cx = { re: 1, im: 0 };

/** `q^p` times `cos(k v)` or `sin(k v)`, with the two exponents joined where the product would overflow. */
function waveTerm(sine: boolean, logQ: number, p: number, k: number, v: Cx): Cx {
  const w = cxScale(v, k);
  if (Math.abs(w.im) < 300) return cxScale(sine ? cxSin(w) : cxCos(w), Math.exp(logQ * p));
  // Only e^{∓i w} counts for Im w = ±|Im w|: cos w ≈ e^{∓iw}/2, sin w ≈ ±i e^{∓iw}/2.
  const sign = w.im > 0 ? 1 : -1;
  const e = cxExp({ re: logQ * p + Math.abs(w.im), im: -sign * w.re });
  return sine ? { re: (-sign * e.im) / 2, im: (sign * e.re) / 2 } : cxScale(e, 0.5);
}

/** The normalised theta quotient at `v = πz / 2K` for a nome `0 <= q <= 0.0433` (`m <= 1/2`). */
function nevilleSeries(kind: NevilleKind, v: Cx, q: number): Cx {
  const logQ = Math.log(q);
  const odd = kind === 'c' || kind === 's';
  const alternating = kind === 's' || kind === 'n';
  // The terms grow up to n ≈ |Im v| / ln(1/q) and fall as q^{n²} after that.
  const last = 6 + (q === 0 ? 0 : Math.ceil(Math.abs(v.im) / -logQ));
  let top = odd ? (kind === 's' ? cxSin(v) : cxCos(v)) : ONE;
  if (odd && Math.abs(v.im) >= 300) top = waveTerm(kind === 's', logQ, 0, 1, v);
  let bottom = 1;
  if (q > 0) {
    for (let n = 1; n <= last; n++) {
      const sign = alternating && n % 2 === 1 ? -1 : 1;
      const p = odd ? n * (n + 1) : n * n;
      const k = odd ? 2 * n + 1 : 2 * n;
      top = cxAdd(top, cxScale(waveTerm(kind === 's', logQ, p, k, v), sign * (odd ? 1 : 2)));
      bottom += sign * (odd ? (kind === 's' ? k : 1) : 2) * Math.exp(logQ * p);
    }
  }
  return cxScale(top, 1 / bottom);
}

/** Jacobi's imaginary transformation exchanges `c` and `n`. */
const IMAGINARY_PARTNER: Record<NevilleKind, NevilleKind> = { c: 'n', n: 'c', d: 'd', s: 's' };

/** The quotient for the parameter `m` and its complement `mc = 1 - m`. */
function nevilleKernel(kind: NevilleKind, z: Cx, m: number, mc: number): Cx {
  if (m < 0) {
    // The nome changes its sign: θ_3 and θ_4 change places, and K(m) = K(m/(m-1)) / √(1-m).
    const root = Math.sqrt(1 - m);
    const partner = kind === 'd' ? 'n' : kind === 'n' ? 'd' : kind;
    const v = nevilleKernel(partner, cxScale(z, root), m / (m - 1), 1 / (1 - m));
    return kind === 's' ? cxScale(v, 1 / root) : v;
  }
  if (mc === 0) {
    if (kind === 's' || kind === 'n') {
      const w = { re: -z.im, im: z.re }; // sinh z = -i sin(iz), cosh z = cos(iz)
      if (kind === 'n') return cxCos(w);
      const s = cxSin(w);
      return { re: s.im, im: -s.re };
    }
    return ONE;
  }
  const K = ellipticCKScalar(mc);
  const Kc = ellipticCKScalar(m);
  // Period 2K along the real axis, with a change of sign for c and s.
  const turns = Math.round(z.re / (2 * K));
  const x: Cx = { re: z.re - 2 * K * turns, im: z.im };
  let v: Cx;
  if (m <= 0.5) {
    v = nevilleSeries(kind, cxScale(x, Math.PI / (2 * K)), Math.exp((-Math.PI * Kc) / K));
    if (kind === 's') v = cxScale(v, (2 * K) / Math.PI);
  } else {
    const w = cxScale({ re: -x.im, im: x.re }, Math.PI / (2 * Kc));
    v = nevilleSeries(IMAGINARY_PARTNER[kind], w, Math.exp((-Math.PI * K) / Kc));
    v = cxMul(v, cxExp(cxScale(cxMul(x, x), -Math.PI / (4 * K * Kc))));
    if (kind === 's') v = cxScale({ re: v.im, im: -v.re }, (2 * Kc) / Math.PI);
  }
  return (kind === 'c' || kind === 's') && turns % 2 !== 0 ? cxScale(v, -1) : v;
}

function neville(fn: string, kind: NevilleKind, z: number | Complex, m: number): number | Complex {
  const x = readScalar(fn, 'z', z);
  requireNumber(fn, 'm', m);
  if (Number.isNaN(m) || Number.isNaN(x.re) || Number.isNaN(x.im)) return NaN;
  if (m > 1 || m === -Infinity) {
    throw new RangeError(`${fn}: m must be a finite number <= 1, got ${m}`);
  }
  if (!Number.isFinite(x.re) || !Number.isFinite(x.im)) {
    throw new RangeError(`${fn}: z must be finite`);
  }
  const v = nevilleKernel(kind, x, m, 1 - m);
  return isComplex(z) ? new Complex(v.re, v.im) : v.re;
}

/**
 * Neville theta function `θ_c(z | m) = θ_2(πz/2K, q) / θ_2(0, q)` (Wolfram `NevilleThetaC`), with
 * `K = K(m)` and the nome `q = e^{-πK(1-m)/K(m)}`. `cn(z|m) = θ_c / θ_n`.
 *
 * @param z - Real or complex argument
 * @param m - Real parameter `m <= 1`
 *
 * @example
 * NevilleThetaC(1, 0) // 0.5403023058681398 (= cos 1)
 */
export function NevilleThetaC(z: number, m: number): number;
export function NevilleThetaC(z: number | Complex, m: number): number | Complex;
export function NevilleThetaC(z: number | Complex, m: number): number | Complex {
  return neville('NevilleThetaC', 'c', z, m);
}

/**
 * Neville theta function `θ_d(z | m) = θ_3(πz/2K, q) / θ_3(0, q)` (Wolfram `NevilleThetaD`).
 * `dn(z|m) = θ_d / θ_n`.
 *
 * @param z - Real or complex argument
 * @param m - Real parameter `m <= 1`
 *
 * @example
 * NevilleThetaD(1, 0) // 1
 */
export function NevilleThetaD(z: number, m: number): number;
export function NevilleThetaD(z: number | Complex, m: number): number | Complex;
export function NevilleThetaD(z: number | Complex, m: number): number | Complex {
  return neville('NevilleThetaD', 'd', z, m);
}

/**
 * Neville theta function `θ_n(z | m) = θ_4(πz/2K, q) / θ_4(0, q)` (Wolfram `NevilleThetaN`), the common
 * denominator of `sn`, `cn` and `dn`.
 *
 * @param z - Real or complex argument
 * @param m - Real parameter `m <= 1`
 *
 * @example
 * NevilleThetaN(1, 1) // 1.5430806348152437 (= cosh 1)
 */
export function NevilleThetaN(z: number, m: number): number;
export function NevilleThetaN(z: number | Complex, m: number): number | Complex;
export function NevilleThetaN(z: number | Complex, m: number): number | Complex {
  return neville('NevilleThetaN', 'n', z, m);
}

/**
 * Neville theta function `θ_s(z | m) = (2K/π) θ_1(πz/2K, q) / θ_1'(0, q)` (Wolfram `NevilleThetaS`).
 * `sn(z|m) = θ_s / θ_n`.
 *
 * @param z - Real or complex argument
 * @param m - Real parameter `m <= 1`
 *
 * @example
 * NevilleThetaS(1, 1) // 1.1752011936438014 (= sinh 1)
 */
export function NevilleThetaS(z: number, m: number): number;
export function NevilleThetaS(z: number | Complex, m: number): number | Complex;
export function NevilleThetaS(z: number | Complex, m: number): number | Complex {
  return neville('NevilleThetaS', 's', z, m);
}

/** Largest number of inversions; each one at least doubles a small `Im τ` in practice. */
const MAX_REDUCTIONS = 10_000;

/**
 * Modular lambda function `λ(τ) = θ_2(0, q)⁴ / θ_3(0, q)⁴` with `q = e^{iπτ}` (Wolfram `ModularLambda`). It is the
 * elliptic parameter `m` for which `iK(1-m)/K(m) = τ`.
 *
 * @param tau - Point of the upper half plane (`Im τ > 0`)
 *
 * @example
 * ModularLambda(new Complex(0, 1)) // 0.5
 */
export function ModularLambda(tau: number | Complex): Complex {
  const fn = 'ModularLambda';
  let t = readScalar(fn, 'tau', tau);
  if (Number.isNaN(t.re) || Number.isNaN(t.im)) return new Complex(NaN, NaN);
  if (!(t.im > 0)) throw new RangeError(`${fn}: tau must have a positive imaginary part`);
  if (!Number.isFinite(t.re)) throw new RangeError(`${fn}: tau must have a finite real part`);
  if (t.im === Infinity) return new Complex(0, 0);
  // λ(τ+1) = λ/(λ-1), λ(-1/τ) = 1 - λ. The steps bring τ to |Re τ| <= 1/2, |τ| >= 1.
  const steps: ('shift' | 'invert')[] = [];
  for (let i = 0; ; i++) {
    const n = Math.round(t.re);
    if (n % 2 !== 0) steps.push('shift');
    t = { re: t.re - n, im: t.im };
    const size = t.re * t.re + t.im * t.im;
    if (size >= 1 - 1e-12) break;
    if (i >= MAX_REDUCTIONS || size === 0) {
      throw new RangeError(`${fn}: tau is too close to the real axis`);
    }
    steps.push('invert');
    t = { re: -t.re / size, im: t.im / size };
  }
  // λ = 16 q Π ((1+q^{2n}) / (1+q^{2n-1}))⁸ and 1 - λ = Π ((1-q^{2n-1}) / (1+q^{2n-1}))⁸, |q| <= 0.066
  const q = cxExp({ re: -Math.PI * t.im, im: Math.PI * t.re });
  let a = ONE;
  let b = ONE;
  let power = q;
  for (let n = 1; n <= 8; n++) {
    const d = cxAdd(ONE, power);
    b = cxMul(b, cxDiv(cxSub(ONE, power), d));
    power = cxMul(power, q);
    a = cxMul(a, cxDiv(cxAdd(ONE, power), d));
    power = cxMul(power, q);
  }
  const eighth = (v: Cx): Cx => {
    const v2 = cxMul(v, v);
    const v4 = cxMul(v2, v2);
    return cxMul(v4, v4);
  };
  let lambda = cxMul(cxScale(q, 16), eighth(a));
  let complement = eighth(b);
  // The pair (λ, 1-λ) goes back through the steps by products and quotients only.
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i] === 'invert') [lambda, complement] = [complement, lambda];
    else {
      lambda = cxScale(cxDiv(lambda, complement), -1);
      complement = cxDiv(ONE, complement);
    }
  }
  return new Complex(lambda.re, lambda.im);
}
