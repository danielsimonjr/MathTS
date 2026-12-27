/**
 * Maps between finite fields, their subfields and the integers: norm, trace, Frobenius
 * automorphism, embeddings, indices and conversions.
 *
 * @packageDocumentation
 */

import { Fraction, isFraction } from '@danielsimonjr/mathts-core';
import { factorizeBigInt } from '../../../../functions/src/combinatorics/integers.js';
import { invModP } from '../../../../functions/src/typed/factorization/finite-field.js';
import { sxCoefficients } from '../exact-expression/sx-rational.js';
import { sxRational } from '../exact-expression/sx.js';
import { parseSx, requireVariable } from '../exact-expression/sx-text.js';
import {
  asInteger,
  FiniteFieldElement,
  type FiniteFieldObject,
  type FiniteFieldValue,
  isFiniteField,
  isFiniteFieldValue,
  polynomialText,
  reduceIntoField,
  sameField,
} from './finite-field-core.js';

function requireElement(value: unknown, caller: string): FiniteFieldValue {
  if (!isFiniteFieldValue(value)) {
    throw new TypeError(`${caller}: the argument must be an element of a finite field`);
  }
  return value;
}

function requireField(value: unknown, caller: string): FiniteFieldObject {
  if (!isFiniteField(value)) throw new TypeError(`${caller}: the argument must be a finite field`);
  return value;
}

const toIndexNumber = (n: bigint): number | bigint =>
  n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : n;

/** Combine the conjugates of `a` over the subfield with `p^k` elements. */
function overConjugates(
  a: FiniteFieldValue,
  k: number | undefined,
  combine: (x: FiniteFieldValue, y: FiniteFieldValue) => FiniteFieldValue,
  caller: string
): FiniteFieldValue {
  const { characteristic: p, degree: d } = a.field;
  const step = k ?? 1;
  if (!Number.isInteger(step) || step < 1 || d % step !== 0) {
    throw new RangeError(`${caller}: the subfield degree must divide ${d}`);
  }
  let out = a;
  let conjugate = a;
  for (let i = step; i < d; i += step) {
    conjugate = conjugate.pow(p ** BigInt(step));
    out = combine(out, conjugate);
  }
  return out;
}

/**
 * The norm of an element: the product of its conjugates (Wolfram `FiniteFieldElementNorm`).
 *
 * @param a - An element of a field with `p^d` elements
 * @param k - A divisor of `d`: take the norm down to the subfield with `p^k` elements
 * @returns Without `k`, an integer from 0 to `p - 1`; with `k`, an element of the field
 *
 * @example
 * FiniteFieldElementNorm(FiniteField(3, 'x^2 + 1').element([1, 1])) // => 2
 */
export function FiniteFieldElementNorm(a: FiniteFieldValue): number | bigint;
export function FiniteFieldElementNorm(a: FiniteFieldValue, k: number): FiniteFieldValue;
export function FiniteFieldElementNorm(
  a: FiniteFieldValue,
  k?: number
): number | bigint | FiniteFieldValue {
  const caller = 'FiniteFieldElementNorm';
  const out = overConjugates(requireElement(a, caller), k, (x, y) => x.mul(y), caller);
  return k === undefined ? toIndexNumber(out.coefficients[0]) : out;
}

/**
 * The trace of an element: the sum of its conjugates (Wolfram `FiniteFieldElementTrace`).
 *
 * @param a - An element of a field with `p^d` elements
 * @param k - A divisor of `d`: take the trace down to the subfield with `p^k` elements
 * @returns Without `k`, an integer from 0 to `p - 1`; with `k`, an element of the field
 *
 * @example
 * FiniteFieldElementTrace(FiniteField(3, 'x^2 + 1').element([1, 1])) // => 2
 */
export function FiniteFieldElementTrace(a: FiniteFieldValue): number | bigint;
export function FiniteFieldElementTrace(a: FiniteFieldValue, k: number): FiniteFieldValue;
export function FiniteFieldElementTrace(
  a: FiniteFieldValue,
  k?: number
): number | bigint | FiniteFieldValue {
  const caller = 'FiniteFieldElementTrace';
  const out = overConjugates(requireElement(a, caller), k, (x, y) => x.add(y), caller);
  return k === undefined ? toIndexNumber(out.coefficients[0]) : out;
}

