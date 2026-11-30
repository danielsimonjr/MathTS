/**
 * #1786 (and rows 1 and 6 of #1843): the parser, `evaluate`, `compile`, `parser()` and the
 * AST nodes of compat against the real mathjs 15.3.0 package, consulted at run time. Every
 * case runs the same call on the oracle and on compat, on a `create(all)` instance and on
 * the named exports, and compares what a caller can observe.
 *
 * Two sweeps run over a generated corpus (`issue-1786-corpus.ts`):
 *
 * - STRUCTURE, over every expression: the node type, `toString` / `toTex` under every
 *   `parenthesis` and `implicit` option, `toHTML`, `toJSON` and the `reviver` round trip,
 *   `clone`, `cloneDeep`, `equals`, `map`, `forEach`, `transform`, `traverse`, `filter`,
 *   and a parse error whole (constructor, prototype, `name`, `message`, own properties
 *   such as `char`).
 * - EVALUATION, over the expressions whose operands are numbers, booleans, strings and
 *   numeric Arrays: `evaluate` with an object scope, a `Map` scope and no scope,
 *   `compile().evaluate`, `node.compile().evaluate`, `node.evaluate()` and
 *   `parser().evaluate`, each with the scope that the call leaves behind.
 *
 * What the evaluation sweep leaves to other issues is stated where it is applied
 * ({@link evaluationError}, {@link FUNCTION_LEVEL}): the signature text of a
 * typed-function dispatch error, and operators applied to a Unit, a Complex or a Matrix
 * of another shape, where the called function (not the expression machinery) differs.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../src/index.js';
import {
  ALL_OPERANDS,
  SCALAR_OPERANDS,
  SEEDS,
  generate,
  numberLiterals,
} from './issue-1786-corpus.js';

interface CompiledLike {
  evaluate(scope?: unknown): unknown;
}
type NodeCallback<R> = (node: NodeLike, path: string, parent: NodeLike) => R;
interface NodeLike {
  type: string;
  name?: string;
  isSymbolNode?: boolean;
  isConstantNode?: boolean;
  toString(options?: object): string;
  toTex(options?: object): string;
  toHTML(options?: object): string;
  clone(): NodeLike;
  cloneDeep(): NodeLike;
  equals(other: unknown): boolean;
  map(callback: NodeCallback<NodeLike>): NodeLike;
  forEach(callback: NodeCallback<void>): void;
  transform(callback: NodeCallback<NodeLike>): NodeLike;
  traverse(callback: (node: NodeLike, path: string | null, parent: NodeLike | null) => void): void;
  filter(callback: (node: NodeLike) => boolean): NodeLike[];
  compile(): CompiledLike;
  evaluate(scope?: unknown): unknown;
}
interface ParserLike {
  scope: unknown;
  evaluate(expr: unknown): unknown;
  get(name: string): unknown;
  getAll(): Record<string, unknown>;
  getAllAsMap(): Map<string, unknown>;
  set(name: string, value: unknown): unknown;
  remove(name: string): unknown;
  clear(): unknown;
  toJSON(): unknown;
}
type Check = (value: unknown) => boolean;
type NodeConstructor = new (...args: unknown[]) => NodeLike;
/** The surface the cases call. mathjs and compat take the same calls. */
interface Lib {
  parse(...args: unknown[]): NodeLike;
  evaluate(...args: unknown[]): unknown;
  compile(...args: unknown[]): CompiledLike;
  parser(...args: unknown[]): ParserLike;
  help(...args: unknown[]): { toString(): string; toJSON(): unknown };
  reviver(key: string, value: unknown): unknown;
  unit(...args: unknown[]): unknown;
  matrix(data: unknown): unknown;
  complex(re: number, im: number): unknown;
  bignumber(value: string): unknown;
  fraction(n: number, d: number): unknown;
  isNode: Check;
  isResultSet: Check;
  isMatrix: Check;
  isBigNumber: Check;
  isFraction: Check;
  isComplex: Check;
  isUnit: Check;
  isRange: Check;
  isIndex: Check;
  isHelp: Check;
  isChain: Check;
  Parser: (new () => ParserLike) & { fromJSON(json: unknown): ParserLike };
  ConstantNode: NodeConstructor;
  [name: string]: unknown;
}

const SURFACES: Record<'instance' | 'named', { oracle: Lib; subject: Lib }> = {
  instance: {
    oracle: mathjs.create(mathjs.all) as unknown as Lib,
    subject: compat.create(compat.all) as unknown as Lib,
  },
  named: { oracle: mathjs as unknown as Lib, subject: compat as unknown as Lib },
};
const surfaceNames = Object.keys(SURFACES) as (keyof typeof SURFACES)[];

const PLAIN_ERROR_PROTOTYPES: readonly object[] = [
  Error.prototype,
  SyntaxError.prototype,
  TypeError.prototype,
  RangeError.prototype,
  ReferenceError.prototype,
];

/**
 * The own fields of an error that the engine adds where it was thrown: `stack` (V8 and
 * JavaScriptCore) and the source position of JavaScriptCore (`bun test`). They name a file
 * and line of the library that threw, not an observable of the call.
 */
const ENGINE_ERROR_FIELDS: ReadonlySet<string> = new Set([
  'stack',
  'line',
  'column',
  'sourceURL',
  'originalLine',
  'originalColumn',
]);

