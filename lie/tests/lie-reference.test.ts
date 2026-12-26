import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  branchCharacter,
  cartanData,
  lieCharacter,
  tensorDecomposition,
  weylDimension,
  weylElement,
  weylOrbit,
  type WeightTerm,
} from '../src/index.js';

type Decomposition = [number[], number][];
interface Reference {
  type: string;
  highest: number[];
  dimension: number;
  order: number;
  exponents: number[];
  cartan: number[][];
  highestRoot: number[];
  positiveRoots: number[][];
  longest: number[];
  dominant: Decomposition;
  square: Decomposition;
  orbit?: number[][];
  branch?: { target: string; nodes: number[]; terms: Decomposition };
}
const cases = readFileSync(new URL('./fixtures/lie.jsonl', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as Reference);

function compareWeights(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}
function compare(terms: WeightTerm[], expected: Decomposition): void {
  const sorted = terms.slice().sort((a, b) => compareWeights(a.weight, b.weight));
  expect(sorted).toEqual(expected.map(([weight, m]) => ({ weight, multiplicity: BigInt(m) })));
}

describe('LiE 2.2.2+dfsg-6 independent calculations', () => {
  it('covers all seven finite families', () => {
    expect(cases.map((c) => c.type)).toEqual([
      'A1',
      'A2',
      'A3',
      'B3',
      'C3',
      'D4',
      'E6',
      'E7',
      'E8',
      'F4',
      'G2',
    ]);
  });
  for (const c of cases) {
    it(c.type + ' root and Weyl data', () => {
      const data = cartanData(c.type);
      // LiE uses rows for the simple roots in Dynkin labels, MathTS uses columns.
      expect(data.cartan).toEqual(c.cartan.map((_, j) => c.cartan.map((row) => row[j])));
      expect(data.highestRoot).toEqual(c.highestRoot);
      expect(data.positiveRoots.slice().sort(compareWeights)).toEqual(c.positiveRoots);
      expect(data.exponents).toEqual(c.exponents);
      expect(data.weylOrder).toBe(BigInt(c.order));
      const longest = weylElement(c.type, 'longest');
      expect(longest.length).toBe(c.longest.length);
      expect(longest.matrix).toEqual(weylElement(c.type, c.longest).matrix);
      if (c.orbit) expect(weylOrbit(c.type, c.highest).sort(compareWeights)).toEqual(c.orbit);
    });
    it(c.type + ' dimension, dominant weights, tensor square and restriction', () => {
      const { type, highest } = c;
      expect(weylDimension(type, highest)).toBe(BigInt(c.dimension));
      const weights = lieCharacter(type, highest);
      expect(weights.reduce((s, t) => s + t.multiplicity, 0n)).toBe(BigInt(c.dimension));
      compare(
        weights.filter((t) => t.weight.every((x) => x >= 0)),
        c.dominant
      );
      compare(tensorDecomposition(type, highest, highest), c.square);
      if (c.branch)
        compare(branchCharacter(type, highest, c.branch.target, c.branch.nodes), c.branch.terms);
    });
  }
});
