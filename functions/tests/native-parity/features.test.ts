import { invokeMethod } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import * as mathjsModule from 'mathjs';
import { isBigNumber } from '@danielsimonjr/mathts-core';
import {
  native,
  normalize,
  oracle,
  readBaseline,
  sameLooseValue,
  sameNorm,
  showNorm,
  writeBaseline,
  WRITE_MODE,
  type AnyFn,
} from './harness.js';

/**
 * Native parity, feature level. Each check asks: can a native user do what this mathjs
 * feature does? Statuses:
 *
 * - `ok`: the same call works natively with the same result.
 * - `native-equivalent`: native reaches the same result through another API shape
 *   (named in `note`), e.g. `runWithConfig` for a per-instance config.
 * - `by-design`: a documented decision; `note` names it.
 * - `native-better`: a pinned case where native is more correct than mathjs.
 * - `native-stricter`: a deliberate native refusal of an input mathjs accepts.
 * - `kind-differs`: the same values in another container or numeric type (Array vs Matrix).
 * - `differs`: both work, the output differs in form or value; `note` holds both.
 * - `gap`: no native way to get the result.
 */
type Status =
  | 'ok'
  | 'native-equivalent'
  | 'by-design'
  | 'native-better'
  | 'native-stricter'
  | 'kind-differs'
  | 'differs'
  | 'gap';

interface FeatureResult {
  readonly id: string;
  readonly status: Status;
  readonly note: string;
}

interface Check {
  readonly id: string;
  readonly description: string;
  run(): { status: Status; note: string };
}

type Rec = Record<string, unknown>;
const M = oracle;
const N = native;
const f = (ns: Rec, name: string): AnyFn => ns[name] as AnyFn;

function tryRun<T>(fn: () => T): { ok: true; value: T } | { ok: false; message: string } {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return { ok: false, message: String((error as Error).message).slice(0, 120) };
  }
}

/** Compare a mathjs computation with a native one (normalized, 1e-9 relative). */
function compare(
  mathjs: () => unknown,
  nativeRun: () => unknown,
  okStatus: Status = 'ok',
  okNote = ''
): { status: Status; note: string } {
  const a = tryRun(mathjs);
  const b = tryRun(nativeRun);
  if (!a.ok) return { status: 'differs', note: `mathjs throws: ${a.message}` };
  if (!b.ok) return { status: 'gap', note: `native throws: ${b.message}` };
  const na = normalize(a.value);
  const nb = normalize(b.value);
  if (sameNorm(na, nb)) return { status: okStatus, note: okNote };
  if (sameLooseValue(na, nb)) {
    return { status: 'kind-differs', note: `mathjs ${na.k}; native ${nb.k}` };
  }
  return { status: 'differs', note: `mathjs ${showNorm(na)}; native ${showNorm(nb)}` };
}

const runWithConfig = f(N, 'runWithConfig') as <T>(overlay: Rec, fn: () => T) => T;
const nativeEval = (expr: string, scope?: Rec, options?: Rec): unknown =>
  f(N, 'evaluate')(expr, scope ?? {}, options);
const mathjsEval = (expr: string, scope?: Rec): unknown => f(M, 'evaluate')(expr, scope ?? {});
/** A mathjs instance with a config, for the config checks. */
const withConfig = (config: Rec): Rec =>
  invokeMethod(mathjsModule, 'create', mathjsModule.all, config) as Rec;

/** Run under a temporary process-wide native config, restoring it afterwards. */
function underGlobalConfig<T>(overlay: Rec, fn: () => T): T {
  const configFn = f(N, 'config') as (o?: Rec) => Rec;
  const saved = { ...configFn() };
  delete saved.deterministic;
  configFn(overlay);
  try {
    return fn();
  } finally {
    configFn(saved);
  }
}

const RWC = 'runWithConfig(overlay, fn) or the process-wide config() (#1819, #1824)';

/** A config check: mathjs instance with `config` vs native `runWithConfig(config)`. */
function configCheck(id: string, config: Rec, expr: string): Check {
  return {
    id,
    description: `config ${JSON.stringify(config)}: evaluate("${expr}")`,
    run: () =>
      compare(
        () => f(withConfig(config), 'evaluate')(expr),
        () => runWithConfig(config, () => nativeEval(expr)),
        'native-equivalent',
        RWC
      ),
  };
}

