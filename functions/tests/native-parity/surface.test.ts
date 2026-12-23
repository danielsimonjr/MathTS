import { describe, it, expect } from 'vitest';
import { EXPRESSION_SCOPE_OMIT } from '@danielsimonjr/mathts-expression';
import { chainableNamespace } from '../../src/support/evaluate.js';
import {
  byKey,
  countBy,
  native,
  nativeOwner,
  normalize,
  oracle,
  oracleExports,
  readBaseline,
  sameNorm,
  showNorm,
  writeBaseline,
  WRITE_MODE,
} from './harness.js';

/**
 * Native parity, name and surface level. Each mathjs name is classified once:
 *
 * - `native`: a native package exports the same name (or the expression resolves it).
 * - `alias`: native has it under a documented other name.
 * - `by-design`: a documented decision keeps it off the native packages; `ref` names it.
 * - `missing`: no native way to reach it: a gap.
 *
 * Decisions (see `docs/migration-guide.md`, "Native packages vs mathjs 15.3.0: what lives
 * where", and `docs/archive/plans/2026-11-25-mathjs-parity-plan.md` G12/G13/G16):
 */
const DECIDED: Readonly<Record<string, { status: 'alias' | 'by-design'; ref: string }>> = {
  Index: { status: 'alias', ref: 'MatrixIndex on functions (#1818)' },
  E: { status: 'alias', ref: 'e on core and in expressions (#1571, report 2026-11-27)' },
  PI: { status: 'alias', ref: 'pi on core and in expressions (#1571, report 2026-11-27)' },
  all: { status: 'by-design', ref: 'stays on compat (#1823)' },
  import: { status: 'by-design', ref: 'instance import() stays on compat (#1823)' },
  on: { status: 'by-design', ref: 'config events stay on compat (#1823, #1568)' },
  off: { status: 'by-design', ref: 'config events stay on compat (#1823, #1568)' },
  once: { status: 'by-design', ref: 'config events stay on compat (#1823, #1568)' },
  emit: { status: 'by-design', ref: 'config events stay on compat (#1823, #1568)' },
  expression: {
    status: 'by-design',
    ref: 'mathWithTransform as one object stays on compat (#1823, G13)',
  },
  version: { status: 'by-design', ref: 'core VERSION is the MathTS version (#1824, G16)' },
  true: { status: 'by-design', ref: 'JS literal, not exported (#1571, #1824)' },
  false: { status: 'by-design', ref: 'JS literal, not exported (#1571, #1824)' },
  null: { status: 'by-design', ref: 'JS literal, not exported (#1571, #1824)' },
  NaN: { status: 'by-design', ref: 'JS global, not exported (#1571, #1824)' },
  Infinity: { status: 'by-design', ref: 'JS global, not exported (#1571, #1824)' },
  _true: { status: 'by-design', ref: 'underscored aliases stay on compat (#1824)' },
  _false: { status: 'by-design', ref: 'underscored aliases stay on compat (#1824)' },
  _null: { status: 'by-design', ref: 'underscored aliases stay on compat (#1824)' },
  _NaN: { status: 'by-design', ref: 'underscored aliases stay on compat (#1824)' },
  _Infinity: { status: 'by-design', ref: 'underscored aliases stay on compat (#1824)' },
};

const ALIAS_TARGET: Readonly<Record<string, string>> = { Index: 'MatrixIndex', E: 'e', PI: 'pi' };

interface NameEntry {
  readonly name: string;
  readonly group: string;
  readonly status: 'native' | 'alias' | 'by-design' | 'missing';
  readonly ref?: string;
}

function classifyName(name: string, group: string): NameEntry {
  const decided = DECIDED[name];
  if (decided !== undefined) {
    const target = ALIAS_TARGET[name];
    if (decided.status === 'alias' && (target === undefined || native[target] === undefined)) {
      return { name, group, status: 'missing', ref: decided.ref };
    }
    return { name, group, status: decided.status, ref: decided.ref };
  }
  if (Object.hasOwn(native, name)) return { name, group, status: 'native' };
  if (group === 'dependencies') {
    return { name, group, status: 'by-design', ref: 'dependency bundles stay on compat (#1823)' };
  }
  if (group === 'factory') {
    return { name, group, status: 'by-design', ref: 'create* factories stay on compat (#1823)' };
  }
  return { name, group, status: 'missing' };
}