/** Everything of an error that a caller can observe, except the engine's location fields. */
function exactError(error: unknown): string {
  if (!(error instanceof Error)) return 'THROW non-error ' + String(error);
  const own: Record<string, unknown> = {};
  for (const key of Object.getOwnPropertyNames(error).sort()) {
    if (ENGINE_ERROR_FIELDS.has(key)) continue;
    own[key] = (error as unknown as Record<string, unknown>)[key];
  }
  const plain = PLAIN_ERROR_PROTOTYPES.includes(Object.getPrototypeOf(error) as object);
  return `THROW ${error.constructor.name}|plain=${plain}|${error.name}|${error.message}|${JSON.stringify(own)}`;
}

const TYPED_DISPATCH =
  /^(Unexpected type of argument|Too few arguments|Too many arguments) in function (\w+?)(?:Scalar)? \(/;

/**
 * An error of an evaluation, with two reductions that keep the sweep on the expression
 * machinery:
 *
 * - A typed-function dispatch error is reduced to its category and function. Its text
 *   lists the signatures of the called function, in registration order, and names the
 *   internal `addScalar` where compat dispatches `add`: parity of the function tables.
 * - `IndexError` and `DimensionError` are compared by `name`, `message` and their data
 *   (`index`, `min`, `max`; `actual`, `expected`, `relation`). mathjs sets
 *   `prototype.constructor` of both to `RangeError` and keeps `name` on the prototype;
 *   the classes of the MathTS error framework keep `name` and the brand as own fields.
 */
function evaluationError(error: unknown): string {
  if (error instanceof TypeError) {
    const typed = TYPED_DISPATCH.exec(error.message);
    if (typed) return `THROW TypeError typed-dispatch: ${typed[1]} in ${typed[2]}`;
  }
  if (error instanceof Error && (error.name === 'IndexError' || error.name === 'DimensionError')) {
    const data = error as unknown as Record<string, unknown>;
    const fields = ['index', 'min', 'max', 'actual', 'expected', 'relation']
      .filter((field) => field in data)
      .map((field) => `${field}=${JSON.stringify(data[field])}`);
    return `THROW ${error.name}|${error.message}|${fields.join(',')}`;
  }
  return exactError(error);
}

/** The canonical rendering of a value: its kind and its content, at any depth. */
function show(lib: Lib, value: unknown, depth = 0): string {
  if (depth > 8) return '<deep>';
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'number') return Object.is(value, -0) ? 'number -0' : `number ${value}`;
  if (typeof value === 'string') return 'string ' + JSON.stringify(value);
  if (typeof value === 'boolean' || typeof value === 'bigint') return `${typeof value} ${value}`;
  if (typeof value === 'function') {
    const fn = value as { name: string; syntax?: unknown };
    return `function ${fn.name}${typeof fn.syntax === 'string' ? ' syntax=' + fn.syntax : ''}`;
  }
  const nested = (item: unknown): string => show(lib, item, depth + 1);
  if (Array.isArray(value)) return '[' + value.map(nested).join(', ') + ']';
  if (lib.isNode(value)) return `Node ${(value as NodeLike).type} ${String(value)}`;
  if (lib.isResultSet(value)) return 'ResultSet ' + nested((value as { entries: unknown }).entries);
  if (lib.isMatrix(value)) {
    const matrix = value as { type: string; storage(): string; toArray(): unknown };
    return `${matrix.type}(${matrix.storage()}) ${nested(matrix.toArray())}`;
  }
  if (lib.isBigNumber(value)) return 'BigNumber ' + String(value);
  if (lib.isFraction(value)) return 'Fraction ' + String(value);
  if (lib.isComplex(value)) return 'Complex ' + String(value);
  if (lib.isUnit(value)) return 'Unit ' + String(value);
  if (lib.isRange(value)) return 'Range ' + String(value);
  if (lib.isIndex(value)) return 'Index ' + String(value);
  if (lib.isHelp(value)) return 'Help ' + String(value);
  if (lib.isChain(value)) return 'Chain ' + String(value);
  if (value instanceof Map) {
    return 'Map{' + [...value].map(([key, item]) => `${key}: ${nested(item)}`).join(', ') + '}';
  }
  const prototype = Object.getPrototypeOf(value) as object | null;
  const tag =
    prototype === Object.prototype || prototype === null
      ? ''
      : `<${(value as { constructor: { name: string } }).constructor.name}>`;
  const record = value as Record<string, unknown>;
  const entries = Object.keys(record).map((key) => `${key}: ${nested(record[key])}`);
  return `${tag}{${entries.join(', ')}}`;
}

/** The value of a call, or its whole error. */
function observe(lib: Lib, run: () => unknown): string {
  try {
    return show(lib, run());
  } catch (error) {
    return exactError(error);
  }
}

/** The text a node method returns, or its whole error. */
function observeText(run: () => unknown): string {
  try {
    const out = run();
    return typeof out === 'string' ? out : 'non-string ' + JSON.stringify(out);
  } catch (error) {
    return exactError(error);
  }
}

/** The value of an evaluation, or its error under {@link evaluationError}. */
function observeEvaluation(lib: Lib, run: () => unknown): string {
  try {
    return show(lib, run());
  } catch (error) {
    return evaluationError(error);
  }
}

