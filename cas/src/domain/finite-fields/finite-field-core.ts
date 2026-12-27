/**
 * Finite fields `GF(p^d)` and their elements: `FiniteField`, `FiniteFieldElement`,
 * `PrimitivePolynomialQ`.
 *
 * An element is a polynomial of degree below `d` over `GF(p)` modulo the field polynomial, with
 * exact bigint coefficients.
 *
 * @packageDocumentation
 */

import { factorizeBigInt, isPrimeExact } from '../../../../functions/src/combinatorics/integers.js';
import {
  addP,
  divmodP,
  factorModP,
  gcdP,
  type IntPoly,
  invModP,
  makeMonicP,
  mulP,
  powModPolyP,
  reduceModP,
  subP,
} from '../../../../functions/src/typed/factorization/finite-field.js';
import { sxRationalCoefficients } from '../exact-expression/sx-rational.js';
import { sxFreeSymbols } from '../exact-expression/sx.js';
import { parseSx } from '../exact-expression/sx-text.js';

/** How elements are numbered and printed. */
export type FiniteFieldRepresentation = 'polynomial' | 'exponential';

/** Options of {@link FiniteField}. */
export interface FiniteFieldOptions {
  /**
   * `'polynomial'` (default) numbers an element by its coefficients, `'exponential'` by its
   * exponent as a power of the generator, which needs a primitive field polynomial.
   */
  representation?: FiniteFieldRepresentation;
}

/** A finite field with `p^d` elements. */
export interface FiniteFieldObject {
  readonly kind: 'FiniteField';
  /** The prime `p`. */
  readonly characteristic: bigint;
  /** The degree `d` over the prime field. */
  readonly degree: number;
  /** The number of elements, `p^d`. */
  readonly order: bigint;
  /** The monic field polynomial, lowest degree first. The generator is a root of it. */
  readonly modulus: readonly bigint[];
  readonly representation: FiniteFieldRepresentation;
  /** The element with an index, or with a list of coefficients (lowest degree first). */
  element(value: number | bigint | readonly (number | bigint)[]): FiniteFieldValue;
  toString(): string;
}

/** An element of a finite field. */
export interface FiniteFieldValue {
  readonly kind: 'FiniteFieldElement';
  readonly field: FiniteFieldObject;
  /** The `d` coefficients in the powers of the generator, lowest degree first. */
  readonly coefficients: readonly bigint[];
  add(other: FiniteFieldValue | number | bigint): FiniteFieldValue;
  sub(other: FiniteFieldValue | number | bigint): FiniteFieldValue;
  mul(other: FiniteFieldValue | number | bigint): FiniteFieldValue;
  div(other: FiniteFieldValue | number | bigint): FiniteFieldValue;
  neg(): FiniteFieldValue;
  /** The multiplicative inverse. */
  inverse(): FiniteFieldValue;
  /** An integer power; a negative exponent inverts. */
  pow(exponent: number | bigint): FiniteFieldValue;
  isZero(): boolean;
  equals(other: FiniteFieldValue): boolean;
  /** The element as a polynomial in `g`, the generator. */
  toString(): string;
}

/** The largest degree of a field over its prime field. */
const maxDegree = 256;

/** Check an integer argument and return it as a bigint. */
export function asInteger(value: unknown, caller: string, name: string): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  if (typeof value !== 'number') throw new TypeError(`${caller}: ${name} must be an integer`);
  throw new RangeError(`${caller}: ${name} must be an integer, got ${value}`);
}

/** Check a prime argument. */
export function asPrime(value: unknown, caller: string, name = 'the characteristic'): bigint {
  const p = asInteger(value, caller, name);
  if (p < 2n || !isPrimeExact(p)) {
    throw new RangeError(`${caller}: ${name} must be a prime number, got ${p}`);
  }
  return p;
}

/**
 * Coefficients modulo `p` of a polynomial given as text or as a list (lowest degree first).
 */
