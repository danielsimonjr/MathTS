import { describe, expect, it } from 'vitest';
import {
  formatLaurent,
  laurent,
  multiplyLaurent,
  subtractLaurent,
} from '@danielsimonjr/mathts-algebra';
import {
  analyzeDiagram,
  braidClosure,
  connectedSum,
  jonesPolynomial,
  kauffmanBracket,
  linkingNumber,
  mirrorDiagram,
  reduceBraidWord,
  torusLink,
  writhe,
  type PlanarDiagram,
} from '../src/index.js';
import { source, vectors } from './jones-vectors.js';

describe(source.repository + ' at ' + source.commit, () => {
  for (const { declaration, strands, word, signs, terms } of vectors) {
    it(declaration, () => {
      const diagram = braidClosure(strands, word);
      expect(analyzeDiagram(diagram).signs).toEqual(signs);
      const expected = laurent(
        ['T'],
        terms.map(([e, c]) => [[e], c] as const)
      );
      expect(jonesPolynomial(diagram)).toEqual(expected);
      expect(jonesPolynomial(diagram, 'state-sum')).toEqual(expected);
    });
  }
  it('also reverses one component of the same Hopf projection', () => {
    const positive = braidClosure(2, [1, 1]);
    const negative: PlanarDiagram = {
      crossings: [
        [-4, 3, 5, -6],
        [-3, 4, 6, -5],
      ],
    };
    expect(analyzeDiagram(negative).signs).toEqual([-1, -1]);
    expect(linkingNumber(positive)).toBe(1);
    expect(linkingNumber(negative)).toBe(-1);
    expect(kauffmanBracket(negative)).toEqual(kauffmanBracket(positive));
    expect(jonesPolynomial(negative)).toEqual(jonesPolynomial(torusLink(2, -2)));
  });
});

describe('oriented diagrams', () => {
  it('traces loops, bigons, separate projections and isolated circles', () => {
    const split: PlanarDiagram = {
      crossings: [
        [-1, -2, 2, 1],
        [-5, -6, 4, 3],
        [-3, -4, 6, 5],
      ],
      circles: 1,
    };
    expect(analyzeDiagram(split)).toEqual({
      faces: [3, 4, 2],
      components: [[1, 2], [5, 4], [6, 3], []],
      signs: [1, 1, 1],
      writhe: 3,
    });
    expect(linkingNumber(split, 1, 2)).toBe(1);
    expect(linkingNumber(split, 1, 3)).toBe(0);
    expect(() => linkingNumber(split, 0, 0)).toThrow();
    expect(() => linkingNumber(split, 0, 4)).toThrow();
  });
  it('rejects malformed codes and a genus-one rotation on a planar multigraph', () => {
    for (const diagram of [
      { crossings: [[-1, -1, 2, 1]] },
      { crossings: [[-1, -2, 1, 3]] },
      { crossings: [[-1, 2, -2, 1]] },
      { crossings: [[-1, 0, 1, 0]] },
      { crossings: [[-1.5, -2, 2, 1.5]] },
      { crossings: [], circles: -1 },
      { crossings: [], circles: 0.5 },
    ] as const)
      expect(() => analyzeDiagram(diagram)).toThrow();
    expect(() =>
      analyzeDiagram({
        crossings: [
          [-1, -2, 3, 4],
          [-3, -4, 2, 1],
        ],
      })
    ).toThrow('Nonplanar');
  });
  it('freely reduces braid words and preserves unused strands', () => {
    expect(reduceBraidWord(3, [1, 2, -2, -1, 2])).toEqual([2]);
    expect(reduceBraidWord(3, [1, 2, 1, -2, -1, -2])).toHaveLength(6);
    expect(analyzeDiagram(braidClosure(5, [1, 3])).components).toHaveLength(3);
    expect(braidClosure(5, [1, 3]).circles).toBe(1);
    for (const x of [0, 3, -3, 1.5, NaN]) expect(() => braidClosure(3, [x])).toThrow();
    expect(() => braidClosure(0, [])).toThrow();
    expect(() => torusLink(10, 1000)).toThrow();
    expect(() => torusLink(1, 0.5)).toThrow();
    expect(torusLink(1, 99)).toEqual(braidClosure(1, []));
    expect(analyzeDiagram(torusLink(4, -6)).components).toHaveLength(2);
  });
  it('combines knots multiplicatively and mirrors twice', () => {
    const a = torusLink(2, 3),
      b = mirrorDiagram(a);
    expect(mirrorDiagram(b)).toEqual(a);
    expect(jonesPolynomial(b)).toEqual(jonesPolynomial(torusLink(2, -3)));
    const c = connectedSum(a, b);
    expect(analyzeDiagram(c).components).toHaveLength(1);
    expect(writhe(c)).toBe(0);
    expect(jonesPolynomial(c)).toEqual(multiplyLaurent(jonesPolynomial(a), jonesPolynomial(b)));
    expect(connectedSum(a, torusLink(1, 0))).toEqual(a);
    expect(() => connectedSum(a, torusLink(2, 2))).toThrow();
  });
});

