/**
 * What a sandboxed expression can name: math values and synchronous, stateless functions.
 *
 * The namespace is merged from every layer of the package, so these tests read the whole of it
 * (through a `rawArgs` scope function, which receives the namespace) instead of a list of names.
 * A binding that a later change adds is checked as well.
 */
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as F from '../../src/index.js';
import { expressionBindings } from '../../src/support/expression-capabilities.js';

type Fn = (...args: unknown[]) => unknown;

/** The namespace that `evaluate` compiles against under the default policy. */
function namespace(): Record<string, unknown> {
  let seen: Record<string, unknown> = {};
  const grab = Object.assign(
    (_args: unknown, math: Record<string, unknown>) => {
      seen = math;
      return 1;
    },
    { rawArgs: true }
  );
  F.evaluate('grab(1)', { grab });
  return seen;
}

const run = (expr: string, scope: Record<string, unknown> = {}): unknown => F.evaluate(expr, scope);

/** A plain object: a namespace, a registry or a config, not a value of a math class. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function holdsFunction(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'function') return true;
  if (!isPlainObject(value) || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((member) => holdsFunction(member, seen));
}

/** Whether an expression reads `name` as a unit. */
function isUnit(name: string): boolean {
  try {
    run(`1 ${name}`);
    return true;
  } catch {
    return false;
  }
}

/** The state of the process that a later call, of any user, reads. */
function hostState(): string {
  return JSON.stringify([
    String(run('2 inch to cm')),
    isUnit('zork'),
    F.getExchangeRates(),
    F.getUnitSystem(),
    F.unitSystems(),
    F.config(),
    F.getComputePool().isReady(),
  ]);
}

const DENIED = ['createUnit', 'parse', 'simplify', 'derivative', 'chain', 'resolve', 'parser'];

describe('the namespace of a sandboxed expression', () => {
  const math = namespace();
  const names = Object.keys(math);

  it('is the full function surface, so the checks below are not vacuous', () => {
    expect(names.length).toBeGreaterThan(1000);
    for (const name of ['sin', 'mean', 'det', 'matrix', 'unit', 'speedOfLight', 'pi']) {
      expect(names).toContain(name);
    }
  });

  it('has no other name for a function that the denylist holds back', () => {
    const denied = new Set(DENIED.map((name) => (F as Record<string, unknown>)[name]));
    denied.delete(undefined);
    expect(denied.size).toBeGreaterThan(3);
    expect(names.filter((name) => denied.has(math[name]))).toEqual([]);
    expect(names.filter((name) => name.startsWith('factory_'))).toEqual([]);
  });

  it('has no object that holds functions', () => {
    expect(names.filter((name) => isPlainObject(math[name]) && holdsFunction(math[name]))).toEqual(
      []
    );
  });

  it('is the same for an operand that a transform compiles', () => {
    // `map`, `and`, `??` compile their operands through the node classes, on a second namespace.
    for (const name of ['math', 'mathWithTransform', 'nodeOperations', 'simplifyUtil']) {
      expect(() => run(`null ?? ${name}`)).toThrow(/Undefined symbol/);
      expect(() => run(`map([1], x + ${name}.a)`)).toThrow(/Undefined symbol/);
    }
  });
});

describe('expressionBindings', () => {
  const build = (): number => 1;
  const sum = (): number => 2;

  it('holds a denied function back under any name', () => {
    const scope = { build, renamed: build, factory_other: sum, sum };
    expect(expressionBindings(scope, new Set([build]))).toEqual({ sum });
  });

  it('holds back a namespace, also a nested one and one that refers to itself', () => {
    const cyclic: Record<string, unknown> = { data: 1 };
    cyclic.self = cyclic;
    const holder: Record<string, unknown> = { tools: { sum } };
    holder.self = holder;
    const bare = Object.assign(Object.create(null) as Record<string, unknown>, { sum });
    expect(expressionBindings({ holder, bare, cyclic }, new Set())).toEqual({ cyclic });
  });

  it('keeps values: numbers, lists, data objects and instances of a class', () => {
    const scope = { n: 1, list: [sum], data: { a: { b: 2 } }, unit: run('3 cm'), nothing: null };
    expect(expressionBindings(scope, new Set())).toEqual(scope);
  });

  it('changes neither the namespace that it reads nor a synchronous function', () => {
    const scope = { sum, build, factory_build: build };
    const out = expressionBindings(scope, new Set([build]));
    expect(out.sum).toBe(sum);
    expect(Object.keys(scope)).toEqual(['sum', 'build', 'factory_build']);
  });
});

