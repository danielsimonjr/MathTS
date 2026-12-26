import { describe, expect, it } from 'vitest';
import {
  abelianization,
  addLaurent,
  formatLaurent,
  laurent,
  multiplyLaurent,
  subtractLaurent,
} from '@danielsimonjr/mathts-algebra';
import {
  alexanderPolynomial,
  analyzeDiagram,
  braidClosure,
  braidEqual,
  conwayPolynomial,
  foxColourings,
  garsideNormalForm,
  homflyPolynomial,
  linkDeterminant,
  quandleColourings,
  reducedBurau,
  torusLink,
  wirtingerPresentation,
} from '../src/index.js';

// Independently implement Artin's action on free meridians for short test words.
function action(strands: number, word: number[]): string {
  const images = Array.from({ length: strands }, (_, i) => [i + 1]);
  function conjugate(a: number[], b: number[]) {
    const result: number[] = [];
    for (const x of [
      ...a,
      ...b,
      ...a
        .slice()
        .reverse()
        .map((v) => -v),
    ]) {
      if (result.at(-1) === -x) result.pop();
      else result.push(x);
    }
    return result;
  }
  for (const g of word) {
    const i = Math.abs(g) - 1;
    const a = images[i],
      b = images[i + 1];
    if (g > 0) {
      images[i] = conjugate(a, b);
      images[i + 1] = a;
    } else {
      images[i] = b;
      images[i + 1] = conjugate(
        b
          .slice()
          .reverse()
          .map((x) => -x),
        a
      );
    }
  }
  return JSON.stringify(images);
}

describe('classical braid normal form', () => {
  it('matches the faithful free-group action on every short word', () => {
    for (const [n, length] of [
      [3, 5],
      [4, 4],
    ]) {
      const byAction = new Map<string, string>(),
        byForm = new Map<string, string>();
      function visit(word: number[]): void {
        const a = action(n, word),
          f = JSON.stringify(garsideNormalForm(n, word));
        if (byAction.has(a)) expect(byAction.get(a)).toBe(f);
        if (byForm.has(f)) expect(byForm.get(f)).toBe(a);
        byAction.set(a, f);
        byForm.set(f, a);
        if (word.length < length)
          for (let i = 1; i < n; i++) {
            visit([...word, i]);
            visit([...word, -i]);
          }
      }
      visit([]);
    }
  });
  it('handles inverse generators, powers of the half twist and pure braids', () => {
    expect(garsideNormalForm(3, [1, 2, 1])).toEqual({ power: 1, factors: [] });
    expect(garsideNormalForm(3, [-1])).toEqual({ power: -1, factors: [[2, 3, 1]] });
    expect(garsideNormalForm(2, [1, -1, -1, -1])).toEqual({ power: -2, factors: [] });
    expect(braidEqual(4, [1, 3], [3, 1])).toBe(true);
    expect(braidEqual(5, [1, -3, 4, 3, 4, 2], [1, 4, 3, 2])).toBe(true);
    expect(braidEqual(5, [1, 1], [])).toBe(false);
    expect(() => garsideNormalForm(33, [])).toThrow();
    expect(() => braidEqual(3, [0], [])).toThrow();
  });
  it('checks the Burau block convention, inverses, braid relation and full twist', () => {
    const repr = (w: number[]) => reducedBurau(3, w).map((row) => row.map(formatLaurent));
    expect(repr([1])).toEqual([
      ['-t + 1', 't'],
      ['1', '0'],
    ]);
    expect(repr([2])).toEqual([
      ['1', '-1'],
      ['0', '-t'],
    ]);
    expect(repr([1, 2, 1])).toEqual(repr([2, 1, 2]));
    expect(repr([1, -2, 2, -1])).toEqual(repr([]));
    expect(repr([1, 2, 1, 2, 1, 2])).toEqual([
      ['t^3', '0'],
      ['0', 't^3'],
    ]);
    expect(reducedBurau(1, [])).toEqual([]);
    expect(() => reducedBurau(17, [])).toThrow();
  });
});