/**
 * True for an element that generates the multiplicative group of its field (Wolfram
 * `FiniteFieldElementPrimitiveQ`).
 *
 * @example
 * const F = FiniteField(3, 'x^2 + 1');
 * FiniteFieldElementPrimitiveQ(F.element([0, 1])) // => false, the order is 4
 * FiniteFieldElementPrimitiveQ(F.element([1, 1])) // => true, the order is 8
 */
export function FiniteFieldElementPrimitiveQ(a: FiniteFieldValue): boolean {
  const x = requireElement(a, 'FiniteFieldElementPrimitiveQ');
  if (x.isZero()) return false;
  const n = x.field.order - 1n;
  if (n === 1n) return true;
  const isOne = (v: FiniteFieldValue): boolean => v.sub(1).isZero();
  return factorizeBigInt('FiniteFieldElementPrimitiveQ', n).every(([q]) => !isOne(x.pow(n / q)));
}

/**
 * The Frobenius automorphism `a^(p^k)` of a field with characteristic `p` (Wolfram
 * `FrobeniusAutomorphism`).
 *
 * @param a - An element of a finite field
 * @param k - How often to apply it, default 1; a negative number applies the inverse
 */
export function FrobeniusAutomorphism(a: FiniteFieldValue, k = 1): FiniteFieldValue {
  const x = requireElement(a, 'FrobeniusAutomorphism');
  const d = BigInt(x.field.degree);
  const n = asInteger(k, 'FrobeniusAutomorphism', 'the number of steps');
  return x.pow(x.field.characteristic ** (((n % d) + d) % d));
}

/** The exponent `e` in `0 .. order-2` with `g^e = a` (baby steps, giant steps). */
function discreteLogarithm(a: FiniteFieldValue, caller: string): bigint {
  const F = a.field;
  const n = F.order - 1n;
  if (n > 1n << 40n) {
    throw new RangeError(`${caller}: the field is too large for a discrete logarithm`);
  }
  let m = BigInt(Math.ceil(Math.sqrt(Number(n))));
  while (m * m < n) m++;
  const g = F.element(F.order > 2n ? 2 : 1);
  const steps = new Map<string, bigint>();
  let x = F.element(1);
  for (let j = 0n; j < m; j++) {
    const key = x.coefficients.join();
    if (!steps.has(key)) steps.set(key, j);
    x = x.mul(g);
  }
  const back = g.pow(-m);
  let y = a;
  for (let i = 0n; i <= m; i++) {
    const j = steps.get(y.coefficients.join());
    if (j !== undefined) return i * m + j;
    y = y.mul(back);
  }
  throw new RangeError(`${caller}: the generator of the field is not primitive`);
}

/**
 * The index of an element in its field (Wolfram `FiniteFieldIndex`).
 *
 * In the polynomial representation, `c0 + c1*g + c2*g^2 + ...` has the index
 * `c0 + c1*p + c2*p^2 + ...`. In the exponential representation, 0 has the index 0 and `g^k` has the
 * index `k + 1`, for `k` from 0 to `p^d - 2`.
 *
 * @returns A number, or a bigint above `2^53 - 1`
 *
 * @example
 * FiniteFieldIndex(FiniteField(5, 'x^2 + 2').element([3, 4])) // => 23
 */
export function FiniteFieldIndex(a: FiniteFieldValue): number | bigint {
  const x = requireElement(a, 'FiniteFieldIndex');
  if (x.field.representation === 'exponential') {
    return x.isZero() ? 0 : toIndexNumber(discreteLogarithm(x, 'FiniteFieldIndex') + 1n);
  }
  return toIndexNumber(x.coefficients.reduceRight((s, c) => s * x.field.characteristic + c, 0n));
}

