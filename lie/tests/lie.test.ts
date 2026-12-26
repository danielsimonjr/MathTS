import { describe, it, expect } from 'vitest';
import { evaluateLaurent, formatLaurent, quantumInteger } from '@danielsimonjr/mathts-algebra';
import {
  analyzeLieAlgebra,
  branchCharacter,
  cartanData,
  casimirEigenvalue,
  crystalOperator,
  matrixLieBracket,
  lieCharacter,
  quantumDimension,
  tensorDecomposition,
  weylDimension,
  weylElement,
  weylOrbit,
  type WeightTerm,
} from '../src/index.js';

const size = (terms: WeightTerm[]) => terms.reduce((s, t) => s + t.multiplicity, 0n);
const dimension = (type: string, terms: WeightTerm[]) =>
  terms.reduce((s, t) => s + weylDimension(type, t.weight) * t.multiplicity, 0n);
describe('Bourbaki root systems', () => {
  // Type, positive roots, order, adjoint labels, dimension, adjoint Casimir.
  for (const [type, n, order, highest, dim, eigen] of [
    ['A1', 1, 2n, [2], 3n, 4],
    ['A3', 6, 24n, [1, 0, 1], 15n, 8],
    ['B3', 9, 48n, [0, 1, 0], 21n, 10],
    ['C3', 9, 48n, [2, 0, 0], 21n, 8],
    ['D4', 12, 192n, [0, 1, 0, 0], 28n, 12],
    ['E6', 36, 51840n, [0, 1, 0, 0, 0, 0], 78n, 24],
    ['E7', 63, 2903040n, [1, 0, 0, 0, 0, 0, 0], 133n, 36],
    ['E8', 120, 696729600n, [0, 0, 0, 0, 0, 0, 0, 1], 248n, 60],
    ['F4', 24, 1152n, [1, 0, 0, 0], 52n, 18],
    ['G2', 6, 12n, [0, 1], 14n, 8],
  ] as const)
    it(type + ' adjoint', () => {
      const d = cartanData(type);
      expect(d.positiveRoots).toHaveLength(n);
      expect(d.positiveCoroots).toHaveLength(n);
      expect(d.weylOrder).toBe(order);
      expect(d.cartan.map((row) => row.reduce((s, x, i) => s + x * d.highestRoot[i], 0))).toEqual([
        ...highest,
      ]);
      expect(weylDimension(type, highest)).toBe(dim);
      expect(casimirEigenvalue(type, highest).toFraction()).toBe(String(eigen));
      const terms = lieCharacter(type, highest);
      expect(size(terms)).toBe(dim);
      expect(terms.find((t) => t.weight.every((x) => x === 0))?.multiplicity).toBe(BigInt(d.rank));
      const longest = weylElement(type, 'longest');
      expect(longest.length).toBe(n);
      expect(weylElement(type, longest.reducedWord).matrix).toEqual(longest.matrix);
    });
  it('tracks multiple edges, fundamental weights and exponents', () => {
    expect(cartanData('B3').edges.at(-1)).toEqual({ nodes: [2, 3], multiplicity: 2, shortNode: 3 });
    expect(cartanData('C3').edges.at(-1)?.shortNode).toBe(2);
    expect(cartanData('G2').cartan).toEqual([
      [2, -3],
      [-1, 2],
    ]);
    expect(cartanData('E8').exponents).toEqual([1, 7, 11, 13, 17, 19, 23, 29]);
    expect(cartanData('A2').fundamentalWeights[0].map((x) => x.toFraction())).toEqual([
      '2/3',
      '1/3',
    ]);
    expect(weylElement('A2', [1, 2, 1, 2]).length).toBe(2);
    expect(weylElement('G2', [1, 2, 1, 2, 1, 2]).matrix).toEqual(
      weylElement('G2', [2, 1, 2, 1, 2, 1]).matrix
    );
    expect(weylOrbit('A2', [1, 0])).toEqual([
      [1, 0],
      [-1, 1],
      [0, -1],
    ]);
    expect(weylOrbit('E8', [0, 0, 0, 0, 0, 0, 0, 1])).toHaveLength(240);
  });
  it('rejects invalid labels, words and unsupported ranks', () => {
    for (const type of ['A0', 'A17', 'B1', 'C1', 'D3', 'E5', 'F3', 'G4', 'H3', 'A2x'])
      expect(() => cartanData(type)).toThrow();
    for (const weight of [[1], [-1, 0], [0.5, 0], [Infinity, 0]])
      expect(() => weylDimension('A2', weight)).toThrow();
    expect(() => weylElement('A2', [0])).toThrow();
    expect(() => lieCharacter('A1', [5000])).toThrow();
    expect(() => quantumDimension('A1', [600])).toThrow();
  });
});