/** A fresh scope of every value kind, built with the classes of `lib`. */
function makeScope(lib: Lib): Record<string, unknown> {
  return {
    a: 3,
    b: 4,
    c: -2.5,
    x: 2,
    y: [1, 2, 3],
    M: [
      [1, 2],
      [3, 4],
    ],
    N: lib.matrix([
      [5, 6],
      [7, 8],
    ]),
    s: 'hello',
    t: true,
    n: null,
    u: undefined,
    obj: { p: { q: 5 }, arr: [10, 20, 30], k: 7, fn: (v: number) => v + 1 },
    dbl: (v: number) => v * 2,
    f2: (v: number) => v + 1,
    z: lib.complex(1, 2),
    big: lib.bignumber('1.5'),
    fr: lib.fraction(1, 3),
    len: lib.unit(5, 'cm'),
  };
}

const STRING_OPTIONS: readonly (object | undefined)[] = [
  undefined,
  { parenthesis: 'all' },
  { parenthesis: 'auto' },
  { implicit: 'show' },
  { parenthesis: 'auto', implicit: 'show' },
  { parenthesis: 'all', implicit: 'show' },
];

/** Every structure facet of one expression. A parse error is the only facet then. */
function structureFacets(lib: Lib, expr: string): Record<string, string> {
  let node: NodeLike;
  try {
    node = lib.parse(expr);
  } catch (error) {
    return { parse: exactError(error) };
  }
  const out: Record<string, string> = { parse: node.type };
  STRING_OPTIONS.forEach((options, index) => {
    out[`toString#${index}`] = observeText(() => node.toString(options));
    out[`toTex#${index}`] = observeText(() => node.toTex(options));
  });
  out.toHTML = observeText(() => node.toHTML());
  out['toHTML(all)'] = observeText(() => node.toHTML({ parenthesis: 'all' }));
  out.toJSON = observeText(() => JSON.stringify(node));
  out.reviver = observeText(() => {
    const back = JSON.parse(JSON.stringify(node), lib.reviver) as NodeLike;
    return `${back.type} ${back.toString()} equals=${back.equals(node)}`;
  });
  out.clone = observeText(() => {
    const copy = node.clone();
    return `${copy.type} ${copy.toString()} equals=${copy.equals(node)} other=${copy !== node}`;
  });
  out.cloneDeep = observeText(() => {
    const copy = node.cloneDeep();
    return `${copy.type} ${copy.toString()} equals=${copy.equals(node)}`;
  });
  out.traverse = observeText(() => {
    const seen: string[] = [];
    node.traverse((child, path, parent) => {
      seen.push(`${child.type}@${path}<${parent ? parent.type : '-'}`);
    });
    return seen.join(' ');
  });
  out.forEach = observeText(() => {
    const seen: string[] = [];
    node.forEach((child, path, parent) => {
      seen.push(`${child.type}@${path}<${parent.type}`);
    });
    return seen.join(' ');
  });
  out.filter = observeText(() =>
    node
      .filter((child) => child.isSymbolNode === true || child.isConstantNode === true)
      .map((child) => child.toString())
      .join(',')
  );
  out.map = observeText(() => node.map((child) => child).toString());
  out.transform = observeText(() =>
    node
      .transform((child) =>
        child.isSymbolNode === true && child.name === 'a' ? new lib.ConstantNode(9) : child
      )
      .toString()
  );
  return out;
}

/** A call and the scope it leaves behind. */
function withScope(lib: Lib, scope: unknown, run: () => unknown): string {
  return observeEvaluation(lib, run) + ' || ' + observe(lib, () => scope);
}

/** Every evaluation facet of one expression. */
function evaluationFacets(lib: Lib, expr: string): Record<string, string> {
  const out: Record<string, string> = {};
  const objectScope = makeScope(lib);
  out['evaluate(object)'] = withScope(lib, objectScope, () => lib.evaluate(expr, objectScope));
  const mapScope = new Map(Object.entries(makeScope(lib)));
  out['evaluate(Map)'] = withScope(lib, mapScope, () => lib.evaluate(expr, mapScope));
  out['evaluate()'] = observeEvaluation(lib, () => lib.evaluate(expr));
  out.compile = observeEvaluation(lib, () => lib.compile(expr).evaluate(makeScope(lib)));
  const nodeScope = makeScope(lib);
  out['node.compile'] = withScope(lib, nodeScope, () =>
    lib.parse(expr).compile().evaluate(nodeScope)
  );
  out['node.evaluate()'] = observeEvaluation(lib, () => lib.parse(expr).evaluate());
  const parser = lib.parser();
  for (const [key, value] of Object.entries(makeScope(lib))) {
    if (value !== undefined) parser.set(key, value);
  }
  out.parser =
    observeEvaluation(lib, () => parser.evaluate(expr)) +
    ' || ' +
    observe(lib, () => parser.getAll());
  return out;
}

/** The two outcomes around their first difference, so that a failure report stays readable. */
function firstDifference(
  mathjsText: string,
  compatText: string
): { mathjs: string; compat: string } {
  let at = 0;
  while (at < mathjsText.length && mathjsText[at] === compatText[at]) at++;
  const from = Math.max(0, at - 60);
  return { mathjs: mathjsText.slice(from, at + 160), compat: compatText.slice(from, at + 160) };
}

interface Mismatch {
  expr: string;
  surface: string;
  facet: string;
  mathjs: string;
  compat: string;
}

/** Compare one facet function over a corpus; returns the comparison count and the mismatches. */
function sweep(
  corpus: readonly string[],
  surface: keyof typeof SURFACES,
  facets: (lib: Lib, expr: string) => Record<string, string>
): { comparisons: number; mismatches: Mismatch[] } {
  const { oracle, subject } = SURFACES[surface];
  const mismatches: Mismatch[] = [];
  let comparisons = 0;
  for (const expr of corpus) {
    const want = facets(oracle, expr);
    const got = facets(subject, expr);
    for (const facet of new Set([...Object.keys(want), ...Object.keys(got)])) {
      comparisons++;
      if (want[facet] !== got[facet]) {
        mismatches.push({ expr, surface, facet, ...firstDifference(want[facet], got[facet]) });
      }
    }
  }
  return { comparisons, mismatches };
}

