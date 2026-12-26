import { describe, it, expect } from 'vitest';
import {
  formatLaurent,
  hecke,
  heckeBasis,
  jonesWenzl,
  laurent,
  multiplyHecke,
  multiplyLaurent,
  multiplyTemperleyLieb,
  ocneanuTrace,
  quantumInteger,
  temperleyLieb,
  temperleyLiebBasis,
} from '../src/index.js';

describe('Temperley–Lieb diagrams in the positive loop convention', () => {
  it('matches SageMath 10.6 diagram_algebras.py in ranks two and three', () => {
    expect(temperleyLiebBasis(0)).toEqual([[]]);
    expect(temperleyLiebBasis(2)).toEqual([
      [1, 0, 3, 2],
      [2, 3, 0, 1],
    ]);
    expect(
      temperleyLiebBasis(3)
        .map((row) => row.join(''))
        .sort()
    ).toEqual(['103254', '105432', '321054', '345012', '521430'].sort());
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => temperleyLiebBasis(n).length)).toEqual([
      1, 2, 5, 14, 42, 132, 429,
    ]);
    const square = temperleyLieb(2, [1, 1]);
    expect(square.terms[0].coefficient).toEqual(quantumInteger(2));
    expect(formatLaurent(temperleyLieb(2, [1, 1, 1, 1, 1]).terms[0].coefficient)).toBe(
      'q^4 + 4*q^2 + 6 + 4*q^-2 + q^-4'
    );
  });
  it('satisfies local diagram relations and evaluates closed interior loops', () => {
    expect(temperleyLieb(3, [1, 2, 1])).toEqual(temperleyLieb(3, [1]));
    expect(temperleyLieb(3, [2, 1, 2])).toEqual(temperleyLieb(3, [2]));
    expect(temperleyLieb(4, [1, 3])).toEqual(temperleyLieb(4, [3, 1]));
    const e = temperleyLieb(4, [1, 3]);
    expect(formatLaurent(multiplyTemperleyLieb(e, e).terms[0].coefficient)).toBe('q^2 + 2 + q^-2');
  });
  it('returns the normalized Jones–Wenzl projector and kills every adjacent cap', () => {
    expect(jonesWenzl(0)).toEqual(temperleyLieb(0));
    const f2 = jonesWenzl(2);
    expect(f2.denominator).toEqual(quantumInteger(2));
    expect(f2.terms.map((t) => formatLaurent(t.coefficient))).toEqual(['-1', 'q + q^-1']);
    for (let n = 2; n <= 4; n++) {
      const f = jonesWenzl(n);
      const squared = multiplyTemperleyLieb(f, f);
      expect(squared.terms.map((t) => t.basis)).toEqual(f.terms.map((t) => t.basis));
      f.terms.forEach((t, i) => {
        expect(squared.terms[i].coefficient).toEqual(multiplyLaurent(t.coefficient, f.denominator));
      });
      for (let g = 1; g < n; g++) {
        const generator = temperleyLieb(n, [g]);
        expect(multiplyTemperleyLieb(f, generator).terms).toEqual([]);
        expect(multiplyTemperleyLieb(generator, f).terms).toEqual([]);
      }
    }
  });
  it('rejects crossings, malformed pairings, zero denominators and oversized work', () => {
    const a = temperleyLieb(2);
    const invalid = (basis: number[]) =>
      multiplyTemperleyLieb(a, { ...a, terms: [{ basis, coefficient: a.denominator }] });
    expect(() => invalid([3, 2, 1, 0])).toThrow(/Crossing/);
    expect(() => invalid([0, 1, 2, 3])).toThrow(/pairing/);
    expect(() => invalid([1, 0])).toThrow(/size/);
    expect(() => multiplyTemperleyLieb(a, { ...a, denominator: quantumInteger(0) })).toThrow(
      /denominator/
    );
    expect(() => multiplyTemperleyLieb(a, { ...a, denominator: laurent(['x'], []) })).toThrow(
      /in q/
    );
    expect(() => multiplyTemperleyLieb(a, temperleyLieb(1))).toThrow(/differ/);
    const huge = { ...a, terms: Array(101).fill(a.terms[0]) };
    expect(() => multiplyTemperleyLieb(huge, huge)).toThrow(/10000/);
    expect(() => temperleyLieb(2, [-1])).toThrow(/generator/);
    expect(() => jonesWenzl(6)).toThrow(/5 strands/);
    expect(() => temperleyLiebBasis(8)).toThrow(/7 strands/);
  });
});

describe('Hecke products and Ocneanu trace', () => {
  it('uses the permutation basis and the two Hecke roots q and -1/q', () => {
    expect(heckeBasis(0)).toEqual([[]]);
    expect(heckeBasis(4)).toHaveLength(24);
    const square = hecke(2, [1, 1]);
    expect(square.terms.map((t) => [t.basis, formatLaurent(t.coefficient)])).toEqual([
      [[1, 2], '1'],
      [[2, 1], 'q - q^-1'],
    ]);
    expect(hecke(3, [1, 2, 1])).toEqual(hecke(3, [2, 1, 2]));
    expect(hecke(4, [1, 3])).toEqual(hecke(4, [3, 1]));
    expect(hecke(3, [2, -2])).toEqual(hecke(3));
    expect(hecke(3, [-1, 1])).toEqual(hecke(3));
  });
  it('agrees with concatenation and cyclicity for signed words', () => {
    const words = [
      [1, 2, 1],
      [-1, 3, 2],
      [2, 2],
      [1, -2, 1],
      [3, 2, 1, 3, 2, 1],
    ];
    for (const x of words)
      for (const y of words) {
        const a = hecke(4, x),
          b = hecke(4, y);
        const product = multiplyHecke(a, b);
        expect(product).toEqual(hecke(4, [...x, ...y]));
        expect(ocneanuTrace(product)).toEqual(ocneanuTrace(multiplyHecke(b, a)));
      }
  });
  it('satisfies the normalization and Markov stabilization identities symbolically', () => {
    expect(formatLaurent(ocneanuTrace(hecke(0)))).toBe('1');
    expect(formatLaurent(ocneanuTrace(hecke(3, [2, 1])))).toBe('z^2');
    expect(formatLaurent(ocneanuTrace(hecke(2, [1, 1])))).toBe('q*z + 1 - q^-1*z');
    const word = [1, 2, -1, 2, 1];
    const trace = ocneanuTrace(hecke(3, word));
    expect(ocneanuTrace(hecke(4, word))).toEqual(trace);
    const z = laurent(['q', 'z'], [[[0, 1], 1n]]);
    expect(ocneanuTrace(hecke(4, [...word, 3]))).toEqual(multiplyLaurent(trace, z));
    const inverseFactor = laurent(
      ['q', 'z'],
      [
        [[0, 1], 1n],
        [[1, 0], -1n],
        [[-1, 0], 1n],
      ]
    );
    expect(ocneanuTrace(hecke(4, [...word, -3]))).toEqual(multiplyLaurent(trace, inverseFactor));
  });
  it('rejects oversized words and malformed basis elements', () => {
    expect(() => hecke(2, Array(129).fill(1))).toThrow(/128/);
    expect(() => hecke(2, [-2])).toThrow(/index/);
    expect(() => heckeBasis(7)).toThrow(/6 strands/);
    expect(() => multiplyHecke(hecke(1), hecke(2))).toThrow(/differ/);
    expect(() =>
      ocneanuTrace({ strands: 2, terms: [{ basis: [1, 1], coefficient: quantumInteger(1) }] })
    ).toThrow(/permutation/);
  });
});