describe('characters and restriction', () => {
  it('keeps tensor multiplicities and dimensions', () => {
    const terms = tensorDecomposition('A2', [1, 1], [1, 1]);
    expect(terms).toHaveLength(5);
    expect(terms.find((t) => t.weight.join() === '1,1')?.multiplicity).toBe(2n);
    expect(dimension('A2', terms)).toBe(64n);
    for (const [type, a, b] of [
      ['G2', [1, 0], [0, 1]],
      ['B3', [0, 0, 1], [1, 0, 0]],
      ['C3', [0, 1, 0], [0, 1, 0]],
      ['D4', [0, 0, 1, 0], [0, 0, 0, 1]],
    ] as const) {
      const result = tensorDecomposition(type, a, b);
      expect(result.every((t) => t.multiplicity > 0n)).toBe(true);
      expect(dimension(type, result)).toBe(weylDimension(type, a) * weylDimension(type, b));
    }
  });
  it('restricts to a matching connected subdiagram in the requested numbering', () => {
    expect(branchCharacter('A2', [1, 0], 'A1', [1])).toEqual([
      { weight: [1], multiplicity: 1n },
      { weight: [0], multiplicity: 1n },
    ]);
    expect(dimension('B2', branchCharacter('B3', [0, 1, 0], 'B2', [2, 3]))).toBe(21n);
    expect(() => branchCharacter('B3', [0, 1, 0], 'B2', [3, 2])).toThrow();
    expect(() => branchCharacter('A3', [0, 1, 0], 'A2', [1, 1])).toThrow();
  });
  it('specializes exact quantum dimensions at one', () => {
    for (let m = 0; m < 8; m++) expect(quantumDimension('A1', [m])).toEqual(quantumInteger(m + 1));
    expect(formatLaurent(quantumDimension('A2', [1, 0]))).toBe('q^2 + 1 + q^-2');
    for (const type of ['A2', 'B2', 'C2', 'G2'])
      for (const weight of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const value = evaluateLaurent(quantumDimension(type, weight), [1n]);
        expect(value.toFraction()).toBe(String(weylDimension(type, weight)));
      }
  });
  it('constructs the eight vertices of the A2 adjoint crystal and checks inverse edges', () => {
    const vertices = [[[1, 1], [2]]];
    const seen = new Set(vertices.map((v) => JSON.stringify(v)));
    for (const vertex of vertices)
      for (const i of [1, 2]) {
        const next = crystalOperator(vertex, i, 'f');
        if (!next) continue;
        expect(crystalOperator(next, i, 'e')).toEqual(vertex);
        if (!seen.has(JSON.stringify(next))) {
          vertices.push(next);
          seen.add(JSON.stringify(next));
        }
      }
    expect(vertices).toHaveLength(8);
    expect(crystalOperator([[1], [2]], 1, 'f')).toBeNull();
    for (const invalid of [[[2, 1]], [[1], [1]], [[1], [2, 3]], [[0]]])
      expect(() => crystalOperator(invalid, 1, 'f')).toThrow();
  });
});

describe('matrix Lie algebras over the rationals', () => {
  const e = [
      [0n, 1n],
      [0n, 0n],
    ],
    f = [
      [0n, 0n],
      [1n, 0n],
    ],
    h = [
      [1n, 0n],
      [0n, -1n],
    ];
  it('recovers sl2 and its Killing form', () => {
    expect(matrixLieBracket(e, f)).toEqual(h);
    const a = analyzeLieAlgebra([e, f, h]);
    expect(a.structure[0][1][2].toFraction()).toBe('1');
    expect(a.killing.map((row) => row.map((x) => x.toFraction()))).toEqual([
      ['0', '4', '0'],
      ['4', '0', '0'],
      ['0', '0', '8'],
    ]);
    expect(a.semisimple).toBe(true);
    expect(a.solvable).toBe(false);
    expect(a.derivedDimensions).toEqual([3, 3]);
    expect(
      analyzeLieAlgebra([
        e,
        f,
        [
          [2n, 0n],
          [0n, -2n],
        ],
      ]).structure[0][1][2].toFraction()
    ).toBe('1/2');
  });
  it('distinguishes a Borel subalgebra and a reductive algebra with nonzero center', () => {
    const b = analyzeLieAlgebra([h, e]);
    expect(b.solvable).toBe(true);
    expect(b.semisimple).toBe(false);
    expect(b.derivedDimensions).toEqual([2, 1, 0]);
    const gl = analyzeLieAlgebra([
      e,
      f,
      h,
      [
        [1n, 0n],
        [0n, 1n],
      ],
    ]);
    expect(gl.solvable).toBe(false);
    expect(gl.semisimple).toBe(false);
    expect(gl.derivedDimensions).toEqual([4, 3, 3]);
  });
  it('checks closure and independence', () => {
    expect(() => analyzeLieAlgebra([e, f])).toThrow('closed');
    expect(() => analyzeLieAlgebra([e, e])).toThrow('Dependent');
    expect(() => matrixLieBracket(e, [[1n]])).toThrow();
  });
});
