import { describe, it, expect, afterEach } from 'vitest';
import {
  STATISTICS_NAMES,
  SWEEP_CONFIGS,
  statisticsCases,
} from '../parity/oracle-harness/sweep-1788.js';
import {
  expectNativeConfigUnchanged,
  functionOf,
  mismatches,
} from '../parity/oracle-harness/oracle-compare-1788.js';

afterEach(expectNativeConfigUnchanged);

/** #1788: every statistic over types, dimensions, empty input, NaN and normalizations. */

describe('#1788 statistics sweep: types, dimensions, empty input, NaN, normalizations', () => {
  const cases = statisticsCases();
  for (const [configName, config] of SWEEP_CONFIGS) {
    for (const name of [...STATISTICS_NAMES, 'quantileSeq', 'corr']) {
      it(`${name} [${configName}]`, () => {
        const own = cases.filter((c) => functionOf(c.label) === name);
        expect(own.length).toBeGreaterThan(700);
        expect(mismatches(configName, config, own)).toEqual([]);
      });
    }
  }
});
