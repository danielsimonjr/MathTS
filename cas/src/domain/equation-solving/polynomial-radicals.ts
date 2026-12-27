/**
 * Exact roots of polynomials in radicals: rational factors, quadratics, binomials, cyclotomic
 * polynomials, polynomials in a power of the variable, cubics (Cardano) and quartics (Ferrari).
 *
 * @packageDocumentation
 */

import {
  SX_HALF,
  SX_I,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
  SX_TWO,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxSqrt,
  sxSub,
} from '../exact-expression/sx.js';
import { evaluateSx, sxConstantSign, sxIsZero } from '../exact-expression/sx-text.js';
import {
  factorIntegers,
  sxSimplify,
  toPrimitiveIntegers,
} from '../exact-expression/sx-rational.js';
import type { BigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';

/** One exact root with its multiplicity. */
export interface ExactRoot {
  readonly value: Sx;
  readonly mult: number;
}

/** An irreducible integer polynomial (lowest degree first) whose roots have no radical form here. */
export interface UnresolvedFactor {
  readonly poly: readonly bigint[];
  readonly mult: number;
}

/** All roots of one polynomial. */
export interface PolynomialRoots {
  readonly roots: readonly ExactRoot[];
  readonly unresolved: readonly UnresolvedFactor[];
}

/** How a cubic with three irrational real roots is written. */
export type CubicForm = 'trigonometric' | 'complex';

/** Which irreducible factors keep a root object instead of a radical form. */
export interface RadicalDegrees {
  /** Write the roots of cubics in radicals, default true. */
  readonly cubics?: boolean;
  /** Write the roots of quartics in radicals, default true. */
  readonly quartics?: boolean;
}

const tidy = (e: Sx): Sx => (sxFreeSymbols(e).size === 0 ? sxExpand(e) : sxSimplify(e));

/** `e^(2*pi*i*k/n)` with exact cosine and sine where they have radicals. */
function rootOfUnity(k: number, n: number): Sx {
  const turn = 2 * k > n ? k - n : k;
  const angle = sxMul(sxNum(2 * turn, n), SX_PI);
  return sxExpand(sxAdd(sxCall('cos', angle), sxMul(SX_I, sxCall('sin', angle))));
}

/** The `n`-th roots of `a`. */
export function nthRootsOf(a: Sx, n: number): Sx[] {
  if (n === 1) return [a];
  if (sxIsZeroNum(a)) return [SX_ZERO];
  const out: Sx[] = [];
  if (sxFreeSymbols(a).size === 0 && sxConstantSign(a) === -1) {
    const size = sxPow(sxNeg(a), sxNum(1, n));
    for (let k = 0; k < n; k++) out.push(sxExpand(sxMul(size, rootOfUnity(2 * k + 1, 2 * n))));
    return out;
  }
  const size = sxPow(a, sxNum(1, n));
  for (let k = 0; k < n; k++) out.push(sxExpand(sxMul(size, rootOfUnity(k, n))));
  return out;
}

/** The two roots of `a*x^2 + b*x + c`. */
export function quadraticFormula(a: Sx, b: Sx, c: Sx): [Sx, Sx] {
  const disc = tidy(sxSub(sxPow(b, SX_TWO), sxMul(sxNum(4), a, c)));
  const root = sxSqrt(disc);
  const den = sxPow(sxMul(SX_TWO, a), SX_NEG_ONE);
  const mid = sxNeg(sxMul(b, den));
  const half = sxMul(root, den);
  return [tidy(sxSub(mid, half)), tidy(sxAdd(mid, half))];
}

/** The real cube root of a real constant. */
function realCubeRoot(a: Sx): Sx {
  const third = sxNum(1, 3);
  return sxConstantSign(a) === -1 ? sxNeg(sxPow(tidy(sxNeg(a)), third)) : sxPow(a, third);
}

let cubeRootsOfUnity: readonly [Sx, Sx] | undefined;

/** The two complex cube roots of 1. Built on first use, so that a bundle can drop this module. */
function omegas(): readonly [Sx, Sx] {
  if (cubeRootsOfUnity) return cubeRootsOfUnity;
  const half = sxNum(-1, 2);
  const imaginary = sxMul(SX_HALF, sxSqrt(sxNum(3)), SX_I);
  cubeRootsOfUnity = [sxExpand(sxAdd(half, imaginary)), sxExpand(sxSub(half, imaginary))];
  return cubeRootsOfUnity;
}

/** The roots of `t^3 + p*t + q`; the first one is real when `p` and `q` are real constants. */
function depressedCubic(p: Sx, q: Sx, form: CubicForm): Sx[] {
  if (sxIsZero(p)) return nthRootsOf(tidy(sxNeg(q)), 3);
  if (sxIsZero(q)) return [SX_ZERO, ...nthRootsOf(tidy(sxNeg(p)), 2)];
  const disc = tidy(
    sxAdd(sxMul(sxNum(1, 4), sxPow(q, SX_TWO)), sxMul(sxNum(1, 27), sxPow(p, sxNum(3))))
  );
  const constant = sxFreeSymbols(disc).size === 0;
  const sign = constant ? sxConstantSign(disc) : null;
  if (sign === 1 || sign === 0) {
    const root = sxSqrt(disc);
    const u = realCubeRoot(tidy(sxSub(root, sxMul(SX_HALF, q))));
    const v = realCubeRoot(tidy(sxSub(sxNeg(root), sxMul(SX_HALF, q))));
    const real = tidy(sxAdd(u, v));
    const middle = sxMul(sxNum(-1, 2), real);
    const side = sxMul(SX_HALF, sxSqrt(sxNum(3)), SX_I, sxSub(u, v));
    return [real, tidy(sxSub(middle, side)), tidy(sxAdd(middle, side))];
  }
  if (sign === -1 && form === 'trigonometric') {
    // Three real roots: 2*sqrt(-p/3)*cos((acos(3q/(2p)*sqrt(-3/p)) - 2*pi*k)/3).
    const size = sxMul(SX_TWO, sxSqrt(sxMul(sxNum(-1, 3), p)));
    const inner = tidy(
      sxMul(sxNum(3, 2), sxDiv(q, p), sxSqrt(sxMul(sxNum(-3), sxPow(p, SX_NEG_ONE))))
    );
    const angle = sxMul(sxNum(1, 3), sxCall('acos', inner));
    return [0, 1, 2].map((k) =>
      sxMul(size, sxCall('cos', sxSub(angle, sxMul(sxNum(2 * k, 3), SX_PI))))
    );
  }
  const u = sxPow(tidy(sxSub(sxSqrt(disc), sxMul(SX_HALF, q))), sxNum(1, 3));
  const v = sxMul(sxNum(-1, 3), p, sxPow(u, SX_NEG_ONE));
  const [omega, omega2] = omegas();
  return [
    sxAdd(u, v),
    sxAdd(sxMul(omega, u), sxMul(omega2, v)),
    sxAdd(sxMul(omega2, u), sxMul(omega, v)),
  ];
}

/** The roots of `a3*x^3 + a2*x^2 + a1*x + a0`. */
export function cubicRadicals(c: readonly Sx[], form: CubicForm = 'trigonometric'): Sx[] {
  const [d, cc, b, a] = c;
  const inv = sxPow(a, SX_NEG_ONE);
  const B = sxMul(b, inv);
  const C = sxMul(cc, inv);
  const D = sxMul(d, inv);
  const shift = sxMul(sxNum(-1, 3), B);
  const p = tidy(sxSub(C, sxMul(sxNum(1, 3), sxPow(B, SX_TWO))));
  const q = tidy(sxAdd(sxMul(sxNum(2, 27), sxPow(B, sxNum(3))), sxMul(sxNum(-1, 3), B, C), D));
  return depressedCubic(p, q, form).map((t) => tidy(sxAdd(t, shift)));
}

/** The roots of `a4*x^4 + ... + a0` by Ferrari's method. */
export function quarticRadicals(c: readonly Sx[], form: CubicForm = 'trigonometric'): Sx[] {
  const inv = sxPow(c[4], SX_NEG_ONE);
  const [e, d, cc, b] = c.slice(0, 4).map((x) => sxMul(x, inv));
  const b2 = sxPow(b, SX_TWO);
  const p = tidy(sxSub(cc, sxMul(sxNum(3, 8), b2)));
  const q = tidy(sxAdd(sxMul(sxNum(1, 8), b2, b), sxMul(sxNum(-1, 2), b, cc), d));
  const r = tidy(
    sxAdd(sxMul(sxNum(-3, 256), b2, b2), sxMul(sxNum(1, 16), b2, cc), sxMul(sxNum(-1, 4), b, d), e)
  );
  const shift = sxMul(sxNum(-1, 4), b);
  let roots: Sx[];
  if (sxIsZero(q)) {
    const [u, v] = quadraticFormula(SX_ONE, p, r);
    roots = [...nthRootsOf(u, 2), ...nthRootsOf(v, 2)];
  } else {
    // 8m^3 + 8p*m^2 + (2p^2 - 8r)*m - q^2 = 0 has a positive real root for real p, q, r.
    const resolvent = [
      sxNeg(sxPow(q, SX_TWO)),
      sxSub(sxMul(SX_TWO, sxPow(p, SX_TWO)), sxMul(sxNum(8), r)),
      sxMul(sxNum(8), p),
      sxNum(8),
    ].map(tidy);
    const candidates = polynomialRadicals(resolvent, form).roots.map((x) => x.value);
    const positive = candidates.filter((m) => sxConstantSign(m) === 1);
    const m =
      positive.find((x) => sxRational(x) !== null) ??
      positive[0] ??
      candidates.find((x) => !sxIsZero(x));
    if (m === undefined) throw new RangeError('the quartic has no usable resolvent root');
    const s = sxSqrt(sxMul(SX_TWO, m));
    const t = sxDiv(sxMul(SX_TWO, q), s);
    const base = sxNeg(sxAdd(sxMul(SX_TWO, p), sxMul(SX_TWO, m)));
    const first = sxSqrt(tidy(sxSub(base, t)));
    const second = sxSqrt(tidy(sxAdd(base, t)));
    roots = [
      sxMul(SX_HALF, sxAdd(s, first)),
      sxMul(SX_HALF, sxSub(s, first)),
      sxMul(SX_HALF, sxAdd(sxNeg(s), second)),
      sxMul(SX_HALF, sxSub(sxNeg(s), second)),
    ];
  }
  return roots.map((y) => tidy(sxAdd(y, shift)));
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** `n` when the monic integer polynomial is the `n`-th cyclotomic polynomial, else null. */
function cyclotomicIndex(poly: readonly bigint[]): number | null {
  const d = poly.length - 1;
  if (d < 2 || poly[d] !== 1n || poly[0] !== 1n) return null;
  // phi(n) = d gives n <= 6*d for the sizes here.
  let power: bigint[] = Array.from({ length: d }, (_, k) => (k === 0 ? 1n : 0n));
  for (let n = 1; n <= Math.max(6, 6 * d); n++) {
    const top = power[d - 1];
    power = [0n, ...power.slice(0, d - 1)].map((v, k) => v - top * poly[k]);
    if (power.some((v) => (v < 0n ? -v : v) > 1_000_000n)) return null;
    if (power[0] === 1n && power.slice(1).every((v) => v === 0n)) return n;
  }
  return null;
}

/** The roots of one irreducible integer polynomial, or null when no radical form is known here. */
function irreducibleRoots(
  poly: readonly bigint[],
  form: CubicForm,
  use: RadicalDegrees
): Sx[] | null {
  const d = poly.length - 1;
  const c = poly.map((v) => sxNum(v));
  if (d === 1) return [sxDiv(sxNeg(c[0]), c[1])];
  if (d === 2) return quadraticFormula(c[2], c[1], c[0]);
  const n = cyclotomicIndex(poly);
  if (n !== null) {
    return Array.from({ length: n }, (_, k) => k)
      .filter((k) => gcd(k, n) === 1)
      .map((k) => rootOfUnity(k, n));
  }
  let step = 0;
  poly.forEach((v, k) => {
    if (v !== 0n) step = gcd(step, k);
  });
  if (step > 1) {
    const inner = polynomialRadicals(
      c.filter((_, k) => k % step === 0),
      form,
      use
    );
    if (inner.unresolved.length > 0) return null;
    return inner.roots.flatMap((x) => nthRootsOf(x.value, step));
  }
  if (d === 3) return use.cubics === false ? null : cubicRadicals(c, form);
  if (d === 4) return use.quartics === false ? null : quarticRadicals(c, form);
  // (x - s)^d = a is a binomial after the shift that removes the second coefficient.
  const s: BigRat = { num: -poly[d - 1], den: BigInt(d) * poly[d] };
  const shift = sxRat(reduce(s));
  const moved = shiftPolynomial(c, shift);
  if (moved.slice(1, d).every(sxIsZeroNum)) {
    return nthRootsOf(sxNeg(sxDiv(moved[0], moved[d])), d).map((y) => tidy(sxAdd(y, shift)));
  }
  return null;
}

function reduce(r: BigRat): BigRat {
  let [a, b] = [r.num < 0n ? -r.num : r.num, r.den < 0n ? -r.den : r.den];
  while (b !== 0n) [a, b] = [b, a % b];
  const g = r.den < 0n ? -a : a;
  return { num: r.num / g, den: r.den / g };
}

/** The coefficients of `f(x + s)`. */
export function shiftPolynomial(c: readonly Sx[], s: Sx): Sx[] {
  const out = [...c];
  for (let i = 0; i < c.length - 1; i++) {
    for (let k = c.length - 2; k >= i; k--) out[k] = sxExpand(sxAdd(out[k], sxMul(s, out[k + 1])));
  }
  return out;
}

/**
 * The roots of a polynomial with exact coefficients (lowest degree first), in radicals.
 *
 * Rational coefficients are factored first, so each factor is as small as possible. A factor
 * without a radical form here is returned in `unresolved`. Coefficients with parameters are
 * supported up to degree 4 and for binomials.
 *
 * @throws RangeError for a zero polynomial
 */
export function polynomialRadicals(
  coefficients: readonly Sx[],
  form: CubicForm = 'trigonometric',
  use: RadicalDegrees = {}
): PolynomialRoots {
  let c = [...coefficients];
  while (c.length > 0 && sxIsZero(c[c.length - 1])) c.pop();
  if (c.length === 0) throw new RangeError('every value is a root of the zero polynomial');
  const zeros = c.findIndex((x) => !sxIsZero(x));
  const roots: ExactRoot[] = zeros > 0 ? [{ value: SX_ZERO, mult: zeros }] : [];
  c = c.slice(zeros);
  if (c.length === 1) return { roots, unresolved: [] };
  const rational = c.map(sxRational);
  if (rational.every((r): r is BigRat => r !== null)) {
    const unresolved: UnresolvedFactor[] = [];
    for (const { poly, mult } of factorIntegers(toPrimitiveIntegers(rational).ints)) {
      if (poly.length < 2) continue;
      const found = irreducibleRoots(poly, form, use);
      if (found === null) unresolved.push({ poly, mult });
      else for (const value of found) roots.push({ value, mult });
    }
    return { roots, unresolved };
  }
  const d = c.length - 1;
  let found: Sx[] | null = null;
  if (d === 1) found = [tidy(sxDiv(sxNeg(c[0]), c[1]))];
  else if (c.slice(1, d).every(sxIsZero)) found = nthRootsOf(tidy(sxDiv(sxNeg(c[0]), c[d])), d);
  else {
    let step = 0;
    c.forEach((v, k) => {
      if (!sxIsZero(v)) step = gcd(step, k);
    });
    if (step > 1) {
      const inner = polynomialRadicals(
        c.filter((_, k) => k % step === 0),
        form
      );
      found = inner.roots.flatMap((x) => nthRootsOf(x.value, step));
    } else if (d === 2) found = quadraticFormula(c[2], c[1], c[0]);
    else if (d === 3) found = cubicRadicals(c, form);
    else if (d === 4) found = quarticRadicals(c, form);
  }
  if (found === null) {
    throw new RangeError(
      `a polynomial of degree ${d} with symbolic or irrational coefficients has no root formula here`
    );
  }
  const merged = new Map<string, ExactRoot>();
  for (const value of found) {
    const old = merged.get(value.key);
    merged.set(value.key, { value, mult: (old?.mult ?? 0) + 1 });
  }
  return { roots: [...roots, ...merged.values()], unresolved: [] };
}

/** True for a constant with a negligible imaginary part; null when it cannot be evaluated. */
export function isRealConstant(e: Sx): boolean | null {
  try {
    const v = evaluateSx(e);
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) return null;
    return Math.abs(v.im) <= 1e-11 * Math.max(v.m, Math.hypot(v.re, v.im), 1e-300);
  } catch {
    return null;
  }
}

/** Sort constants: real ones in ascending order, then the others by real and imaginary part. */
export function orderConstants(list: readonly Sx[]): Sx[] {
  const keyed = list.map((e) => {
    try {
      const v = evaluateSx(e);
      return { e, re: v.re, im: isRealConstant(e) === true ? 0 : v.im };
    } catch {
      return { e, re: Infinity, im: 0 };
    }
  });
  keyed.sort((a, b) => {
    const realFirst = Number(a.im !== 0) - Number(b.im !== 0);
    if (realFirst !== 0) return realFirst;
    return Math.abs(a.re - b.re) > 1e-12 * Math.max(1, Math.abs(a.re)) ? a.re - b.re : a.im - b.im;
  });
  return keyed.map((k) => k.e);
}
