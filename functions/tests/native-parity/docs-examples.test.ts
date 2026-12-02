/**
 * Native parity, pass 2: mathjs's embedded documentation examples (`math.help(name).doc
 * .examples`, 926 expressions in 15.3.0, each one mathjs tells its users works).
 *
 * Every example runs on mathjs (`parser().evaluate`; the examples of one doc entry share a
 * parser, so later lines see earlier assignments) and natively (`evaluate(example, scope)`
 * with one scope object per doc entry; the default sandbox first, and the unsafe runner
 * `{ unsafe: true }` when the sandbox refuses: such examples are listed as `needs-unsafe`).
 *
 * - `eval|default|...`: the class under the default config.
 * - `eval|<config>|...`: stored only when the class under that config differs from the
 *   default class (`<default class>-><class>`), e.g. `ok->native-throws-other`.
 * - `print|...`: where mathjs parses the example, can native parse it, and print the tree
 *   with `toString()` and `toTex()` (a capability check; cosmetic differences are not gaps).
 * - `unsafe|...`: the example works natively only through `{ unsafe: true }` (#1824, S3).
 *
 * A random example (`random`, `pickRandom`, ...) is compared by kind and size only. Its
 * baseline entry keeps the class and the verdict, but not the drawn value, so two writes of
 * the baseline are byte-identical.
 */
import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  attempt,
  classifyPair,
  defaultVerdict,
  defineGate,
  fnOf,
  isSandboxRefusal,
  mathjsWith,
  nativeWith,
  verdictFor,
  type AuditEntry,
  type Outcome,
  type Rec,
} from './audit2.js';
import { native } from './harness.js';
import { EXAMPLE_PATTERNS, EXAMPLE_VERDICTS } from './verdicts-2.js';

interface DocEntry {
  readonly name: string;
  readonly examples?: readonly string[];
}

const require = createRequire(import.meta.url);
const mathjsRoot = dirname(require.resolve('mathjs/package.json'));
const docsModule = (await import(
  pathToFileURL(join(mathjsRoot, 'lib/esm/expression/embeddedDocs/embeddedDocs.js')).href
)) as { embeddedDocs: Record<string, DocEntry> };

/** The doc entries (sorted by name) and their examples. */
export const DOCS: ReadonlyArray<readonly [string, readonly string[]]> = Object.keys(
  docsModule.embeddedDocs
)
  .sort()
  .map((name) => [name, docsModule.embeddedDocs[name].examples ?? []] as const);

/**
 * Doc entries that are not run, with the reason: their examples change process-wide native
 * state (the config, the unit registry, the scope of every expression). Their capability is
 * measured by `features.test.ts` (config, import, createUnit) and `class-behaviour.test.ts`.
 */
const NOT_RUN: Readonly<Record<string, string>> = {
  config: 'config({...}) changes the process-wide native config; features.test.ts config.*',
  import: 'import is not native (#1823); features.test.ts import.*',
  createUnit:
    'native createUnit writes the shared unit registry; class-behaviour unit.createUnit.*',
};

const RANDOM = /random|pickRandom/;

/**
 * The sample text of a random example that returns a value. The value changes from run to
 * run, so the baseline records this text instead. An error text does not change, so the
 * baseline keeps it.
 */
const RANDOM_SAMPLE = '<random draw: value not recorded>';

/** The configs the examples run under (the task's list; the others are config-sweep's). */
const DOC_CONFIGS = ['default', 'BigNumber', 'Fraction', 'bigint', 'matrix:Array'] as const;

const nativeEvaluate = fnOf(native, 'evaluate');
const nativeParse = fnOf(native, 'parse');

interface Run {
  readonly outcome: Outcome;
  readonly unsafe: boolean;
}

function runMathjs(configId: string, examples: readonly string[]): Outcome[] {
  const p = fnOf(mathjsWith(configId), 'parser')() as { evaluate(e: string): unknown };
  return examples.map((ex) => attempt(() => p.evaluate(ex)));
}

function runNative(configId: string, examples: readonly string[]): Run[] {
  const scope: Rec = {};
  return examples.map((ex) => {
    const safe = attempt(() => nativeWith(configId, () => nativeEvaluate(ex, scope)));
    if (safe.ok) return { outcome: safe, unsafe: false };
    // Any refusal of the default runner (the sandbox, or a name EXPRESSION_SCOPE_OMIT removes):
    // retry on the unsafe runner, which holds every name.
    const unsafe = attempt(() =>
      nativeWith(configId, () => nativeEvaluate(ex, scope, { unsafe: true }))
    );
    if (unsafe.ok) return { outcome: unsafe, unsafe: true };
    // When the sandbox refused and the unsafe runner fails for another reason, that reason
    // is the finding (e.g. `x = cos(angle)` under a config where cos fails).
    const real = isSandboxRefusal(safe.error) && !isSandboxRefusal(unsafe.error);
    return { outcome: real ? unsafe : safe, unsafe: false };
  });
}

