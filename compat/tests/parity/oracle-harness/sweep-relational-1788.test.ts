import { describe, it, expect, afterEach } from 'vitest';
import { RELATIONAL_NAMES, SWEEP_CONFIGS, relationalCases } from './sweep-1788.js';
import { expectNativeConfigUnchanged, functionOf, mismatches } from './oracle-compare-1788.js';

afterEach(expectNativeConfigUnchanged);

/** #1788: every relational function on every pair of operand kinds, against mathjs 15.3.0. */

/**
 * A non-finite or a tiny number next to a Fraction. mathjs converts the number to a
 * Fraction, and fraction.js searches about 150 ms for each before it throws; compat does
 * the same search. These 152 cases per config are most of the run time of the sweep, and
 * the config does not reach the conversion, so they run under the default config only.
 */
const SLOW_FRACTION_CONVERSION = /(Infinity|1e-16).*frac |frac .*(Infinity|1e-16)/;

describe('#1788 relational sweep: every pair of operand kinds', () => {
  const cases = relationalCases();
  for (const [configName, config] of SWEEP_CONFIGS) {
    for (const name of RELATIONAL_NAMES) {
      it(`${name} [${configName}]`, () => {
        const own = cases.filter(
          (c) =>
            functionOf(c.label) === name &&
            (configName === 'default' || !SLOW_FRACTION_CONVERSION.test(c.label))
        );
        expect(own.length).toBeGreaterThan(2500);
        expect(mismatches(configName, config, own, false)).toEqual([]);
      });
    }
  }
});