/**
 * Seeds that the evaluation sweep leaves out, with the function that differs. Each is a
 * difference of a compat function or class from mathjs that the expression only reaches;
 * the structure sweep still covers the expression.
 */
const FUNCTION_LEVEL: ReadonlyMap<string, string> = new Map([
  ['createUnit("foo1786")', 'createUnit: compat accepts a second definition of a unit name'],
  ['config()', 'config: compat lists two more options (deterministic, epsilon)'],
]);

const everyExpression: readonly string[] = [
  ...new Set([...SEEDS, ...generate(ALL_OPERANDS), ...numberLiterals()]),
];
/** An overflowing literal times `i` or a unit: the Complex and Unit constructors differ. */
const OVERFLOW_TIMES_VALUE = /e(?:309|999999)(?:i| m)$/;
const evaluationCorpus: readonly string[] = [
  ...new Set([
    ...SEEDS.filter((expr) => !FUNCTION_LEVEL.has(expr)),
    ...generate(SCALAR_OPERANDS),
    ...numberLiterals().filter((expr) => !OVERFLOW_TIMES_VALUE.test(expr)),
  ]),
];
/**
 * Seeds left out on the named exports only. The named `evaluate` of mathjs is built from
 * the function bundle, whose expression namespace differs from that of an instance in
 * two names: it has no `apply` transform and it has the `chain` function. The named
 * `evaluate` of compat is that of its default instance.
 */
const NAMED_NAMESPACE: ReadonlySet<string> = new Set([
  'apply(M, 1, sum)',
  'chain(3).add(1).done()',
]);
/** The named exports run the seeds, the literals and every fourth generated expression. */
const thinned = (corpus: readonly string[]): string[] =>
  corpus.filter(
    (expr, index) => !NAMED_NAMESPACE.has(expr) && (SEEDS.includes(expr) || index % 4 === 0)
  );

const SWEEP_TIMEOUT = 240_000;

describe('#1786 sweep: parser, AST and evaluate against mathjs 15.3.0', () => {
  it('the corpus is the adversarial one (size guard)', () => {
    expect(everyExpression.length).toBeGreaterThan(6000);
    expect(evaluationCorpus.length).toBeGreaterThan(3500);
  });

  it(
    'structure: every node facet of every expression matches (create(all) instance)',
    () => {
      const { comparisons, mismatches } = sweep(everyExpression, 'instance', structureFacets);
      expect(mismatches.slice(0, 15)).toEqual([]);
      expect(mismatches.length).toBe(0);
      expect(comparisons).toBeGreaterThan(100_000);
    },
    SWEEP_TIMEOUT
  );

  it(
    'structure: every node facet matches (named exports)',
    () => {
      const { mismatches } = sweep(thinned(everyExpression), 'named', structureFacets);
      expect(mismatches.slice(0, 15)).toEqual([]);
      expect(mismatches.length).toBe(0);
    },
    SWEEP_TIMEOUT
  );

  it(
    'evaluation: evaluate, compile, node and parser results match (create(all) instance)',
    () => {
      const { comparisons, mismatches } = sweep(evaluationCorpus, 'instance', evaluationFacets);
      expect(mismatches.slice(0, 15)).toEqual([]);
      expect(mismatches.length).toBe(0);
      expect(comparisons).toBeGreaterThan(24_000);
    },
    SWEEP_TIMEOUT
  );

  it(
    'evaluation: results match (named exports)',
    () => {
      const { mismatches } = sweep(thinned(evaluationCorpus), 'named', evaluationFacets);
      expect(mismatches.slice(0, 15)).toEqual([]);
      expect(mismatches.length).toBe(0);
    },
    SWEEP_TIMEOUT
  );
});

/** One labelled call per case; the same list is built for each library. */
type Cases = Record<string, () => unknown>;

/** Run two case lists and return the labels whose outcomes differ. */
function compareCases(
  oracle: Lib,
  subject: Lib,
  build: (lib: Lib) => Cases
): { count: number; mismatches: { label: string; mathjs: string; compat: string }[] } {
  const render = (lib: Lib, run: () => unknown): string => {
    try {
      const value = run();
      return typeof value === 'string' ? value : show(lib, value);
    } catch (error) {
      return exactError(error);
    }
  };
  const want = build(oracle);
  const got = build(subject);
  const mismatches: { label: string; mathjs: string; compat: string }[] = [];
  for (const label of Object.keys(want)) {
    const a = render(oracle, want[label]);
    const b = render(subject, got[label]);
    if (a !== b) mismatches.push({ label, ...firstDifference(a, b) });
  }
  return { count: Object.keys(want).length, mismatches };
}