/** `native-refused`: the sandbox refuses the example even on the unsafe runner. */
function evalClass(
  left: Outcome,
  right: Run,
  example: string
): { cls: string; mathjs: string; native: string } {
  const random = RANDOM.test(example);
  const pair = classifyPair(left, right.outcome, { shapeOnly: random });
  const r = random
    ? {
        ...pair,
        mathjs: left.ok ? RANDOM_SAMPLE : pair.mathjs,
        native: right.outcome.ok ? RANDOM_SAMPLE : pair.native,
      }
    : pair;
  if (!right.outcome.ok && isSandboxRefusal(right.outcome.error) && left.ok) {
    return { ...r, cls: 'native-refused' };
  }
  return r;
}

function printClass(example: string): { cls: string; note?: string } {
  const m = attempt(() => fnOf(mathjsWith('default'), 'parse')(example));
  if (!m.ok) return { cls: 'mathjs-cannot-parse' };
  const n = attempt(() => nativeParse(example));
  if (!n.ok) return { cls: 'native-cannot-parse', note: String((n.error as Error).message) };
  for (const method of ['toString', 'toTex'] as const) {
    const a = attempt(() => (m.value as Record<string, () => string>)[method]());
    if (!a.ok) continue;
    const b = attempt(() => (n.value as Record<string, () => string>)[method]());
    if (!b.ok) return { cls: `native-cannot-${method}`, note: String((b.error as Error).message) };
    if (typeof b.value !== 'string') return { cls: `native-${method}-not-string` };
  }
  return { cls: 'ok' };
}

function produce(): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const [doc, examples] of DOCS) {
    if (Object.hasOwn(NOT_RUN, doc)) {
      examples.forEach((ex, i) =>
        out.push({ key: `eval|default|${doc}#${i}: ${ex}`, cls: 'not-run', note: NOT_RUN[doc] })
      );
      continue;
    }
    const defaults: string[] = [];
    for (const configId of DOC_CONFIGS) {
      const left = runMathjs(configId, examples);
      const right = runNative(configId, examples);
      examples.forEach((ex, i) => {
        const r = evalClass(left[i], right[i], ex);
        const id = `${doc}#${i}: ${ex}`;
        if (configId === 'default') {
          defaults.push(r.cls);
          const key = `eval|default|${id}`;
          const reviewed = verdictFor(key, r.cls, EXAMPLE_VERDICTS, EXAMPLE_PATTERNS);
          out.push({
            key,
            cls: r.cls,
            verdict: reviewed?.verdict ?? defaultVerdict(r.cls),
            note: reviewed?.note,
            sample: { mathjs: r.mathjs, native: r.native },
          });
          if (right[i].unsafe && right[i].outcome.ok) {
            out.push({ key: `unsafe|${id}`, cls: 'needs-unsafe', verdict: 'by-design' });
          }
          return;
        }
        const before = defaults[i];
        const cls = before === r.cls ? 'same-as-default' : `${before}->${r.cls}`;
        const key = `eval|${configId}|${id}`;
        const reviewed = verdictFor(key, cls, EXAMPLE_VERDICTS, EXAMPLE_PATTERNS);
        out.push({
          key,
          cls,
          verdict: reviewed?.verdict ?? defaultVerdict(cls),
          note: reviewed?.note,
          sample: cls === 'same-as-default' ? undefined : { mathjs: r.mathjs, native: r.native },
        });
      });
    }
    examples.forEach((ex, i) => {
      const p = printClass(ex);
      out.push({ key: `print|${doc}#${i}: ${ex}`, cls: p.cls, note: p.note });
    });
  }
  return out;
}

/** The audit entries: one run feeds the gate and the stability test. */
const ENTRIES = produce();

describe('native parity (pass 2): docs-examples baseline stability', () => {
  it('records no sampled value of a random example', () => {
    const sampled = ENTRIES.filter((e) => RANDOM.test(e.key)).flatMap((e) =>
      Object.entries(e.sample ?? {})
        .filter(([, text]) => !/Error/.test(text) && text !== RANDOM_SAMPLE)
        .map(([side, text]) => `${e.key} [${side}] ${text}`)
    );
    expect(sampled).toEqual([]);
  });
});

defineGate(
  'docs-examples',
  'Native parity pass 2: the mathjs 15.3.0 embedded documentation examples, evaluated on ' +
    'both sides under the default config and (as changes of class) under ' +
    DOC_CONFIGS.filter((c) => c !== 'default').join(', ') +
    '; plus parse/print capability. functions/tests/native-parity/docs-examples.test.ts.',
  () => ENTRIES,
  ['ok', 'same-as-default'],
  { exact: EXAMPLE_VERDICTS, patterns: EXAMPLE_PATTERNS }
);