function groupOf(name: string, value: unknown): string {
  if (name.endsWith('Dependencies') && typeof value === 'object') return 'dependencies';
  if (typeof value === 'function' && (value as { isFactory?: unknown }).isFactory === true) {
    return 'factory';
  }
  if (typeof value === 'function') {
    return /^[A-Z]/.test(name) && (value as { prototype?: unknown }).prototype !== undefined
      ? 'class'
      : 'function';
  }
  return 'constant';
}

// ---------------------------------------------------------------------------
// Expression names
// ---------------------------------------------------------------------------

/** Native expression evaluate, the function the expression checks call. */
const nativeEvaluate = native.evaluate as (expr: string) => unknown;
const oracleEvaluate = oracle.evaluate as (expr: string) => unknown;
const mathWithTransform = (oracle.expression as { mathWithTransform: Record<string, unknown> })
  .mathWithTransform;

function attempt(f: () => unknown): { ok: true; value: unknown } | { ok: false; message: string } {
  try {
    return { ok: true, value: f() };
  } catch (error) {
    return { ok: false, message: String((error as Error).message).slice(0, 100) };
  }
}

interface ExpressionEntry {
  readonly name: string;
  readonly status: 'native' | 'alias' | 'by-design' | 'missing' | 'value-differs';
  readonly ref?: string;
  readonly note?: string;
}

/**
 * The names `mathWithTransform` holds that native `evaluate(name)` resolves. A constant is
 * compared by value as well: the lowercase native name is tried for `E` / `PI`.
 */
/**
 * Names that native exports but deliberately keeps out of the expression scope, and why.
 * `reviver` is a `JSON.parse` callback, not a math function; mathjs lets an expression call it,
 * which would let an expression build host objects (parsers, nodes) from strings. Native is
 * stricter (docs/expressions/security.md, "What expressions can do"; #1860 work package 7).
 */
const EXPRESSION_DECIDED: Readonly<Record<string, string>> = {
  reviver:
    'JSON reviver stays out of the expression scope (native stricter; docs/expressions/security.md, #1860)',
};

/** Names whose value deliberately differs in a native expression, and why. */
const EXPRESSION_VALUE_DECIDED: Readonly<Record<string, string>> = {
  coulomb:
    'the unit of charge in a native expression; the Coulomb constant is coulombConstant (#1711)',
};

function classifyExpressionName(name: string): ExpressionEntry {
  const mathjs = attempt(() => oracleEvaluate(name));
  const outside = EXPRESSION_DECIDED[name];
  if (outside !== undefined && !attempt(() => nativeEvaluate(name)).ok) {
    return { name, status: 'by-design', ref: outside };
  }
  if (EXPRESSION_SCOPE_OMIT.has(name)) {
    return {
      name,
      status: 'by-design',
      ref: 'refused by the native expression sandbox (#1824; plan S3); mathjs 15.3.0 resolves it',
    };
  }
  const decided = DECIDED[name];
  const target = ALIAS_TARGET[name] ?? name;
  const here = attempt(() => nativeEvaluate(target));
  if (!here.ok) {
    if (decided?.status === 'by-design') return { name, status: 'by-design', ref: decided.ref };
    if (!mathjs.ok) return { name, status: 'native', note: 'neither side evaluates the bare name' };
    return { name, status: 'missing', note: here.message };
  }
  const status = target === name ? 'native' : 'alias';
  if (mathjs.ok && typeof mathjs.value !== 'function') {
    const a = normalize(mathjs.value);
    const b = normalize(here.value);
    if (!sameNorm(a, b)) {
      const reason = EXPRESSION_VALUE_DECIDED[name];
      if (reason !== undefined) return { name, status: 'by-design', ref: reason };
      return {
        name,
        status: 'value-differs',
        note: `mathjs ${showNorm(a)}, native ${showNorm(b)}`,
      };
    }
  }
  return status === 'alias' ? { name, status, ref: decided?.ref } : { name, status };
}

// ---------------------------------------------------------------------------
// Class surfaces
// ---------------------------------------------------------------------------

type Rec = Record<string, unknown>;

/** Public member names of an instance: its own keys plus its prototype chain. */
function protoNames(instance: unknown): Set<string> {
  const out = new Set<string>();
  for (const n of Object.keys(instance as object)) if (!n.startsWith('_')) out.add(n);
  let p = Object.getPrototypeOf(instance) as object | null;
  while (p !== null && p !== Object.prototype && p !== Function.prototype) {
    for (const n of Object.getOwnPropertyNames(p))
      if (!n.startsWith('_') && n !== 'constructor') out.add(n);
    p = Object.getPrototypeOf(p) as object | null;
  }
  return out;
}

