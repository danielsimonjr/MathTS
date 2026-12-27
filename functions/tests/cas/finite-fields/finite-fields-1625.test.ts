/**
 * Issue #1625, rows 59-68, 79 and 90: finite fields. Sums, products, quotients, powers, norms,
 * traces and element orders come from the `gf_*` functions of SymPy 1.14.0
 * (`finite-fields-1625-ref.py` writes `finite-fields-1625-ref.json`). The oracle of
 * `FiniteFieldEmbedding` is the definition: it is a ring homomorphism that has an inverse on its
 * image.
 */
import { describe, expect, it } from 'vitest';
import {
  FiniteField,
  FiniteFieldElement,
  FiniteFieldElementNorm,
  FiniteFieldElementPrimitiveQ,
  FiniteFieldElementTrace,
  FiniteFieldEmbedding,
  FiniteFieldIndex,
  type FiniteFieldValue,
  FrobeniusAutomorphism,
  FromFiniteField,
  FromFiniteFieldIndex,
  PrimitivePolynomialQ,
  ToFiniteField,
} from '../../../../cas/src/domain/index.js';
import { wrongType } from '../exact-text.js';
import ref from './finite-fields-1625-ref.json' with { type: 'json' };

const plain = (v: FiniteFieldValue): number[] => v.coefficients.map(Number);

describe('finite field arithmetic', () => {
  it.each(ref.fields)('in the field with $order elements', (r) => {
    const F = FiniteField(r.p, r.modulus);
    expect(F.order).toBe(BigInt(r.order));
    const a = FiniteFieldElement(F, r.a);
    const b = F.element(r.b);
    expect(plain(a.add(b))).toEqual(r.sum);
    expect(plain(a.sub(b))).toEqual(r.difference);
    expect(plain(a.mul(b))).toEqual(r.product);
    expect(plain(a.div(b))).toEqual(r.quotient);
    expect(plain(a.pow(13))).toEqual(r.power);
    expect(plain(FrobeniusAutomorphism(a))).toEqual(r.frobenius);
    expect(FiniteFieldElementNorm(a)).toBe(r.norm);
    expect(FiniteFieldElementTrace(a)).toBe(r.trace);
    expect([a, b].map(FiniteFieldElementPrimitiveQ)).toEqual(r.primitive);
    expect(FiniteFieldIndex(a)).toBe(r.index);
    expect(FromFiniteFieldIndex(r.index, F).equals(a)).toBe(true);
    expect(a.mul(a.inverse()).equals(F.element(1))).toBe(true);
    expect(a.add(a.neg()).isZero()).toBe(true);
  });

  it.each(ref.polynomials)('PrimitivePolynomialQ($poly) modulo $p', (r) => {
    expect(PrimitivePolynomialQ(r.poly, r.p)).toBe(r.primitive);
    if (r.irreducible) expect(FiniteField(r.p, r.poly).degree).toBe(r.poly.length - 1);
    else expect(() => FiniteField(r.p, r.poly)).toThrow(RangeError);
  });

  it('takes a primitive polynomial for a degree', () => {
    for (const [p, d] of [
      [2, 8],
      [3, 4],
      [5, 3],
      [7, 2],
      [11, 1],
    ] as const) {
      const F = FiniteField(p, d);
      expect(PrimitivePolynomialQ(F.modulus, p)).toBe(true);
      expect(F.order).toBe(BigInt(p) ** BigInt(d));
    }
  });

  it('the exponential representation gives the same field', () => {
    const [F, E] = [FiniteField(3, 2), FiniteField(3, 2, { representation: 'exponential' })];
    const g = F.element([0, 1]);
    // The index k+1 stands for the power g^k.
    for (let k = 0; k < 8; k++) {
      const e = E.element(k + 1);
      expect(plain(e)).toEqual(plain(g.pow(k)));
      expect(FiniteFieldIndex(e)).toBe(k + 1);
    }
    expect(E.element(0).isZero()).toBe(true);
  });

  it('rejects invalid fields and elements', () => {
    const F = FiniteField(2, 3);
    expect(() => FiniteField(4, 2)).toThrow(RangeError);
    expect(() => FiniteField(2, 0)).toThrow(RangeError);
    expect(() => FiniteField(NaN, 2)).toThrow(RangeError);
    expect(() => FiniteField(wrongType<number>('2'), 2)).toThrow(TypeError);
    expect(() => F.element(8)).toThrow(RangeError);
    expect(() => F.element(1).div(F.element(0))).toThrow(RangeError);
    expect(() => F.element(1).add(FiniteField(2, 2).element(1))).toThrow();
    expect(() => FiniteFieldElementNorm(wrongType<FiniteFieldValue>(3))).toThrow(TypeError);
    expect(() => PrimitivePolynomialQ('x^2 + 1', 6)).toThrow(RangeError);
  });
});