describe('polynomials from the normalized Markov trace', () => {
  it('handles unlinks, both trefoils and the figure eight', () => {
    expect(formatLaurent(homflyPolynomial(1, []))).toBe('1');
    expect(formatLaurent(homflyPolynomial(2, []))).toBe('a*z^-1 - a^-1*z^-1');
    expect(formatLaurent(homflyPolynomial(2, [1, 1, 1]))).toBe('a^-2*z^2 + 2*a^-2 - a^-4');
    expect(formatLaurent(homflyPolynomial(2, [-1, -1, -1]))).toBe('-a^4 + a^2*z^2 + 2*a^2');
    expect(formatLaurent(homflyPolynomial(3, [1, -2, 1, -2]))).toBe('a^2 - z^2 - 1 + a^-2');
    expect(formatLaurent(conwayPolynomial(2, [1, 1]))).toBe('z');
    expect(formatLaurent(conwayPolynomial(2, [-1, -1]))).toBe('-z');
    expect(formatLaurent(alexanderPolynomial(2, [1, 1, 1]))).toBe('T^2 - 1 + T^-2');
    expect(formatLaurent(alexanderPolynomial(3, [1, -2, 1, -2]))).toBe('-T^2 + 3 - T^-2');
    expect(alexanderPolynomial(2, []).terms).toHaveLength(0);
    expect(() => homflyPolynomial(7, [])).toThrow();
  });
  it('checks the skein relation and Markov moves exactly', () => {
    const factor = (a: number, z: number) => laurent(['a', 'z'], [[[a, z], 1n]]);
    for (const word of [[], [-1], [1, 2, -1], [1, -2, 1, -2]]) {
      const h = homflyPolynomial(3, word);
      const plus = homflyPolynomial(3, [...word, 1]);
      const minus = homflyPolynomial(3, [...word, -1]);
      expect(
        subtractLaurent(multiplyLaurent(factor(1, 0), plus), multiplyLaurent(factor(-1, 0), minus))
      ).toEqual(multiplyLaurent(factor(0, 1), h));
      for (const g of [3, -3]) expect(homflyPolynomial(4, [...word, g])).toEqual(h);
      expect(homflyPolynomial(3, [-2, ...word, 2])).toEqual(h);
    }
  });
  it('recovers the Alexander polynomial up to a monomial from reduced Burau', () => {
    const t = laurent(['t'], [[[1], 1n]]),
      one = laurent(['t'], [[[0], 1n]]);
    const sum = addLaurent(addLaurent(one, t), multiplyLaurent(t, t));
    const [[a, b], [c, d]] = reducedBurau(3, [1, -2, 1, -2]);
    const det = subtractLaurent(
      multiplyLaurent(subtractLaurent(one, a), subtractLaurent(one, d)),
      multiplyLaurent(b, c)
    );
    const alex = laurent(
      ['t'],
      alexanderPolynomial(3, [1, -2, 1, -2]).terms.map(([[e], v]) => [[e / 2], v] as const)
    );
    expect(multiplyLaurent(det, t)).toEqual(multiplyLaurent(sum, alex));
  });
});

describe('arc presentations and colourings', () => {
  const dihedral = [
    [0, 2, 1],
    [2, 1, 0],
    [1, 0, 2],
  ];
  it('retains isolated and always-over components in the meridian presentation', () => {
    for (const word of [[], [1, -1], [1, 1], [1, 1, 1], [1, -2, 1, -2]]) {
      const d = braidClosure(3, word);
      const g = wirtingerPresentation(d);
      expect(g.relators).toHaveLength(word.length);
      expect(abelianization(g).freeRank).toBe(analyzeDiagram(d).components.length);
      expect(foxColourings(d, 3)).toBe(quandleColourings(d, dihedral));
    }
    expect(wirtingerPresentation(braidClosure(3, []))).toEqual({ generators: 3, relators: [] });
  });
  it('matches determinants with the Alexander evaluation at T = i', () => {
    for (const word of [[], [1], [1, 1], [1, -1], [1, 2], [1, -2, 1, -2], [1, 2, 1, 2, 1, 2]]) {
      const d = braidClosure(3, word);
      const values = [0n, 0n, 0n, 0n];
      for (const [[e], c] of alexanderPolynomial(3, word).terms)
        values[((e % 4) + 4) % 4] += c.numerator;
      const x = values[0] - values[2],
        y = values[1] - values[3];
      expect(linkDeterminant(d) ** 2n).toBe(x * x + y * y);
    }
  });
  it('counts constant and nonconstant colourings and checks quandle axioms', () => {
    const trefoil = torusLink(2, 3);
    expect(linkDeterminant(trefoil)).toBe(3n);
    expect(linkDeterminant(braidClosure(3, [1, -2, 1, -2]))).toBe(5n);
    expect(linkDeterminant(torusLink(2, 2))).toBe(2n);
    expect(foxColourings(trefoil, 3)).toBe(9n);
    expect(foxColourings(trefoil, 5)).toBe(5n);
    expect(foxColourings(trefoil, 2)).toBe(2n);
    expect(foxColourings(braidClosure(3, [1, -2, 1, -2]), 5)).toBe(25n);
    expect(quandleColourings(trefoil, dihedral)).toBe(9n);
    expect(
      quandleColourings(trefoil, [
        [0, 0],
        [1, 1],
      ])
    ).toBe(2n);
    expect(quandleColourings(braidClosure(3, []), dihedral)).toBe(27n);
    expect(() => foxColourings(trefoil, 9)).toThrow('prime');
    expect(() =>
      quandleColourings(trefoil, [
        [0, 1],
        [0, 1],
      ])
    ).toThrow('bijective');
    expect(() => quandleColourings(trefoil, [[1]])).toThrow('idempotent');
    expect(() =>
      quandleColourings(trefoil, [
        [0, 2, 0],
        [2, 1, 1],
        [1, 0, 2],
      ])
    ).toThrow('distributivity');
  });
});