/** Every node class, called with valid and with invalid arguments, with and without `new`. */
function constructorCases(lib: Lib): Cases {
  const ctor = (name: string): NodeConstructor & { fromJSON(json: unknown): NodeLike } =>
    lib[name] as NodeConstructor & { fromJSON(json: unknown): NodeLike };
  const c = (value: unknown): NodeLike => new lib.ConstantNode(value);
  const s = (name: string): NodeLike => new (ctor('SymbolNode'))(name);
  const index = (): NodeLike => new (ctor('IndexNode'))([c(1)]);
  const property = (): NodeLike => new (ctor('IndexNode'))([c('p')], true);
  const classes: Record<string, unknown[][]> = {
    Node: [[]],
    ConstantNode: [[1], ['s'], [null], [undefined], [true], [[1]], [], [1, 2]],
    SymbolNode: [['x'], [], [1], [null], ['end'], ['']],
    ParenthesisNode: [[c(1)], [], [1], [null]],
    ArrayNode: [[[c(1), c(2)]], [], [[]], [[1]], [1], [null], [c(1)]],
    ObjectNode: [[{ a: c(1) }], [], [{}], [{ a: 1 }], [1], [null], [[c(1)]]],
    RangeNode: [
      [c(1), c(2)],
      [c(1), c(2), c(3)],
      [],
      [c(1)],
      [1, 2],
      [c(1), c(2), 3],
      [c(1), c(2), c(3), c(4)],
      [null, null],
    ],
    IndexNode: [
      [[c(1)]],
      [[c('a')], true],
      [[c(1), c(2)], true],
      [],
      [[]],
      [[1]],
      [1],
      [[c(1)], 'x'],
      [null],
    ],
    AccessorNode: [
      [s('a'), index()],
      [s('a'), property()],
      [s('a'), index(), true],
      [],
      [s('a')],
      [1, index()],
      [s('a'), 1],
      [s('a'), c(1)],
      [s('a'), index(), 'x'],
    ],
    AssignmentNode: [
      [s('a'), c(1)],
      [s('a'), index(), c(1)],
      [s('a'), property(), c(2)],
      [],
      [s('a')],
      [1, c(1)],
      [c(1), c(2)],
      [s('a'), 1],
      [s('a'), index(), 2],
      [s('end'), c(1)],
      [new (ctor('AccessorNode'))(s('a'), property()), property(), c(1)],
      [s('a'), c(2), c(3)],
    ],
    BlockNode: [
      [[{ node: c(1) }]],
      [[{ node: c(1), visible: false }]],
      [],
      [[]],
      [[c(1)]],
      [[{ node: 1 }]],
      [[{ node: c(1), visible: 'x' }]],
      [1],
      [null],
    ],
    ConditionalNode: [
      [c(1), c(2), c(3)],
      [],
      [c(1)],
      [c(1), c(2)],
      [1, c(2), c(3)],
      [c(1), 2, c(3)],
      [c(1), c(2), 3],
    ],
    FunctionAssignmentNode: [
      ['f', ['x'], c(1)],
      ['f', [{ name: 'x', type: 'number' }], s('x')],
      ['f', [], c(1)],
      [],
      ['f'],
      [1, ['x'], c(1)],
      ['f', 'x', c(1)],
      ['f', [1], c(1)],
      ['f', ['x'], 1],
      ['end', ['x'], c(1)],
      ['f', ['x', 'x'], c(1)],
      ['f', ['end'], c(1)],
    ],
    FunctionNode: [
      [s('f'), [c(1)]],
      ['f', [c(1)]],
      [s('f'), []],
      [s('f'), [c(1)], true],
      [],
      [s('f')],
      [1, [c(1)]],
      [s('f'), [1]],
      [s('f'), c(1)],
      [s('f'), [c(1)], 'x'],
      [null, []],
    ],
    OperatorNode: [
      ['+', 'add', [c(1), c(2)]],
      ['-', 'unaryMinus', [c(1)]],
      ['*', 'multiply', [c(1), c(2)], true],
      ['+', 'add', [c(1), c(2)], false, true],
      ['+', 'add', [c(1), c(2), c(3)]],
      [],
      ['+'],
      ['+', 'add'],
      [1, 'add', [c(1)]],
      ['+', 2, [c(1)]],
      ['+', 'add', [1]],
      ['+', 'add', c(1)],
      ['+', 'add', []],
      ['?', 'nope', [c(1), c(2)]],
    ],
    // Left out: params that are not nodes, and an unknown conditional. Both reach a
    // JavaScript engine TypeError whose text names a local variable of the bundle.
    RelationalNode: [
      [
        ['smaller', 'larger'],
        [c(1), c(2), c(3)],
      ],
      [['smaller'], [c(1), c(2)]],
      [],
      [['smaller']],
      ['smaller', [c(1), c(2)]],
      [['smaller'], [c(1)]],
      [[], [c(1)]],
      [['smaller'], c(1)],
    ],
  };
  const cases: Cases = {};
  for (const [name, argumentSets] of Object.entries(classes)) {
    const NodeClass = ctor(name);
    argumentSets.forEach((args, i) => {
      cases[`new ${name} #${i}`] = () => {
        const node = new NodeClass(...args);
        const value = observeEvaluation(lib, () =>
          node.compile().evaluate({ a: { p: 1 }, x: 2, f: (v: unknown) => v })
        );
        return [
          node.type,
          node.toString(),
          node.toTex(),
          JSON.stringify(node),
          Object.keys(node).join(','),
          value,
        ].join(' | ');
      };
      cases[`${name}() without new #${i}`] = () =>
        (NodeClass as unknown as (...a: unknown[]) => unknown)(...args);
    });
    cases[`${name} statics`] = () =>
      [
        NodeClass.name,
        NodeClass.length,
        Object.getOwnPropertyNames(NodeClass).sort().join(','),
        Object.getOwnPropertyNames(NodeClass.prototype).sort().join(','),
      ].join(' | ');
    cases[`${name}.fromJSON({})`] = () => NodeClass.fromJSON({});
  }
  return cases;
}

