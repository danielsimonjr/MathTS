import { describe, it, expect } from 'vitest';
import { create as createCompat, all as compatAll } from '@danielsimonjr/mathts-compat';
import { create, all } from 'mathjs';
import { sweepPool, sweepDocs, docsExamples, DOC_CONFIGS } from './sweep.js';
import { INTENTIONAL } from './intentional.js';
import { FUNCTION_ISSUE } from './issue-map.js';
import { GAPS, ALL_GAPS } from './known-gaps/index.js';

/**
 * The full-instance differential harness from #1574: every instance function over an
 * argument pool, and every embedded-docs example under the default, `number:'BigNumber'`
 * and `matrix:'Array'` configs, compared with the mathjs 15.3.0 oracle by `typeOf` plus
 * `format(value, { precision: 14 })`. The sweep compares thrown error NAMES, not message
 * wording: the wording of the generic argument errors differs from mathjs across the whole
 * surface (tracked separately), and a name-level comparison still catches every
 * wrong-result and wrong-type divergence. The issue-level differential tests compare the
 * message prefixes.
 *
 * A case that is neither a match nor listed in `known-gaps/` fails the run, and a
 * listed label that meanwhile matches fails too, so the gap list cannot rot. Later groups
 * delete their keys in the same commit as the fix; G21 fails CI while any key remains.
 * #1585 now matches mathjs in compat (`INTENTIONAL['1585']` is empty).
 */

describe('full-surface differential harness (#1574)', () => {
  it('the compat instance exposes every function the oracle docs describe', async () => {
    const { perName } = await docsExamples();
    const missing: string[] = [];
    const compat = createCompat(compatAll, {});
    const oracle = create(all, {});
    for (const name of perName.keys()) {
      // Constants carry docs too; only functions are bound as callables.
      if (typeof (oracle as unknown as Record<string, unknown>)[name] !== 'function') continue;
      if (typeof (compat as unknown as Record<string, unknown>)[name] !== 'function')
        missing.push(name);
    }
    expect(missing, 'names with docs but no compat instance function').toEqual([]);
  });

  // The limits of the two sweeps below only stop a hang. The docs sweep takes about 165 s on
  // a normal CI runner (Node 22) and took 262 s on a run where every package, changed or not,
  // ran 1.45 times slower, so a 240 s limit failed a correct build.
  it('every embedded-docs example matches the oracle or a recorded gap', async () => {
    const { perName, total } = await docsExamples();
    expect(total).toBeGreaterThan(900);
    const { labels } = sweepDocs(perName);
    const unrecorded = [...labels].filter((l) => !ALL_GAPS.has(l));
    expect(unrecorded, 'doc example divergences not recorded in known-gaps/').toEqual([]);
    const stale = [...ALL_GAPS].filter((label) => label.startsWith('{') && !labels.has(label));
    expect(stale, 'known-gaps/ lists doc labels that now match the oracle').toEqual([]);
  }, 600_000);

  it('compares all seeded random examples, including BigNumber configuration', async () => {
    const { perName } = await docsExamples();
    const randomFunctions = new Set(['pickRandom', 'random', 'randomInt']);
    const selected = new Map([...perName].filter(([name]) => randomFunctions.has(name)));
    const { total, labels } = sweepDocs(selected);
    expect(total).toBe(33);
    expect([...labels]).toEqual([]);
  }, 60_000);

  it('every instance function matches the oracle over the argument pool or a recorded gap', () => {
    const { labels } = sweepPool();
    const unrecorded = [...labels].filter((l) => !ALL_GAPS.has(l));
    expect(unrecorded, 'pool divergences not recorded in known-gaps/').toEqual([]);
    const stale = [...ALL_GAPS].filter((l) => !l.startsWith('{') && !labels.has(l));
    expect(stale, 'known-gaps/ lists pool labels that now match the oracle').toEqual([]);
  }, 600_000);

  it('the recorded gaps are grouped under the issue that owns each root cause', () => {
    for (const [issue, labels] of Object.entries(GAPS)) {
      expect(Array.isArray(labels), `known-gaps/${issue} is a list`).toBe(true);
      for (const label of labels) {
        if (label.startsWith('{') || label.startsWith('[')) continue;
        const name = label.slice(0, label.indexOf(':'));
        expect(FUNCTION_ISSUE[name] ?? 'unassigned', `${label} grouped under ${issue}`).toBe(issue);
      }
    }
  });

  it('every doc example runs on every config', async () => {
    const { total } = await docsExamples();
    expect(DOC_CONFIGS.length).toBe(3);
    expect(total).toBeGreaterThan(900);
  });

  it('no #1585 entries remain in intentional.ts (compat matches mathjs)', () => {
    expect(INTENTIONAL['1585'] ?? []).toHaveLength(0);
  });
});
