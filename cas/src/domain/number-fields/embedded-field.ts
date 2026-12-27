/**
 * Number fields `Q(theta)` together with the complex number that `theta` stands for, and
 * polynomials over them.
 *
 * An element is a list of rational coordinates in the powers of `theta`, lowest first and without
 * trailing zeros, so arithmetic and the zero test are exact. The embedding gives an element its
 * place in the complex plane to any precision: it picks one of several conjugate factors, and it
 * gives the sign of a real element.
 *
 * @packageDocumentation
 */

import { Complex, Fraction, FRACTION_ONE, FRACTION_ZERO } from '@danielsimonjr/mathts-core';
import {
  type AlgebraicNumber,
  algebraicNumberNorm,
  algMinimalPolynomial,
  polyDivModQ,
  polyMulQ,
  polyTrimQ,
} from '../../../../functions/src/numbertheory/parity-1662/algebraic-number.js';
import { factorUnivariateZ } from '../../../../functions/src/typed/factorization/zassenhaus.js';
import {
  magnitudeBits,
  type FixedCx,
  fixedMul,
  fixedSize,
  fromFixed,
} from '../../../../functions/src/special/extended-precision/fixed-point.js';
import { fixedPolynomial, fractionToFixed, newtonFixed, rescaleFixed } from './fixed-complex.js';

/** An element of a number field: coordinates in the powers of the generator. */
export type FieldElement = readonly Fraction[];
/** A polynomial over a number field, lowest degree first, without trailing zeros. */
export type FieldPoly = readonly FieldElement[];

/** The largest degree of a field that is built here. */
export const maxFieldDegree = 64;

const whole = (n: number | bigint): Fraction => new Fraction(BigInt(n), 1n);

/** Scale rational coefficients to coprime integers with a positive leading coefficient. */
export function primitiveIntegers(p: readonly Fraction[]): bigint[] {
  const gcd = (a: bigint, b: bigint): bigint => {
    let [x, y] = [a < 0n ? -a : a, b < 0n ? -b : b];
    while (y !== 0n) [x, y] = [y, x % y];
    return x;
  };
  const t = polyTrimQ(p);
  let den = 1n;
  for (const c of t) den = (den / gcd(den, c.denominator)) * c.denominator;
  const ints = t.map((c) => c.numerator * (den / c.denominator));
  let g = ints.reduce(gcd, 0n);
  if (g === 0n) return [];
  if (ints[ints.length - 1] < 0n) g = -g;
  return ints.map((n) => n / g);
}

/** The monic irreducible factors over the rationals with their multiplicities. */
export function factorRationalPoly(
  p: readonly Fraction[]
): Array<{ poly: Fraction[]; mult: number }> {
  return factorUnivariateZ(primitiveIntegers(p)).factors.map(({ poly, mult }) => {
    const lead = poly[poly.length - 1];
    return { poly: poly.map((c) => new Fraction(c, lead)), mult };
  });
}

/** `Q(theta)` with a chosen complex value of `theta`. */
export class EmbeddedField {
  /** The monic irreducible polynomial of the generator, lowest degree first. */
  readonly minPoly: readonly Fraction[];
  readonly degree: number;
  /** True when the generator is a real number, so that every element is real. */
  readonly real: boolean;
  private place: FixedCx;
  private placeBits: number;

  /**
   * Create the field of one root of a polynomial.
   *
   * @param minPoly - Monic irreducible polynomial
   * @param at - Approximation of the generator with `bits` fraction bits
   */
  constructor(minPoly: readonly Fraction[], at: FixedCx, bits: number, real: boolean) {
    this.minPoly = minPoly;
    this.degree = minPoly.length - 1;
    this.real = real;
    this.place = at;
    this.placeBits = bits;
    if (this.degree > 1) this.generatorAt(Math.max(bits, 96));
  }

  /** The rational numbers. */
  static rationals(): EmbeddedField {
    return new EmbeddedField([FRACTION_ZERO, FRACTION_ONE], { re: 0n, im: 0n }, 0, true);
  }

