/**
 * Native parity, pass 2: the signature sweep of the first pass (`signatures.ts`, the same
 * targets and argument tuples) re-run under non-default configs, plus targeted expression
 * probes per config. Shared by the `config-sweep-*.test.ts` shards (one shard per group of
 * configs, each with its own baseline file).
 *
 * Only changes are stored: an entry `<config>|fn(sig)` has the class
 * `<default class>-><class under the config>` when the two differ (a call that works by
 * default but fails or changes kind under the config, or the reverse).
 *
 * mathjs runs as `create(all, config)`; native as `runWithConfig(config, ...)` (#1819).
 */
import {
  attempt,
  classifyPair,
  CONFIGS,
  defaultVerdict,
  defineGate,
  fnOf,
  isSandboxRefusal,
  mathjsLibWith,
  mathjsWith,
  nativeWith,
  verdictFor,
  type AuditEntry,
  type PairClass,
} from './audit2.js';
import { native, nativeLib, NONDETERMINISTIC, tuplesFor } from './harness.js';
import { HANGS, TARGETS } from './signatures.js';
import { CONFIG_PATTERNS, CONFIG_VERDICTS } from './verdicts-2.js';

const ORDER: readonly PairClass[] = [
  'native-missing',
  'native-throws-other',
  'value-differs',
  'kind-differs',
  'ok',
  'mathjs-throws-native-returns',
  'both-throw',
];
const worse = (a: PairClass, b: PairClass): PairClass =>
  ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b;

interface SigResult {
  readonly cls: PairClass;
  readonly args: string;
  readonly mathjs: string;
  readonly native: string;
}

/** The class of one signature under one config (worst over its tuples, as pass 1). */
function signatureClass(configId: string, name: string, sig: string): SigResult | undefined {
  const m = mathjsWith(configId);
  let best: SigResult | undefined;
  for (const tuple of tuplesFor(sig, name)) {
    const labels = tuple.map((t) => t.label);
    if (HANGS[name]?.skip(labels) === true) continue;
    const lib = mathjsLibWith(configId);
    const left = attempt(() => fnOf(m, name)(...tuple.map((s) => s.make(lib))));
    const right = attempt(() =>
      nativeWith(configId, () => fnOf(native, name)(...tuple.map((s) => s.make(nativeLib))))
    );
    const r = classifyPair(left, right, { shapeOnly: NONDETERMINISTIC.has(name) });
    if (best === undefined || worse(best.cls, r.cls) !== best.cls) {
      best = { cls: r.cls, args: labels.join(', '), mathjs: r.mathjs, native: r.native };
    }
  }
  return best;
}

/**
 * Expression probes: the questions of the audit brief per config. Under `number: 'BigNumber'`
 * do plain-number literals give BigNumbers; under `predictable: true` do the functions that
 * would leave the reals give NaN; under `matrix: 'Array'` do matrix-producing functions give
 * Arrays; under the tolerances do comparisons follow `relTol`/`absTol`.
 */