export function polynomialModP(
  value: string | readonly (number | bigint)[],
  p: bigint,
  caller: string
): IntPoly {
  if (typeof value !== 'string') {
    if (!Array.isArray(value)) {
      throw new TypeError(`${caller}: the polynomial must be text or a list of integers`);
    }
    return reduceModP(
      value.map((c) => asInteger(c, caller, 'a coefficient')),
      p
    );
  }
  const e = parseSx(value);
  const names = [...sxFreeSymbols(e)];
  if (names.length > 1) {
    throw new RangeError(
      `${caller}: the polynomial must have one variable, got ${names.join(', ')}`
    );
  }
  const c = sxRationalCoefficients(e, names[0] ?? 'x');
  if (c === null) throw new RangeError(`${caller}: ${value} is not a polynomial`);
  return reduceModP(
    c.map((r) => {
      if (r.den % p === 0n) throw new RangeError(`${caller}: ${p} divides a denominator`);
      return r.num * invModP(r.den, p);
    }),
    p
  );
}

/** True when `x` generates the multiplicative group modulo a monic polynomial over `GF(p)`. */
function isPrimitiveModP(f: IntPoly, p: bigint): boolean {
  const d = f.length - 1;
  if (d < 1 || f[0] === 0n) return false;
  const order = p ** BigInt(d) - 1n;
  const isOne = (e: bigint): boolean => {
    const r = powModPolyP([0n, 1n], e, f, p);
    return r.length === 1 && r[0] === 1n;
  };
  // An element of this order leaves no room for a zero divisor, so f is irreducible too.
  if (!isOne(order)) return false;
  return order === 1n || factorizeBigInt('FiniteField', order).every(([q]) => !isOne(order / q));
}

/** The monic primitive polynomial of degree `d` whose coefficients come first in order. */
function smallestPrimitive(p: bigint, d: number): IntPoly {
  // The coefficients below the leading one are the base-p digits of a counter.
  for (let n = 1n; ; n++) {
    const f: bigint[] = [];
    for (let k = n, i = 0; i < d; i++, k /= p) f.push(k % p);
    f.push(1n);
    if (isPrimitiveModP(f, p)) return f;
  }
}

/** True for an irreducible polynomial over `GF(p)`. */
export function isIrreducibleModP(f: IntPoly, p: bigint): boolean {
  const d = f.length - 1;
  if (d < 1) return false;
  if (d === 1) return true;
  const g = makeMonicP(f, p);
  const derivative = reduceModP(
    g.slice(1).map((c, i) => c * BigInt(i + 1)),
    p
  );
  return gcdP(g, derivative, p).length === 1 && factorModP(g, p).length === 1;
}

class FieldValue implements FiniteFieldValue {
  readonly kind = 'FiniteFieldElement' as const;
  readonly field: FiniteFieldObject;
  readonly coefficients: readonly bigint[];

  constructor(field: FiniteFieldObject, c: IntPoly) {
    this.field = field;
    this.coefficients = Object.freeze(Array.from({ length: field.degree }, (_, i) => c[i] ?? 0n));
    Object.freeze(this);
  }

  private get poly(): IntPoly {
    return reduceModP([...this.coefficients], this.field.characteristic);
  }

  private with(c: IntPoly): FiniteFieldValue {
    return new FieldValue(this.field, c);
  }

  private other(value: FiniteFieldValue | number | bigint): IntPoly {
    const p = this.field.characteristic;
    if (!isFiniteFieldValue(value)) {
      return reduceModP([asInteger(value, 'FiniteFieldElement', 'an operand')], p);
    }
    if (!sameField(value.field, this.field)) {
      throw new TypeError('FiniteFieldElement: the operands are in different fields');
    }
    return reduceModP([...value.coefficients], p);
  }

  add(value: FiniteFieldValue | number | bigint): FiniteFieldValue {
    return this.with(addP(this.poly, this.other(value), this.field.characteristic));
  }

  sub(value: FiniteFieldValue | number | bigint): FiniteFieldValue {
    return this.with(subP(this.poly, this.other(value), this.field.characteristic));
  }

  mul(value: FiniteFieldValue | number | bigint): FiniteFieldValue {
    const p = this.field.characteristic;
    return this.with(divmodP(mulP(this.poly, this.other(value), p), [...this.field.modulus], p).r);
  }

  div(value: FiniteFieldValue | number | bigint): FiniteFieldValue {
    return this.mul(this.with(this.other(value)).inverse());
  }