  /** The value of the generator with an error of a few units in the last of `bits` bits. */
  generatorAt(bits: number): FixedCx {
    if (this.degree === 1) return { re: fractionToFixed(this.minPoly[0].neg(), bits), im: 0n };
    if (bits > this.placeBits) {
      this.place = newtonFixed(
        (b) => this.minPoly.map((c) => ({ re: fractionToFixed(c, b), im: 0n })),
        this.place,
        this.placeBits,
        bits,
        this.real
      );
      this.placeBits = bits;
    }
    return rescaleFixed(this.place, this.placeBits, bits);
  }

  /** The value of an element with an error below about `2^-bits`. */
  valueAt(a: FieldElement, bits: number): FixedCx {
    if (a.length === 0) return { re: 0n, im: 0n };
    if (a.length === 1) return { re: fractionToFixed(a[0], bits), im: 0n };
    const rough = this.generatorAt(16);
    const grow = Math.max(0, magnitudeBits(fixedSize(rough)) + 1 - 16);
    const size = Math.max(
      ...a.map((c) => Math.max(0, magnitudeBits(c.numerator) - magnitudeBits(c.denominator) + 1))
    );
    const work = bits + 12 + size + grow * a.length;
    const { value } = fixedPolynomial(
      a.map((c) => ({ re: fractionToFixed(c, work), im: 0n })),
      this.generatorAt(work),
      work
    );
    return rescaleFixed(value, work, bits);
  }

  /** The value of an element with about full double precision. */
  toNumber(a: FieldElement): { re: number; im: number } {
    for (let bits = 80; ; bits *= 2) {
      const v = this.valueAt(a, bits);
      if (a.length === 0 || magnitudeBits(fixedSize(v)) >= 62 || bits > 4000) {
        // A part of a few units in the last place is the rounding of a part that is zero.
        const part = (n: bigint): number => (magnitudeBits(n) <= 8 ? 0 : fromFixed(n, bits));
        return { re: part(v.re), im: part(v.im) };
      }
    }
  }

  /** The value as a number, or as a `Complex` when it is not real. */
  toValue(a: FieldElement): number | Complex {
    const v = this.toNumber(a);
    if (this.real || this.isRealElement(a)) return v.re;
    return new Complex(v.re, v.im);
  }

  /** True when an element is a real number. */
  isRealElement(a: FieldElement): boolean {
    if (this.real || a.length <= 1) return true;
    // The element is real when its own minimal polynomial has a real root at its place.
    const v = this.valueAt(a, 200);
    if (magnitudeBits(v.im) > 40) return false;
    const m = algMinimalPolynomial(this.wrap(a));
    const own = realRootsOver(EmbeddedField.rationals(), rationalPoly(m));
    const target = { re: v.re, im: 0n };
    return own.some((r) => {
      r.refine(120);
      const lo = fractionToFixed(r.lo, 200);
      const hi = fractionToFixed(r.hi, 200);
      const slack = 1n << 90n;
      return target.re >= lo - slack && target.re <= hi + slack;
    });
  }

  /** The element as an `AlgebraicNumber` of the number-theory functions. */
  wrap(a: FieldElement): AlgebraicNumber {
    const coeffs = Array.from({ length: this.degree }, (_, i) => a[i] ?? FRACTION_ZERO);
    return { type: 'AlgebraicNumber', minPoly: this.minPoly, coeffs, degree: this.degree };
  }

  /** Reduce a polynomial in the generator. */
  element(p: readonly Fraction[]): Fraction[] {
    return p.length <= this.degree ? polyTrimQ(p) : polyDivModQ(p, this.minPoly).r;
  }

  /** The generator as an element. */
  generator(): Fraction[] {
    return this.element([FRACTION_ZERO, FRACTION_ONE]);
  }

  add(a: FieldElement, b: FieldElement): Fraction[] {
    const n = Math.max(a.length, b.length);
    return polyTrimQ(
      Array.from({ length: n }, (_, i) => (a[i] ?? FRACTION_ZERO).add(b[i] ?? FRACTION_ZERO))
    );
  }

  neg(a: FieldElement): Fraction[] {
    return a.map((c) => c.neg());
  }

  sub(a: FieldElement, b: FieldElement): Fraction[] {
    return this.add(a, this.neg(b));
  }

  mul(a: FieldElement, b: FieldElement): Fraction[] {
    if (a.length === 0 || b.length === 0) return [];
    if (a.length === 1 && a[0].equals(FRACTION_ONE)) return [...b];
    if (b.length === 1 && b[0].equals(FRACTION_ONE)) return [...a];
    return this.element(polyMulQ(a, b));
  }