describe('norm and trace over a subfield, conversion and embedding', () => {
  const F = FiniteField(2, 6);

  it('the relative norm and trace lie in the subfield and have the absolute ones', () => {
    for (const k of [2, 3]) {
      const a = F.element(37);
      const norm = FiniteFieldElementNorm(a, k);
      const trace = FiniteFieldElementTrace(a, k);
      // An element of the subfield with 2^k elements is fixed by the k-th Frobenius power.
      expect(FrobeniusAutomorphism(norm, k).equals(norm)).toBe(true);
      expect(FrobeniusAutomorphism(trace, k).equals(trace)).toBe(true);
      let [n, t] = [F.element(1), F.element(0)];
      for (let j = 0; j < k; j++) {
        n = n.mul(FrobeniusAutomorphism(norm, j));
        t = t.add(FrobeniusAutomorphism(trace, j));
      }
      expect(FromFiniteField(n)).toBe(FiniteFieldElementNorm(a));
      expect(FromFiniteField(t)).toBe(FiniteFieldElementTrace(a));
    }
    expect(() => FiniteFieldElementNorm(F.element(3), 4)).toThrow(RangeError);
  });

  it('ToFiniteField and FromFiniteField convert numbers and polynomials', () => {
    const G = FiniteField(7, 2);
    expect(FromFiniteField(ToFiniteField(23, G))).toBe(2);
    expect(FromFiniteField(ToFiniteField('1/2', G))).toBe(4); // 2*4 = 1 modulo 7
    const a = G.element([3, 5]);
    expect(FromFiniteField(a, 't')).toBe('5*t + 3');
    expect(ToFiniteField('5*t + 3', G, 't').equals(a)).toBe(true);
    expect(ToFiniteField('t^49', G, 't').equals(G.element([0, 1]))).toBe(true);
    expect(FromFiniteField([G.element(1), G.element(6)])).toEqual([1, 6]);
    expect(() => FromFiniteField(a)).toThrow(RangeError);
    expect(() => ToFiniteField('1/7', G)).toThrow(RangeError);
    expect(() => ToFiniteField(NaN, G)).toThrow();
  });

  it('FiniteFieldEmbedding is a ring homomorphism', () => {
    for (const [p, d, n] of [
      [2, 2, 4],
      [2, 3, 6],
      [3, 2, 4],
      [5, 1, 2],
    ] as const) {
      const [A, B] = [FiniteField(p, d), FiniteField(p, n)];
      const embed = FiniteFieldEmbedding(A, B);
      const all = Array.from({ length: Number(A.order) }, (_, k) => A.element(k));
      const image = new Set(all.map((a) => embed(a).toString()));
      expect(image.size).toBe(all.length);
      for (const a of all.slice(0, 9)) {
        for (const b of all.slice(-9)) {
          expect(embed(a.add(b)).equals(embed(a).add(embed(b)))).toBe(true);
          expect(embed(a.mul(b)).equals(embed(a).mul(embed(b)))).toBe(true);
        }
      }
    }
    expect(() => FiniteFieldEmbedding(FiniteField(2, 2), FiniteField(2, 3))).toThrow(RangeError);
    expect(() => FiniteFieldEmbedding(FiniteField(2, 2), FiniteField(3, 2))).toThrow(RangeError);
  });

  it('FiniteFieldEmbedding maps one element to a conjugate', () => {
    const [A, B] = [FiniteField(2, 2), FiniteField(2, 4)];
    const first = FiniteFieldEmbedding(A, B);
    const g = A.element(2);
    const other = first(g).pow(2);
    const embed = FiniteFieldEmbedding(g, other);
    expect(embed(g).equals(other)).toBe(true);
    expect(embed(g.add(1)).equals(other.add(1))).toBe(true);
    expect(() => FiniteFieldEmbedding(g, B.element(1))).toThrow(RangeError);
  });
});