  neg(): FiniteFieldValue {
    return this.with(subP([], this.poly, this.field.characteristic));
  }

  inverse(): FiniteFieldValue {
    if (this.isZero()) throw new RangeError('FiniteFieldElement: division by zero');
    return this.pow(this.field.order - 2n);
  }

  pow(exponent: number | bigint): FiniteFieldValue {
    const e = asInteger(exponent, 'FiniteFieldElement', 'an exponent');
    const p = this.field.characteristic;
    if (this.isZero()) {
      if (e < 0n) throw new RangeError('FiniteFieldElement: division by zero');
      return this.with(e === 0n ? [1n] : []);
    }
    const n = this.field.order - 1n;
    return this.with(powModPolyP(this.poly, ((e % n) + n) % n, [...this.field.modulus], p));
  }

  isZero(): boolean {
    return this.coefficients.every((c) => c === 0n);
  }

  equals(value: FiniteFieldValue): boolean {
    return (
      isFiniteFieldValue(value) &&
      sameField(value.field, this.field) &&
      value.coefficients.every((c, i) => c === this.coefficients[i])
    );
  }

  toString(): string {
    return polynomialText(this.coefficients, 'g');
  }
}

/** A polynomial with nonnegative integer coefficients as text, highest degree first. */
export function polynomialText(c: readonly bigint[], x: string): string {
  const parts: string[] = [];
  for (let i = c.length - 1; i >= 0; i--) {
    if (c[i] === 0n) continue;
    const power = i === 0 ? '' : i === 1 ? x : `${x}^${i}`;
    parts.push(power === '' ? String(c[i]) : c[i] === 1n ? power : `${c[i]}*${power}`);
  }
  return parts.length === 0 ? '0' : parts.join(' + ');
}

/** True for a finite field. */
export function isFiniteField(value: unknown): value is FiniteFieldObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: unknown }).kind === 'FiniteField'
  );
}

/** True for an element of a finite field. */
export function isFiniteFieldValue(value: unknown): value is FiniteFieldValue {
  return value instanceof FieldValue;
}

/** Two fields are the same when they have the same polynomial and representation. */
export function sameField(a: FiniteFieldObject, b: FiniteFieldObject): boolean {
  return (
    a === b ||
    (a.characteristic === b.characteristic &&
      a.degree === b.degree &&
      a.representation === b.representation &&
      a.modulus.every((c, i) => c === b.modulus[i]))
  );
}

/**
 * The finite field with `p^d` elements (Wolfram `FiniteField`).
 *
 * Without a polynomial, the field polynomial is the monic primitive polynomial of degree `d` whose
 * coefficients, read as the digits of a number in base `p`, give the smallest number. So the
 * generator generates the multiplicative group. Pass the polynomial of another system to get the
 * same elements as there.
 *
 * @param p - The characteristic, a prime number
 * @param polynomial - The degree `d` (default 1), or an irreducible polynomial over `GF(p)` as text
 *   or as a list of coefficients, lowest degree first
 * @param options - `representation`: `'polynomial'` (default) or `'exponential'`
 * @returns The field; `field.element(k)` gives its elements
 * @throws RangeError when `p` is not prime or the polynomial is not irreducible
 *
 * @example
 * const F = FiniteField(2, 3);
 * F.modulus;                            // => [1n, 1n, 0n, 1n], x^3 + x + 1
 * const g = F.element(2);
 * g.pow(3).toString();                  // => 'g + 1'
 * FiniteField(3, 'x^2 + 1').order;      // => 9n
 */