  /** The reciprocal of a nonzero element. */
  inv(a: FieldElement): Fraction[] {
    if (a.length === 0) throw new RangeError('division by zero in a number field');
    if (a.length === 1) return [a[0].inverse()];
    // Extended Euclid: s*a = r (mod minPoly) at every step.
    let [r0, r1]: Array<readonly Fraction[]> = [this.minPoly, a];
    let [s0, s1]: Array<readonly Fraction[]> = [[], [FRACTION_ONE]];
    while (r1.length > 1) {
      const { q, r } = polyDivModQ(r0, r1);
      const next = this.sub(s0, polyMulQ(q, s1));
      [r0, r1, s0, s1] = [r1, r, s1, next];
    }
    if (r1.length === 0) throw new RangeError('the defining polynomial is reducible');
    const c = r1[0].inverse();
    return this.element(s1.map((v) => v.mul(c)));
  }

  /** An integer power. */
  pow(a: FieldElement, n: number): Fraction[] {
    let base: readonly Fraction[] = n < 0 ? this.inv(a) : a;
    let out: Fraction[] = [FRACTION_ONE];
    for (let k = Math.abs(n); k > 0; k = Math.floor(k / 2)) {
      if (k % 2 === 1) out = this.mul(out, base);
      if (k > 1) base = this.mul(base, base);
    }
    return out;
  }

  /** The sign of a real element. The zero test is exact. */
  sign(a: FieldElement): -1 | 0 | 1 {
    if (a.length === 0) return 0;
    if (a.length === 1) return a[0].numerator > 0n ? 1 : -1;
    for (let bits = 64; bits <= 1 << 16; bits *= 2) {
      const { re } = this.valueAt(a, bits);
      if (re > 16n) return 1;
      if (re < -16n) return -1;
    }
    throw new RangeError('the sign of an algebraic number needs too much precision');
  }

  /** The element as a rational number, or null. */
  toRational(a: FieldElement): Fraction | null {
    return a.length === 0 ? FRACTION_ZERO : a.length === 1 ? a[0] : null;
  }

  equalElements(a: FieldElement, b: FieldElement): boolean {
    return a.length === b.length && a.every((c, i) => c.equals(b[i]));
  }
}

// ---------------------------------------------------------------------------
// Polynomials over a field
// ---------------------------------------------------------------------------

/** A rational polynomial as a polynomial over a field. */
export function rationalPoly(p: readonly Fraction[]): Fraction[][] {
  return trimPoly(p.map((c) => (c.isZero() ? [] : [c])));
}

function trimPoly<T extends FieldElement>(p: readonly T[]): T[] {
  let n = p.length;
  while (n > 0 && p[n - 1].length === 0) n--;
  return p.slice(0, n);
}

/** `a + c*b`. */
export function fieldPolyAdd(
  K: EmbeddedField,
  a: FieldPoly,
  b: FieldPoly,
  c: FieldElement = [FRACTION_ONE]
): Fraction[][] {
  return trimPoly(
    Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
      K.add(a[i] ?? [], K.mul(b[i] ?? [], c))
    )
  );
}

/** The product. */
export function fieldPolyMul(K: EmbeddedField, a: FieldPoly, b: FieldPoly): Fraction[][] {
  if (a.length === 0 || b.length === 0) return [];
  const out: Fraction[][] = Array.from({ length: a.length + b.length - 1 }, () => []);
  a.forEach((x, i) => {
    if (x.length === 0) return;
    b.forEach((y, j) => {
      if (y.length > 0) out[i + j] = K.add(out[i + j], K.mul(x, y));
    });
  });
  return trimPoly(out);
}

/** Quotient and remainder. */
export function fieldPolyDivide(
  K: EmbeddedField,
  a: FieldPoly,
  b: FieldPoly
): { q: Fraction[][]; r: Fraction[][] } {
  if (b.length === 0) throw new RangeError('division by the zero polynomial');
  const r = a.map((c) => [...c]);
  const n = b.length - 1;
  const lead = K.inv(b[n]);
  const q: Fraction[][] = Array.from({ length: Math.max(0, a.length - n) }, () => []);
  for (let i = r.length - 1; i >= n; i--) {
    if (r[i].length === 0) continue;
    const f = K.mul(r[i], lead);
    q[i - n] = f;
    for (let j = 0; j <= n; j++) r[i - n + j] = K.sub(r[i - n + j], K.mul(f, b[j]));
  }
  return { q: trimPoly(q), r: trimPoly(r.slice(0, n)) };
}

