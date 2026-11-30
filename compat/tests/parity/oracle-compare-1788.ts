import { expect } from 'vitest';
import { create as createOracle, all as oracleAll } from 'mathjs';
import * as nativeFunctions from '@danielsimonjr/mathts-functions';
import { create, all } from '../../src/index.js';
import { outcome, type SweepCase, type SweepLib } from './sweep-1788.js';

/**
 * The differential comparison of the #1788 / #1844 parity tests: each case runs on a
 * real mathjs 15.3.0 instance and on a compat instance of the same config, and the two
 * outcomes must be the same text (see `outcome` in `sweep-1788.ts`). The sweeps are split
 * over several test files so that each one stays short on Node.
 */

export const oracleOf = (config: Record<string, unknown>): SweepLib =>
  createOracle(oracleAll, config) as unknown as SweepLib;
export const compatOf = (config: Record<string, unknown>): SweepLib =>
  create(all, config) as unknown as SweepLib;

/**
 * Data whose squared deviations leave the range of a double. The mathjs formula
 * overflows there: `variance([1e308, 1e308])` is Infinity. Since #1280 compat keeps
 * the native variance for data of finite numbers, which rescales such data, and
 * `compat/tests/std-variance.test.ts` pins that. These cases assert the correct value
 * (the two values are equal, so the variance is 0), not the mathjs one.
 */
export const OVERFLOW_DATA =
  /^(std|variance)\(\[1e308, 1e308\](, (0|bn 0|'unbiased'|'uncorrected'|'biased'|0, '(unbiased|uncorrected|biased)'))?\)$/;
/** The same data with two more values: the deviations are of the order of 1e307. */
export const OVERFLOW_VARIADIC = 'std([1e308, 1e308], [1, 2])';

/**
 * Cases that reach a difference of another subsystem, which #1788 does not own. The
 * sweep does not compare them; `the cases left out` below pins how many there are, so
 * the list cannot grow unseen.
 */
export const OUTSIDE: {
  reason: string;
  matches: (label: string, configName: string) => boolean;
}[] = [
  {
    // `pow([], 2)` is `[]` in the native package by decision (#1233); mathjs throws
    // `For A^b, A must be 2 dimensional`. `corr` squares each row with `pow`.
    reason: 'corr of a matrix with an empty row: pow([], 2)',
    matches: (label) =>
      /^corr\((\[3\]|\[NaN\]), \[\[\]\]\)$|^corr\(\[\[\]\], (\[3\]|\[NaN\])\)$/.test(label),
  },
  {
    // The native Unit rejects a non-finite value (`Unit value must be finite`); mathjs
    // builds `Infinity cm`. `corr` multiplies the two lists element by element.
    reason: 'corr of a non-finite list with units: a Unit with a non-finite value',
    matches: (label) =>
      label.startsWith('corr(') &&
      label.includes('[Infinity, 1, -Infinity]') &&
      label.includes(' cm'),
  },
  {
    // With `number: 'Fraction'` a Unit holds a Fraction, and compat `multiply(unit, 3)`
    // and `divide(unit, 3)` throw `Invalid argument` (on main too): the Unit class, not a
    // statistic. Every statistic of units divides or multiplies by a number.
    reason: "statistics of units with number: 'Fraction'",
    matches: (label, configName) =>
      configName === 'number: Fraction' &&
      (/ (cm|inch|kg|m)[\],)]/.test(label) ||
        label.endsWith('of quantities with compatible units')),
  },
  {
    // With a BigNumber or Fraction number type the parser reads the dimension `2` as a
    // BigNumber or a Fraction. The `quantileSeq` transform of mathjs has no signature for
    // that and throws; the transform of the native expression package accepts a BigNumber
    // dimension and reduces along it.
    reason: 'quantileSeq in the parser with a BigNumber or Fraction dimension',
    matches: (label, configName) =>
      (configName === 'number: BigNumber' || configName === 'number: Fraction') &&
      label.endsWith('in the specified dimension in the parser'),
  },
  {
    // The same Unit arithmetic for a BigNumber-valued Unit next to a Fraction.
    reason: "corr of Fractions with units with number: 'BigNumber'",
    matches: (label, configName) =>
      configName === 'number: BigNumber' &&
      label.startsWith('corr(') &&
      label.includes('frac ') &&
      label.includes(' cm'),
  },
];

export const outsideReason = (label: string, configName: string): string | undefined =>
  OUTSIDE.find((entry) => entry.matches(label, configName))?.reason;

export interface Mismatch {
  label: string;
  mathjs: string;
  compat: string;
}

export function mismatches(
  configName: string,
  config: Record<string, unknown>,
  cases: SweepCase[],
  statistics = true
): Mismatch[] {
  const oracle = oracleOf(config);
  const compat = compatOf(config);
  const found: Mismatch[] = [];
  for (const { label, run } of cases) {
    // only a statistics case can be one of `OUTSIDE`; a relational case is always compared
    if (statistics && outsideReason(label, configName) !== undefined) continue;
    const expected = outcome(oracle, run);
    const actual = outcome(compat, run);
    if (OVERFLOW_DATA.test(label)) {
      if (expected !== 'number Infinity' || actual !== 'number 0') {
        found.push({ label, mathjs: expected, compat: actual });
      }
    } else if (label === OVERFLOW_VARIADIC) {
      if (expected !== 'number Infinity' || !/^number 5\.77350269189\d*e\+307$/.test(actual)) {
        found.push({ label, mathjs: expected, compat: actual });
      }
    } else if (actual !== expected) {
      found.push({ label, mathjs: expected, compat: actual });
    }
  }
  return found;
}

/** How many cases each entry of `OUTSIDE` leaves out, over the six configs. */
export const EXPECTED_OUTSIDE_COUNTS: Record<string, number> = {
  'corr of a matrix with an empty row: pow([], 2)': 24,
  'corr of a non-finite list with units: a Unit with a non-finite value': 36,
  "statistics of units with number: 'Fraction'": 1300,
  "corr of Fractions with units with number: 'BigNumber'": 18,
  'quantileSeq in the parser with a BigNumber or Fraction dimension': 2,
};

export const functionOf = (label: string): string => label.slice(0, label.indexOf('('));

/** The global config of the native package: no compat call may change it. */
const NATIVE_CONFIG = JSON.stringify(nativeFunctions.config());
/** Fails when a compat call changed the global config of the native package (and restores it). */
export function expectNativeConfigUnchanged(): void {
  const now = JSON.stringify(nativeFunctions.config());
  if (now !== NATIVE_CONFIG) {
    nativeFunctions.config(
      JSON.parse(NATIVE_CONFIG) as Parameters<typeof nativeFunctions.config>[0]
    );
  }
  expect(now).toBe(NATIVE_CONFIG);
}
