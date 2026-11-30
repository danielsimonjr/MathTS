/**
 * The call-level signature sweep of the native-parity harness (see `harness.ts`). Shared by
 * the shard test files so each shard runs one deterministic slice of the mathjs typed
 * functions.
 */
import { describe, it, expect } from 'vitest';
import {
  classifyCall,
  diffEntries,
  readBaseline,
  writeBaseline,
  WRITE_MODE,
  countBy,
  isTypedFunction,
  native,
  nativeOwner,
  oracle,
  oracleTypedFunctions,
  tuplesFor,
  worse,
  type CallClass,
} from './harness.js';
import { VERDICTS } from './verdicts.js';

/**
 * Functions the sweep does not call, with the reason. Each one is covered by a feature
 * check in `features.test.ts` instead.
 */
export const EXCLUDED: Readonly<Record<string, string>> = {
  config: 'mutates the process-wide native config; covered by the config feature checks',
  createUnit: 'writes the shared native unit registry; covered by a feature check',
  import: 'not a native function; covered by the import feature checks',
};

/**
 * Argument tuples the sweep never runs because one side does not return (measured: the
 * process hangs). Keyed by function; the predicate reads the tuple's spec labels.
 */
export const HANGS: Readonly<
  Record<string, { reason: string; skip: (labels: string[]) => boolean }>
> = {
  eigs: {
    reason: 'mathjs 15.3.0 eigs([[2,0],[0,2]], bignumber(0)) never returns (precision 0)',
    skip: (labels) => labels.length === 2 && /^bn\(0\)$|^0$/.test(labels[1]),
  },
  partitionSelect: {
    reason:
      'a callback that is not a comparator (x => x + 1) never returns on either side ' +
      '(quickselect does not terminate); the comparator tuples run',
    skip: (labels) => labels.includes('x=>add(x,1)'),
  },
};

/** The mathjs functions the sweep covers: every typed function plus the untyped natives. */
export interface SweepTarget {
  readonly name: string;
  readonly signatures: readonly string[];
}

/**
 * Every mathjs typed function (240 in 15.3.0), in name order. A function that native ships
 * untyped (`det`, `inv`, `matrix`, ...) is swept with the same mathjs signature list.
 */
export const TARGETS: readonly SweepTarget[] = oracleTypedFunctions().filter(
  (t) => !Object.hasOwn(EXCLUDED, t.name)
);

/** One (function, signature) verdict. */
export interface SignatureEntry {
  readonly fn: string;
  readonly sig: string;
  readonly cls: CallClass;
  /** `gap` / `probable-gap` by default, or the human verdict of `verdicts.ts`. */
  readonly verdict?: string;
  readonly note?: string;
  readonly sample: { readonly args: string; readonly mathjs: string; readonly native: string };
}

/** Classify every signature of the given targets. */
export function sweep(targets: readonly SweepTarget[]): SignatureEntry[] {
  const out: SignatureEntry[] = [];
  for (const { name, signatures } of targets) {
    for (const sig of signatures) {
      if (process.env.NATIVE_PARITY_TRACE === '1') process.stderr.write(`${name}(${sig})\n`);
      let cls: CallClass | undefined;
      let sample: SignatureEntry['sample'] | undefined;
      for (const tuple of tuplesFor(sig, name)) {
        if (HANGS[name]?.skip(tuple.map((t) => t.label)) === true) continue;
        const r = classifyCall(name, tuple);
        const next = cls === undefined ? r.cls : worse(cls, r.cls);
        if (next !== cls) {
          cls = next;
          sample = { args: r.args, mathjs: r.mathjs, native: r.native };
        }
      }
      if (cls === undefined || sample === undefined)
        throw new Error(`no tuple for ${name}(${sig})`);
      out.push({ fn: name, sig, cls, ...verdictOf(name, sig, cls), sample });
    }
  }
  return out;
}

/** The verdict of an entry: the reviewed one, or the default of its class. */
export function verdictOf(
  name: string,
  sig: string,
  cls: CallClass
): { verdict?: string; note?: string } {
  const reviewed = VERDICTS[`${name}(${sig})`];
  if (reviewed !== undefined) return { verdict: reviewed.verdict, note: reviewed.note };
  if (cls === 'native-missing') return { verdict: 'gap' };
  if (cls === 'native-throws-other') return { verdict: 'probable-gap' };
  if (cls === 'value-differs' || cls === 'kind-differs') return { verdict: 'unreviewed' };
  return {};
}

/** The shard a function belongs to (stable: by its index in {@link TARGETS}). */
export function shardOf(index: number, shards: number): number {
  return index % shards;
}

export const SHARDS = 3;

export function targetsOfShard(shard: number): SweepTarget[] {
  return TARGETS.filter((_t, i) => shardOf(i, SHARDS) === shard);
}

/** Per-function status of the native export: missing, typed, or a plain function. */
export function nativeStatus(name: string): 'missing' | 'typed' | 'untyped' {
  const value = native[name];
  if (typeof value !== 'function') return 'missing';
  return isTypedFunction(value) ? 'typed' : 'untyped';
}

export function summary(entries: readonly SignatureEntry[]): Record<string, number> {
  return countBy(entries, (e) => e.cls);
}

export { nativeOwner, oracle };