/** Divide by the leading coefficient. */
export function fieldPolyMonic(K: EmbeddedField, p: FieldPoly): Fraction[][] {
  if (p.length === 0) return [];
  const c = K.inv(p[p.length - 1]);
  return p.map((v) => K.mul(v, c));
}

/** The monic greatest common divisor. */
export function fieldPolyGcd(K: EmbeddedField, a: FieldPoly, b: FieldPoly): Fraction[][] {
  let [x, y] = [fieldPolyMonic(K, a), fieldPolyMonic(K, b)];
  while (y.length > 0) [x, y] = [y, fieldPolyMonic(K, fieldPolyDivide(K, x, y).r)];
  return x;
}

/** The formal derivative. */
export function fieldPolyDerivative(p: FieldPoly): Fraction[][] {
  return trimPoly(p.slice(1).map((c, i) => c.map((v) => v.mul(whole(i + 1)))));
}

/** The value at an element. */
export function fieldPolyValue(K: EmbeddedField, p: FieldPoly, x: FieldElement): Fraction[] {
  let out: Fraction[] = [];
  for (let i = p.length - 1; i >= 0; i--) out = K.add(K.mul(out, x), p[i]);
  return out;
}

/** `p(x + c)`. */
export function fieldPolyShift(K: EmbeddedField, p: FieldPoly, c: FieldElement): Fraction[][] {
  let out: Fraction[][] = [];
  const line: FieldPoly = [c, [FRACTION_ONE]];
  for (let i = p.length - 1; i >= 0; i--) {
    out = fieldPolyAdd(K, fieldPolyMul(K, out, line), [p[i]]);
  }
  return out;
}

/** The product of `p` and its conjugates, a polynomial over the rationals. */
export function fieldPolyNorm(K: EmbeddedField, p: FieldPoly): Fraction[] {
  if (K.degree === 1) {
    const at = K.minPoly[0].neg();
    return polyTrimQ(
      p.map((c) => c.reduceRight<Fraction>((s, v) => s.mul(at).add(v), FRACTION_ZERO))
    );
  }
  // Interpolate the norm from its values at integers (Newton form).
  const n = (p.length - 1) * K.degree;
  const xs = Array.from({ length: n + 1 }, (_, i) => whole(i % 2 === 0 ? i / 2 : -(i + 1) / 2));
  const table = xs.map((x) => algebraicNumberNorm(K.wrap(fieldPolyValue(K, p, [x]))));
  for (let j = 1; j <= n; j++) {
    for (let i = n; i >= j; i--) {
      table[i] = table[i].sub(table[i - 1]).div(xs[i].sub(xs[i - j]));
    }
  }
  let out: Fraction[] = [];
  for (let i = n; i >= 0; i--) {
    out = K.add(polyMulQ(out, [xs[i].neg(), FRACTION_ONE]), polyTrimQ([table[i]]));
  }
  return out;
}

function isSquareFreeRational(p: readonly Fraction[]): boolean {
  return factorRationalPoly(p).every((f) => f.mult === 1);
}

/** The square-free part, monic. */
export function fieldPolySquareFree(K: EmbeddedField, p: FieldPoly): Fraction[][] {
  if (p.length <= 2) return fieldPolyMonic(K, p);
  const g = fieldPolyGcd(K, p, fieldPolyDerivative(p));
  return fieldPolyMonic(K, fieldPolyDivide(K, p, g).q);
}

/** A shift `s` for which the norm of `f(x - s*theta)` has no multiple factor (Trager). */
function tragerShift(
  K: EmbeddedField,
  f: FieldPoly
): { s: Fraction; shifted: Fraction[][]; norm: Fraction[] } {
  for (let k = 0; k < 60; k++) {
    const s = whole(k % 2 === 0 ? k / 2 : -(k + 1) / 2);
    const shifted = fieldPolyShift(K, f, K.mul(K.generator(), s.isZero() ? [] : [s.neg()]));
    const norm = fieldPolyNorm(K, shifted);
    if (isSquareFreeRational(norm)) return { s, shifted, norm };
  }
  throw new RangeError('no square-free norm was found');
}