/**
 * The element of a field with an index, the inverse of {@link FiniteFieldIndex} (Wolfram
 * `FromFiniteFieldIndex`).
 *
 * @param index - An integer from 0 to `p^d - 1`, or a list of them
 * @param field - The field
 */
export function FromFiniteFieldIndex(
  index: number | bigint,
  field: FiniteFieldObject
): FiniteFieldValue;
export function FromFiniteFieldIndex(
  index: readonly (number | bigint)[],
  field: FiniteFieldObject
): FiniteFieldValue[];
export function FromFiniteFieldIndex(
  index: number | bigint | readonly (number | bigint)[],
  field: FiniteFieldObject
): FiniteFieldValue | FiniteFieldValue[] {
  const F = requireField(field, 'FromFiniteFieldIndex');
  return Array.isArray(index)
    ? index.map((k: number | bigint) => FiniteFieldElement(F, k))
    : FiniteFieldElement(F, index as number | bigint);
}

/**
 * Elements of a finite field as integers or as polynomials (Wolfram `FromFiniteField`).
 *
 * @param a - An element, or a list of elements of one field
 * @param variable - Name for the generator, optional
 * @returns Without a variable, an integer from 0 to `p - 1`; the element must be in the prime field.
 *   With a variable, the text of a polynomial in it.
 *
 * @example
 * const F = FiniteField(5, 'x^2 + 2');
 * FromFiniteField(F.element([3, 4]), 't') // => '4*t + 3'
 * FromFiniteField(F.element(3))           // => 3
 */
export function FromFiniteField(a: FiniteFieldValue): number | bigint;
export function FromFiniteField(a: FiniteFieldValue, variable: string): string;
export function FromFiniteField(a: readonly FiniteFieldValue[]): Array<number | bigint>;
export function FromFiniteField(a: readonly FiniteFieldValue[], variable: string): string[];
export function FromFiniteField(
  a: FiniteFieldValue | readonly FiniteFieldValue[],
  variable?: string
): number | bigint | string | Array<number | bigint | string> {
  const caller = 'FromFiniteField';
  if (variable !== undefined) requireVariable(variable, caller);
  const one = (value: FiniteFieldValue): number | bigint | string => {
    const x = requireElement(value, caller);
    if (variable !== undefined) return polynomialText(x.coefficients, variable);
    if (x.coefficients.slice(1).some((c) => c !== 0n)) {
      throw new RangeError(
        `${caller}: ${x.toString()} is not in the prime field; pass a name for the generator`
      );
    }
    return toIndexNumber(x.coefficients[0]);
  };
  return Array.isArray(a) ? a.map(one) : one(a as FiniteFieldValue);
}

/** A rational number, or the text of one or of a polynomial in the generator. */
export type FiniteFieldSource = number | bigint | string | Fraction;

/**
 * Rational numbers and polynomials as elements of a finite field (Wolfram `ToFiniteField`).
 *
 * @param value - An integer, a fraction, or text; or a list of them
 * @param field - The field
 * @param variable - The name in the text that stands for the generator, optional
 * @throws RangeError when the characteristic divides a denominator, or the text holds another symbol
 *
 * @example
 * const F = FiniteField(7, 2);
 * ToFiniteField('1/2', F).toString()            // => '4'
 * ToFiniteField('t^2 + 3*t', F, 't').toString() // => '4*g + 4'
 */