describe('an expression and the state of the process', () => {
  let before = '';
  beforeEach(() => {
    before = hostState();
  });
  afterEach(() => {
    F.resetExchangeRates();
    F.setUnitSystem('auto');
  });
  afterAll(async () => {
    await F.terminatePool();
  });

  it.each([
    'factory_createUnit("zork")',
    'factory_createUnit({inch: "1 m"}, {override: true})',
    'factory_compatBridge.createCompatTyped()',
    '$UnitSystem.set("us")',
    'setUnitSystem("us")',
    'newUnitSystem("zork", {length: "ft"})',
    'removeUnitSystem("us")',
    'removeUnit("inch")',
    'setExchangeRates({EUR: 1000000})',
    'resetExchangeRates()',
    'setRandomGeneratorState(42)',
    'seedProbabilityRng(42)',
    'initializePool()',
    'terminatePool()',
    'getComputePool()',
    'initializeSignal()',
    'terminateSignal()',
    'initializeStatistics()',
    'terminateStatistics()',
  ])('has no name for %s, and changes nothing', (expr) => {
    // The name does not resolve: a refusal of the result would come after the call has run.
    const noSuchName = /Undefined (function|symbol)/;
    expect(() => run(expr)).toThrow(noSuchName);
    expect(() => F.compileExpr(expr).evaluate()).toThrow(noSuchName);
    expect(() => F.parser().evaluate(expr)).toThrow(noSuchName);
    expect(hostState()).toBe(before);
  });

  it('refuses a revived parser function that names a held-back alias', () => {
    const revived = F.Parser.fromJSON({
      variables: {},
      functions: { f: 'f() = factory_createUnit({inch: "1 m"}, {override: true})' },
    });
    expect(() => revived.evaluate('f()')).toThrow(/Undefined function/);
    expect(hostState()).toBe(before);
    expect(String(F.evaluate('2 inch to cm'))).toBe('5.08 cm');
  });

  it('no function of the namespace changes it', () => {
    const args = [
      '',
      '"us"',
      '"inch"',
      '"zork"',
      '{EUR: 5}',
      '{zork: "3 m"}, {override: true}',
      '"zork", {length: "ft"}',
    ];
    const math = namespace();
    const changed: string[] = [];
    for (const name of Object.keys(math)) {
      if (typeof math[name] !== 'function') continue;
      for (const list of args) {
        try {
          run(`${name}(${list})`);
        } catch {
          // Most functions refuse these arguments; only the state matters here.
        }
      }
      if (hostState() !== before) {
        changed.push(name);
        before = hostState();
      }
    }
    expect(changed).toEqual([]);
  });
});

describe('an asynchronous function in an expression', () => {
  const rejections: unknown[] = [];
  const onRejection = (reason: unknown): void => {
    rejections.push(reason);
  };
  beforeEach(() => {
    rejections.length = 0;
    process.on('unhandledRejection', onRejection);
  });
  afterEach(() => {
    process.off('unhandledRejection', onRejection);
  });
  const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 50));

  it.each([
    'chiSquareTest(1)',
    'chiSquareTest(1) + 1',
    '[chiSquareTest(1), chiSquareTest(2)]',
    'map([1, 2], chiSquareTest)',
    'mannWhitneyTest(1)',
    'parallelFFTPower("a")',
  ])('refuses %s in the call, and leaves no rejected promise behind', async (expr) => {
    expect(() => run(expr)).toThrow();
    await settle();
    expect(rejections).toEqual([]);
  });

  it('no function of the namespace leaves one behind', async () => {
    const math = namespace();
    for (const name of Object.keys(math)) {
      if (typeof math[name] !== 'function') continue;
      for (const list of ['1', '"a"', '[1, 2], "a"']) {
        try {
          run(`${name}(${list})`);
        } catch {
          // A synchronous error is the caller's to catch.
        }
      }
    }
    await settle();
    expect(rejections).toEqual([]);
  });

  it('keeps the synchronous signatures of a function that has both', () => {
    expect(run('parallelStatMax(1, 2)')).toBe(2);
    expect(run('parallelStatMean(1, 2, 3)')).toBe(2);
  });

  it('stays available to a trusted caller, who can wait for it', async () => {
    const sample = [2.1, 3.4, 1.9, 5.6, 4.4, 3.8, 2.7, 4.9];
    const direct = await (F.shapiroWilkTest as Fn)(sample);
    expect(await F.evaluate('shapiroWilkTest(s)', { s: sample }, { unsafe: true })).toEqual(direct);
  });
});