/**
 * The monic irreducible factors of a polynomial over a number field (Trager's algorithm: factor
 * the norm over the rationals and take greatest common divisors).
 */
export function factorOverField(
  K: EmbeddedField,
  p: FieldPoly
): Array<{ poly: Fraction[][]; mult: number }> {
  const f = trimPoly(p.map((c) => [...c]));
  if (f.length <= 1) return [];
  const parts: Fraction[][][] = [];
  const free = fieldPolySquareFree(K, f);
  if (free.length === 2) parts.push(free);
  else if (K.degree === 1) {
    for (const { poly } of factorRationalPoly(fieldPolyNorm(K, free))) {
      parts.push(rationalPoly(poly));
    }
  } else {
    const { s, shifted, norm } = tragerShift(K, free);
    const back = K.mul(K.generator(), s.isZero() ? [] : [s]);
    const list = factorRationalPoly(norm);
    let rest = shifted;
    for (const { poly } of list) {
      const g = list.length === 1 ? rest : fieldPolyGcd(K, rest, rationalPoly(poly));
      if (g.length <= 1) continue;
      parts.push(fieldPolyMonic(K, fieldPolyShift(K, g, back)));
      rest = fieldPolyDivide(K, rest, g).q;
    }
  }
  return parts.map((poly) => {
    let mult = 0;
    let rest = f;
    while (rest.length >= poly.length) {
      const { q, r } = fieldPolyDivide(K, rest, poly);
      if (r.length > 0) break;
      mult++;
      rest = q;
    }
    return { poly, mult };
  });
}

// ---------------------------------------------------------------------------
// Extensions
// ---------------------------------------------------------------------------

/** The result of {@link adjoinRoot}. */
export interface FieldExtension {
  readonly field: EmbeddedField;
  /** The new root as an element of `field`. */
  readonly root: Fraction[];
  /** Move an element of the old field into the new one. */
  readonly lift: (a: FieldElement) => Fraction[];
}

/** The coefficients of a polynomial as fixed-point numbers. */
function fixedCoefficients(K: EmbeddedField, p: FieldPoly): (bits: number) => FixedCx[] {
  return (bits) => p.map((c) => K.valueAt(c, bits));
}

/** The factor that has a root at the place `z` (a root of the product of the factors). */
function factorAt(
  K: EmbeddedField,
  factors: ReadonlyArray<{ poly: Fraction[][] }>,
  product: FieldPoly,
  z: FixedCx,
  zBits: number,
  real: boolean
): Fraction[][] {
  if (factors.length === 1) return factors[0].poly;
  const free = fieldPolySquareFree(K, product);
  for (let bits = 128; bits <= 4096; bits *= 2) {
    const at = newtonFixed(fixedCoefficients(K, free), z, zBits, bits, real);
    const near = factors.filter(({ poly }) => {
      const { value } = fixedPolynomial(fixedCoefficients(K, poly)(bits), at, bits);
      return magnitudeBits(fixedSize(value)) < bits / 2;
    });
    if (near.length === 1) return near[0].poly;
  }
  throw new RangeError('the roots of a polynomial could not be told apart');
}

/**
 * Adjoin the root of `p` that is nearest to a given place.
 *
 * @param K - The field of the coefficients
 * @param p - A polynomial of degree 1 or more over `K`
 * @param z - Approximation of the root with `zBits` fraction bits, close enough for Newton
 * @param real - True when the root and `K` are real
 */
