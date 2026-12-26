import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  CyclotomicNumber as C,
  evaluateLaurent,
  integerModuleMap,
  jonesWenzl,
  quantumBinomial,
  quantumFactorial,
  quantumInteger,
  temperleyLieb,
  type LaurentPolynomial,
} from '../src/index.js';

type Rational = [number, number];
type RecordRow = [1, number[][], number[]] | [2, Rational, [Rational, Rational, Rational[]][]];
const rows = readFileSync(new URL('./fixtures/gap.jsonl', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as RecordRow);
const frac = ([a, b]: Rational) => new Fraction(a, b);

it('reproduces GAP 4.14.0 Smith invariants for rectangular and singular maps', () => {
  const maps = rows.filter((r) => r[0] === 1);
  expect(maps).toHaveLength(6);
  for (const [, input, diag] of maps) {
    const map = integerModuleMap(input);
    const rank = diag.filter((x) => x !== 0).length;
    expect(map.rank).toBe(rank);
    expect(map.imageBasis).toHaveLength(rank);
    expect(map.kernelBasis).toHaveLength(input[0].length - rank);
    expect(map.cokernel).toEqual({
      freeRank: input.length - rank,
      torsion: diag.filter((x) => x > 1).map(BigInt),
    });
    for (const v of map.kernelBasis)
      for (const row of input) expect(row.reduce((s, x, i) => s + BigInt(x) * v[i], 0n)).toBe(0n);
  }
});

it('agrees with balanced q-Pascal recursion in GAP, including q = ±1', () => {
  const values = rows.filter((r) => r[0] === 2);
  expect(values).toHaveLength(5);
  for (const [, q, samples] of values) {
    const at = (p: LaurentPolynomial) => evaluateLaurent(p, [frac(q)]);
    expect(samples).toHaveLength(7);
    samples.forEach(([integer, factorial, row], n) => {
      expect(at(quantumInteger(n)).equals(frac(integer))).toBe(true);
      expect(at(quantumFactorial(n)).equals(frac(factorial))).toBe(true);
      row.forEach((expected, k) =>
        expect(at(quantumBinomial(n, k)).equals(frac(expected))).toBe(true)
      );
    });
  }
});

// Count circles by joining each top endpoint to the bottom endpoint below it.
function loops(basis: readonly number[]): number {
  const n = basis.length / 2,
    seen = new Set<number>();
  let count = 0;
  for (let i = 0; i < basis.length; i++) {
    if (seen.has(i)) continue;
    count++;
    let j = i;
    while (!seen.has(j)) {
      seen.add(j);
      seen.add(basis[j]);
      j = (basis[j] + n) % basis.length;
    }
  }
  return count;
}

it('specializes Jones–Wenzl projectors at q = exp(πi/m) for n < m', () => {
  // Positive loop convention of #3048 result 335. Quantum integers [1] ... [n]
  // must all be invertible. The closure of f_(m−1) has zero quantum trace.
  for (let m = 2; m <= 6; m++) {
    const q = C.root(2 * m),
      delta = q.add(q.conjugate());
    function at(p: LaurentPolynomial): C {
      return p.terms.reduce((sum, [[e], x]) => sum.add(C.root(2 * m, e).mul(x)), new C(2 * m, []));
    }
    for (let n = 0; n < m; n++) {
      const f = jonesWenzl(n),
        den = at(f.denominator);
      expect(den.equals(0n)).toBe(false);
      let trace = new C(2 * m, []);
      for (const { basis, coefficient } of f.terms) {
        let value = at(coefficient);
        for (let i = 0; i < loops(basis); i++) value = value.mul(delta);
        trace = trace.add(value);
      }
      expect(trace.div(den).equals(at(quantumInteger(n + 1)))).toBe(true);
      if (n === m - 1) expect(trace.equals(0n)).toBe(true);
    }
  }
}, 30000);

it('translates the negative loop convention of result 332 by substituting -q', () => {
  // With q = 2, δ = −5/2. The three-strand coefficients are 1,
  // −δ/(δ²−1) for either cap and 1/(δ²−1) for either two-generator word.
  const point = [new Fraction(-2)];
  const f = jonesWenzl(3);
  const denominator = evaluateLaurent(f.denominator, point);
  expect(f.terms).toHaveLength(5);
  for (const word of [[], [1], [2], [1, 2], [2, 1]]) {
    const key = temperleyLieb(3, word).terms[0].basis.join();
    const term = f.terms.find((t) => t.basis.join() === key)!;
    expect(evaluateLaurent(term.coefficient, point).div(denominator).toFraction()).toBe(
      ['1', '10/21', '4/21'][word.length]
    );
  }
});
