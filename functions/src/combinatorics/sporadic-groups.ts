/**
 * Sporadic finite simple group descriptors (ATLAS of Finite Groups / Wolfram Language
 * parity for #1663).
 *
 * Each constructor returns a {@link SporadicGroupObject} extending {@link PermutationGroup}
 * with exact `bigint` order, verified prime factorization, minimal faithful Brauer character
 * degree (Jansen 2005), standard ATLAS `(a, b, ab)` generator classes, and discovery metadata,
 * seamlessly compatible with {@link groupOrder}.
 *
 * @packageDocumentation
 */

import type { PermutationGroup } from './permutation-groups.js';

/**
 * Structured representation of a sporadic finite simple group.
 *
 * Extends {@link PermutationGroup} with `knownOrder` set to the exact `bigint` group order
 * so `groupOrder(babyMonsterGroupB())` works directly.
 */
export interface SporadicGroupObject extends PermutationGroup {
  /**
   * Group classification family: `'Sporadic'` for the 26 sporadic groups, `'Tits'` for the
   * Tits group `2F4(2)'`, which is the derived subgroup of a group of Lie type.
   */
  readonly family: 'Sporadic' | 'Tits';
  /** Standard ATLAS short symbol (e.g. `'B'`, `'Co1'`, `'Fi24\''`, `'J1'`). */
  readonly atlasName: string;
  /** Full mathematical name of the sporadic simple group. */
  readonly fullName: string;
  /** Griess Happy Family generation, Pariah classification, or `'Tits'` for the Tits group. */
  readonly generation: SporadicGeneration;
  /** Mathematician(s) credited with predicting/discovering the group. */
  readonly discoverer: string;
  /** Year of discovery / announcement. */
  readonly year: number;
  /** Exact order of the group as a `bigint`. */
  readonly order: bigint;
  /** Exact prime factorization `[[prime, exponent], ...]` of `order`. */
  readonly orderFactorization: readonly (readonly [bigint, number])[];
  /**
   * Smallest degree of a faithful irreducible representation over all characteristics
   * (minimal faithful Brauer character degree; Jansen, LMS J. Comput. Math. 8, 2005).
   */
  readonly minimalBrauerDegree: number;
  /** Standard ATLAS 2-generator classes `[class(a), class(b), order(ab)]`. */
  readonly standardGeneratorClasses: readonly [string, string, number];
  /** Always `true` (every sporadic group is finite simple). */
  readonly isSimple: true;
  /** Always `false` (every sporadic group is non-abelian). */
  readonly isAbelian: false;
}

/** Happy Family generation (`'1st'` is the Mathieu groups), Pariah, or the Tits group. */
export type SporadicGeneration = '1st' | '2nd' | '3rd' | 'Pariah' | 'Tits';

/** Input record of {@link makeSporadic}. */
export interface SporadicSpec {
  readonly name: string;
  readonly atlasName: string;
  readonly fullName: string;
  readonly generation: SporadicGeneration;
  readonly discoverer: string;
  readonly year: number;
  readonly order: bigint;
  readonly orderFactorization: readonly (readonly [bigint, number])[];
  readonly minimalBrauerDegree: number;
  readonly standardGeneratorClasses: readonly [string, string, number];
  /** Explicit permutation representation; absent for a symbolic descriptor. */
  readonly representation?: Pick<PermutationGroup, 'degree' | 'generators'>;
}

/** Build the descriptor object of a sporadic group (or the Tits group) from its constants. */
export function makeSporadic(spec: SporadicSpec): SporadicGroupObject {
  return {
    type: 'PermutationGroup',
    degree: spec.representation?.degree ?? 0,
    generators: spec.representation?.generators ?? [],
    name: spec.name,
    knownOrder: spec.order,
    family: spec.generation === 'Tits' ? 'Tits' : 'Sporadic',
    atlasName: spec.atlasName,
    fullName: spec.fullName,
    generation: spec.generation,
    discoverer: spec.discoverer,
    year: spec.year,
    order: spec.order,
    orderFactorization: spec.orderFactorization.map(([p, e]) => [p, e] as const),
    minimalBrauerDegree: spec.minimalBrauerDegree,
    standardGeneratorClasses: [
      spec.standardGeneratorClasses[0],
      spec.standardGeneratorClasses[1],
      spec.standardGeneratorClasses[2],
    ],
    isSimple: true,
    isAbelian: false,
  };
}