export function adjoinRoot(
  K: EmbeddedField,
  p: FieldPoly,
  z: FixedCx,
  zBits: number,
  real: boolean
): FieldExtension {
  const g = factorAt(K, factorOverField(K, p), p, z, zBits, real);
  if (g.length === 2) return { field: K, root: K.neg(g[0]), lift: (a) => [...a] };
  const n = (g.length - 1) * K.degree;
  if (n > maxFieldDegree) {
    throw new RangeError(`the number field has degree ${n}; the largest supported degree is 64`);
  }
  const at = (bits: number): FixedCx => newtonFixed(fixedCoefficients(K, g), z, zBits, bits, real);
  if (K.degree === 1) {
    const field = new EmbeddedField(fieldPolyNorm(K, g), at(96), 96, real);
    return { field, root: field.generator(), lift: (a) => [...a] };
  }
  const { s, norm } = tragerShift(K, g);
  const theta = K.generatorAt(160);
  const beta = at(160);
  const sFixed: FixedCx = { re: s.numerator, im: 0n };
  const move = fixedMul(sFixed, theta, 0);
  const lead = norm[norm.length - 1];
  const field = new EmbeddedField(
    norm.map((c) => c.div(lead)),
    { re: beta.re + move.re, im: beta.im + move.im },
    160,
    real
  );
  // The old generator is the common root of its own polynomial m(t) and of g(gamma - s*t) with
  // the coefficients read as polynomials in t.
  const line: FieldPoly = [field.generator(), s.isZero() ? [] : [s.neg()]];
  let composed: Fraction[][] = [];
  for (let i = g.length - 1; i >= 0; i--) {
    composed = fieldPolyAdd(field, fieldPolyMul(field, composed, line), rationalPoly(g[i]));
  }
  const common = fieldPolyGcd(field, rationalPoly(K.minPoly), composed);
  if (common.length !== 2) throw new RangeError('no primitive element was found');
  const old = field.neg(common[0]);
  const lift = (a: FieldElement): Fraction[] => fieldPolyValue(field, rationalPoly(a), old);
  return {
    field,
    root: field.sub(field.generator(), field.mul(old, s.isZero() ? [] : [s])),
    lift,
  };
}

// ---------------------------------------------------------------------------
// Real roots
// ---------------------------------------------------------------------------

const half = /* @__PURE__ */ new Fraction(1n, 2n);

/** A real root of a square-free polynomial over a real field, in a rational interval. */
export class IsolatedRoot {
  readonly field: EmbeddedField;
  /** Square-free polynomial with exactly this root in `(lo, hi)`. */
  readonly poly: FieldPoly;
  lo: Fraction;
  /** Equal to `lo` when the root is that rational number. */
  hi: Fraction;
  private signLow: number;

  constructor(field: EmbeddedField, poly: FieldPoly, lo: Fraction, hi: Fraction) {
    this.field = field;
    this.poly = poly;
    this.lo = lo;
    this.hi = hi;
    this.signLow = lo.equals(hi) ? 0 : this.signAt(lo);
  }

  /** The sign of the polynomial at a rational number. */
  signAt(x: Fraction): number {
    return this.field.sign(fieldPolyValue(this.field, this.poly, x.isZero() ? [] : [x]));
  }

  /** True when the root is known to be the rational number `lo`. */
  get exact(): boolean {
    return this.lo.equals(this.hi);
  }

  /** Halve the interval. */
  bisect(): void {
    if (this.exact) return;
    const mid = this.lo.add(this.hi).mul(half);
    const s = this.signAt(mid);
    if (s === 0) {
      this.lo = mid;
      this.hi = mid;
    } else if (s === this.signLow) this.lo = mid;
    else this.hi = mid;
  }

  /** Shrink the interval to a width of `2^-bits` or less. */
  refine(bits: number): void {
    const width = new Fraction(1n, 1n << BigInt(bits));
    while (!this.exact && this.hi.sub(this.lo).greaterThan(width)) this.bisect();
  }

  /** The middle of the interval as a fixed-point number, a start for Newton steps. */
  fixed(bits: number): FixedCx {
    this.refine(bits);
    return { re: fractionToFixed(this.lo.add(this.hi).mul(half), bits), im: 0n };
  }

  /** The root as a double. */
  toNumber(): number {
    if (this.exact) return this.lo.toNumber();
    // A root next to zero needs more bits for the same relative error.
    for (let bits = 80; ; bits += 200) {
      this.refine(bits);
      const v = this.fixed(bits + 1).re;
      if (this.exact || magnitudeBits(v) > 58 || bits > 1200) {
        return this.exact ? this.lo.toNumber() : fromFixed(v, bits + 1);
      }
    }
  }
}

/** The order of two isolated roots of polynomials that have no common root. */
export function compareIsolated(a: IsolatedRoot, b: IsolatedRoot): number {
  for (let i = 0; i < 20000; i++) {
    if (a.hi.lessThan(b.lo) || (a.hi.equals(b.lo) && !(a.exact && b.exact))) return -1;
    if (b.hi.lessThan(a.lo) || (b.hi.equals(a.lo) && !(a.exact && b.exact))) return 1;
    if (a.exact && b.exact) return a.lo.compareTo(b.lo);
    a.bisect();
    b.bisect();
  }
  throw new RangeError('two real roots could not be separated');
}

