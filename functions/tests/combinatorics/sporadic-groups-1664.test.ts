/**
 * Issue #1664 rows 1, 3-8, 10, 13, 29, 37, 40 and 41: the 12 remaining sporadic groups and the
 * Tits group. `sporadic-groups-1664-ref.json` comes from GAP (`sporadic-groups-1664-ref.g`).
 *
 * The groups below M24 and McL also get their order from the Schreier-Sims code here, which
 * does not see the stored order. For Suz and Ru that takes seconds, so the test pins the images
 * and orders of words in the generators, and the reference file states the order that GAP
 * computed for the same generators.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  babyMonsterGroupB,
  conwayGroupCo1,
  conwayGroupCo2,
  conwayGroupCo3,
  fischerGroupFi22,
  fischerGroupFi23,
  fischerGroupFi24Prime,
  groupElementFromWord,
  groupElements,
  groupGenerators,
  groupOrbits,
  groupOrder,
  groupStabilizer,
  haradaNortonGroupHN,
  heldGroupHe,
  higmanSimsGroupHS,
  jankoGroupJ1,
  jankoGroupJ2,
  jankoGroupJ3,
  jankoGroupJ4,
  lyonsGroupLy,
  mathieuGroupM11,
  mathieuGroupM12,
  mathieuGroupM22,
  mathieuGroupM23,
  mathieuGroupM24,
  mcLaughlinGroupMcL,
  monsterGroupM,
  oNanGroupON,
  permutationLength,
  permutationList,
  permutationOrder,
  rudvalisGroupRu,
  suzukiGroupSuz,
  thompsonGroupTh,
  titsGroupT,
  type SporadicGroupObject,
} from '../../src/index.js';

interface GroupReference {
  order: string;
  factorization: [number, number][];
  degrees: [number, number][];
  classes: [string, string, number];
  feasible: boolean;
  degree?: number;
  generatedOrder?: string;
  words?: { word: number[]; order: number; image0: number; image1: number; fixed: number }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./sporadic-groups-1664-ref.json', import.meta.url), 'utf8')
) as { groups: Record<string, GroupReference>; part1: Record<string, GroupReference> };

const part2: Record<string, () => SporadicGroupObject> = {
  mathieuGroupM11,
  mathieuGroupM12,
  mathieuGroupM22,
  mathieuGroupM23,
  mathieuGroupM24,
  mcLaughlinGroupMcL,
  titsGroupT,
  suzukiGroupSuz,
  rudvalisGroupRu,
  lyonsGroupLy,
  monsterGroupM,
  oNanGroupON,
  thompsonGroupTh,
};
const part1: Record<string, () => SporadicGroupObject> = {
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
};

/**
 * Groups whose minimal degree is in a characteristic without a Brauer table in CTblLib
 * (Jansen 2005, Table 1): Ly in characteristic 5, M in 2 and 3, B, Co1 and J4 in 2, Fi24' in 3.
 */
const LITERATURE_DEGREES: Record<string, number> = {
  lyonsGroupLy: 111,
  monsterGroupM: 196882,
  babyMonsterGroupB: 4370,
  conwayGroupCo1: 274,
  jankoGroupJ4: 112,
  fischerGroupFi24Prime: 781,
};