export function FiniteField(
  p: number | bigint,
  polynomial: number | string | readonly (number | bigint)[] = 1,
  options: FiniteFieldOptions = {}
): FiniteFieldObject {
  const caller = 'FiniteField';
  const characteristic = asPrime(p, caller);
  const representation = options.representation ?? 'polynomial';
  if (representation !== 'polynomial' && representation !== 'exponential') {
    throw new RangeError(`${caller}: representation must be 'polynomial' or 'exponential'`);
  }
  let modulus: IntPoly;
  if (typeof polynomial === 'number') {
    if (!Number.isInteger(polynomial) || polynomial < 1 || polynomial > maxDegree) {
      throw new RangeError(`${caller}: the degree must be an integer from 1 to ${maxDegree}`);
    }
    modulus = smallestPrimitive(characteristic, polynomial);
  } else {
    modulus = makeMonicP(polynomialModP(polynomial, characteristic, caller), characteristic);
    if (modulus.length - 1 > maxDegree) {
      throw new RangeError(`${caller}: the degree must be an integer from 1 to ${maxDegree}`);
    }
    if (!isIrreducibleModP(modulus, characteristic)) {
      throw new RangeError(`${caller}: the polynomial is not irreducible modulo ${characteristic}`);
    }
    if (representation === 'exponential' && !isPrimitiveModP(modulus, characteristic)) {
      throw new RangeError(
        `${caller}: the exponential representation needs a primitive polynomial modulo ${characteristic}`
      );
    }
  }
  const degree = modulus.length - 1;
  const field: FiniteFieldObject = {
    kind: 'FiniteField',
    characteristic,
    degree,
    order: characteristic ** BigInt(degree),
    modulus: Object.freeze(modulus),
    representation,
    element: (value) => FiniteFieldElement(field, value),
    toString: () => `GF(${characteristic}^${degree}, ${polynomialText(modulus, 'x')})`,
  };
  return Object.freeze(field);
}

/**
 * An element of a finite field (Wolfram `FiniteFieldElement`).
 *
 * @param field - The field
 * @param value - The index of the element (see `FiniteFieldIndex`), or its coefficients in the
 *   powers of the generator, lowest degree first
 *
 * @example
 * const F = FiniteField(5, 'x^2 + 2');
 * FiniteFieldElement(F, [3, 4]).toString(); // => '4*g + 3'
 * FiniteFieldElement(F, 23).toString();     // => '4*g + 3', 23 = 3 + 4*5
 */
export function FiniteFieldElement(
  field: FiniteFieldObject,
  value: number | bigint | readonly (number | bigint)[]
): FiniteFieldValue {
  const caller = 'FiniteFieldElement';
  if (!isFiniteField(field)) throw new TypeError(`${caller}: the first argument must be a field`);
  const p = field.characteristic;
  if (Array.isArray(value)) {
    if (value.length > field.degree) {
      throw new RangeError(`${caller}: the field has ${field.degree} coefficients at most`);
    }
    return new FieldValue(
      field,
      value.map((c) => {
        const r = asInteger(c, caller, 'a coefficient') % p;
        return r < 0n ? r + p : r;
      })
    );
  }
  const n = asInteger(value, caller, 'the index');
  if (n < 0n || n >= field.order) {
    throw new RangeError(`${caller}: the index must be from 0 to ${field.order - 1n}, got ${n}`);
  }
  if (field.representation === 'exponential') {
    if (n === 0n) return new FieldValue(field, []);
    const g = divmodP([0n, 1n], [...field.modulus], p).r;
    return new FieldValue(field, powModPolyP(g, n - 1n, [...field.modulus], p));
  }
  const c: bigint[] = [];
  for (let k = n; k > 0n; k /= p) c.push(k % p);
  return new FieldValue(field, c);
}

/** The element with polynomial coefficients of any degree, reduced by the field polynomial. */
export function reduceIntoField(field: FiniteFieldObject, c: IntPoly): FiniteFieldValue {
  return new FieldValue(field, divmodP(c, [...field.modulus], field.characteristic).r);
}

/**
 * True for a primitive polynomial over `GF(p)`: an irreducible one whose roots generate the
 * multiplicative group (Wolfram `PrimitivePolynomialQ`).
 *
 * @param polynomial - Univariate polynomial as text, or its coefficients, lowest degree first
 * @param p - A prime number
 *
 * @example
 * PrimitivePolynomialQ('x^4 + x + 1', 2)               // => true
 * PrimitivePolynomialQ('x^4 + x^3 + x^2 + x + 1', 2)   // => false, the roots have order 5
 */
export function PrimitivePolynomialQ(
  polynomial: string | readonly (number | bigint)[],
  p: number | bigint
): boolean {
  const caller = 'PrimitivePolynomialQ';
  const prime = asPrime(p, caller, 'the modulus');
  return isPrimitiveModP(makeMonicP(polynomialModP(polynomial, prime, caller), prime), prime);
}