/**
 * Return the Baby Monster sporadic simple group `B` (`F_2`, Wolfram `BabyMonsterGroupB`).
 *
 * Exact order: `4,154,781,481,226,426,191,177,580,544,000,000`.
 *
 * @returns {@link SporadicGroupObject} for the Baby Monster group `B`
 */
export function babyMonsterGroupB(): SporadicGroupObject {
  return makeSporadic({
    name: 'BabyMonsterGroupB',
    atlasName: 'B',
    fullName: 'Baby Monster group B',
    generation: '3rd',
    discoverer: 'Fischer',
    year: 1973,
    order: 4154781481226426191177580544000000n,
    orderFactorization: [
      [2n, 41],
      [3n, 13],
      [5n, 6],
      [7n, 2],
      [11n, 1],
      [13n, 1],
      [17n, 1],
      [19n, 1],
      [23n, 1],
      [31n, 1],
      [47n, 1],
    ],
    minimalBrauerDegree: 4370,
    standardGeneratorClasses: ['2C', '3A', 55],
  });
}

/**
 * Return the Conway sporadic simple group `Co_1` (Wolfram `ConwayGroupCo1`).
 *
 * Exact order: `4,157,776,806,543,360,000`.
 *
 * @returns {@link SporadicGroupObject} for `Co_1`
 */
