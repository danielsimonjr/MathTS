/**
 * Parity tests for issue #1663 — Finite permutation groups (Schreier-Sims BSGS)
 * verified against SymPy 1.14.0, plus all 14 sporadic finite simple groups.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  cycles,
  cyclicGroup,
  dihedralGroup,
  alternatingGroup,
  abelianGroup,
  groupGenerators,
  groupOrder,
  groupElements,
  groupElementQ,
  groupElementPosition,
  groupElementFromWord,
  groupElementToWord,
  groupOrbits,
  groupActionBase,
  groupStabilizer,
  groupSetwiseStabilizer,
  groupStabilizerChain,
  groupCentralizer,
  groupMultiplicationTable,
  babyMonsterGroupB,
  conwayGroupCo1,
  conwayGroupCo2,
  conwayGroupCo3,
  fischerGroupFi22,
  fischerGroupFi23,
  fischerGroupFi24Prime,
  haradaNortonGroupHN,
  heldGroupHe,
  higmanSimsGroupHS,
  jankoGroupJ1,
  jankoGroupJ2,
  jankoGroupJ3,
  jankoGroupJ4,
  type PermutationGroup,
  type SporadicGroupObject,
} from '../../src/index.js';

interface GroupOracleCase {
  degree: number;
  generators: number[][][];
  order: string;
  orbits: number[][];
  stabilizer0Order: string;
  centralizerGen0Order?: string;
}

interface SporadicOracleEntry {
  order: string;
  factorization: [string, number][];
}

const oracle: {
  groups: Record<string, GroupOracleCase>;
  sporadic: Record<string, SporadicOracleEntry>;
} = JSON.parse(
  readFileSync(new URL('./combinatorics-1663-sympy-ref.json', import.meta.url), 'utf8')
);

describe('issue #1663 — Schreier-Sims permutation groups vs SymPy 1.14.0', () => {
  it('computes exact order, orbits, point stabilizer, and centralizer for every SymPy oracle group', () => {
    for (const [label, tc] of Object.entries(oracle.groups)) {
      const grp: PermutationGroup = {
        type: 'PermutationGroup',
        degree: tc.degree,
        generators: tc.generators.map((g) => cycles(g)),
        name: label,
      };
      expect(groupOrder(grp)).toBe(BigInt(tc.order));
      expect(groupOrbits(grp)).toEqual(tc.orbits);

      const stab0 = groupStabilizer(grp, 0);
      expect(groupOrder(stab0)).toBe(BigInt(tc.stabilizer0Order));
      // Orbit-Stabilizer Theorem: |G| == |Orbit(0)| * |Stab_G(0)|
      const orb0 = tc.orbits.find((o) => o.includes(0)) ?? [0];
      expect(groupOrder(grp)).toBe(BigInt(orb0.length) * groupOrder(stab0));

      if (tc.centralizerGen0Order !== undefined && grp.generators.length > 0) {
        const cent = groupCentralizer(grp, grp.generators[0]!);
        expect(groupOrder(cent)).toBe(BigInt(tc.centralizerGen0Order));
      }
    }
  });

  it('named group constructors produce exact orders and valid BSGS', () => {
    expect(groupOrder(cyclicGroup(1))).toBe(1n);
    expect(groupOrder(cyclicGroup(12))).toBe(12n);
    expect(groupOrder(dihedralGroup(1))).toBe(2n);
    expect(groupOrder(dihedralGroup(2))).toBe(4n);
    expect(groupOrder(dihedralGroup(6))).toBe(12n);
    expect(groupOrder(alternatingGroup(1))).toBe(1n);
    expect(groupOrder(alternatingGroup(2))).toBe(1n);
    expect(groupOrder(alternatingGroup(5))).toBe(60n);
    // Exact bigint order > 2^53: |A_20| = 20! / 2 = 1216451004088320000
    expect(groupOrder(alternatingGroup(20))).toBe(1216451004088320000n);
    expect(groupOrder(abelianGroup([2, 3, 4]))).toBe(24n);
    expect(groupGenerators(dihedralGroup(4)).length).toBe(2);

    // Verify BSGS agrees with knownOrder when knownOrder is stripped
    for (const g of [
      dihedralGroup(1),
      dihedralGroup(2),
      dihedralGroup(5),
      alternatingGroup(5),
      abelianGroup([2, 3, 2]),
    ]) {
      const bare: PermutationGroup = {
        type: 'PermutationGroup',
        degree: g.degree,
        generators: g.generators,
      };
      expect(groupOrder(bare)).toBe(g.knownOrder);
    }

    expect(() => cyclicGroup(0)).toThrow(RangeError);
    expect(() => dihedralGroup(-2)).toThrow(RangeError);
    expect(() => alternatingGroup(1.5)).toThrow(RangeError);
    expect(() => abelianGroup([])).toThrow(RangeError);
  });

  it('groupElements, groupElementQ, groupElementPosition, and groupMultiplicationTable are consistent', () => {
    const a4 = alternatingGroup(4);
    const elems = groupElements(a4);
    expect(elems.length).toBe(12);
    expect(elems[0]).toEqual(cycles([])); // identity at index 0

    for (let i = 0; i < elems.length; i++) {
      const el = elems[i]!;
      expect(groupElementQ(a4, el)).toBe(true);
      expect(groupElementPosition(a4, el)).toBe(BigInt(i));
    }
    // Odd transposition (0, 1) is NOT in A4
    expect(groupElementQ(a4, cycles([[0, 1]]))).toBe(false);
    expect(() => groupElementPosition(a4, cycles([[0, 1]]))).toThrow(RangeError);

    // Cayley table of D3 (order 6): identity row/col is 0..5, every row/col is a Latin square
    const d3 = dihedralGroup(3);
    const table = groupMultiplicationTable(d3);
    expect(table.length).toBe(6);
    expect(table[0]).toEqual([0, 1, 2, 3, 4, 5]);
    for (let i = 0; i < 6; i++) {
      expect([...(table[i] as number[])].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(table[i]![0]).toBe(i);
    }
    // Associativity check on Cayley table
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        for (let k = 0; k < 6; k++) {
          expect(table[table[i]![j]!]![k]).toBe(table[i]![table[j]![k]!]);
        }
      }
    }
  });

  it('groupElementFromWord and groupElementToWord round-trip for every element of A4 and D5', () => {
    for (const grp of [alternatingGroup(4), dihedralGroup(5)]) {
      const elems = groupElements(grp);
      for (const el of elems) {
        const w = groupElementToWord(grp, el);
        expect(groupElementFromWord(grp, w)).toEqual(el);
      }
    }
    expect(groupElementFromWord(dihedralGroup(4), [])).toEqual(cycles([]));
    expect(() => groupElementFromWord(dihedralGroup(4), [0])).toThrow(RangeError);
    expect(() => groupElementFromWord(dihedralGroup(4), [5])).toThrow(RangeError);
    expect(() => groupElementToWord(alternatingGroup(4), cycles([[0, 1]]))).toThrow(RangeError);
  });

  it('groupActionBase, groupStabilizer, groupSetwiseStabilizer, groupStabilizerChain, and groupCentralizer', () => {
    const a5 = alternatingGroup(5);
    const base = groupActionBase(a5);
    expect(base.length).toBeGreaterThanOrEqual(3);
    // Pointwise stabilizer of the base is trivial
    expect(groupOrder(groupStabilizer(a5, base))).toBe(1n);

    // Stabilizer chain product of orbit sizes equals |A5| = 60
    const chain = groupStabilizerChain(a5);
    expect(chain[0]?.order).toBe(60n);
    const prod = chain.reduce((acc, lvl) => acc * BigInt(lvl.orbit.length), 1n);
    expect(prod).toBe(60n);

    // Setwise stabilizer of {0, 1} in S5 (order 2! * 3! = 12) and in A5 (order 6)
    const s5: PermutationGroup = {
      type: 'PermutationGroup',
      degree: 5,
      generators: [cycles([[0, 1]]), cycles([[0, 1, 2, 3, 4]])],
    };
    const setStabS5 = groupSetwiseStabilizer(s5, [0, 1]);
    expect(groupOrder(setStabS5)).toBe(12n);
    const setStabA5 = groupSetwiseStabilizer(a5, [0, 1]);
    expect(groupOrder(setStabA5)).toBe(6n);

    // Centralizer of a subgroup: center of D4 is Z(D4) of order 2
    const d4 = dihedralGroup(4);
    const centerD4 = groupCentralizer(d4, d4);
    expect(groupOrder(centerD4)).toBe(2n);
    expect(
      groupElementQ(
        centerD4,
        cycles([
          [0, 2],
          [1, 3],
        ])
      )
    ).toBe(true);
  });
});

describe('issue #1663 — all 14 sporadic finite simple groups', () => {
  it('returns exact bigint orders, verified prime factorizations, and integrates with groupOrder', () => {
    const constructors: Array<[string, () => SporadicGroupObject]> = [
      ['babyMonsterGroupB', babyMonsterGroupB],
      ['conwayGroupCo1', conwayGroupCo1],
      ['conwayGroupCo2', conwayGroupCo2],
      ['conwayGroupCo3', conwayGroupCo3],
      ['fischerGroupFi22', fischerGroupFi22],
      ['fischerGroupFi23', fischerGroupFi23],
      ['fischerGroupFi24Prime', fischerGroupFi24Prime],
      ['haradaNortonGroupHN', haradaNortonGroupHN],
      ['heldGroupHe', heldGroupHe],
      ['higmanSimsGroupHS', higmanSimsGroupHS],
      ['jankoGroupJ1', jankoGroupJ1],
      ['jankoGroupJ2', jankoGroupJ2],
      ['jankoGroupJ3', jankoGroupJ3],
      ['jankoGroupJ4', jankoGroupJ4],
    ];

    for (const [fnName, ctor] of constructors) {
      const grp = ctor();
      const expected = oracle.sporadic[fnName]!;
      expect(grp.type).toBe('PermutationGroup');
      expect(grp.family).toBe('Sporadic');
      expect(grp.isSimple).toBe(true);
      expect(grp.isAbelian).toBe(false);
      expect(grp.order).toBe(BigInt(expected.order));
      expect(groupOrder(grp)).toBe(BigInt(expected.order));
      expect(grp.orderFactorization.map(([p, e]) => [p.toString(), e])).toEqual(
        expected.factorization
      );
      // Verify product of prime factorization equals exact order
      const prod = grp.orderFactorization.reduce((acc, [p, e]) => acc * p ** BigInt(e), 1n);
      expect(prod).toBe(grp.order);
      expect(grp.minimalBrauerDegree).toBeGreaterThan(1);
    }

    // Symbolic sporadic groups fail cleanly when asked for explicit element enumeration
    expect(() => groupElements(babyMonsterGroupB())).toThrow(RangeError);
  });
});
