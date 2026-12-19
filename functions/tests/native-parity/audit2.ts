/**
 * Shared helpers of the second native-parity pass (`docs-examples`, `config-sweep`,
 * `class-behaviour`, `options`, `syntax` test files). Not a test file. The first pass
 * (`harness.ts`, `signatures-*.test.ts`, `surface.test.ts`, `features.test.ts`) measured one
 * call per signature under the default config, names and class member names; this pass
 * measures what that method cannot see: documented examples, configs, class behaviour,
 * option objects and the expression language.
 *
 * Each check produces keyed entries with a class. The gate is the first harness's rule: the
 * committed baseline (`baseline/<name>.json`) holds every entry that is not `ok`; a run fails
 * when an entry changes class (a regression or a new gap) or when a baseline entry no longer
 * reproduces (a fix deletes it in the same change). Regenerate one file with
 * `node scripts/write-native-parity-baseline.mjs <name>` from `functions/` (plain `node`).
 */
import { invokeMethod } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import * as mathjsModule from 'mathjs';
import {
  diffEntries,
  isDispatchError,
  native,
  normalize,
  readBaseline,
  sameLooseValue,
  sameNorm,
  showNorm,
  writeBaseline,
  WRITE_MODE,
  mathjsLib,
  oracle,
  type AnyFn,
  type Lib,
  type Norm,
} from './harness.js';

export type Rec = Record<string, unknown>;

/** The classes of one compared computation (the first harness's call classes). */
export type PairClass =
  | 'ok'
  | 'native-missing'
  | 'native-throws-other'
  | 'value-differs'
  | 'kind-differs'
  | 'both-throw'
  | 'mathjs-throws-native-returns';

export type Outcome = { ok: true; value: unknown } | { ok: false; error: unknown };

export function attempt(f: () => unknown): Outcome {
  try {
    return { ok: true, value: f() };
  } catch (error) {
    return { ok: false, error };
  }
}

export function errorText(error: unknown): string {
  const e = error as { name?: unknown; message?: unknown } | null;
  const text = `${String(e?.name ?? 'Error')}: ${String(e?.message ?? error)}`.replace(/\s+/g, ' ');
  return text.length > 140 ? text.slice(0, 137) + '...' : text;
}

/**
 * A native error that means "this capability does not exist": a dispatch error (see
 * `isDispatchError`) or an expression that names a function, symbol or unit native does not
 * know.
 */
const MISSING_MESSAGE =
  /Undefined (function|symbol)|Unknown (function|unit|symbol)|is not defined|not a function|has no (method|member)|not supported|unsupported/i;

export function isMissingError(error: unknown): boolean {
  if (isDispatchError(error)) return true;
  return error instanceof Error && MISSING_MESSAGE.test(error.message);
}

/** The native sandbox refusal (`Security: ...`, expression/src/evaluator). */
export function isSandboxRefusal(error: unknown): boolean {
  return error instanceof Error && /^Security\b|security/i.test(error.message);
}

export interface PairResult {
  readonly cls: PairClass;
  readonly mathjs: string;
  readonly native: string;
}

/**
 * Classify two outcomes. `shapeOnly` compares the kind and the length only (random results).
 * `same` replaces the default comparison (normalized kind and value within 1e-9 relative).
 */
export function classifyPair(
  left: Outcome,
  right: Outcome,
  options: { shapeOnly?: boolean } = {}
): PairResult {
  if (!left.ok) {
    const mathjs = errorText(left.error);
    if (!right.ok) return { cls: 'both-throw', mathjs, native: errorText(right.error) };
    return {
      cls: 'mathjs-throws-native-returns',
      mathjs,
      native: showNorm(normalize(right.value)),
    };
  }
  const a = normalize(left.value);
  const mathjs = showNorm(a);
  if (!right.ok) {
    return {
      cls: isMissingError(right.error) ? 'native-missing' : 'native-throws-other',
      mathjs,
      native: errorText(right.error),
    };
  }
  const b = normalize(right.value);
  const nativeText = showNorm(b);
  if (options.shapeOnly === true) {
    return { cls: shape(a) === shape(b) ? 'ok' : 'kind-differs', mathjs, native: nativeText };
  }
  if (sameNorm(a, b)) return { cls: 'ok', mathjs, native: nativeText };
  const sameValue = sameLooseValue(a, b) || sameNorm(looseDeep(a) as Norm, looseDeep(b) as Norm);
  return { cls: sameValue ? 'kind-differs' : 'value-differs', mathjs, native: nativeText };
}

/**
 * A kind-blind projection that also descends into objects and unit values (pass 1's
 * `sameLooseValue` stops at them): `{ L: DenseMatrix }` and `{ L: Array }` with the same
 * entries are a kind difference, not a value difference.
 */