export const PROBES: Readonly<Record<string, readonly string[]>> = {
  BigNumber: [
    'sqrt(2)',
    'sin(1)',
    'exp(1)',
    'log(10)',
    'cbrt(2)',
    'atan2(1, 2)',
    'gamma(5.5)',
    'mean(1, 2, 4)',
    'median(1, 2, 4)',
    'std(1, 2, 4)',
    'variance(1, 2, 4)',
    'sum(1, 2, 3)',
    'prod(1, 2, 3)',
    'norm([3, 4])',
    'det([[1, 2], [3, 4]])',
    'inv([[1, 2], [3, 4]])',
    'zeros(2)',
    'ones(2)',
    'identity(2)',
    'range(1, 4)',
    'random()',
    'factorial(20)',
    'combinations(10, 3)',
    'hypot(3, 4)',
    'round(pi, 3)',
    '1 / 3',
    '0.1 + 0.2',
    'pi',
    'e',
    '2 ^ 0.5',
    '5 cm + 2 inch',
    'distance([0, 0], [3, 4])',
    'dot([1, 2], [3, 4])',
    'cross([1, 0, 0], [0, 1, 0])',
    'lusolve([[2, 0], [0, 2]], [1, 2])',
    'quantileSeq([1, 2, 3, 4], 0.5)',
    'erf(0.5)',
    'zeta(3)',
  ],
  Fraction: [
    '1 / 3 + 1 / 6',
    '0.1 + 0.2',
    'sqrt(4)',
    'mean(1, 2, 4)',
    'sum(1, 2, 3)',
    'det([[1, 2], [3, 4]])',
    'inv([[1, 2], [3, 4]])',
    'pow(2, 3)',
    'pow(2, -2)',
    'abs(-1 / 3)',
    'round(7 / 3)',
    'floor(7 / 3)',
    'mod(7, 3)',
    'gcd(12, 18)',
    'zeros(2)',
    'range(1, 4)',
    'lusolve([[2, 0], [0, 2]], [1, 2])',
    'median(1, 2, 4)',
    'max(1 / 3, 1 / 4)',
    '2 cm + 3 cm',
  ],
  bigint: [
    '2 ^ 70',
    '7 / 2',
    '7 mod 3',
    'gcd(12, 18)',
    'factorial(25)',
    'sum(1, 2, 3)',
    'prod(1, 2, 3)',
    'abs(-5)',
    'max(1, 5, 3)',
    'sqrt(16)',
    'zeros(2)',
    'range(1, 4)',
    'det([[1, 2], [3, 4]])',
    '2.5 + 1',
    'bitAnd(12, 10)',
    'leftShift(1, 70)',
    'isPrime(97)',
    'combinations(30, 15)',
  ],
  predictable: [
    'sqrt(-4)',
    'log(-1)',
    'log10(-1)',
    'log2(-1)',
    'log1p(-2)',
    'log(-1, 10)',
    'asin(2)',
    'acos(2)',
    'acosh(0.5)',
    'atanh(2)',
    'asec(0.5)',
    'acsc(0.5)',
    'acoth(0.5)',
    'asech(2)',
    'pow(-8, 1/3)',
    '(-8) ^ (1/3)',
    'nthRoot(-8, 3)',
    'cbrt(-8)',
    'sqrt([-4, 4])',
  ],
  'matrix:Array': [
    'zeros(2)',
    'ones(2, 2)',
    'identity(2)',
    'range(1, 4)',
    '1:4',
    'diag([1, 2])',
    'matrixFromFunction([2, 2], f(i) = i[1])',
    'matrixFromRows([1, 2], [3, 4])',
    'matrixFromColumns([1, 2], [3, 4])',
    'random([2])',
    'size([1, 2, 3])',
    'transpose([[1, 2]])',
    'concat([1], [2])',
    'reshape([1, 2, 3, 4], [2, 2])',
    'resize([1], [3])',
    'kron([1, 2], [1, 1])',
    'cross([1, 0, 0], [0, 1, 0])',
    'inv([[1, 2], [3, 4]])',
    'eigs([[2, 0], [0, 3]]).values',
    'fft([1, 0, 0, 0])',
    'sort([3, 1, 2])',
    'setUnion([1, 2], [2, 3])',
    'filter([1, 2, 3], f(x) = x > 1)',
    'map([1, 2], f(x) = x * 2)',
    '[1, 2] + [3, 4]',
    '[[1, 2], [3, 4]] * [1, 1]',
    'sqrtm([[4, 0], [0, 9]])',
    'expm([[0, 0], [0, 0]])',
  ],
  tolerance: [
    '1 == 1.0001',
    '1 == 1.01',
    'equal(1, 1.0001)',
    'compare(1, 1.0001)',
    'smaller(1, 1.0001)',
    'larger(1.0001, 1)',
    'unequal(1, 1.0001)',
    'isInteger(2.0001)',
    'round(2.4999999)',
    'floor(2.9999)',
    'ceil(2.0001)',
    'deepEqual([1, 2], [1, 2.0001])',
    'nearlyEqual(1, 1.0001)',
    'sign(0.0000001)',
    'isZero(0.0000001)',
    'isPositive(0.0000001)',
  ],
  'precision:20': [
    '1 / 3',
    'sqrt(2)',
    'pi',
    'e',
    'exp(1)',
    'sin(1)',
    'log(2)',
    'gamma(0.5)',
    'bignumber(1) / 7',
    'format(bignumber(1) / 3)',
  ],
};

