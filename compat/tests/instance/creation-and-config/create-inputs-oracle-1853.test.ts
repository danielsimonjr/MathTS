/**
 * #1853: compat `create` takes the inputs that mathjs 15.3.0 `create` takes, and builds
 * the same instance from them. mathjs imports `Object.values(deepFlatten(factories))`
 * into a bare instance: `create(all)` is the complete instance, a selection of
 * dependency bundles is an instance with those functions, an input without a factory is
 * the bare instance, and an input that holds anything but a factory throws. Each input
 * runs on mathjs and on compat; the outcome (the sorted own names of the instance, a few
 * calls, or the error) must be the same. The functions of a selection must be the
 * mathjs-factory functions (the #1787 dispatch), so the calls go through them.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../../src/index.js';

/** The surface that the cases read from either library. */
interface Lib {
  [name: string]: unknown;
}
type Create = (factories?: unknown, config?: unknown) => Lib;
// The one cast of this file: both libraries are read through the same loose surface.
const asLib = (value: unknown): Lib => value as Lib;
const createOf = (L: Lib): Create => L.create as Create;

interface Input {
  label: string;
  /** The arguments of `create`, built from the module of one library. */
  args: (L: Lib) => unknown[];
  /** Calls to make on the instance; a name that the instance lacks shows as missing. */
  calls?: [string, ...unknown[]][];
}

const ARITHMETIC_CALLS: [string, ...unknown[]][] = [
  ['add', 1, 2],
  ['add', [1, 2], 3],
  ['sqrt', -4],
  ['bitAnd', 12, 10],
  ['norm', [3, 4]],
  ['xgcd', 12, 18],
];

const INPUTS: Input[] = [
  { label: 'create()', args: () => [] },
  { label: 'create(undefined)', args: () => [undefined] },
  { label: 'create(null)', args: () => [null] },
  { label: 'create(1)', args: () => [1] },
  { label: "create('x')", args: () => ['x'] },
  { label: 'create({})', args: () => [{}] },
  { label: 'create([])', args: () => [[]] },
  { label: 'create(new Map())', args: () => [new Map()] },
  { label: 'create(() => 1)', args: () => [() => 1] },
  { label: 'create({ a: { b: {} } })', args: () => [{ a: { b: {} } }] },
  { label: 'create(all)', args: (L) => [L.all], calls: ARITHMETIC_CALLS },
  {
    label: "create(all, { number: 'BigNumber' })",
    args: (L) => [L.all, { number: 'BigNumber' }],
    calls: [['add', 1, 2]],
  },
  { label: 'create(create(all))', args: (L) => [createOf(L)(L.all)] },
  { label: 'create({ foo: 1 })', args: () => [{ foo: 1 }] },
  { label: 'create({ foo: () => 1 })', args: () => [{ foo: () => 1 }] },
  { label: 'create({ ...all, foo: 1 })', args: (L) => [{ ...(L.all as object), foo: 1 }] },
  { label: 'create({ precision: 20 })', args: () => [{ precision: 20 }] },
  { label: 'create([1])', args: () => [[1]] },
  { label: 'create({ a: undefined })', args: () => [{ a: undefined }] },
  { label: 'create({ a: null })', args: () => [{ a: null }] },
  { label: 'create([null])', args: () => [[null]] },
  { label: 'create(createAdd)', args: (L) => [L.createAdd] },
  { label: 'create([createAdd])', args: (L) => [[L.createAdd]] },
  { label: 'create({ createAdd })', args: (L) => [{ createAdd: L.createAdd }] },
  {
    label: 'create({ addDependencies })',
    args: (L) => [{ addDependencies: L.addDependencies }],
    calls: ARITHMETIC_CALLS,
  },
  {
    label: 'create({ sqrtDependencies, bitAndDependencies })',
    args: (L) => [
      { sqrtDependencies: L.sqrtDependencies, bitAndDependencies: L.bitAndDependencies },
    ],
    calls: ARITHMETIC_CALLS,
  },
  {
    label: 'create([normDependencies, xgcdDependencies])',
    args: (L) => [[L.normDependencies, L.xgcdDependencies]],
    calls: ARITHMETIC_CALLS,
  },
  {
    label: 'create({ addDependencies }, { matrix: "Array" })',
    args: (L) => [{ addDependencies: L.addDependencies }, { matrix: 'Array' }],
    calls: [['add', [1, 2], 3]],
  },
];

function render(value: unknown): string {
  if (value !== null && typeof value === 'object' && (value as { isMatrix?: boolean }).isMatrix) {
    const m = value as { storage(): string; toArray(): unknown };
    return `Matrix ${m.storage()} ${JSON.stringify(m.toArray())}`;
  }
  if (value !== null && typeof value === 'object' && (value as { isComplex?: boolean }).isComplex) {
    return `Complex ${String(value)}`;
  }
  return `${typeof value} ${JSON.stringify(value)}`;
}

function thrown(error: unknown): string {
  if (!(error instanceof Error)) return `threw ${String(error)}`;
  return `throws ${error.constructor.name}: ${error.message}`;
}

function outcome(L: Lib, input: Input): string {
  let instance: Lib;
  try {
    instance = asLib(createOf(L)(...input.args(L)));
  } catch (error) {
    return thrown(error);
  }
  const lines = [`names ${Object.keys(instance).sort().join(' ')}`];
  for (const [name, ...args] of input.calls ?? []) {
    const fn = instance[name];
    if (typeof fn !== 'function') {
      lines.push(`${name}: missing`);
      continue;
    }
    try {
      lines.push(`${name}: ${render((fn as (...a: unknown[]) => unknown)(...args))}`);
    } catch (error) {
      lines.push(`${name}: ${thrown(error)}`);
    }
  }
  return lines.join('\n');
}

describe('#1853 create inputs against mathjs 15.3.0', () => {
  it.each(INPUTS.map((input) => [input.label, input] as const))('%s', (_label, input) => {
    expect(outcome(asLib(compat), input)).toBe(outcome(asLib(mathjs), input));
  });

  it('the create of an instance takes its first argument as the config', () => {
    const run = (L: Lib): string => {
      const instance = createOf(L)(L.all);
      const sibling = (instance.create as Create)({ number: 'BigNumber' }, { number: 'Fraction' });
      const config = (sibling.config as () => { number: string })();
      const bare = createOf(L)();
      return `${config.number} ${Object.keys(sibling).length > 300} ${
        Object.keys((bare.create as Create)()).length
      }`;
    };
    expect(run(asLib(compat))).toBe(run(asLib(mathjs)));
  });

  it('a selection holds the mathjs-factory functions of the #1787 dispatch', () => {
    // A Fraction operand: the earlier compat wrappers and the mathjs factory differ here.
    const run = (L: Lib): string => {
      const selected = createOf(L)({
        addDependencies: L.addDependencies,
        fractionDependencies: L.fractionDependencies,
      });
      const fraction = selected.fraction as (n: number, d: number) => unknown;
      const add = selected.add as (a: unknown, b: unknown) => unknown;
      try {
        return render(add(fraction(1, 3), 0.5));
      } catch (error) {
        return thrown(error);
      }
    };
    expect(run(asLib(compat))).toBe(run(asLib(mathjs)));
  });
});