const STATIC_SKIP = new Set(['length', 'name', 'prototype', 'arguments', 'caller']);
function staticNames(cls: unknown): Set<string> {
  const out = new Set<string>();
  if (typeof cls !== 'function') return out;
  for (const n of Object.getOwnPropertyNames(cls))
    if (!n.startsWith('_') && !STATIC_SKIP.has(n)) out.add(n);
  return out;
}

const call = (ns: Rec, name: string, ...args: unknown[]): unknown =>
  (ns[name] as (...a: unknown[]) => unknown)(...args);
const make = (ns: Rec, name: string, ...args: unknown[]): unknown =>
  new (ns[name] as new (...a: unknown[]) => unknown)(...args);

const NODE_CLASSES = [
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'Node',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
];

/**
 * The classes compared: a sample instance (built through each side's public constructor
 * function) for the prototype names, and the exported class for the static names.
 */
const SURFACES: ReadonlyArray<{
  readonly surface: string;
  readonly nativeClass: string;
  readonly instance: (ns: Rec) => unknown;
  readonly ref?: string;
}> = [
  { surface: 'Complex', nativeClass: 'Complex', instance: (ns) => call(ns, 'complex', 1, 2) },
  { surface: 'Fraction', nativeClass: 'Fraction', instance: (ns) => call(ns, 'fraction', 1, 2) },
  {
    surface: 'BigNumber',
    nativeClass: 'BigNumber',
    instance: (ns) => call(ns, 'bignumber', '2'),
    ref: 'core decimal, not decimal.js (#1824)',
  },
  { surface: 'Unit', nativeClass: 'Unit', instance: (ns) => call(ns, 'unit', '2 m') },
  {
    surface: 'DenseMatrix',
    nativeClass: 'DenseMatrix',
    instance: (ns) => call(ns, 'matrix', [1, 2]),
  },
  {
    surface: 'SparseMatrix',
    nativeClass: 'SparseMatrix',
    instance: (ns) =>
      call(ns, 'sparse', [
        [1, 0],
        [0, 2],
      ]),
  },
  { surface: 'Range', nativeClass: 'Range', instance: (ns) => make(ns, 'Range', 0, 3, 1) },
  { surface: 'Index', nativeClass: 'MatrixIndex', instance: (ns) => call(ns, 'index', 0) },
  { surface: 'ResultSet', nativeClass: 'ResultSet', instance: (ns) => make(ns, 'ResultSet', [1]) },
  { surface: 'Chain', nativeClass: 'Chain', instance: (ns) => call(ns, 'chain', 2) },
  { surface: 'Parser', nativeClass: 'Parser', instance: (ns) => call(ns, 'parser') },
  { surface: 'Help', nativeClass: 'Help', instance: (ns) => call(ns, 'help', 'sin') },
  ...NODE_CLASSES.map((cls) => ({
    surface: cls,
    nativeClass: cls,
    instance: (ns: Rec): unknown => Object.create((ns[cls] as { prototype: object }).prototype),
  })),
];

interface SurfaceEntry {
  readonly surface: string;
  readonly side: 'prototype' | 'static';
  readonly name: string;
  readonly status: 'missing' | 'by-design' | 'alias';
  readonly ref?: string;
}

/**
 * Why a mathjs `Chain` member is no native chain method, or `undefined` when it should be one.
 * mathjs proxies every name of its instance; a constant or a class resolves to a member that
 * is no function of the chain value (`chain(2).pi` is undefined, `chain(2).Range()` throws).
 * Native proxies every public function (#1860 work package 7).
 */
function chainNonMethod(name: string): string | undefined {
  const value = oracle[name];
  if (DECIDED[name]?.status === 'by-design' || ['create', 'factory'].includes(name)) {
    return 'instance machinery or literal, stays on compat (#1823)';
  }
  if (typeof value !== 'function') return 'a constant, not a function of the chain value (#1860)';
  if (/^[A-Z]/.test(name)) return 'a class, not a function of the chain value (#1860)';
  return undefined;
}

/**
 * Class members that native offers under another name or in another form (#1860). Parity is
 * capability: the entry is `alias` while its target exists natively, a member of the native
 * instance (`member`) or a native export (`export`); without its target it counts as missing.
 */
