import { describe, it, expect } from 'vitest';
import {
  abelianization,
  freeReduce,
  integerModuleMap,
  lowIndexSubgroups,
  presentedWordIdentity,
  toddCoxeter,
  type CosetAction,
  type GroupPresentation,
  type GroupWord,
} from '../src/index.js';

const s3 = {
  generators: 2,
  relators: [
    [1, 1],
    [2, 2, 2],
    [1, 2, 1, 2],
  ],
};
const cyclicInfinite = { generators: 1, relators: [] };

function apply(cosets: CosetAction, row: number, word: GroupWord): number {
  return word.reduce((i, x) => cosets.table[i][2 * (Math.abs(x) - 1) + (x < 0 ? 1 : 0)], row);
}

function verifyAction(group: GroupPresentation, cosets: CosetAction): void {
  expect(cosets.table.length).toBe(cosets.index);
  for (let i = 0; i < cosets.index; i++) {
    expect(apply(cosets, 0, cosets.representatives[i])).toBe(i);
    for (let g = 1; g <= group.generators; g++) expect(apply(cosets, i, [g, -g])).toBe(i);
    for (const word of group.relators) expect(apply(cosets, i, word)).toBe(i);
  }
}

describe('integer module maps', () => {
  it('gives primitive kernel vectors and the unsaturated image lattice', () => {
    const a = [
      [2, 4, 6],
      [0, 2, 4],
      [0, 0, 0],
    ];
    const result = integerModuleMap(a);
    expect(result.rank).toBe(2);
    const [v] = result.kernelBasis;
    for (const row of a) expect(row.reduce((sum, x, i) => sum + BigInt(x) * v[i], 0n)).toBe(0n);
    expect(v[0] ** 2n).toBe(1n);
    expect(result.imageBasis).toEqual([
      [2n, 0n, 0n],
      [0n, 2n, 0n],
    ]);
    expect(result.cokernel).toEqual({ freeRank: 1, torsion: [2n, 2n] });
    expect(
      integerModuleMap([
        [2, 0],
        [0, 3],
      ]).cokernel.torsion
    ).toEqual([6n]);
  });
  it('retains rectangular dimensions, including empty axes', () => {
    expect(integerModuleMap([[1n], [2n], [3n]]).cokernel.freeRank).toBe(2);
    expect(
      integerModuleMap([
        [0, 0, 0],
        [0, 0, 0],
      ]).kernelBasis
    ).toHaveLength(3);
    expect(integerModuleMap([], 2).kernelBasis).toEqual([
      [1n, 0n],
      [0n, 1n],
    ]);
    expect(integerModuleMap([[], []]).cokernel.freeRank).toBe(2);
    expect(() => integerModuleMap([[1], [2, 3]])).toThrow(/rectangular/);
    expect(() => integerModuleMap([[0.5]])).toThrow();
  });
});

describe('finite presentations', () => {
  it('cancels inverses, then computes exponent-sum invariants', () => {
    expect(freeReduce([1, -2, 3, -3, 2, -1, 4])).toEqual([4]);
    expect(abelianization(s3)).toEqual({ freeRank: 0, torsion: [2n] });
    expect(
      abelianization({
        generators: 3,
        relators: [
          [1, 2, -1, -2],
          [-2, -2],
          [-3, -3, -3],
        ],
      })
    ).toEqual({ freeRank: 1, torsion: [6n] });
    expect(abelianization({ generators: 0, relators: [] })).toEqual({ freeRank: 0, torsion: [] });
    expect(abelianization(cyclicInfinite)).toEqual({ freeRank: 1, torsion: [] });
  });
  it('agrees with GAP 4.14.0 on S3 and its point stabilizer', () => {
    const regular = toddCoxeter(s3);
    expect(regular.index).toBe(6);
    verifyAction(s3, regular);
    const cosets = toddCoxeter(s3, [[1]]);
    expect(cosets.index).toBe(3);
    expect(apply(cosets, 0, [1])).toBe(0);
    verifyAction(s3, cosets);
    expect(toddCoxeter({ generators: 0, relators: [] }).table).toEqual([[]]);
  });
  it('resolves coincidences and respects a nontrivial stabilizer', () => {
    const cyclic = { generators: 1, relators: [Array(6).fill(1), Array(10).fill(1)] };
    expect(toddCoxeter(cyclic).index).toBe(2);
    expect(toddCoxeter(cyclicInfinite, [[1, 1, 1]]).index).toBe(3);
    const a5 = { generators: 2, relators: [[1, 1], [2, 2, 2], Array(5).fill([1, 2]).flat()] };
    const full = toddCoxeter(a5);
    expect(full.index).toBe(60);
    verifyAction(a5, full);
  });
  it('returns unknown only on exhaustion, never a guessed order', () => {
    expect(() => toddCoxeter(s3, [], 2)).toThrow(/coset limit/);
    expect(() => toddCoxeter(cyclicInfinite, [], 8)).toThrow(/coset limit/);
    expect(presentedWordIdentity(cyclicInfinite, [1], 8)).toBe('unknown');
    expect(presentedWordIdentity(cyclicInfinite, [1, -1])).toBe(true);
    expect(presentedWordIdentity(s3, [1, 2, 1, 2])).toBe(true);
    expect(presentedWordIdentity(s3, [1, 2])).toBe(false);
    expect(() => presentedWordIdentity(s3, [1], 0)).toThrow(/limit/);
    expect(() => presentedWordIdentity(s3, [1], 1.5)).toThrow(/coset limit/);
  });
  it('enumerates all rooted subgroups, retaining conjugates', () => {
    const list = lowIndexSubgroups(s3, 6);
    expect(list.map((h) => h.index)).toEqual([1, 2, 3, 3, 3, 6]);
    for (const h of list) {
      verifyAction(s3, h);
      for (const word of h.subgroupGenerators) expect(apply(h, 0, word)).toBe(0);
      expect(toddCoxeter(s3, h.subgroupGenerators).table).toEqual(h.table);
    }
    const free = lowIndexSubgroups({ generators: 2, relators: [] }, 4);
    expect([1, 2, 3, 4].map((k) => free.filter((h) => h.index === k).length)).toEqual([
      1, 3, 13, 71,
    ]);
    expect(lowIndexSubgroups(cyclicInfinite, 8).map((h) => h.index)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });
  it('rejects malformed presentations, indices and bounds', () => {
    expect(() => freeReduce([0])).toThrow(/nonzero/);
    expect(() => toddCoxeter(s3, [[3, -3]])).toThrow(/Unknown/);
    expect(() => toddCoxeter({ generators: 17, relators: [] })).toThrow(/16/);
    expect(() => toddCoxeter(s3, [Array(4097).fill(1)])).toThrow(/4096/);
    expect(() => lowIndexSubgroups(s3, 9)).toThrow(/index/);
  });
});