function signVariations(K: EmbeddedField, p: FieldPoly): number {
  let last = 0;
  let count = 0;
  for (const c of p) {
    const s = K.sign(c);
    if (s === 0) continue;
    if (last !== 0 && s !== last) count++;
    last = s;
  }
  return count;
}

/** `p(2^k * x)` up to a positive factor. */
function dilate(p: FieldPoly, k: number): Fraction[][] {
  return p.map((c, i) => {
    const e = k * i;
    const f = e >= 0 ? new Fraction(1n << BigInt(e), 1n) : new Fraction(1n, 1n << BigInt(-e));
    return c.map((v) => v.mul(f));
  });
}

/**
 * The real roots of a square-free polynomial over a real field in ascending order, each in its own
 * interval (Descartes' rule of signs with bisection).
 */
export function realRootsOver(K: EmbeddedField, input: FieldPoly): IsolatedRoot[] {
  let p = trimPoly(input.map((c) => [...c]));
  const found: IsolatedRoot[] = [];
  const point = (r: Fraction): void => {
    p = fieldPolyDivide(K, p, [r.isZero() ? [] : [r.neg()], [FRACTION_ONE]]).q;
    found.push(new IsolatedRoot(K, [r.isZero() ? [] : [r.neg()], [FRACTION_ONE]], r, r));
  };
  if (p.length > 1 && p[0].length === 0) point(FRACTION_ZERO);
  // A rational root that a bisection meets is divided out, and the search starts again.
  const search = (): IsolatedRoot[] | null => {
    if (p.length <= 1) return [];
    if (p.length === 2) {
      const root = K.neg(K.mul(p[0], K.inv(p[1])));
      const r = K.toRational(root);
      if (r !== null) {
        point(r);
        return null;
      }
    }
    // Cauchy: every root is below 1 + max |c_i / c_n|.
    const lead = K.inv(p[p.length - 1]);
    let bound = 1;
    for (const c of p.slice(0, -1)) {
      const q = K.valueAt(K.mul(c, lead), 8);
      bound = Math.max(bound, magnitudeBits(fixedSize(q)) - 8 + 2);
    }
    const out: IsolatedRoot[] = [];
    // `q` is p on the interval (lo, lo + width) moved to (0, 1).
    const split = (q: Fraction[][], lo: Fraction, width: Fraction, depth: number): boolean => {
      const count = signVariations(K, fieldPolyShift(K, [...q].reverse(), [FRACTION_ONE]));
      if (count === 0) return true;
      if (count === 1) {
        out.push(new IsolatedRoot(K, p, lo, lo.add(width)));
        return true;
      }
      if (depth > 4000) throw new RangeError('two real roots are too close to be separated');
      const w = width.mul(half);
      const mid = lo.add(w);
      const left = dilate(q, -1);
      const right = fieldPolyShift(K, left, [FRACTION_ONE]);
      if (right[0].length === 0) {
        point(mid);
        return false;
      }
      return split(left, lo, w, depth + 1) && split(right, mid, w, depth + 1);
    };
    const width = new Fraction(1n << BigInt(bound), 1n);
    const positive = dilate(p, bound);
    const negative = positive.map((c, i) => (i % 2 === 0 ? c : K.neg(c)));
    if (!split(positive, FRACTION_ZERO, width, 0)) return null;
    // The mirror image holds the negative roots; they are read back with the sign changed.
    const right = out.splice(0);
    const mirrored = p.map((c, i) => (i % 2 === 0 ? c : K.neg(c)));
    const original = p;
    p = mirrored;
    const done = split(negative, FRACTION_ZERO, width, 0);
    const left = out.splice(0);
    p = original;
    if (!done) {
      // `point` worked on the mirror image: undo it and take the root from the polynomial itself.
      const r = (found.pop() as IsolatedRoot).lo.neg();
      point(r);
      return null;
    }
    return [...left.map((r) => new IsolatedRoot(K, original, r.hi.neg(), r.lo.neg())), ...right];
  };
  let open: IsolatedRoot[] | null = null;
  while (open === null) open = search();
  return [...found, ...open].sort(compareIsolated);
}