export function ToFiniteField(
  value: FiniteFieldSource,
  field: FiniteFieldObject,
  variable?: string
): FiniteFieldValue;
export function ToFiniteField(
  value: readonly FiniteFieldSource[],
  field: FiniteFieldObject,
  variable?: string
): FiniteFieldValue[];
export function ToFiniteField(
  value: FiniteFieldSource | readonly FiniteFieldSource[],
  field: FiniteFieldObject,
  variable?: string
): FiniteFieldValue | FiniteFieldValue[] {
  const caller = 'ToFiniteField';
  const F = requireField(field, caller);
  const p = F.characteristic;
  if (variable !== undefined) requireVariable(variable, caller);
  const rational = (num: bigint, den: bigint): bigint => {
    if (den % p === 0n) throw new RangeError(`${caller}: ${p} divides a denominator`);
    return (((num * invModP(den, p)) % p) + p) % p;
  };
  const one = (v: FiniteFieldSource): FiniteFieldValue => {
    if (isFraction(v)) return FiniteFieldElement(F, [rational(v.numerator, v.denominator)]);
    if (typeof v !== 'string') return FiniteFieldElement(F, [asInteger(v, caller, 'the value')]);
    const c = sxCoefficients(parseSx(v), variable ?? 'x');
    if (c === null || (variable === undefined && c.length > 1)) {
      throw new RangeError(
        `${caller}: ${v} is not a ${variable === undefined ? 'number' : `polynomial in ${variable}`}`
      );
    }
    return reduceIntoField(
      F,
      c.map((e) => {
        const r = sxRational(e);
        if (r === null)
          throw new RangeError(`${caller}: ${v} has a coefficient that is not rational`);
        return rational(r.num, r.den);
      })
    );
  };
  return Array.isArray(value) ? value.map(one) : one(value as FiniteFieldSource);
}

/** An embedding of one finite field in another one: a function on the elements. */
export interface FiniteFieldEmbeddingMap {
  (a: FiniteFieldValue): FiniteFieldValue;
  readonly source: FiniteFieldObject;
  readonly target: FiniteFieldObject;
  /** The image of the generator of the source. */
  readonly image: FiniteFieldValue;
}

type FieldPolyFF = FiniteFieldValue[];

function trimFF(p: FieldPolyFF): FieldPolyFF {
  let n = p.length;
  while (n > 0 && p[n - 1].isZero()) n--;
  return p.slice(0, n);
}

function remainderFF(a: FieldPolyFF, b: FieldPolyFF): FieldPolyFF {
  const r = [...a];
  const lead = b[b.length - 1].inverse();
  for (let i = r.length - 1; i >= b.length - 1; i--) {
    if (r[i].isZero()) continue;
    const f = r[i].mul(lead);
    b.forEach((c, j) => (r[i - b.length + 1 + j] = r[i - b.length + 1 + j].sub(f.mul(c))));
  }
  return trimFF(r.slice(0, b.length - 1));
}

function gcdFF(a: FieldPolyFF, b: FieldPolyFF): FieldPolyFF {
  let [x, y] = [a, b];
  while (y.length > 0) [x, y] = [y, remainderFF(x, y)];
  return x;
}

function multiplyFF(F: FiniteFieldObject, a: FieldPolyFF, b: FieldPolyFF): FieldPolyFF {
  if (a.length === 0 || b.length === 0) return [];
  const out = Array.from({ length: a.length + b.length - 1 }, () => FiniteFieldElement(F, []));
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = out[i + j].add(x.mul(y)))));
  return out;
}

/** One root in `F` of a polynomial that splits into distinct linear factors over `F`. */
function oneRoot(F: FiniteFieldObject, input: FieldPolyFF): FiniteFieldValue {
  let f = input;
  const zero = FiniteFieldElement(F, []);
  const one = FiniteFieldElement(F, [1]);
  for (let k = 0n; f.length > 2; k++) {
    if (k >= F.order) throw new RangeError('FiniteFieldEmbedding: no root was found');
    const digits: bigint[] = [];
    for (let n = k; n > 0n; n /= F.characteristic) digits.push(n % F.characteristic);
    const shift = FiniteFieldElement(F, digits);
    let h: FieldPolyFF;
    if (F.characteristic === 2n) {
      // The trace of shift*x splits the roots.
      let power = remainderFF(trimFF([zero, shift]), f);
      h = power;
      for (let i = 1; i < F.degree; i++) {
        power = remainderFF(trimFF(multiplyFF(F, power, power)), f);
        h = trimFF(
          Array.from({ length: Math.max(h.length, power.length) }, (_, j) =>
            (h[j] ?? zero).add(power[j] ?? zero)
          )
        );
      }
    } else {
      let base = remainderFF([shift, one], f);
      h = [one];
      for (let e = (F.order - 1n) / 2n; e > 0n; e >>= 1n) {
        if (e & 1n) h = remainderFF(trimFF(multiplyFF(F, h, base)), f);
        base = remainderFF(trimFF(multiplyFF(F, base, base)), f);
      }
      h = trimFF([(h[0] ?? zero).sub(one), ...h.slice(1)]);
    }
    const g = gcdFF(f, h);
    if (g.length > 1 && g.length < f.length) f = g;
  }
  return f[0].div(f[1]).neg();
}