describe('sporadic group constants vs GAP character tables', () => {
  it('has the order, factorization, standard classes and minimal degree of each group', () => {
    const all = { ...part2, ...part1 };
    const expected = { ...ref.groups, ...ref.part1 };
    expect(Object.keys(all).sort()).toEqual(Object.keys(expected).sort());
    for (const [name, make] of Object.entries(all)) {
      const g = make();
      const e = expected[name] as GroupReference;
      expect(g.order, name).toBe(BigInt(e.order));
      expect(groupOrder(g), name).toBe(BigInt(e.order));
      expect(g.orderFactorization, name).toEqual(e.factorization.map(([p, k]) => [BigInt(p), k]));
      expect(e.feasible, name).toBe(true);
      const digits = (s: string): string => s.replace(/[A-Z]$/, '');
      const [ca, cb, oab] = g.standardGeneratorClasses;
      // ATLAS writes a class without a letter when the group has one class of that order.
      expect(e.classes[0] === ca || digits(e.classes[0]) === ca, name).toBe(true);
      expect(e.classes[1] === cb || digits(e.classes[1]) === cb, name).toBe(true);
      expect(oab, name).toBe(e.classes[2]);
      const tabulated = Math.min(...e.degrees.map(([, d]) => d));
      expect(g.minimalBrauerDegree, name).toBe(LITERATURE_DEGREES[name] ?? tabulated);
      expect(g.minimalBrauerDegree, name).toBeLessThanOrEqual(tabulated);
      expect(g.family, name).toBe(name === 'titsGroupT' ? 'Tits' : 'Sporadic');
    }
  });
});

describe('explicit standard generators', () => {
  const explicit = Object.entries(ref.groups).filter(([, e]) => e.words !== undefined);

  it('agrees with GAP on words in the generators', () => {
    expect(explicit).toHaveLength(9);
    for (const [name, e] of explicit) {
      const g = (part2[name] as () => SporadicGroupObject)();
      expect(g.degree, name).toBe(e.degree);
      expect(e.generatedOrder, name).toBe(e.order);
      const [a, b] = groupGenerators(g);
      expect(permutationOrder(a ?? []), name).toBe(BigInt(Number.parseInt(e.classes[0], 10)));
      expect(permutationOrder(b ?? []), name).toBe(BigInt(Number.parseInt(e.classes[1], 10)));
      for (const w of e.words ?? []) {
        const x = groupElementFromWord(g, w.word);
        const list = permutationList(x, g.degree);
        expect([list[0], list[1]], name).toEqual([w.image0, w.image1]);
        expect(permutationOrder(x), name).toBe(BigInt(w.order));
        expect(permutationLength(x), name).toBe(g.degree - w.fixed);
      }
      expect(groupOrbits(g), name).toHaveLength(1);
    }
  });

  it('generates the whole group (Schreier-Sims, without the stored order)', () => {
    for (const make of [
      mathieuGroupM11,
      mathieuGroupM12,
      mathieuGroupM22,
      mathieuGroupM23,
      mathieuGroupM24,
      mcLaughlinGroupMcL,
    ]) {
      const g = make();
      expect(groupOrder(g.generators), g.name).toBe(g.order);
    }
  });

  it('has the point stabilizers M23, M22, M11 and U4(3)', () => {
    expect(groupOrder(groupStabilizer(mathieuGroupM24(), 0))).toBe(mathieuGroupM23().order);
    expect(groupOrder(groupStabilizer(mathieuGroupM23(), 5))).toBe(mathieuGroupM22().order);
    expect(groupOrder(groupStabilizer(mathieuGroupM12(), 0))).toBe(mathieuGroupM11().order);
    // M11 is sharply 4-transitive, and M12 is sharply 5-transitive.
    expect(groupOrder(groupStabilizer(mathieuGroupM11(), [0, 1, 2]))).toBe(8n);
    expect(groupOrder(groupStabilizer(mathieuGroupM11(), [0, 1, 2, 3]))).toBe(1n);
    expect(groupOrder(groupStabilizer(mathieuGroupM12(), [0, 1, 2, 3, 4]))).toBe(1n);
    expect(groupOrder(groupStabilizer(mcLaughlinGroupMcL(), 0))).toBe(3265920n);
  });

  it('refuses element listings that the group cannot give', () => {
    for (const make of [lyonsGroupLy, monsterGroupM, oNanGroupON, thompsonGroupTh]) {
      expect(make().generators).toEqual([]);
      expect(() => groupElements(make())).toThrow(RangeError);
    }
    expect(() => groupElements(suzukiGroupSuz())).toThrow(RangeError);
    expect(groupElements(mathieuGroupM11())).toHaveLength(7920);
  });
});