/** The whole `parser()` API as one script; every step is one case. */
function parserCases(lib: Lib): Cases {
  const parser = lib.parser();
  const loose = parser as unknown as Record<string, unknown>;
  return {
    'own property names': () => Object.getOwnPropertyNames(parser).join(','),
    'enumerable keys': () => Object.keys(parser).join(','),
    'prototype members': () =>
      Object.getOwnPropertyNames(Object.getPrototypeOf(parser) as object).join(','),
    'type and brand': () => `${String(loose.type)} ${String(loose.isParser)}`,
    'scope is a Map': () => parser.scope instanceof Map,
    'scope is not writable': () =>
      Object.getOwnPropertyDescriptor(parser, 'scope')?.writable === false,
    'instanceof Parser': () => parser instanceof lib.Parser,
    'evaluate a = 3': () => parser.evaluate('a = 3'),
    'evaluate f(x) = x^a': () => parser.evaluate('f(x) = x^a'),
    'evaluate f(2)': () => parser.evaluate('f(2)'),
    'evaluate zzz': () => parser.evaluate('zzz'),
    'evaluate 1 +': () => parser.evaluate('1 +'),
    'evaluate block': () => parser.evaluate('b = 1; b + 1\nb * 3'),
    'evaluate array': () => parser.evaluate(['c = 2', 'c * a']),
    'evaluate matrix': () => parser.evaluate(lib.matrix(['c + 1', 'a'])),
    'evaluate number': () => parser.evaluate(5),
    'evaluate nothing': () => (parser.evaluate as () => unknown)(),
    'get a': () => parser.get('a'),
    'get f': () => parser.get('f'),
    'get missing': () => parser.get('zzz'),
    'get toString': () => parser.get('toString'),
    getAll: () => parser.getAll(),
    getAllAsMap: () => parser.getAllAsMap(),
    'getAllAsMap is the scope': () => parser.getAllAsMap() === parser.scope,
    'set b': () => parser.set('b', 4),
    'set returns the value': () => parser.set('obj', { k: 1 }),
    'set 1b': () => parser.set('1b', 1),
    'set empty': () => parser.set('', 1),
    'set a b': () => parser.set('a b', 1),
    'set a.b': () => parser.set('a.b', 1),
    'set greek': () => parser.set('αβ', 2),
    'set _x1': () => parser.set('_x1', 3),
    'set $y': () => parser.set('$y', 3),
    'evaluate greek': () => parser.evaluate('αβ + _x1'),
    'set constructor': () => parser.set('constructor', 9),
    'getAll with constructor': () => parser.getAll(),
    'get constructor': () => parser.get('constructor'),
    'evaluate constructor': () => parser.evaluate('constructor'),
    'remove constructor': () => parser.remove('constructor'),
    'remove a': () => parser.remove('a'),
    'remove missing': () => parser.remove('nope'),
    'get removed': () => parser.get('a'),
    'evaluate removed': () => parser.evaluate('a'),
    toJSON: () => JSON.stringify(parser),
    'fromJSON round trip': () => {
      const copy = lib.Parser.fromJSON(JSON.parse(JSON.stringify(parser)));
      return [copy.getAll(), copy.evaluate('b + c'), copy instanceof lib.Parser];
    },
    'reviver round trip': () => {
      const copy = JSON.parse(JSON.stringify(parser), lib.reviver) as ParserLike;
      return [copy instanceof lib.Parser, copy.evaluate('b * 2')];
    },
    'toJSON with an external function': () => {
      parser.set('ext', () => 1);
      return JSON.stringify(parser);
    },
    clear: () => parser.clear(),
    'getAll after clear': () => parser.getAll(),
    'scope size after clear': () => (parser.scope as Map<string, unknown>).size,
    'Parser() without new': () => (lib.Parser as unknown as () => unknown)(),
    'new Parser()': () => Object.getOwnPropertyNames(new lib.Parser()).join(','),
    'parser(1)': () => lib.parser(1),
    'parser({})': () => lib.parser({}),
    'two parsers do not share a scope': () => {
      const one = lib.parser();
      const two = lib.parser();
      one.evaluate('q = 1');
      return [one.getAll(), two.getAll()];
    },
  };
}