describe('exact smoothing invariants', () => {
  it('counts circles with normalized empty diagram and unknot', () => {
    for (const circles of [0, 1])
      expect(formatLaurent(kauffmanBracket({ crossings: [], circles }))).toBe('1');
    expect(formatLaurent(kauffmanBracket(braidClosure(2, [])))).toBe('-A^2 - A^-2');
    expect(formatLaurent(jonesPolynomial(braidClosure(3, [1])))).toBe('-T - T^-1');
    expect(formatLaurent(kauffmanBracket(braidClosure(2, [1])))).toBe('-A^3');
    expect(formatLaurent(kauffmanBracket(braidClosure(2, [-1])))).toBe('-A^-3');
  });
  it('checks the exact skein relation, moves II and III and both stabilizations on seeded words', () => {
    let seed = 3053;
    const draw = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0);
    const monomial = (e: number) => laurent(['T'], [[[e], 1n]]);
    for (let i = 0; i < 20; i++) {
      const word = Array.from({ length: i % 6 }, () => [1, -1, 2, -2][draw() >>> 30]);
      const close = (...tail: number[]) => braidClosure(3, [...word, ...tail]);
      const p = jonesPolynomial(close(1)),
        m = jonesPolynomial(close(-1)),
        z = jonesPolynomial(close());
      expect(
        subtractLaurent(multiplyLaurent(monomial(-2), p), multiplyLaurent(monomial(2), m))
      ).toEqual(multiplyLaurent(subtractLaurent(monomial(1), monomial(-1)), z));
      expect(kauffmanBracket(close(1, -1))).toEqual(kauffmanBracket(close()));
      expect(kauffmanBracket(close(1, 2, 1))).toEqual(kauffmanBracket(close(2, 1, 2)));
      expect(writhe(close(1, -1))).toBe(writhe(close()));
      expect(writhe(close(1, 2, 1))).toBe(writhe(close(2, 1, 2)));
      for (const g of [3, -3]) {
        const stable = braidClosure(4, [...word, g]);
        expect(jonesPolynomial(stable)).toEqual(z);
        expect(writhe(stable)).toBe(writhe(close()) + Math.sign(g));
        expect(kauffmanBracket(stable)).toEqual(
          multiplyLaurent(kauffmanBracket(close()), laurent(['A'], [[[3 * Math.sign(g)], -1n]]))
        );
      }
    }
  });
  it('matches the direct sum on all three-strand words through length four', () => {
    function verify(word: number[]): void {
      const d = braidClosure(3, word);
      expect(kauffmanBracket(d)).toEqual(kauffmanBracket(d, 'state-sum'));
      if (word.length < 4) for (const g of [-2, -1, 1, 2]) verify([...word, g]);
    }
    verify([]);
  });
  it('bounds expensive calculations', () => {
    expect(() => jonesPolynomial(torusLink(2, 17), 'state-sum')).toThrow('16 crossings');
    expect(() => jonesPolynomial(torusLink(2, 129))).toThrow('128 crossings');
    expect(() => kauffmanBracket(braidClosure(129, []))).toThrow();
    expect(() => kauffmanBracket(torusLink(2, 2), 'bad' as 'tangle')).toThrow();
    expect(jonesPolynomial(torusLink(2, 24)).terms.length).toBeGreaterThan(10);
  });
});