/**
 * An expression-syntax check: mathjs `evaluate(expr, scope)` vs native `evaluate`. When the
 * native sandbox refuses it (assignment, function definition), the check retries with
 * `{ unsafe: true }` and reports `by-design` if that works.
 */
function syntaxCheck(id: string, expr: string, scope: () => Rec = () => ({})): Check {
  return {
    id,
    description: `expression syntax: ${expr}`,
    run: () => {
      const plain = tryRun(() => nativeEval(expr, scope()));
      if (!plain.ok && plain.message.startsWith('Security:')) {
        const r = compare(
          () => mathjsEval(expr, scope()),
          () => nativeEval(expr, scope(), { unsafe: true })
        );
        return r.status === 'ok'
          ? {
              status: 'by-design',
              note: 'refused by the default sandbox; works with { unsafe: true } (#1824, plan S3)',
            }
          : r;
      }
      return compare(
        () => mathjsEval(expr, scope()),
        () => nativeEval(expr, scope())
      );
    },
  };
}

/**
 * A multi-statement check. mathjs `evaluate` returns a `ResultSet` of the visible statements;
 * native `evaluate` returns the visible values (one value unwrapped, several as an Array,
 * docs/expressions/parsing.md), and the `ResultSet` comes from the node API:
 * `parse(expr).compile().evaluate(scope)` (#1860 work package 7, decision E).
 */
function blockCheck(id: string, expr: string): Check {
  return {
    id,
    description: `multi-statement result set: ${expr}`,
    run: () =>
      compare(
        () => mathjsEval(expr),
        () =>
          (f(N, 'parse')(expr) as { compile(): { evaluate(s: Rec): unknown } })
            .compile()
            .evaluate({}),
        'native-equivalent',
        'parse(expr).compile().evaluate(scope) returns the ResultSet; evaluate returns the visible values (docs/expressions/parsing.md, #1860)'
      ),
  };
}

const parseNode = (ns: Rec, text: string): Rec => f(ns, 'parse')(text) as Rec;
const nodeText = (ns: Rec, text: string, method: string, options?: Rec): string =>
  String((parseNode(ns, text)[method] as AnyFn).call(parseNode(ns, text), options));

/** A node formatting check (form only: `differs` is not a gap). */
function formatCheck(id: string, text: string, method: string, options?: Rec): Check {
  return {
    id,
    description: `node ${method}(${options ? JSON.stringify(options) : ''}) of "${text}"`,
    run: () => {
      const a = tryRun(() => nodeText(M, text, method, options));
      const b = tryRun(() => nodeText(N, text, method, options));
      if (!a.ok) return { status: 'differs', note: `mathjs throws: ${a.message}` };
      if (!b.ok) return { status: 'gap', note: `native throws: ${b.message}` };
      return a.value === b.value
        ? { status: 'ok', note: '' }
        : { status: 'differs', note: `mathjs ${String(a.value)}; native ${String(b.value)}` };
    },
  };
}

/** A JSON round trip through each side's own `reviver`. */
function jsonCheck(id: string, make: (ns: Rec) => unknown): Check {
  return {
    id,
    description: `JSON.stringify + JSON.parse(text, reviver) round trip of ${id}`,
    run: () =>
      compare(
        () => JSON.parse(JSON.stringify(make(M)), M.reviver as never),
        () => JSON.parse(JSON.stringify(make(N)), N.reviver as never)
      ),
  };
}

function bool(id: string, description: string, nativeOk: () => boolean, gapNote: string): Check {
  return {
    id,
    description,
    run: () => {
      const r = tryRun(nativeOk);
      return r.ok && r.value === true
        ? { status: 'ok', note: '' }
        : { status: 'gap', note: r.ok ? gapNote : `native throws: ${r.message}` };
    },
  };
}

const decided = (id: string, description: string, note: string): Check => ({
  id,
  description,
  run: () => ({ status: 'by-design', note }),
});