const nativeEvaluate = fnOf(native, 'evaluate');

function probeEntries(configId: string): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const expr of PROBES[configId] ?? []) {
    const left = attempt(() => fnOf(mathjsWith(configId), 'evaluate')(expr));
    let right = attempt(() => nativeWith(configId, () => nativeEvaluate(expr, {})));
    // A function definition inside the probe is refused by the sandbox: use the unsafe runner.
    if (!right.ok && isSandboxRefusal(right.error)) {
      right = attempt(() => nativeWith(configId, () => nativeEvaluate(expr, {}, { unsafe: true })));
    }
    const r = classifyPair(left, right, { shapeOnly: /random/.test(expr) });
    const key = `probe|${configId}|${expr}`;
    const reviewed = verdictFor(key, r.cls, CONFIG_VERDICTS, CONFIG_PATTERNS);
    out.push({
      key,
      cls: r.cls,
      verdict: reviewed?.verdict ?? defaultVerdict(r.cls),
      note: reviewed?.note,
      sample: { mathjs: r.mathjs, native: r.native },
    });
  }
  return out;
}

/** The entries of one group of configs. */
function produce(configIds: readonly string[]): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const { name, signatures } of TARGETS) {
    for (const sig of signatures) {
      const base = signatureClass('default', name, sig);
      if (base === undefined) continue;
      for (const configId of configIds) {
        const now = signatureClass(configId, name, sig);
        if (now === undefined) continue;
        const changed = now.cls !== base.cls;
        const key = `${configId}|${name}(${sig})`;
        const cls = changed ? `${base.cls}->${now.cls}` : 'same-as-default';
        const reviewed = verdictFor(key, cls, CONFIG_VERDICTS, CONFIG_PATTERNS);
        out.push({
          key,
          cls,
          verdict: reviewed?.verdict ?? defaultVerdict(cls),
          note: reviewed?.note,
          sample: changed ? { args: now.args, mathjs: now.mathjs, native: now.native } : undefined,
        });
      }
    }
  }
  for (const configId of configIds) out.push(...probeEntries(configId));
  return out;
}

/**
 * The verdicts whose staleness this shard checks: exact keys of its configs, and patterns
 * that name one of its configs (a pattern that names no config may match either shard and
 * is not checked for staleness).
 */
function verdictsOf(configIds: readonly string[]): {
  exact: typeof CONFIG_VERDICTS;
  patterns: typeof CONFIG_PATTERNS;
} {
  const configOf = (key: string): string => {
    const parts = key.split('|');
    return parts[0] === 'probe' ? parts[1] : parts[0];
  };
  const exact = Object.fromEntries(
    Object.entries(CONFIG_VERDICTS).filter(([k]) => configIds.includes(configOf(k)))
  );
  const named = (re: RegExp): string[] =>
    Object.keys(CONFIGS).filter(
      (c) => re.source.includes(c.replace(':', '\\:')) || re.source.includes(c)
    );
  const patterns = CONFIG_PATTERNS.filter(([re]) => {
    const names = named(re);
    return names.length > 0 && names.every((c) => configIds.includes(c));
  });
  return { exact, patterns };
}

/** Define one shard: the configs it sweeps and its baseline file. */
export function defineConfigShard(baseline: string, configIds: readonly string[]): void {
  for (const c of configIds) {
    if (!Object.hasOwn(CONFIGS, c)) throw new Error(`config-sweep: unknown config ${c}`);
  }
  defineGate(
    baseline,
    `Native parity pass 2: the pass-1 signature tuples under ${configIds.join(', ')} ` +
      '(stored only where the class differs from the default config, as ' +
      '"<default>-><under config>"), plus expression probes per config ' +
      '(functions/tests/native-parity/config-sweep.ts).',
    () => produce(configIds),
    ['ok', 'same-as-default'],
    verdictsOf(configIds)
  );
}