function looseDeep(n: Norm): unknown {
  switch (n.k) {
    case 'number':
    case 'BigNumber':
    case 'Fraction':
      return n.v;
    case 'bigint':
      return Number(n.v);
    case 'Complex': {
      const [re, im] = n.v as [number, number];
      return im === 0 ? re : [re, im];
    }
    case 'Array':
    case 'DenseMatrix':
    case 'SparseMatrix':
    case 'ResultSet':
      return (n.v as Norm[]).map(looseDeep);
    case 'Object':
    case 'Map':
      // Function-valued members (mathjs attaches `toString` to decomposition results) are
      // compared by the options check `decomposition|toString`, not here.
      return (n.v as Array<readonly [string, Norm]>)
        .filter(([, v]) => v.k !== 'function')
        .map(([k, v]) => [k, looseDeep(v)]);
    case 'Unit': {
      const [value, units] = n.v as [Norm | null, unknown];
      return [value === null ? null : looseDeep(value), units];
    }
    default:
      return n;
  }
}

function shape(n: Norm): string {
  const scalar = n.k === 'BigNumber' || n.k === 'Fraction' ? 'number' : n.k;
  return Array.isArray(n.v) ? `${scalar}[${n.v.length}]` : scalar;
}

// ---------------------------------------------------------------------------
// Configs
// ---------------------------------------------------------------------------

/** The configs of the sweeps: the id, the mathjs `create(all, config)` config, the overlay. */
export const CONFIGS: Readonly<Record<string, Rec>> = {
  default: {},
  BigNumber: { number: 'BigNumber' },
  Fraction: { number: 'Fraction' },
  bigint: { number: 'bigint' },
  predictable: { predictable: true },
  'matrix:Array': { matrix: 'Array' },
  tolerance: { relTol: 1e-3, absTol: 1e-6 },
  'precision:20': { number: 'BigNumber', precision: 20 },
};

const instances = new Map<string, Rec>();

/**
 * A mathjs instance with a config (cached per config id); the default is the pass-1 oracle,
 * so arguments built by `mathjsLib` (whose AST nodes are classes of that instance) match it.
 */
export function mathjsWith(configId: string): Rec {
  if (configId === 'default') return oracle;
  let m = instances.get(configId);
  if (m === undefined) {
    m = invokeMethod(mathjsModule, 'create', mathjsModule.all, CONFIGS[configId]) as Rec;
    instances.set(configId, m);
  }
  return m;
}

const libs = new Map<string, Lib>();

/**
 * The argument constructors of a mathjs instance with a config, so a `unit('2 m')` argument
 * carries the value type that config gives (as the native one built inside `runWithConfig`).
 */
export function mathjsLibWith(configId: string): Lib {
  if (configId === 'default') return mathjsLib;
  let lib = libs.get(configId);
  if (lib === undefined) {
    const ns = mathjsWith(configId);
    const call = (name: string, ...args: unknown[]): unknown => fnOf(ns, name)(...args);
    const RangeCtor = ns.Range as new (...a: unknown[]) => unknown;
    const ResultSetCtor = ns.ResultSet as new (...a: unknown[]) => unknown;
    lib = {
      side: 'mathjs',
      ns,
      bignumber: (v) => call('bignumber', v),
      fraction: (n, d) => (d === undefined ? call('fraction', n) : call('fraction', n, d)),
      complex: (re, im) => call('complex', re, im),
      unit: (text) => call('unit', text),
      dense: (data) => call('matrix', data, 'dense'),
      sparse: (data) => call('sparse', data),
      range: (start, end, step) => new RangeCtor(start, end, step ?? 1),
      index: (...args) => call('index', ...args),
      parse: (text) => call('parse', text),
      resultSet: (entries) => new ResultSetCtor(entries),
      call,
    };
    libs.set(configId, lib);
  }
  return lib;
}

const runWithConfig = native.runWithConfig as <T>(overlay: Rec, fn: () => T) => T;

/** Run a native computation under a config overlay (`runWithConfig`, #1819). */
export function nativeWith<T>(configId: string, fn: () => T): T {
  const overlay = CONFIGS[configId];
  return Object.keys(overlay).length === 0 ? fn() : runWithConfig(overlay, fn);
}

export const fnOf = (ns: Rec, name: string): AnyFn => {
  const f = ns[name];
  if (typeof f !== 'function') throw new TypeError(`${name} is not a function`);
  return f as AnyFn;
};

// ---------------------------------------------------------------------------
// Baselines and the gate
// ---------------------------------------------------------------------------

/** One keyed result of a check. */
export interface AuditEntry {
  readonly key: string;
  readonly cls: string;
  /** The reviewed verdict (`verdicts-2.ts`), or the default of the class. */
  readonly verdict?: string;
  readonly note?: string;
  readonly sample?: Readonly<Record<string, string>>;
}