const CHECKS: readonly Check[] = [
  // --- config ------------------------------------------------------------------------------
  bool(
    'config.keys',
    'native config() reports every mathjs config key',
    () => Object.keys(f(M, 'config')() as Rec).every((k) => k in (f(N, 'config')() as Rec)),
    'a mathjs config key is missing'
  ),
  configCheck('config.number.BigNumber', { number: 'BigNumber' }, '0.1 + 0.2'),
  configCheck('config.number.Fraction', { number: 'Fraction' }, '1/3 + 1/6'),
  configCheck('config.number.bigint', { number: 'bigint' }, '2^70'),
  configCheck(
    'config.numberFallback.BigNumber',
    { number: 'bigint', numberFallback: 'BigNumber' },
    '2.5 + 1'
  ),
  configCheck(
    'config.numberFallback.number',
    { number: 'bigint', numberFallback: 'number' },
    '2.5'
  ),
  configCheck('config.matrix.Array', { matrix: 'Array' }, '[1, 2] + 1'),
  configCheck('config.matrix.Matrix', { matrix: 'Matrix' }, 'zeros(2)'),
  configCheck('config.precision', { number: 'BigNumber', precision: 20 }, '1/3'),
  configCheck('config.predictable', { predictable: true }, 'sqrt(-4)'),
  configCheck('config.relTol', { relTol: 1e-3, absTol: 1e-6 }, '1 == 1.0001'),
  configCheck('config.legacySubset', { legacySubset: true }, '[[1, 2], [3, 4]][2, 2]'),
  {
    id: 'config.epsilon',
    description: 'deprecated epsilon translates to relTol / absTol (#1819)',
    run: () =>
      compare(
        () => {
          const m = withConfig({});
          const silence = console.warn;
          console.warn = (): void => undefined;
          try {
            f(m, 'config')({ epsilon: 1e-6 });
          } finally {
            console.warn = silence;
          }
          const c = f(m, 'config')() as Rec;
          return [c.relTol, c.absTol];
        },
        () => {
          const silence = console.warn;
          console.warn = (): void => undefined;
          try {
            return underGlobalConfig({ epsilon: 1e-6 }, () => {
              const c = f(N, 'config')() as Rec;
              return [c.relTol, c.absTol];
            });
          } finally {
            console.warn = silence;
          }
        },
        'native-equivalent',
        'process-wide config() (#1819)'
      ),
  },
  {
    id: 'config.randomSeed',
    description: 'randomSeed makes random() reproducible (seed a, seed b, seed a again)',
    run: () => {
      const reseeded = (configFn: (o: Rec) => unknown, random: () => unknown): boolean => {
        configFn({ randomSeed: 'parity-a' });
        const first = random();
        configFn({ randomSeed: 'parity-b' });
        configFn({ randomSeed: 'parity-a' });
        return first === random();
      };
      const m = withConfig({});
      const mathjsOk = reseeded(f(m, 'config') as (o: Rec) => unknown, () => f(m, 'random')());
      const r = tryRun(() =>
        underGlobalConfig({}, () =>
          reseeded(f(N, 'config') as (o: Rec) => unknown, () => f(N, 'random')())
        )
      );
      if (r.ok && r.value === true) {
        return { status: 'native-equivalent', note: 'process-wide config({ randomSeed }) (#1824)' };
      }
      return {
        status: 'gap',
        note: `${r.ok ? 'native random() ignores a new randomSeed' : r.message}; mathjs reproducible: ${mathjsOk}`,
      };
    },
  },
  decided(
    'config.events',
    'on/off/once/emit for config and import events',
    'stays on compat (#1823, #1568); native has no emitter'
  ),
  decided(
    'import',
    'math.import with override / silent / wrap',
    'stays on compat (#1823); native equivalent: importFactory, or import functions by name'
  ),
  decided(
    'create',
    'create(factories, config) instance with a subset of factories',
    'stays on compat (#1823); native: import by name + runWithConfig (#1824)'
  ),

  // --- chain -------------------------------------------------------------------------------
  {
    id: 'chain.add-multiply',
    description: 'chain(3).add(4).multiply(2).done()',
    run: () => {
      const go = (ns: Rec): unknown => {
        const c = f(ns, 'chain')(3) as Rec;
        const added = (c.add as AnyFn).call(c, 4) as Rec;
        const doubled = (added.multiply as AnyFn).call(added, 2) as Rec;
        return (doubled.done as AnyFn).call(doubled);
      };
      return compare(
        () => go(M),
        () => go(N)
      );
    },
  },
  ...['subtract', 'divide', 'mean', 'std', 'norm', 'zeta', 'simplify'].map((method): Check => ({
    id: `chain.${method}`,
    description: `chain(x).${method}(...).done() (Chain proxies every function)`,
    run: () => {
      const arg: unknown =
        method === 'simplify'
          ? 'x + x'
          : method === 'mean' || method === 'std' || method === 'norm'
            ? [1, 2, 3]
            : 4;
      const extra: unknown[] = method === 'subtract' || method === 'divide' ? [2] : [];
      const go = (ns: Rec): unknown => {
        const c = f(ns, 'chain')(arg) as Rec;
        const next = (c[method] as AnyFn).apply(c, extra) as Rec;
        return (next.done as AnyFn).call(next);
      };
      return compare(
        () => go(M),
        () => go(N)
      );
    },
  })),

  // --- typed -------------------------------------------------------------------------------
  {
    id: 'typed.create-function',
    description: "typed('double', { number: x => 2x })(4)",
    run: () =>
      compare(
        () => (f(M, 'typed')('double', { number: (x: number) => 2 * x }) as AnyFn)(4),
        () => (f(N, 'typed')('double', { number: (x: number) => 2 * x }) as AnyFn)(4)
      ),
  },
  bool(
    'typed.extend-api',
    'typed.addType / addConversion / referTo / convert exist on the native typed',
    () => {
      const t = N.typed as Rec;
      return ['addType', 'addConversion', 'referTo', 'convert', 'find', 'resolve'].every(
        (k) => typeof t[k] === 'function'
      );
    },
    'a typed-function extension method is missing'
  ),
  decided(
    'typed.per-instance',
    'each create() instance owns its typed',
    'native typed is shared (mathTyped); createMathTSTyped() builds a separate one (#1824)'
  ),

  // --- parser / help -----------------------------------------------------------------------
  {
    id: 'parser.assignment',
    description: "parser().evaluate('x = 3'); evaluate('x + 1')",
    run: () => {
      const go = (p: Rec): unknown => {
        (p.evaluate as AnyFn).call(p, 'x = 3');
        return (p.evaluate as AnyFn).call(p, 'x + 1');
      };
      const plain = tryRun(() => go(f(N, 'parser')() as Rec));
      if (plain.ok)
        return compare(
          () => go(f(M, 'parser')() as Rec),
          () => plain.value
        );
      const unsafe = compare(
        () => go(f(M, 'parser')() as Rec),
        () => go(f(N, 'parser')({ unsafe: true }) as Rec)
      );
      return unsafe.status === 'ok'
        ? {
            status: 'by-design',
            note: 'sandbox refuses assignment; parser({ unsafe: true }) works (#1824)',
          }
        : unsafe;
    },
  },
  {
    id: 'parser.function-definition',
    description: "parser({ unsafe: true }).evaluate('f(x) = x^2'); evaluate('f(3)')",
    run: () => {
      const go = (p: Rec): unknown => {
        (p.evaluate as AnyFn).call(p, 'f(x) = x^2');
        return (p.evaluate as AnyFn).call(p, 'f(3)');
      };
      return compare(
        () => go(f(M, 'parser')() as Rec),
        () => go(f(N, 'parser')({ unsafe: true }) as Rec)
      );
    },
  },
  ...['get', 'set', 'remove', 'clear', 'getAll', 'getAllAsMap'].map((method) =>
    bool(
      `parser.${method}`,
      `parser().${method} exists`,
      () => typeof (f(N, 'parser')() as Rec)[method] === 'function',
      `native parser() has no ${method}`
    )
  ),
  bool(
    'parser.instance',
    'parser() returns an instance of the exported Parser class',
    () => (f(N, 'parser')() as Rec).isParser === true,
    'native parser() is a plain object, not a Parser (isParser is undefined)'
  ),
  bool(
    'help',
    "help('sin').toString() documents sin",
    () => String(f(N, 'help')('sin')).includes('sin'),
    'native help text does not name the function'
  ),

  // --- serialization -----------------------------------------------------------------------
  jsonCheck('Complex', (ns) => f(ns, 'complex')(2, 3)),
  jsonCheck('Fraction', (ns) => f(ns, 'fraction')(1, 3)),
  jsonCheck('BigNumber', (ns) => f(ns, 'bignumber')('0.1')),
  jsonCheck('Unit', (ns) => f(ns, 'unit')('5 cm')),
  jsonCheck('DenseMatrix', (ns) =>
    f(
      ns,
      'matrix'
    )([
      [1, 2],
      [3, 4],
    ])
  ),
  jsonCheck('SparseMatrix', (ns) =>
    f(
      ns,
      'sparse'
    )([
      [1, 0],
      [0, 2],
    ])
  ),
  jsonCheck('Range', (ns) => new (ns.Range as new (...a: unknown[]) => unknown)(0, 4, 2)),
  jsonCheck('Node', (ns) => f(ns, 'parse')('x^2 + 1')),
  {
    id: 'json.replacer',
    description: 'JSON.stringify(value, replacer) keeps Infinity / NaN through the reviver',
    run: () =>
      compare(
        () =>
          JSON.parse(
            JSON.stringify({ a: Infinity, b: NaN }, M.replacer as never),
            M.reviver as never
          ),
        () =>
          JSON.parse(
            JSON.stringify({ a: Infinity, b: NaN }, N.replacer as never),
            N.reviver as never
          )
      ),
  },

  // --- node formatting (form, not capability) -----------------------------------------------
  formatCheck('node.toString', 'x / 2 + sqrt(y)', 'toString'),
  formatCheck('node.toString.parenthesis-all', 'x / 2 + y', 'toString', { parenthesis: 'all' }),
  formatCheck('node.toString.implicit-show', '2x', 'toString', { implicit: 'show' }),
  formatCheck('node.toTex', 'x / 2 + sqrt(y)', 'toTex'),
  formatCheck('node.toTex.parenthesis-auto', '(x + 1) * 2', 'toTex', { parenthesis: 'auto' }),
  formatCheck('node.toTex.unit', '5 cm + 2 inch', 'toTex'),
  formatCheck('node.toHTML', 'x / 2 + sqrt(y)', 'toHTML'),

  // --- expression syntax -------------------------------------------------------------------
  syntaxCheck('syntax.range', '1:4'),
  syntaxCheck('syntax.range-step', '1:2:7'),
  syntaxCheck('syntax.implicit-multiplication', '2x + 3 x', () => ({ x: 3 })),
  syntaxCheck('syntax.conditional', '2 > 1 ? 3 : 4'),
  syntaxCheck('syntax.units', '5 cm + 2 inch'),
  syntaxCheck('syntax.unit-to', '5 cm to inch'),
  syntaxCheck('syntax.unit-in', '5 cm in mm'),
  syntaxCheck('syntax.end', 'a[end]', () => ({ a: [1, 2, 3] })),
  syntaxCheck('syntax.one-based-index', '[10, 20, 30][2]'),
  syntaxCheck('syntax.matrix-slice', 'A[2, :]', () => ({
    A: [
      [1, 2],
      [3, 4],
    ],
  })),
  blockCheck('syntax.assignment', 'x = 3; x + 1'),
  blockCheck('syntax.function-assignment', 'f(x) = x^2; f(3)'),
  syntaxCheck('syntax.comment', '2 + 3 # a comment'),
  blockCheck('syntax.result-set', '1; 2; 3'),
  blockCheck('syntax.hidden-statement', 'a = 2; b = 3'),
  syntaxCheck('syntax.mod', '7 mod 3'),
  syntaxCheck('syntax.xor', 'true xor false'),
  syntaxCheck('syntax.not', 'not true'),
  syntaxCheck('syntax.percentage', '50%'),
  syntaxCheck('syntax.percentage-add', '100 + 10%'),
  syntaxCheck('syntax.factorial', '5!'),
  syntaxCheck('syntax.transpose', "[1, 2; 3, 4]'"),
  syntaxCheck('syntax.bitwise', '[5 & 3, 5 | 3, 5 ^| 3, ~5, 1 << 3, -16 >> 2, -16 >>> 2]'),
  syntaxCheck('syntax.optional-chaining', 'a?.b', () => ({ a: { b: 2 } })),
  syntaxCheck('syntax.optional-chaining-null', 'a?.b', () => ({ a: null })),
  syntaxCheck('syntax.nullish', 'x ?? 3', () => ({ x: null })),
  syntaxCheck('syntax.object', '{a: 2, b: 3}.b'),
  syntaxCheck('syntax.string-index', '"hello"[2]'),
  syntaxCheck('syntax.elementwise', '[1, 2] .* [3, 4]'),
  syntaxCheck('syntax.hex-binary', '0xff + 0b101'),
  syntaxCheck('syntax.complex', 'sqrt(-4) + 2i'),
  syntaxCheck('syntax.unary-power', '-2^2'),
  syntaxCheck('syntax.relational-chain', '1 < 2 < 3'),
  {
    id: 'syntax.big-literal',
    description: 'a number literal beyond IEEE-754 range (1e999999)',
    run: () => {
      const literal = '1e999999';
      return compare(
        () => mathjsEval(literal),
        () => {
          expect(() => nativeEval(literal)).toThrow(
            expect.objectContaining({
              code: 'PARSE_ERROR',
              message: expect.stringMatching(/Numeric overflow/),
            })
          );
          const exact = runWithConfig({ number: 'BigNumber' }, () => nativeEval(literal));
          expect.assert(isBigNumber(exact));
          expect(exact.toExponential()).toBe('1e+999999');
          expect(nativeEval('1e308')).toBe(1e308);
          return nativeEval('Infinity');
        },
        'by-design',
        'Default number parsing rejects finite literals outside binary64 range (#1786). BigNumber preserves the literal exactly, and explicit Infinity gives the mathjs overflow result.'
      );
    },
  },

  // --- transforms (1-based inside expressions) ---------------------------------------------
  syntaxCheck('transform.max-dim', 'max([1, 5; 3, 4], 1)'),
  syntaxCheck('transform.subset-index', 'subset([1, 2, 3], index(2))'),
  syntaxCheck('transform.column', 'column([1, 2; 3, 4], 1)'),
  syntaxCheck('transform.range-inclusive', 'range(1, 3)'),
  syntaxCheck('transform.map-callback', 'map([1, 2], f)', () => ({ f: (x: number) => x * 10 })),
  syntaxCheck('transform.filter-inline', 'filter([1, 2, 3], x > 1)'),
  syntaxCheck('transform.sum-dim', 'sum([1, 2; 3, 4], 1)'),

  // --- custom functions --------------------------------------------------------------------
  {
    id: 'rawArgs',
    description: 'a custom function with rawArgs receives the unevaluated argument nodes',
    run: () => {
      const make = (): AnyFn & { rawArgs?: boolean } => {
        const raw = ((args: Array<{ toString(): string }>) =>
          args.map((a) => a.toString()).join('|')) as AnyFn & { rawArgs?: boolean };
        raw.rawArgs = true;
        return raw;
      };
      // mathjs honours rawArgs on imported functions only; native on a scope function.
      return compare(
        () => {
          const m = withConfig({});
          f(m, 'import')({ raw: make() });
          return f(m, 'evaluate')('raw(x + 1, 2y)');
        },
        () => nativeEval('raw(x + 1, 2y)', { raw: make() }),
        'native-equivalent',
        'a scope function with rawArgs = true (native has no import, #1823)'
      );
    },
  },
  {
    id: 'createUnit',
    description: "createUnit('parityFurlong', '220 yard'); evaluate('1 parityFurlong to m')",
    run: () =>
      compare(
        () => {
          f(M, 'createUnit')('parityFurlong', '220 yard');
          return mathjsEval('1 parityFurlong to m');
        },
        () => {
          f(N, 'createUnit')('parityFurlong', '220 yard');
          return nativeEval('1 parityFurlong to m');
        }
      ),
  },
  {
    id: 'codata.dimensionless-arithmetic',
    description: 'multiply(fineStructure, 2): the dimensionless physical constants are numbers',
    run: () =>
      compare(
        () => f(M, 'multiply')(M.fineStructure, 2),
        () => f(N, 'multiply')(N.fineStructure, 2)
      ),
  },

  // --- native-better pins (plan S4 / G18, #1585) ---------------------------------------------
  {
    id: 'g18.zeta-negative',
    description: 'zeta(-3) = 1/120 (native exact; mathjs 0.008333334577)',
    run: () =>
      closer(
        () => f(M, 'zeta')(-3),
        () => f(N, 'zeta')(-3),
        1 / 120
      ),
  },
  {
    id: 'g18.zeta-complex',
    description: 'zeta(1 + 2i) is finite (mathjs NaN)',
    run: () => {
      const r = tryRun(() => normalize(f(N, 'zeta')(f(N, 'complex')(1, 2))).v as number[]);
      return r.ok && r.value.every(Number.isFinite)
        ? { status: 'native-better', note: 'native finite; mathjs NaN (G18)' }
        : { status: 'gap', note: r.ok ? 'native not finite' : r.message };
    },
  },
  {
    id: 'g18.zeta-bignumber',
    description: 'zeta(bignumber(4)) = pi^4/90',
    run: () =>
      closer(
        () => f(M, 'zeta')(f(M, 'bignumber')(4)),
        () => f(N, 'zeta')(f(N, 'bignumber')(4)),
        Math.PI ** 4 / 90
      ),
  },
  {
    id: 'g18.symbolicEqual-bignumber',
    description: "symbolicEqual('x*y', 'y*x') under number: 'BigNumber' is true",
    run: () => {
      const m = tryRun(() => f(withConfig({ number: 'BigNumber' }), 'symbolicEqual')('x*y', 'y*x'));
      const n = tryRun(() =>
        runWithConfig({ number: 'BigNumber' }, () => f(N, 'symbolicEqual')('x*y', 'y*x'))
      );
      if (n.ok && n.value === true) {
        return m.ok && m.value === true
          ? { status: 'ok', note: '' }
          : { status: 'native-better', note: 'native true; mathjs false (G18)' };
      }
      return { status: 'gap', note: n.ok ? String(n.value) : n.message };
    },
  },
  {
    id: 'g18.range-bignumber',
    description:
      "evaluate('range(\"4:10\")') under number: 'BigNumber' includes 10, like number mode",
    run: () => {
      const n = tryRun(() =>
        runWithConfig({ number: 'BigNumber' }, () => normalize(nativeEval('range("4:10")')))
      );
      if (!n.ok) return { status: 'gap', note: n.message };
      const values = (n.value.v as Array<{ v: number }>).map((e) => e.v);
      return values[values.length - 1] === 10
        ? { status: 'native-better', note: 'native [4..10]; mathjs [4..9] (G18)' }
        : { status: 'gap', note: `native ends at ${values[values.length - 1]}` };
    },
  },
];

