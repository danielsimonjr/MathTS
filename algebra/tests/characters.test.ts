import { describe, it, expect } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  CyclotomicNumber as C,
  characterTable,
  toddCoxeter,
  type ExactCharacterTable,
} from '../src/index.js';

describe('exact cyclotomic arithmetic', () => {
  it('matches GAP 4.14.0 roots and inverses with rational coordinates', () => {
    const z = C.root(5);
    expect(z.conjugate().equals(C.root(5, -1))).toBe(true);
    expect(
      z
        .mul(-1n)
        .add(1n)
        .inverse()
        .equals(new C(5, [0n, ...[1, 2, 3, 4].map((k) => new Fraction(-k, 5))]))
    ).toBe(true);
    const u = C.root(12, 2);
    expect(u.add(u.conjugate()).equals(1n)).toBe(true);
    expect(z.embed(10).equals(C.root(10, 2))).toBe(true);
    expect(z.embed(5)).toBe(z);
    expect(z.rational()).toBeNull();
    expect(z.galois(2).equals(z.mul(z))).toBe(true);
    expect(z.div(z).equals(1n)).toBe(true);
    expect(z.div(2n).mul(2n).equals(z)).toBe(true);
  });
  it('reduces mixed prime powers and wraps powers beyond the field order', () => {
    for (const order of [1, 2, 3, 4, 5, 6, 8, 9, 12, 15, 16, 20, 24, 30, 36]) {
      const root = C.root(order);
      expect(root.mul(root.conjugate()).equals(1n)).toBe(true);
      expect(root.add(2n).mul(root.add(2n).inverse()).equals(1n)).toBe(true);
    }
    expect(new C(3, [2n, 1n, 1n, 5n]).equals(6n)).toBe(true);
    expect(C.root(4).mul(C.root(4)).rational()?.numerator).toBe(-1n);
  });
  it('rejects invalid automorphisms, embeddings, orders and divisors', () => {
    const z = C.root(4);
    expect(() => z.embed(6)).toThrow(/multiple/);
    expect(() => z.galois(2)).toThrow(/coprime/);
    expect(() => C.root(129)).toThrow(/128/);
    expect(() => C.root(1, 0.5)).toThrow(/integer/);
    expect(() => z.add(C.root(3))).toThrow(/same/);
    expect(() => z.div(0n)).toThrow(/zero/);
    expect(() => Reflect.construct(C, [2, [0.5]])).toThrow(/Fraction/);
  });
});

function triangleTable(n: number) {
  const { table, representatives } = toddCoxeter({
    generators: 2,
    relators: [[1, 1], [2, 2, 2], Array(n).fill([1, 2]).flat()],
  });
  return table.map((_, i) =>
    representatives.map((word) =>
      word.reduce((j, x) => table[j][2 * (Math.abs(x) - 1) + (x > 0 ? 0 : 1)], i)
    )
  );
}

function orthogonality(t: ExactCharacterTable): void {
  const zero = new C(t.exponent, []);
  const order = BigInt(t.classes.reduce((s, c) => s + c.length, 0));
  for (const [i, a] of t.characters.entries())
    for (const [j, b] of t.characters.entries()) {
      const rows = a.reduce(
        (s, v, k) => s.add(v.mul(b[k].conjugate()).mul(BigInt(t.classes[k].length))),
        zero
      );
      const cols = t.characters.reduce((s, row) => s.add(row[i].mul(row[j].conjugate())), zero);
      expect(rows.equals(i === j ? order : 0n)).toBe(true);
      expect(cols.equals(i === j ? order / BigInt(t.classes[i].length) : 0n)).toBe(true);
    }
}

describe('ordinary complex character tables against GAP 4.14.0', () => {
  it('solves S3 and S4 in the class order of the input table', () => {
    const s3 = characterTable(triangleTable(2));
    expect(s3.characters.map((r) => r.map((x) => x.rational()?.numerator))).toEqual([
      [1n, 1n, 1n],
      [1n, -1n, 1n],
      [2n, 0n, -1n],
    ]);
    orthogonality(s3);
    const s4 = characterTable(triangleTable(4));
    expect(s4.classes.map((c) => c.length)).toEqual([1, 6, 8, 6, 3]);
    // GAP orders columns as identity, transposition, double transposition, 3-cycle, 4-cycle.
    const rows = s4.characters.map((r) => [0, 1, 4, 2, 3].map((i) => r[i].rational()?.numerator));
    expect(rows).toContainEqual([3n, -1n, -1n, 0n, 1n]);
    expect(rows).toContainEqual([2n, 0n, 2n, -1n, 0n]);
    orthogonality(s4);
  });
  it('recovers both nonreal one-dimensional A4 characters', () => {
    const a4 = characterTable(triangleTable(3));
    expect(a4.classes.map((c) => c.length)).toEqual([1, 3, 4, 4]);
    const z = C.root(3).embed(a4.exponent);
    expect(a4.characters.filter((r) => r[2].equals(z) && r[3].equals(z.conjugate()))).toHaveLength(
      1
    );
    expect(a4.characters.filter((r) => r[2].equals(z.conjugate()) && r[3].equals(z))).toHaveLength(
      1
    );
    orthogonality(a4);
  });
  it('matches the quaternion group via its signed unit multiplication table', () => {
    // The first four indices encode 1,i,j,k and bit 2 changes their sign.
    const table = Array.from({ length: 8 }, (_, a) =>
      Array.from({ length: 8 }, (_, b) => {
        const i = a & 3,
          j = b & 3;
        return a ^ b ^ (i && j && (i % 3) + 1 !== j ? 4 : 0);
      })
    );
    const q = characterTable(table);
    expect(q.classes.map((c) => c.length)).toEqual([1, 2, 2, 2, 1]);
    expect(q.characters.map((row) => row.map((v) => v.rational()?.numerator))).toContainEqual([
      2n,
      0n,
      0n,
      0n,
      -2n,
    ]);
    orthogonality(q);
  });
  it('handles trivial and cyclic groups', () => {
    orthogonality(characterTable([[0]]));
    const table = Array.from({ length: 5 }, (_, i) =>
      Array.from({ length: 5 }, (_, j) => (i + j) % 5)
    );
    const c5 = characterTable(table);
    expect(c5.exponent).toBe(5);
    orthogonality(c5);
  });
  it('requires a valid bounded Cayley table', () => {
    expect(() => characterTable([])).toThrow(/order/);
    expect(() => characterTable([[1]])).toThrow(/identity/);
    expect(() =>
      characterTable([
        [0, 1],
        [1, 1],
      ])
    ).toThrow(/inverse/);
    expect(() =>
      characterTable([
        [0, 1, 2],
        [1, 0, 1],
        [2, 1, 0],
      ])
    ).toThrow(/associative/);
  });
});