export interface AuditBaseline {
  readonly description: string;
  readonly mathjsVersion: string;
  readonly counts: Record<string, number>;
  readonly entries: AuditEntry[];
}

/** Count entries per class (all entries, `ok` included). */
export function countClasses(entries: readonly AuditEntry[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of entries) out[e.cls] = (out[e.cls] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const byKey = (a: AuditEntry, b: AuditEntry): number =>
  a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

/** Verdicts that mean an audit entry has not been settled. */
export const OPEN_VERDICTS: ReadonlySet<string> = new Set([
  'gap',
  'probable-gap',
  'unreviewed',
  'needs-review',
  'other-package',
  'native-wrong',
]);

/**
 * Define the gate of one baseline file: write it under `NATIVE_PARITY_WRITE=1`, otherwise
 * require every entry to carry its baseline class (non-`ok` entries are stored; an `ok`
 * entry is absent). `okClasses` are the classes not stored (default `ok`).
 */
export function defineGate(
  name: string,
  description: string,
  produce: () => AuditEntry[],
  okClasses: readonly string[] = ['ok'],
  verdicts?: {
    exact: Readonly<Record<string, Verdict>>;
    patterns: ReadonlyArray<VerdictPattern>;
  }
): void {
  describe(`native parity (pass 2): ${name}`, () => {
    const entries = produce().sort(byKey);
    const stored = entries.filter((e) => !okClasses.includes(e.cls));
    const mathjsVersion = String(mathjsModule.version);

    it('produces unique keys', () => {
      expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
    });

    it('matches the committed baseline (a fix removes its entries)', () => {
      const current: AuditBaseline = {
        description,
        mathjsVersion,
        counts: countClasses(entries),
        entries: stored,
      };
      if (WRITE_MODE) {
        writeBaseline(name, current);
        return;
      }
      const base = readBaseline<AuditBaseline>(name);
      expect(base.mathjsVersion).toBe(mathjsVersion);
      const okClass = okClasses[0];
      const diffs = diffEntries(
        base.entries.map((e) => ({ key: e.key, cls: e.cls })),
        entries.map((e) => ({ key: e.key, cls: okClasses.includes(e.cls) ? okClass : e.cls })),
        okClass
      );
      expect(diffs, `${name}: fix the regression or regenerate the baseline`).toEqual([]);
      expect(countClasses(entries), `${name}: class counts`).toEqual(base.counts);
    });

    it('has no stale verdict (verdicts-2.ts)', () => {
      if (verdicts === undefined) return;
      expect(staleVerdicts(stored, verdicts.exact, verdicts.patterns)).toEqual([]);
    });

    it('has no open verdict', () => {
      const open = stored
        .filter((e) => e.verdict !== undefined && OPEN_VERDICTS.has(e.verdict))
        .map((e) => `${e.key}: ${e.verdict}`);
      expect(open, `${name}: settle these entries in verdicts-2.ts`).toEqual([]);
    });
  });
}

/** Verdict lookup: an exact key, then the first matching pattern. */
export interface Verdict {
  readonly verdict: string;
  readonly note: string;
}

/** A pattern verdict: the key pattern, the verdict, optionally a pattern the class must match. */
export type VerdictPattern = readonly [RegExp, Verdict] | readonly [RegExp, Verdict, RegExp];

export function verdictFor(
  key: string,
  cls: string,
  exact: Readonly<Record<string, Verdict>>,
  patterns: ReadonlyArray<VerdictPattern>
): Verdict | undefined {
  const hit = exact[key];
  if (hit !== undefined) return hit;
  for (const [re, v, clsRe] of patterns) {
    if (re.test(key) && (clsRe === undefined || clsRe.test(cls))) return v;
  }
  return undefined;
}

/**
 * Stale verdicts: an exact key without a stored (non-ok) entry, or a pattern that matches no
 * stored entry. A fix that removes an entry removes its verdict in the same change.
 */
export function staleVerdicts(
  stored: readonly AuditEntry[],
  exact: Readonly<Record<string, Verdict>>,
  patterns: ReadonlyArray<VerdictPattern>
): string[] {
  const keys = new Set(stored.map((e) => e.key));
  const out = Object.keys(exact).filter((k) => !keys.has(k));
  for (const [re, , clsRe] of patterns) {
    if (!stored.some((e) => re.test(e.key) && (clsRe === undefined || clsRe.test(e.cls)))) {
      out.push(String(re));
    }
  }
  return out;
}

/** The default verdict of a class without a reviewed one. */
export function defaultVerdict(cls: string): string | undefined {
  const last = cls.includes('->') ? cls.slice(cls.indexOf('->') + 2) : cls;
  if (last === 'native-missing') return 'gap';
  if (last === 'native-throws-other') return 'probable-gap';
  if (last === 'value-differs' || last === 'kind-differs') return 'unreviewed';
  return undefined;
}