/** Argument counts and types, batches, scopes and result kinds of the entry points. */
function entryPointCases(lib: Lib): Cases {
  const call = (name: string, ...args: unknown[]): unknown =>
    (lib[name] as (...a: unknown[]) => unknown)(...args);
  const scopeAfter = (scope: unknown, expr: unknown): unknown[] => [
    lib.evaluate(expr, scope),
    scope,
  ];
  return {
    'evaluate()': () => call('evaluate'),
    'evaluate("", {}, 3)': () => call('evaluate', '', {}, 3),
    'evaluate("1", {}, {})': () => call('evaluate', '1', {}, {}),
    'evaluate("1", {}, {}, 4)': () => call('evaluate', '1', {}, {}, 4),
    'evaluate(1)': () => call('evaluate', 1),
    'evaluate(null)': () => call('evaluate', null),
    'evaluate(undefined)': () => call('evaluate', undefined),
    'evaluate(true)': () => call('evaluate', true),
    'evaluate(false, {})': () => call('evaluate', false, {}),
    'evaluate(Unit)': () => call('evaluate', lib.unit('5 cm')),
    'evaluate(Complex)': () => call('evaluate', lib.complex(2, 3)),
    'evaluate("a", 1)': () => call('evaluate', 'a', 1),
    'evaluate("a", [1])': () => call('evaluate', 'a', [1]),
    'evaluate("a", null)': () => call('evaluate', 'a', null),
    'evaluate(["1"], 2)': () => call('evaluate', ['1'], 2),
    'evaluate([1])': () => call('evaluate', [1]),
    'evaluate([])': () => call('evaluate', []),
    'evaluate(["a=3", "b=4", "a*b"])': () => call('evaluate', ['a=3', 'b=4', 'a*b']),
    'evaluate(nested array)': () =>
      call('evaluate', [
        ['1+1', '2'],
        ['a=5', 'a*2'],
      ]),
    'evaluate(matrix)': () => call('evaluate', lib.matrix(['a=3', 'b=4', 'a*b'])),
    'evaluate(array, object scope)': () => scopeAfter({ a: 2 }, ['b = a + 1', 'b * 2']),
    'evaluate(array, Map scope)': () => scopeAfter(new Map([['a', 2]]), ['b = a + 1', 'b * 2']),
    'evaluate(string, object scope)': () => scopeAfter({ a: 2 }, 'b = a + 1; f(x) = x * b'),
    'evaluate(string, Map scope)': () => scopeAfter(new Map([['a', 2]]), 'b = a + 1; b'),
    'evaluate(scope with a keyword)': () => call('evaluate', '1', { end: 2 }),
    'evaluate(Map scope with a keyword)': () => call('evaluate', '1', new Map([['end', 2]])),
    'evaluate block': () => call('evaluate', '1; 2\n3'),
    'evaluate hidden block': () => call('evaluate', '1; 2;'),
    'evaluate empty': () => call('evaluate', ''),
    'compile()': () => call('compile'),
    'compile(2)': () => call('compile', 2),
    'compile("1", {})': () => call('compile', '1', {}),
    'compile("1", 2)': () => call('compile', '1', 2),
    'compile keys': () => Object.keys(lib.compile('1+1')).join(','),
    'compile(array)': () =>
      (lib.compile(['1+1', 'x*2']) as unknown as CompiledLike[]).map((code) =>
        code.evaluate({ x: 4 })
      ),
    'compile(matrix)': () => lib.isMatrix(lib.compile(lib.matrix(['1+1']))),
    'compile(...).evaluate()': () => lib.compile('x = 5').evaluate(),
    'compile(...).evaluate(Map)': () => {
      const scope = new Map<string, unknown>();
      return [lib.compile('x = 5; x + 1').evaluate(scope), scope];
    },
    'compile(...).evaluate(keyword)': () => lib.compile('1').evaluate({ end: 1 }),
    'parse()': () => call('parse'),
    'parse("1", 2)': () => call('parse', '1', 2),
    'parse("1", {}, 3)': () => call('parse', '1', {}, 3),
    'parse(1)': () => call('parse', 1),
    'parse([1])': () => call('parse', [1]),
    'parse(array)': () => (lib.parse(['1+1', 'x^2']) as unknown as NodeLike[]).map(String),
    'parse(matrix)': () => lib.isMatrix(lib.parse(lib.matrix(['1+1']))),
    'parse statics': () =>
      Object.getOwnPropertyNames(lib.parse)
        .filter((name) => name.startsWith('is'))
        .sort()
        .join(','),
    'parse.isAlpha': () => {
      const parse = lib.parse as unknown as Record<string, (...chars: string[]) => boolean>;
      return ['a', '_', '$', '1', '×', '÷', 'α', '²', ' ', '.']
        .map((char) => `${char}:${parse.isAlpha(char, '', '')}`)
        .join(' ');
    },
    'parse.isWhitespace / isDigit / isHexDigit / isDecimalMark': () => {
      const parse = lib.parse as unknown as Record<string, (...args: unknown[]) => boolean>;
      return [
        parse.isWhitespace(' ', 0),
        parse.isWhitespace('\n', 0),
        parse.isWhitespace('\n', 1),
        parse.isDigit('5'),
        parse.isDigit('a'),
        parse.isHexDigit('f'),
        parse.isHexDigit('g'),
        parse.isDecimalMark('.', '5'),
        parse.isDecimalMark('.', '*'),
        parse.isDigitDot('.'),
      ].join(',');
    },
    'help()': () => call('help'),
    'help("sin")': () => String(lib.help('sin')),
    'help(sin)': () => String(lib.help(lib.sin)),
    'help("sin").toJSON()': () => JSON.stringify(lib.help('sin')),
    'help("nope")': () => call('help', 'nope'),
    'help(1)': () => call('help', 1),
    'help("parse")': () => String(lib.help('parse')),
    'help("evaluate")': () => String(lib.help('evaluate')),
    'help("compile")': () => String(lib.help('compile')),
    'help("parser")': () => String(lib.help('parser')),
    'evaluate("help(sin)")': () => String(lib.evaluate('help(sin)')),
  };
}