const MEMBER_ALIAS: Readonly<
  Record<
    string,
    {
      readonly member?: string;
      readonly export?: string;
      /** The native member of the same name means something else (it is no counterpart). */
      readonly shadowed?: true;
      readonly ref: string;
    }
  >
> = {
  'DenseMatrix.prototype.rows': {
    member: 'rowList',
    shadowed: true,
    ref:
      'rowList(): the 1 x n row matrices; the native getter rows is the row count, which ' +
      "core's isMatrix duck typing reads (#1860)",
  },
  'Fraction.prototype.s': {
    member: 'sign',
    ref: 'sign(): the number -1, 0 or 1 (fraction.js s is the bigint -1n or 1n) (#1860)',
  },
  'Fraction.prototype.n': {
    member: 'numerator',
    ref: 'numerator: the signed bigint numerator; abs().numerator is fraction.js n (#1860)',
  },
  'Fraction.prototype.d': { member: 'denominator', ref: 'denominator: the bigint (#1860)' },
  'Fraction.prototype.gt': { member: 'greaterThan', ref: 'greaterThan (#1860)' },
  'Fraction.prototype.gte': { member: 'greaterThanOrEqual', ref: 'greaterThanOrEqual (#1860)' },
  'Fraction.prototype.lt': { member: 'lessThan', ref: 'lessThan (#1860)' },
  'Fraction.prototype.lte': { member: 'lessThanOrEqual', ref: 'lessThanOrEqual (#1860)' },
  'Fraction.prototype.lcm': {
    export: 'lcm',
    ref: 'lcm(a, b) of functions takes Fractions: lcm(a, c) / gcd(b, d) (#1860)',
  },
};

function memberEntry(
  surface: string,
  side: 'prototype' | 'static',
  name: string,
  mine: ReadonlySet<string>,
  fallback: SurfaceEntry
): SurfaceEntry {
  const alias = MEMBER_ALIAS[`${surface}.${side}.${name}`];
  if (alias === undefined) return fallback;
  const found =
    (alias.member !== undefined && mine.has(alias.member)) ||
    (alias.export !== undefined && native[alias.export] !== undefined);
  return found ? { surface, side, name, status: 'alias', ref: alias.ref } : fallback;
}

function surfaceGaps(): { entries: SurfaceEntry[]; extra: Record<string, number> } {
  const entries: SurfaceEntry[] = [];
  const extra: Record<string, number> = {};
  for (const s of SURFACES) {
    const status = s.ref === undefined ? 'missing' : 'by-design';
    const mine = protoNames(s.instance(native));
    const theirs = protoNames(s.instance(oracle));
    for (const n of [...theirs].sort()) {
      if (mine.has(n) && MEMBER_ALIAS[`${s.surface}.prototype.${n}`]?.shadowed !== true) continue;
      const chainRef = s.surface === 'Chain' ? chainNonMethod(n) : undefined;
      entries.push(
        chainRef === undefined
          ? memberEntry(s.surface, 'prototype', n, mine, {
              surface: s.surface,
              side: 'prototype',
              name: n,
              status,
              ref: s.ref,
            })
          : { surface: s.surface, side: 'prototype', name: n, status: 'by-design', ref: chainRef }
      );
    }
    const mineStatic = staticNames(native[s.nativeClass]);
    const theirStatic = staticNames(oracle[s.surface] ?? oracleExports[s.surface]);
    for (const n of [...theirStatic].sort()) {
      if (!mineStatic.has(n))
        entries.push(
          memberEntry(s.surface, 'static', n, mineStatic, {
            surface: s.surface,
            side: 'static',
            name: n,
            status,
            ref: s.ref,
          })
        );
    }
    // The Chain extras grow with each native function, so a count conflicts between parallel
    // changes. The test of `chainExtras` pins those names instead.
    if (s.surface !== 'Chain') extra[s.surface] = [...mine].filter((n) => !theirs.has(n)).length;
  }
  return { entries, extra };
}

// ---------------------------------------------------------------------------
// Chain extras
// ---------------------------------------------------------------------------

/**
 * Native `Chain` members that mathjs lacks and that are no chainable native function, with
 * the reason. Each other extra must be a chainable native function.
 */
const CHAIN_OTHER_EXTRAS: ReadonlySet<string> = new Set([
  // An own method of the native Chain class.
  'pipe',
  // Members of the factory scope that the Chain class proxies when it is built.
  'createDenseMatrix',
  'createSparseMatrix',
  'math',
  'mathWithTransform',
  'nodeOperations',
  'simplifyUtil',
]);

