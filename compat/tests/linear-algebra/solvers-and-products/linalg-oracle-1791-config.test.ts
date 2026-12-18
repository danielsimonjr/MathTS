/**
 * #1791 and #1843 (rows 2 to 5) — the linear algebra of the compat instance against the real
 * mathjs 15.3.0: the functions under the config of the instance (predictable, Array results, BigNumber, precision, tolerances). The rendering, the fixtures and the case lists are in
 * `helpers/linalg-oracle-1791.ts`; the iterative functions and the instance config have
 * their own files, so that each file stays within the time of one test worker.
 */
import { describe, it } from 'vitest';
import {
  build,
  createCompat,
  createOracle,
  expectParity,
  fixtures,
  useSeededRandom,
  type Case,
} from '../../helpers/linalg-oracle-1791.js';

useSeededRandom();

describe('linear algebra under the config of the instance equals mathjs 15.3.0 (#1791)', () => {
  const cases: Case[] = [];
  {
    // The sizes 1 and 2 (and the non-square and empty fixtures up to two rows and columns):
    // the full sizes run under the default config in the other files.
    const small = fixtures.filter((fixture) => fixture.size <= 2);
    for (const fixture of small) {
      for (const form of ['arr', 'dense'] as const) {
        const a = build(fixture, form);
        const label = `${fixture.label}/${form}`;
        for (const fn of ['det', 'inv', 'eigs', 'sqrtm', 'expm', 'pinv', 'lup', 'qr', 'norm']) {
          if (fixture.kind === 'frac' && fixture.size > 2 && fn === 'sqrtm') continue;
          cases.push({ fn, label, args: (m) => [a(m)] });
        }
        for (const p of [-1, 2, 0.5]) {
          cases.push({ fn: 'pow', label: `${label}/^${p}`, args: (m) => [a(m), p] });
        }
        cases.push({ fn: 'multiply', label, args: (m) => [a(m), a(m)] });
        cases.push({ fn: 'divide', label, args: (m) => [a(m), a(m)] });
      }
    }
  }
  for (const config of [
    { predictable: true },
    { matrix: 'Array' },
    { number: 'BigNumber' },
    { precision: 20 },
    { relTol: 1e-6, absTol: 1e-9 },
  ]) {
    it(`create(all, ${JSON.stringify(config)})`, () => {
      expectParity(cases, createOracle(config), createCompat(config));
    }, 240_000);
  }
});