/** Expressions that must stay refused: compat is at least as strict as mathjs. */
const SANDBOX_EXPRESSIONS: readonly string[] = [
  'constructor',
  '__proto__',
  'toString',
  'obj.constructor',
  'obj["constructor"]',
  'obj.__proto__',
  'obj["__proto__"]',
  'obj.constructor = 1',
  'obj.__proto__ = 1',
  'obj["__proto__"] = {a: 1}',
  'obj.toString = 1',
  'obj.hasOwnProperty',
  'obj.hasOwnProperty("k")',
  'obj.__defineGetter__("a", dbl)',
  'obj.__lookupGetter__("a")',
  'y.constructor',
  'y.constructor("return 1")',
  'y.map',
  'y.foo = 1',
  'y.__proto__',
  's.constructor',
  's.constructor("return 1")()',
  'a.constructor',
  'dbl.constructor',
  'dbl.constructor("return 1")()',
  'dbl.call',
  'dbl.call(1, 2)',
  'dbl.apply(1, [2])',
  'dbl.bind(1)',
  'cos.constructor("return process")()',
  'sin.constructor',
  'f(x) = x; f.constructor("return 1")()',
  'f(x) = x; f.call(1, 2)',
  'N._data',
  'N.constructor',
  'len.constructor',
  'len.valueOf',
  'z.constructor',
  'parse("1").constructor',
  'parse("1").compile().constructor',
  '{constructor: 1}',
  '{"constructor": 1}',
  '{toString: 1}',
  '{hasOwnProperty: 1}',
  '{"\\u0063onstructor": 1}',
  '[].constructor',
  '{}.constructor',
  '"".constructor',
  '(1).constructor',
  'import("fs")',
  'eval("1")',
  'Function("return 1")()',
  'createUnit.constructor',
  'evaluate("cos.constructor")',
  'evaluate("f(x) = x").constructor("return 1")()',
  'typed.constructor',
  'reviver.constructor("return 1")()',
];

describe('#1786 node classes, parser() and the entry points against mathjs 15.3.0', () => {
  for (const surface of surfaceNames) {
    const { oracle, subject } = SURFACES[surface];

    it(`${surface}: every node constructor, with valid and invalid arguments`, () => {
      const { count, mismatches } = compareCases(oracle, subject, constructorCases);
      expect(mismatches).toEqual([]);
      expect(count).toBeGreaterThan(280);
    });

    it(`${surface}: parser() evaluate / get / getAll / getAllAsMap / set / remove / clear`, () => {
      const { count, mismatches } = compareCases(oracle, subject, parserCases);
      expect(mismatches).toEqual([]);
      expect(count).toBeGreaterThan(50);
    });

    it(`${surface}: evaluate, compile, parse and help arguments, batches and scopes`, () => {
      const { count, mismatches } = compareCases(oracle, subject, entryPointCases);
      expect(mismatches).toEqual([]);
      expect(count).toBeGreaterThan(55);
    });

    it(`${surface}: every sandbox escape is refused, with the error of mathjs`, () => {
      const outcome = (lib: Lib, expr: string): string =>
        observeEvaluation(lib, () => lib.evaluate(expr, makeScope(lib)));
      for (const expr of SANDBOX_EXPRESSIONS) {
        const want = outcome(oracle, expr);
        expect(outcome(subject, expr), expr).toBe(want);
        // The oracle refuses each of these; a value here would be an escape.
        expect(want.startsWith('THROW '), `${expr} -> ${want}`).toBe(true);
      }
    });
  }
});

describe('#1843 rows 1 and 6', () => {
  for (const surface of surfaceNames) {
    const { oracle, subject } = SURFACES[surface];

    it(`${surface}: unit('5 cm +') throws the plain SyntaxError of mathjs (row 1)`, () => {
      const cases = (lib: Lib): Cases => ({
        "unit('5 cm +')": () => lib.unit('5 cm +'),
        "unit('5 cm +', 'cm')": () => lib.unit('5 cm +', 'cm'),
        "unit('')": () => lib.unit(''),
        "unit('5 foo')": () => lib.unit('5 foo'),
        "unit('5 cm ^')": () => lib.unit('5 cm ^'),
        "unit('5 cm /')": () => lib.unit('5 cm /'),
        "unit('cm 5')": () => lib.unit('cm 5'),
        "unit('5 (cm')": () => lib.unit('5 (cm'),
        'evaluate(unit("5 cm +"))': () => lib.evaluate('unit("5 cm +")'),
      });
      const { mismatches } = compareCases(oracle, subject, cases);
      expect(mismatches).toEqual([]);
      let thrown: unknown;
      try {
        subject.unit('5 cm +');
      } catch (error) {
        thrown = error;
      }
      expect(Object.getPrototypeOf(thrown)).toBe(SyntaxError.prototype);
    });

    it(`${surface}: evaluate('1e999999') is Infinity (row 6)`, () => {
      const cases = (lib: Lib): Cases => {
        const out: Cases = {};
        for (const expr of [
          '1e999999',
          '-1e999999',
          '1e309',
          '1.7976931348623157e308',
          '1.8e308',
          '1e-999999',
          '1e999999 - 1e999999',
          '1e999999 * 0',
          '[1e999999, -1e999999]',
          '{a: 1e999999}',
          'f(x) = x * 1e999999; f(2)',
          '1' + '0'.repeat(400),
          '1' + '0'.repeat(400) + '.5',
        ]) {
          const label = expr.slice(0, 40);
          out[`evaluate ${label}`] = () => lib.evaluate(expr);
          out[`parse ${label}`] = () => {
            const node = lib.parse(expr);
            return `${node.type} ${node.toString()} ${node.toTex()} ${JSON.stringify(node)}`;
          };
          out[`compile ${label}`] = () => lib.compile(expr).evaluate();
          out[`parser ${label}`] = () => lib.parser().evaluate(expr);
        }
        return out;
      };
      const { mismatches } = compareCases(oracle, subject, cases);
      expect(mismatches).toEqual([]);
      expect(subject.evaluate('1e999999')).toBe(Infinity);
    });
  }
});
