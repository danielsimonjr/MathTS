/**
 * Mathieu groups, the McLaughlin, Suzuki, Rudvalis, Lyons, O'Nan, Thompson and Monster
 * sporadic groups, and the Tits group (#1664; the other 14 sporadic groups are in
 * `sporadic-groups.ts`).
 *
 * The groups with a permutation representation of degree at most 4060 carry explicit ATLAS
 * standard generators on 0-based points, so every `group*` function works on them. Their
 * degrees are 11, 12, 22, 23, 24 (Mathieu), 275 (McL), 1600 (Tits), 1782 (Suz) and
 * 4060 (Ru). The smallest permutation degrees of the other four are 122,760 (O'N),
 * 8,835,156 (Ly), 143,127,000 (Th) and about 9.7e19 (M); those are symbolic descriptors:
 * `groupOrder` works, and an operation that needs generators throws a `RangeError`.
 *
 * @packageDocumentation
 */

import { sporadicRepresentation } from './sporadic-generators.js';
import { makeSporadic, type SporadicGroupObject } from './sporadic-groups.js';

/**
 * Return the sporadic simple group `M_11` (Wolfram `MathieuGroupM11`).
 *
 * Exact order: `7,920`.
 * Acts on 11 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `M_11`
 */
export function mathieuGroupM11(): SporadicGroupObject {
  return makeSporadic({
    name: 'MathieuGroupM11',
    atlasName: 'M11',
    fullName: 'Mathieu group M11',
    generation: '1st',
    discoverer: 'Mathieu',
    year: 1861,
    order: 7920n,
    orderFactorization: [
      [2n, 4],
      [3n, 2],
      [5n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 5,
    standardGeneratorClasses: ['2A', '4A', 11],
    representation: sporadicRepresentation('M11'),
  });
}

/**
 * Return the sporadic simple group `M_12` (Wolfram `MathieuGroupM12`).
 *
 * Exact order: `95,040`.
 * Acts on 12 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `M_12`
 */
export function mathieuGroupM12(): SporadicGroupObject {
  return makeSporadic({
    name: 'MathieuGroupM12',
    atlasName: 'M12',
    fullName: 'Mathieu group M12',
    generation: '1st',
    discoverer: 'Mathieu',
    year: 1861,
    order: 95040n,
    orderFactorization: [
      [2n, 6],
      [3n, 3],
      [5n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 10,
    standardGeneratorClasses: ['2B', '3B', 11],
    representation: sporadicRepresentation('M12'),
  });
}

/**
 * Return the sporadic simple group `M_22` (Wolfram `MathieuGroupM22`).
 *
 * Exact order: `443,520`.
 * Acts on 22 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `M_22`
 */
export function mathieuGroupM22(): SporadicGroupObject {
  return makeSporadic({
    name: 'MathieuGroupM22',
    atlasName: 'M22',
    fullName: 'Mathieu group M22',
    generation: '1st',
    discoverer: 'Mathieu',
    year: 1873,
    order: 443520n,
    orderFactorization: [
      [2n, 7],
      [3n, 2],
      [5n, 1],
      [7n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 10,
    standardGeneratorClasses: ['2A', '4A', 11],
    representation: sporadicRepresentation('M22'),
  });
}

/**
 * Return the sporadic simple group `M_23` (Wolfram `MathieuGroupM23`).
 *
 * Exact order: `10,200,960`.
 * Acts on 23 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `M_23`
 */
export function mathieuGroupM23(): SporadicGroupObject {
  return makeSporadic({
    name: 'MathieuGroupM23',
    atlasName: 'M23',
    fullName: 'Mathieu group M23',
    generation: '1st',
    discoverer: 'Mathieu',
    year: 1873,
    order: 10200960n,
    orderFactorization: [
      [2n, 7],
      [3n, 2],
      [5n, 1],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 11,
    standardGeneratorClasses: ['2A', '4A', 23],
    representation: sporadicRepresentation('M23'),
  });
}

/**
 * Return the sporadic simple group `M_24` (Wolfram `MathieuGroupM24`).
 *
 * Exact order: `244,823,040`.
 * Acts on 24 points through ATLAS standard generators.
 *
 * @example
 * ```typescript
 * groupOrder(mathieuGroupM24()); // 244823040n
 * groupOrder(groupStabilizer(mathieuGroupM24(), 0)); // 10200960n (M23)
 * ```
 *
 * @returns {@link SporadicGroupObject} for `M_24`
 */
export function mathieuGroupM24(): SporadicGroupObject {
  return makeSporadic({
    name: 'MathieuGroupM24',
    atlasName: 'M24',
    fullName: 'Mathieu group M24',
    generation: '1st',
    discoverer: 'Mathieu',
    year: 1873,
    order: 244823040n,
    orderFactorization: [
      [2n, 10],
      [3n, 3],
      [5n, 1],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 11,
    standardGeneratorClasses: ['2B', '3A', 23],
    representation: sporadicRepresentation('M24'),
  });
}

/**
 * Return the sporadic simple group `McL` (Wolfram `McLaughlinGroupMcL`).
 *
 * Exact order: `898,128,000`.
 * Acts on 275 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `McL`
 */
export function mcLaughlinGroupMcL(): SporadicGroupObject {
  return makeSporadic({
    name: 'McLaughlinGroupMcL',
    atlasName: 'McL',
    fullName: 'McLaughlin group McL',
    generation: '2nd',
    discoverer: 'McLaughlin',
    year: 1969,
    order: 898128000n,
    orderFactorization: [
      [2n, 7],
      [3n, 6],
      [5n, 3],
      [7n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 21,
    standardGeneratorClasses: ['2A', '5A', 11],
    representation: sporadicRepresentation('McL'),
  });
}

/**
 * Return the sporadic simple group `Suz` (Wolfram `SuzukiGroupSuz`).
 *
 * Exact order: `448,345,497,600`.
 * Acts on 1782 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `Suz`
 */
export function suzukiGroupSuz(): SporadicGroupObject {
  return makeSporadic({
    name: 'SuzukiGroupSuz',
    atlasName: 'Suz',
    fullName: 'Suzuki sporadic group Suz',
    generation: '2nd',
    discoverer: 'Suzuki',
    year: 1969,
    order: 448345497600n,
    orderFactorization: [
      [2n, 13],
      [3n, 7],
      [5n, 2],
      [7n, 1],
      [11n, 1],
      [13n, 1],
    ],
    minimalBrauerDegree: 64,
    standardGeneratorClasses: ['2B', '3B', 13],
    representation: sporadicRepresentation('Suz'),
  });
}

/**
 * Return the sporadic simple group `Ru` (Wolfram `RudvalisGroupRu`).
 *
 * Exact order: `145,926,144,000`.
 * Acts on 4060 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `Ru`
 */
export function rudvalisGroupRu(): SporadicGroupObject {
  return makeSporadic({
    name: 'RudvalisGroupRu',
    atlasName: 'Ru',
    fullName: 'Rudvalis group Ru',
    generation: 'Pariah',
    discoverer: 'Rudvalis',
    year: 1973,
    order: 145926144000n,
    orderFactorization: [
      [2n, 14],
      [3n, 3],
      [5n, 3],
      [7n, 1],
      [13n, 1],
      [29n, 1],
    ],
    minimalBrauerDegree: 28,
    standardGeneratorClasses: ['2B', '4A', 13],
    representation: sporadicRepresentation('Ru'),
  });
}

/**
 * Return the Tits simple group `2F4(2)'` (Wolfram `TitsGroupT`).
 *
 * Exact order: `17,971,200`.
 * Acts on 1600 points through ATLAS standard generators.
 *
 * @returns {@link SporadicGroupObject} for `2F4(2)'`
 */
export function titsGroupT(): SporadicGroupObject {
  return makeSporadic({
    name: 'TitsGroupT',
    atlasName: "2F4(2)'",
    fullName: "Tits group 2F4(2)'",
    generation: 'Tits',
    discoverer: 'Tits',
    year: 1964,
    order: 17971200n,
    orderFactorization: [
      [2n, 11],
      [3n, 3],
      [5n, 2],
      [13n, 1],
    ],
    minimalBrauerDegree: 26,
    standardGeneratorClasses: ['2A', '3A', 13],
    representation: sporadicRepresentation('T'),
  });
}

/**
 * Return the sporadic simple group `Ly` (Wolfram `LyonsGroupLy`).
 *
 * Exact order: `51,765,179,004,000,000`.
 * Symbolic descriptor without generators (see the file comment).
 *
 * @returns {@link SporadicGroupObject} for `Ly`
 */
export function lyonsGroupLy(): SporadicGroupObject {
  return makeSporadic({
    name: 'LyonsGroupLy',
    atlasName: 'Ly',
    fullName: 'Lyons group Ly',
    generation: 'Pariah',
    discoverer: 'Lyons',
    year: 1972,
    order: 51765179004000000n,
    orderFactorization: [
      [2n, 8],
      [3n, 7],
      [5n, 6],
      [7n, 1],
      [11n, 1],
      [31n, 1],
      [37n, 1],
      [67n, 1],
    ],
    minimalBrauerDegree: 111,
    standardGeneratorClasses: ['2A', '5A', 14],
  });
}

/**
 * Return the sporadic simple group `O'N` (Wolfram `ONanGroupON`).
 *
 * Exact order: `460,815,505,920`.
 * Symbolic descriptor without generators (see the file comment).
 *
 * @returns {@link SporadicGroupObject} for `O'N`
 */
export function oNanGroupON(): SporadicGroupObject {
  return makeSporadic({
    name: 'ONanGroupON',
    atlasName: "O'N",
    fullName: "O'Nan group O'N",
    generation: 'Pariah',
    discoverer: "O'Nan",
    year: 1976,
    order: 460815505920n,
    orderFactorization: [
      [2n, 9],
      [3n, 4],
      [5n, 1],
      [7n, 3],
      [11n, 1],
      [19n, 1],
      [31n, 1],
    ],
    minimalBrauerDegree: 154,
    standardGeneratorClasses: ['2A', '4A', 11],
  });
}

/**
 * Return the sporadic simple group `Th` (Wolfram `ThompsonGroupTh`).
 *
 * Exact order: `90,745,943,887,872,000`.
 * Symbolic descriptor without generators (see the file comment).
 *
 * @returns {@link SporadicGroupObject} for `Th`
 */
export function thompsonGroupTh(): SporadicGroupObject {
  return makeSporadic({
    name: 'ThompsonGroupTh',
    atlasName: 'Th',
    fullName: 'Thompson group Th',
    generation: '3rd',
    discoverer: 'Thompson',
    year: 1976,
    order: 90745943887872000n,
    orderFactorization: [
      [2n, 15],
      [3n, 10],
      [5n, 3],
      [7n, 2],
      [13n, 1],
      [19n, 1],
      [31n, 1],
    ],
    minimalBrauerDegree: 248,
    standardGeneratorClasses: ['2A', '3A', 19],
  });
}

/**
 * Return the sporadic simple group `M` (Wolfram `MonsterGroupM`).
 *
 * Exact order: `808,017,424,794,512,875,886,459,904,961,710,757,005,754,368,000,000,000`.
 * Symbolic descriptor without generators (see the file comment).
 *
 * @returns {@link SporadicGroupObject} for `M`
 */
export function monsterGroupM(): SporadicGroupObject {
  return makeSporadic({
    name: 'MonsterGroupM',
    atlasName: 'M',
    fullName: 'Monster group M',
    generation: '3rd',
    discoverer: 'Fischer, Griess',
    year: 1973,
    order: 808017424794512875886459904961710757005754368000000000n,
    orderFactorization: [
      [2n, 46],
      [3n, 20],
      [5n, 9],
      [7n, 6],
      [11n, 2],
      [13n, 3],
      [17n, 1],
      [19n, 1],
      [23n, 1],
      [29n, 1],
      [31n, 1],
      [41n, 1],
      [47n, 1],
      [59n, 1],
      [71n, 1],
    ],
    minimalBrauerDegree: 196882,
    standardGeneratorClasses: ['2A', '3B', 29],
  });
}