/**
 * An embedding of a finite field in a larger one (Wolfram `FiniteFieldEmbedding`).
 *
 * `FiniteFieldEmbedding(F1, F2)` maps the generator of `F1` to the root of its field polynomial in
 * `F2` that has the smallest index in the polynomial representation.
 * `FiniteFieldEmbedding(e1, e2)` gives the embedding that maps the element `e1` to `e2`; `e1` must
 * generate its field, and both must have the same minimal polynomial.
 *
 * @returns A function on the elements of the smaller field, with the properties `source`, `target`
 *   and `image`
 *
 * @example
 * const F4 = FiniteField(2, 2);
 * const F16 = FiniteField(2, 4);
 * const embed = FiniteFieldEmbedding(F4, F16);
 * embed(F4.element(2)).toString() // => 'g^2 + g'
 */
export function FiniteFieldEmbedding(
  source: FiniteFieldObject,
  target: FiniteFieldObject
): FiniteFieldEmbeddingMap;
export function FiniteFieldEmbedding(
  source: FiniteFieldValue,
  target: FiniteFieldValue
): FiniteFieldEmbeddingMap;
export function FiniteFieldEmbedding(
  source: FiniteFieldObject | FiniteFieldValue,
  target: FiniteFieldObject | FiniteFieldValue
): FiniteFieldEmbeddingMap {
  const caller = 'FiniteFieldEmbedding';
  const F1 = isFiniteFieldValue(source) ? source.field : requireField(source, caller);
  const F2 = isFiniteFieldValue(target) ? target.field : requireField(target, caller);
  if (isFiniteFieldValue(source) !== isFiniteFieldValue(target)) {
    throw new TypeError(`${caller}: pass two fields or two elements`);
  }
  if (F1.characteristic !== F2.characteristic || F2.degree % F1.degree !== 0) {
    throw new RangeError(`${caller}: there is no embedding of ${F1} in ${F2}`);
  }
  const polynomial = F1.modulus.map((c) => FiniteFieldElement(F2, [c]));
  const conjugates = [oneRoot(F2, polynomial)];
  for (let i = 1; i < F1.degree; i++) conjugates.push(conjugates[i - 1].pow(F1.characteristic));
  const place = (v: FiniteFieldValue): bigint =>
    v.coefficients.reduceRight((s, c) => s * F2.characteristic + c, 0n);
  conjugates.sort((a, b) => (place(a) < place(b) ? -1 : 1));
  const apply = (image: FiniteFieldValue, a: FiniteFieldValue): FiniteFieldValue =>
    a.coefficients.reduceRight((s, c) => s.mul(image).add(c), FiniteFieldElement(F2, []));
  let image: FiniteFieldValue | undefined = conjugates[0];
  if (isFiniteFieldValue(source) && isFiniteFieldValue(target)) {
    for (let i = 1; i < F1.degree; i++) {
      if (F1.degree % i === 0 && FrobeniusAutomorphism(source, i).equals(source)) {
        throw new RangeError(`${caller}: ${source} does not generate its field`);
      }
    }
    image = conjugates.find((c) => apply(c, source).equals(target));
    if (image === undefined) {
      throw new RangeError(`${caller}: ${source} and ${target} have different minimal polynomials`);
    }
  }
  const generatorImage = image;
  const map = (a: FiniteFieldValue): FiniteFieldValue => {
    if (!sameField(requireElement(a, caller).field, F1)) {
      throw new RangeError(`${caller}: the element is not in the source field`);
    }
    return apply(generatorImage, a);
  };
  return Object.freeze(Object.assign(map, { source: F1, target: F2, image: generatorImage }));
}