// ---------------------------------------------------------------------------
// Baseline (one file for all shards; each shard owns the entries of its functions)
// ---------------------------------------------------------------------------

/** Per-function totals: signature count, `ok` count and the native export status. */
export interface FunctionTotals {
  readonly signatures: number;
  readonly ok: number;
  readonly native: 'missing' | 'typed' | 'untyped';
  readonly owner: string;
}

export interface SignatureBaseline {
  readonly description: string;
  readonly mathjsVersion: string;
  readonly functions: Record<string, FunctionTotals>;
  readonly entries: SignatureEntry[];
}

export const SIGNATURE_BASELINE = 'signatures';

const DESCRIPTION =
  'Native parity, call level: every (mathjs typed function, signature) that is not ok. ' +
  'Generated by functions/tests/native-parity (bun run --cwd functions parity:native:write). ' +
  'A fix deletes or changes its entries in the same change; samples are informative only.';

export function totalsOf(
  targets: readonly SweepTarget[],
  entries: readonly SignatureEntry[]
): Record<string, FunctionTotals> {
  const out: Record<string, FunctionTotals> = {};
  for (const t of targets) {
    const own = entries.filter((e) => e.fn === t.name);
    out[t.name] = {
      signatures: own.length,
      ok: own.filter((e) => e.cls === 'ok').length,
      native: nativeStatus(t.name),
      owner: nativeOwner(t.name) ?? '-',
    };
  }
  return out;
}

/** Merge one shard's results into a baseline (the other shards' entries stay). */
export function mergeShard(
  previous: SignatureBaseline | undefined,
  targets: readonly SweepTarget[],
  entries: readonly SignatureEntry[],
  mathjsVersion: string
): SignatureBaseline {
  const mine = new Set(targets.map((t) => t.name));
  const functions: Record<string, FunctionTotals> = {};
  for (const [name, totals] of Object.entries(previous?.functions ?? {})) {
    if (!mine.has(name) && TARGETS.some((t) => t.name === name)) functions[name] = totals;
  }
  Object.assign(functions, totalsOf(targets, entries));
  const kept = (previous?.entries ?? []).filter(
    (e) => !mine.has(e.fn) && TARGETS.some((t) => t.name === e.fn)
  );
  const merged = [...kept, ...entries.filter((e) => e.cls !== 'ok')].sort((a, b) =>
    a.fn === b.fn ? (a.sig < b.sig ? -1 : a.sig > b.sig ? 1 : 0) : a.fn < b.fn ? -1 : 1
  );
  const sortedFunctions = Object.fromEntries(
    Object.entries(functions).sort(([a], [b]) => (a < b ? -1 : 1))
  );
  return { description: DESCRIPTION, mathjsVersion, functions: sortedFunctions, entries: merged };
}

/**
 * Define the gate of one shard: sweep its functions, then either write the merged baseline
 * (`NATIVE_PARITY_WRITE=1`) or require every (function, signature) to carry its baseline class.
 */
export function defineShard(shard: number): void {
  const targets = targetsOfShard(shard);
  describe(`native parity: signatures, shard ${shard + 1}/${SHARDS}`, () => {
    const entries = sweep(targets);
    const mathjsVersion = String(oracle.version);

    it('covers every signature of its functions', () => {
      const expected = targets.reduce((n, t) => n + t.signatures.length, 0);
      expect(entries.length).toBe(expected);
    });

    it('matches the committed baseline (a fix removes its entries)', () => {
      let previous: SignatureBaseline | undefined;
      try {
        previous = readBaseline<SignatureBaseline>(SIGNATURE_BASELINE);
      } catch {
        previous = undefined;
      }
      if (WRITE_MODE) {
        writeBaseline(SIGNATURE_BASELINE, mergeShard(previous, targets, entries, mathjsVersion));
        return;
      }
      expect(previous, 'baseline file missing: run parity:native:write').toBeDefined();
      const base = previous as SignatureBaseline;
      expect(base.mathjsVersion).toBe(mathjsVersion);
      const mine = new Set(targets.map((t) => t.name));
      const key = (e: SignatureEntry): { key: string; cls: string } => ({
        key: `${e.fn}(${e.sig})`,
        cls: e.cls,
      });
      const diffs = diffEntries(
        base.entries.filter((e) => mine.has(e.fn)).map(key),
        entries.map(key),
        'ok'
      );
      expect(diffs, 'native parity changed: fix the regression or regenerate the baseline').toEqual(
        []
      );
      const unreviewed = entries
        .filter((e) => e.verdict === 'unreviewed')
        .map((e) => `${e.fn}(${e.sig})`);
      expect(unreviewed, 'review these differences and add a verdict in verdicts.ts').toEqual([]);
      const stale = Object.keys(VERDICTS).filter((k) => {
        const fn = k.slice(0, k.indexOf('('));
        return mine.has(fn) && !entries.some((e) => e.cls !== 'ok' && `${e.fn}(${e.sig})` === k);
      });
      expect(stale, 'verdicts for entries that no longer exist: delete them').toEqual([]);
      const totals = totalsOf(targets, entries);
      for (const t of targets) {
        expect(totals[t.name], `totals of ${t.name}`).toEqual(base.functions[t.name]);
      }
    });
  });
}