/**
 * True for a name that the native `chain` proxies as a method: the rule of
 * `src/support/native-chain.ts` (a function, not a class, not a factory constructor and
 * not `isChain`).
 */
function isChainableFunction(name: string, value: unknown): boolean {
  return (
    typeof value === 'function' &&
    !/^[A-Z]/.test(name) &&
    !name.startsWith('create') &&
    !name.startsWith('factory_') &&
    name !== 'isChain'
  );
}

/** The native `Chain` members, and the sorted members that the mathjs `Chain` lacks. */
function chainExtras(): { extras: string[]; members: Set<string> } {
  const chainOf = (ns: Rec): Set<string> => protoNames(call(ns, 'chain', 2));
  const members = chainOf(native);
  const theirs = chainOf(oracle);
  return { extras: [...members].filter((n) => !theirs.has(n)).sort(), members };
}

// ---------------------------------------------------------------------------
// Baseline
// ---------------------------------------------------------------------------

interface SurfaceBaseline {
  readonly description: string;
  readonly counts: Record<string, Record<string, number>>;
  readonly instanceNames: NameEntry[];
  readonly exports: NameEntry[];
  readonly expression: ExpressionEntry[];
  readonly classes: SurfaceEntry[];
  readonly nativeExtraPrototypeNames: Record<string, number>;
}

const NAME = 'surface';

describe('native parity: names and class surfaces', () => {
  const instanceAll = Object.keys(oracle)
    .sort()
    .map((n) => classifyName(n, groupOf(n, oracle[n])));
  const exportsAll = Object.keys(oracleExports)
    .sort()
    .map((n) => classifyName(n, groupOf(n, oracleExports[n])));
  const expressionAll = Object.keys(mathWithTransform).sort().map(classifyExpressionName);
  const classes = surfaceGaps();

  const current: SurfaceBaseline = {
    description:
      'Native parity, names and class surfaces (functions/tests/native-parity/surface.test.ts). ' +
      'Only entries that are not native are listed; counts cover every name.',
    counts: {
      instanceNames: countBy(instanceAll, (e) => e.status),
      exports: countBy(exportsAll, (e) => `${e.group}:${e.status}`),
      expression: countBy(expressionAll, (e) => e.status),
      classes: countBy(classes.entries, (e) => `${e.surface}:${e.status}`),
    },
    instanceNames: instanceAll.filter((e) => e.status !== 'native'),
    exports: exportsAll.filter(
      (e) => e.status !== 'native' && e.group !== 'dependencies' && e.group !== 'factory'
    ),
    expression: expressionAll.filter((e) => e.status !== 'native'),
    classes: classes.entries.sort(byKey((e) => `${e.surface}.${e.side}.${e.name}`)),
    nativeExtraPrototypeNames: classes.extra,
  };

  it('every mathjs name has a native owner, a documented alias or a decision', () => {
    for (const e of instanceAll) {
      if (e.status === 'native') expect(nativeOwner(e.name), e.name).toBeDefined();
    }
  });

  it('matches the committed baseline (a fix removes its entries)', () => {
    if (WRITE_MODE) {
      writeBaseline(NAME, current);
      return;
    }
    const base = readBaseline<SurfaceBaseline>(NAME);
    expect(current.instanceNames).toEqual(base.instanceNames);
    expect(current.exports).toEqual(base.exports);
    expect(current.expression).toEqual(base.expression);
    expect(current.classes).toEqual(base.classes);
    expect(current.counts).toEqual(base.counts);
  });

  it('the baseline holds no Chain extra count (chainExtras pins the names)', () => {
    expect(Object.keys(current.nativeExtraPrototypeNames)).not.toContain('Chain');
    expect(
      Object.keys(readBaseline<SurfaceBaseline>(NAME).nativeExtraPrototypeNames)
    ).not.toContain('Chain');
  });

  it('the native Chain extras are the chainable native functions, and each such function is a method', () => {
    const { extras, members } = chainExtras();
    expect(extras.filter((n) => !isChainableFunction(n, native[n]))).toEqual(
      [...CHAIN_OTHER_EXTRAS].sort()
    );
    const ns = chainableNamespace();
    expect(Object.keys(ns).filter((n) => isChainableFunction(n, ns[n]) && !members.has(n))).toEqual(
      []
    );
  });
});