export function conwayGroupCo1(): SporadicGroupObject {
  return makeSporadic({
    name: 'ConwayGroupCo1',
    atlasName: 'Co1',
    fullName: 'Conway group Co1',
    generation: '2nd',
    discoverer: 'Conway',
    year: 1969,
    order: 4157776806543360000n,
    orderFactorization: [
      [2n, 21],
      [3n, 9],
      [5n, 4],
      [7n, 2],
      [11n, 1],
      [13n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 274,
    standardGeneratorClasses: ['2B', '3C', 40],
  });
}

/**
 * Return the Conway sporadic simple group `Co_2` (Wolfram `ConwayGroupCo2`).
 *
 * Exact order: `42,305,421,312,000`.
 *
 * @returns {@link SporadicGroupObject} for `Co_2`
 */
export function conwayGroupCo2(): SporadicGroupObject {
  return makeSporadic({
    name: 'ConwayGroupCo2',
    atlasName: 'Co2',
    fullName: 'Conway group Co2',
    generation: '2nd',
    discoverer: 'Conway',
    year: 1969,
    order: 42305421312000n,
    orderFactorization: [
      [2n, 18],
      [3n, 6],
      [5n, 3],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 22,
    standardGeneratorClasses: ['2A', '5A', 28],
  });
}

/**
 * Return the Conway sporadic simple group `Co_3` (Wolfram `ConwayGroupCo3`).
 *
 * Exact order: `495,766,656,000`.
 *
 * @returns {@link SporadicGroupObject} for `Co_3`
 */
export function conwayGroupCo3(): SporadicGroupObject {
  return makeSporadic({
    name: 'ConwayGroupCo3',
    atlasName: 'Co3',
    fullName: 'Conway group Co3',
    generation: '2nd',
    discoverer: 'Conway',
    year: 1969,
    order: 495766656000n,
    orderFactorization: [
      [2n, 10],
      [3n, 7],
      [5n, 3],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 22,
    standardGeneratorClasses: ['3A', '4A', 14],
  });
}

/**
 * Return the Fischer sporadic simple group `Fi_22` (Wolfram `FischerGroupFi22`).
 *
 * Exact order: `64,561,751,654,400`.
 *
 * @returns {@link SporadicGroupObject} for `Fi_22`
 */
export function fischerGroupFi22(): SporadicGroupObject {
  return makeSporadic({
    name: 'FischerGroupFi22',
    atlasName: 'Fi22',
    fullName: 'Fischer group Fi22',
    generation: '3rd',
    discoverer: 'Fischer',
    year: 1971,
    order: 64561751654400n,
    orderFactorization: [
      [2n, 17],
      [3n, 9],
      [5n, 2],
      [7n, 1],
      [11n, 1],
      [13n, 1],
    ],
    minimalBrauerDegree: 77,
    standardGeneratorClasses: ['2A', '13', 11],
  });
}

/**
 * Return the Fischer sporadic simple group `Fi_23` (Wolfram `FischerGroupFi23`).
 *
 * Exact order: `4,089,470,473,293,004,800`.
 *
 * @returns {@link SporadicGroupObject} for `Fi_23`
 */
export function fischerGroupFi23(): SporadicGroupObject {
  return makeSporadic({
    name: 'FischerGroupFi23',
    atlasName: 'Fi23',
    fullName: 'Fischer group Fi23',
    generation: '3rd',
    discoverer: 'Fischer',
    year: 1971,
    order: 4089470473293004800n,
    orderFactorization: [
      [2n, 18],
      [3n, 13],
      [5n, 2],
      [7n, 1],
      [11n, 1],
      [13n, 1],
      [17n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 253,
    standardGeneratorClasses: ['2B', '3D', 28],
  });
}

/**
 * Return the Fischer sporadic simple group `Fi_24'` (Wolfram `FischerGroupFi24Prime`).
 *
 * Exact order: `1,255,205,709,190,661,721,292,800`.
 *
 * @returns {@link SporadicGroupObject} for `Fi_24'`
 */
export function fischerGroupFi24Prime(): SporadicGroupObject {
  return makeSporadic({
    name: 'FischerGroupFi24Prime',
    atlasName: "Fi24'",
    fullName: "Fischer group Fi24'",
    generation: '3rd',
    discoverer: 'Fischer',
    year: 1971,
    order: 1255205709190661721292800n,
    orderFactorization: [
      [2n, 21],
      [3n, 16],
      [5n, 2],
      [7n, 3],
      [11n, 1],
      [13n, 1],
      [17n, 1],
      [23n, 1],
      [29n, 1],
    ],
    minimalBrauerDegree: 781,
    standardGeneratorClasses: ['2A', '3E', 29],
  });
}

/**
 * Return the Harada-Norton sporadic simple group `HN` (`F_5`, Wolfram `HaradaNortonGroupHN`).
 *
 * Exact order: `273,030,912,000,000`.
 *
 * @returns {@link SporadicGroupObject} for `HN`
 */
export function haradaNortonGroupHN(): SporadicGroupObject {
  return makeSporadic({
    name: 'HaradaNortonGroupHN',
    atlasName: 'HN',
    fullName: 'Harada-Norton group HN',
    generation: '3rd',
    discoverer: 'Harada, Norton',
    year: 1976,
    order: 273030912000000n,
    orderFactorization: [
      [2n, 14],
      [3n, 6],
      [5n, 6],
      [7n, 1],
      [11n, 1],
      [19n, 1],
    ],
    minimalBrauerDegree: 132,
    standardGeneratorClasses: ['2A', '3B', 22],
  });
}

/**
 * Return the Held sporadic simple group `He` (`F_7`, Wolfram `HeldGroupHe`).
 *
 * Exact order: `4,030,387,200`.
 *
 * @returns {@link SporadicGroupObject} for `He`
 */
export function heldGroupHe(): SporadicGroupObject {
  return makeSporadic({
    name: 'HeldGroupHe',
    atlasName: 'He',
    fullName: 'Held group He',
    generation: '3rd',
    discoverer: 'Held',
    year: 1969,
    order: 4030387200n,
    orderFactorization: [
      [2n, 10],
      [3n, 3],
      [5n, 2],
      [7n, 3],
      [17n, 1],
    ],
    minimalBrauerDegree: 50,
    standardGeneratorClasses: ['2A', '7C', 17],
  });
}

/**
 * Return the Higman-Sims sporadic simple group `HS` (Wolfram `HigmanSimsGroupHS`).
 *
 * Exact order: `44,352,000`.
 *
 * @returns {@link SporadicGroupObject} for `HS`
 */
export function higmanSimsGroupHS(): SporadicGroupObject {
  return makeSporadic({
    name: 'HigmanSimsGroupHS',
    atlasName: 'HS',
    fullName: 'Higman-Sims group HS',
    generation: '2nd',
    discoverer: 'Higman, Sims',
    year: 1967,
    order: 44352000n,
    orderFactorization: [
      [2n, 9],
      [3n, 2],
      [5n, 3],
      [7n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 20,
    standardGeneratorClasses: ['2A', '5A', 11],
  });
}

/**
 * Return the Janko sporadic simple group `J_1` (Wolfram `JankoGroupJ1`).
 *
 * Exact order: `175,560`.
 *
 * @returns {@link SporadicGroupObject} for `J_1`
 */
export function jankoGroupJ1(): SporadicGroupObject {
  return makeSporadic({
    name: 'JankoGroupJ1',
    atlasName: 'J1',
    fullName: 'Janko group J1',
    generation: 'Pariah',
    discoverer: 'Janko',
    year: 1965,
    order: 175560n,
    orderFactorization: [
      [2n, 3],
      [3n, 1],
      [5n, 1],
      [7n, 1],
      [11n, 1],
      [19n, 1],
    ],
    minimalBrauerDegree: 7,
    standardGeneratorClasses: ['2', '3', 7],
  });
}

/**
 * Return the Janko (Hall-Janko) sporadic simple group `J_2` (Wolfram `JankoGroupJ2`).
 *
 * Exact order: `604,800`.
 *
 * @returns {@link SporadicGroupObject} for `J_2`
 */
export function jankoGroupJ2(): SporadicGroupObject {
  return makeSporadic({
    name: 'JankoGroupJ2',
    atlasName: 'J2',
    fullName: 'Janko group J2 (Hall-Janko group)',
    generation: '2nd',
    discoverer: 'Janko',
    year: 1968,
    order: 604800n,
    orderFactorization: [
      [2n, 7],
      [3n, 3],
      [5n, 2],
      [7n, 1],
    ],
    minimalBrauerDegree: 6,
    standardGeneratorClasses: ['2B', '3B', 7],
  });
}

/**
 * Return the Janko sporadic simple group `J_3` (Wolfram `JankoGroupJ3`).
 *
 * Exact order: `50,232,960`.
 *
 * @returns {@link SporadicGroupObject} for `J_3`
 */
export function jankoGroupJ3(): SporadicGroupObject {
  return makeSporadic({
    name: 'JankoGroupJ3',
    atlasName: 'J3',
    fullName: 'Janko group J3 (Higman-Janko-McKay group)',
    generation: 'Pariah',
    discoverer: 'Janko',
    year: 1968,
    order: 50232960n,
    orderFactorization: [
      [2n, 7],
      [3n, 5],
      [5n, 1],
      [17n, 1],
      [19n, 1],
    ],
    minimalBrauerDegree: 18,
    standardGeneratorClasses: ['2A', '3A', 19],
  });
}

/**
 * Return the Janko sporadic simple group `J_4` (Wolfram `JankoGroupJ4`).
 *
 * Exact order: `86,775,571,046,077,562,880`.
 *
 * @returns {@link SporadicGroupObject} for `J_4`
 */
export function jankoGroupJ4(): SporadicGroupObject {
  return makeSporadic({
    name: 'JankoGroupJ4',
    atlasName: 'J4',
    fullName: 'Janko group J4',
    generation: 'Pariah',
    discoverer: 'Janko',
    year: 1976,
    order: 86775571046077562880n,
    orderFactorization: [
      [2n, 21],
      [3n, 3],
      [5n, 1],
      [7n, 1],
      [11n, 3],
      [23n, 1],
      [29n, 1],
      [31n, 1],
      [37n, 1],
      [43n, 1],
    ],
    minimalBrauerDegree: 112,
    standardGeneratorClasses: ['2A', '4A', 37],
  });
}
