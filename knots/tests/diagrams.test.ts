import { describe, expect, it } from 'vitest';
import { addLaurent, laurent, multiplyLaurent } from '@danielsimonjr/mathts-algebra';
import {
  reidemeisterMove,
  analyzeDiagram,
  braidClosure,
  connectedSum,
  diagramFromDowker,
  diagramFromGauss,
  dowkerCode,
  gaussCode,
  goeritzMatrix,
  homflyPolynomial,
  jonesPolynomial,
  linkDeterminant,
  linkSignature,
  mirrorDiagram,
  pretzelLink,
  seifertCircles,
  seifertGenusBound,
  torusLink,
  twoBridgeLink,
  type PlanarDiagram,
} from '../src/index.js';

describe('oriented code conversions', () => {
  it('specifies crossing and visit signs independently', () => {
    const d = torusLink(2, 3);
    expect(gaussCode(d)).toEqual({ components: [[1, -2, 3, -1, 2, -3]], signs: [1, 1, 1] });
    expect(dowkerCode(d)).toEqual({ even: [-4, -6, -2], signs: [1, 1, 1] });
    expect(diagramFromDowker({ even: [], signs: [] })).toEqual({ crossings: [], circles: 1 });
    expect(gaussCode(diagramFromGauss({ components: [[], [1, -1]], signs: [-1] }))).toEqual({
      components: [[1, -1], []],
      signs: [-1],
    });
  });
  it('preserves the projection up to relabeling, choices of start and crossing order', () => {
    for (const d of [
      torusLink(2, -3),
      twoBridgeLink([2, 2]),
      pretzelLink([3, 3, -3]),
      braidClosure(4, [1, -2, 2]),
      torusLink(2, 2),
      torusLink(3, 0),
    ]) {
      const converted = diagramFromGauss(gaussCode(d));
      expect(analyzeDiagram(converted).signs).toEqual(analyzeDiagram(d).signs);
      expect(jonesPolynomial(converted)).toEqual(jonesPolynomial(d));
      if (analyzeDiagram(d).components.length === 1) {
        const knot = diagramFromDowker(dowkerCode(d));
        expect(jonesPolynomial(knot)).toEqual(jonesPolynomial(d));
        expect(linkSignature(knot)).toBe(linkSignature(d));
      }
    }
  });
  it('rejects duplicate or missing visits, nonplanar codes and link input to Dowker', () => {
    expect(() => diagramFromGauss({ components: [[1, 1]], signs: [1] })).toThrow();
    expect(() => diagramFromGauss({ components: [[1]], signs: [1] })).toThrow();
    expect(() => diagramFromGauss({ components: [[1, 2, -1, -2]], signs: [1, 1] })).toThrow(
      'Nonplanar'
    );
    expect(() => diagramFromDowker({ even: [2, -2], signs: [1, -1] })).toThrow();
    expect(() => diagramFromDowker({ even: [1], signs: [1] })).toThrow();
    expect(() => dowkerCode(torusLink(2, 2))).toThrow();
  });
});

describe('twist families', () => {
  it('matches the continued fraction numerator and parity for signed rational links', () => {
    for (const twists of [
      [0],
      [1],
      [3],
      [2, 2],
      [3, 2],
      [4, 2],
      [3, 1, 2],
      [2, 1, 1, 2],
      [3, -2, 1, -3],
      [0, 0, 0],
      [2, 0, 3],
      [3, 0],
    ]) {
      let p = 1,
        q = 0;
      for (const a of twists.slice().reverse()) [p, q] = [a * p + q, p];
      const d = twoBridgeLink(twists);
      expect(linkDeterminant(d)).toBe(BigInt(Math.abs(p)));
      expect(analyzeDiagram(d).components).toHaveLength(p % 2 === 0 ? 2 : 1);
    }
  });
  it('matches the explicit pretzel determinant with zeros and negative boxes', () => {
    for (const twists of [
      [1],
      [2, 3],
      [3, 3, 3],
      [-2, 3, 7],
      [0, 2, 3],
      [0, 0, 0],
      [2, -2, 2, -2],
      [2, 3, 4, 5],
    ]) {
      const expected = twists.reduce(
        (sum, _, i) => sum + twists.reduce((p, x, j) => (j === i ? p : p * x), 1),
        0
      );
      expect(linkDeterminant(pretzelLink(twists))).toBe(BigInt(Math.abs(expected)));
    }
    expect(() => twoBridgeLink([])).toThrow();
    expect(() => pretzelLink([1, 4096])).toThrow();
    expect(() => pretzelLink([1.5])).toThrow();
  });
});