/** `native-better` when native is at least as close to `exact` as mathjs and strictly closer. */
function closer(
  mathjs: () => unknown,
  nativeRun: () => unknown,
  exact: number
): { status: Status; note: string } {
  const a = tryRun(() => Number(String(mathjs())));
  const b = tryRun(() => Number(String(nativeRun())));
  if (!b.ok) return { status: 'gap', note: b.message };
  if (!a.ok) return { status: 'native-better', note: 'mathjs throws' };
  const ea = Math.abs(a.value - exact);
  const eb = Math.abs(b.value - exact);
  if (eb < ea)
    return {
      status: 'native-better',
      note: `|error| native ${eb.toExponential(1)}, mathjs ${ea.toExponential(1)}`,
    };
  return eb === ea
    ? { status: 'ok', note: '' }
    : { status: 'differs', note: `native error ${eb}, mathjs ${ea}` };
}

interface FeatureBaseline {
  readonly description: string;
  readonly counts: Record<string, number>;
  readonly checks: FeatureResult[];
}

const NAME = 'features';

describe('native parity: features', () => {
  const results: FeatureResult[] = CHECKS.map((c) => {
    const r = c.run();
    return { id: c.id, status: r.status, note: r.note };
  });

  it('every check has a unique id', () => {
    expect(new Set(results.map((r) => r.id)).size).toBe(results.length);
  });

  it('matches the committed baseline (a fix changes its entry)', () => {
    const counts: Record<string, number> = {};
    for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
    const current: FeatureBaseline = {
      description:
        'Native parity, feature level (functions/tests/native-parity/features.test.ts). ' +
        'Statuses: ok, native-equivalent, by-design, native-better, differs (form only), gap.',
      counts: Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1))),
      checks: results,
    };
    if (WRITE_MODE) {
      writeBaseline(NAME, current);
      return;
    }
    const base = readBaseline<FeatureBaseline>(NAME);
    expect(results.map((r) => `${r.id}: ${r.status}`)).toEqual(
      base.checks.map((r) => `${r.id}: ${r.status}`)
    );
  });
});