describe('Seifert smoothing and symmetric forms', () => {
  it('counts Seifert cycles and bounds the genus of a knot', () => {
    expect(seifertCircles(torusLink(2, 3))).toHaveLength(2);
    expect(seifertCircles(braidClosure(3, [1]))).toHaveLength(3);
    expect(seifertGenusBound(braidClosure(1, []))).toBe(0);
    expect(seifertGenusBound(twoBridgeLink([2, 2]))).toBe(1);
    for (const [p, q] of [
      [2, 5],
      [3, 4],
      [4, -5],
    ])
      expect(seifertGenusBound(torusLink(p, q))).toBe(((p - 1) * (Math.abs(q) - 1)) / 2);
    expect(() => seifertGenusBound(torusLink(2, 2))).toThrow();
  });
  it('computes the Gordon–Litherland correction with the right-hand trefoil negative', () => {
    const trefoil = torusLink(2, 3);
    expect(goeritzMatrix(trefoil)).toEqual({ matrix: [[3n]], correction: 3 });
    expect(linkSignature(trefoil)).toBe(-2);
    expect(linkSignature(connectedSum(trefoil, trefoil))).toBe(-4);
    expect(linkSignature(twoBridgeLink([2, 2]))).toBe(0);
    expect(linkSignature(torusLink(3, 4))).toBe(-6);
    for (let n = 1; n <= 10; n++) expect(linkSignature(torusLink(2, n))).toBe(1 - n);
    const split: PlanarDiagram = {
      crossings: [...trefoil.crossings, [-10, -11, 11, 10]],
      circles: 2,
    };
    expect(linkSignature(split)).toBe(-2);
    expect(linkSignature(braidClosure(2, [1, -1]))).toBe(0);
    expect(() => goeritzMatrix(torusLink(2, 129))).toThrow();
  });
  it('checks mirrors and both stabilizations on seeded braid words', () => {
    let seed = 3053;
    for (let i = 0; i < 40; i++) {
      const word = Array.from(
        { length: 8 },
        () => [1, -1, 2, -2, 3, -3][(seed = (1664525 * seed + 1013904223) >>> 0) % 6]
      );
      const d = braidClosure(4, word);
      const s = linkSignature(d);
      expect(linkSignature(mirrorDiagram(d)) + s).toBe(0);
      for (const last of [-4, 4]) expect(linkSignature(braidClosure(5, [...word, last]))).toBe(s);
    }
  });
});

it('matches independent Jones and HOMFLY-PT calculations after clearing negative powers of z', () => {
  const z = laurent(
    ['T'],
    [
      [[1], 1n],
      [[-1], -1n],
    ]
  );
  function power(n: number) {
    let result = laurent(['T'], [[[0], 1n]]);
    for (let j = 0; j < n; j++) result = multiplyLaurent(result, z);
    return result;
  }
  for (const word of [
    [],
    [1],
    [1, -1],
    [1, 1, 1, 2],
    [-1, -1, -1, 2],
    [1, -2, 1, -2],
    [1, 2, 1, 2, 1, 2],
  ]) {
    const h = homflyPolynomial(3, word);
    const shift = Math.max(0, ...h.terms.map(([[, b]]) => -b));
    let result = laurent(['T'], []);
    for (const [[a, b], c] of h.terms) {
      const term = laurent(['T'], [[[-2 * a], c]]);
      result = addLaurent(result, multiplyLaurent(term, power(b + shift)));
    }
    expect(result).toEqual(multiplyLaurent(jonesPolynomial(braidClosure(3, word)), power(shift)));
  }
});

describe('local face moves', () => {
  it('contracts exactly admissible monogons and bigons including isolated circles', () => {
    expect(reidemeisterMove(braidClosure(2, [1]), [1])).toEqual({ crossings: [], circles: 1 });
    expect(reidemeisterMove(braidClosure(2, [-1, 1]), [1, 2])).toEqual({
      crossings: [],
      circles: 2,
    });
    expect(() => reidemeisterMove(torusLink(2, 2), [1, 2])).toThrow('admissible');
    expect(() => reidemeisterMove(torusLink(2, 3), [1])).toThrow('admissible');
    expect(() => reidemeisterMove(torusLink(2, 3), [1, 1])).toThrow('distinct');
    expect(() => reidemeisterMove(braidClosure(3, [1, -2, 1, -2]), [1, 2, 3])).toThrow(
      'admissible'
    );
  });
  it('slides a strand across an actual triangular face and preserves link invariants', () => {
    for (const tail of [
      [1, -2, 2],
      [1, 1, 2, 1],
      [2, -1, 2, -1],
    ]) {
      const before = braidClosure(3, [1, 2, 1, ...tail]);
      const after = reidemeisterMove(before, [1, 2, 3]);
      expect(gaussCode(after)).not.toEqual(gaussCode(before));
      expect(jonesPolynomial(before)).toEqual(jonesPolynomial(after));
      expect(linkSignature(after)).toBe(linkSignature(before));
      expect(linkDeterminant(after)).toBe(linkDeterminant(before));
    }
  });
});
