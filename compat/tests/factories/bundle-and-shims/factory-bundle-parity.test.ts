import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import { all, create } from '../../../src/index.js';

function selectedFactoryOutcome(createSelection: () => object, name: string) {
  let selection: object;
  try {
    selection = createSelection();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { stage: 'create', error: error.constructor.name, message: error.message };
  }
  try {
    return {
      stage: 'read',
      own: Object.hasOwn(selection, name),
      type: typeof Reflect.get(selection, name),
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { stage: 'read', error: error.constructor.name, message: error.message };
  }
}

describe('compat factory bundles', () => {
  it('loads nested factories by their declared names and resolves dependencies', () => {
    const math = create(all);
    const initial = math.factory('initial', [], () => 7);
    const answer = math.factory(
      'answer',
      ['initial'],
      ({ initial }: { initial: number }) =>
        () =>
          initial * 6
    );
    const bundle = { group: { createInitial: initial, createAnswer: answer } };
    const actual = create(bundle) as unknown as Record<string, unknown>;
    const expected = oracle.create(
      bundle as Parameters<typeof oracle.create>[0]
    ) as unknown as Record<string, unknown>;

    expect((actual.answer as () => number)()).toBe((expected.answer as () => number)());
    expect(actual.initial).toBe(expected.initial);
    expect(actual.createAnswer).toBeUndefined();
    expect(actual.sin).toBeUndefined();
  });

  it('accepts a mathjs dependency bundle with the same subset surface', () => {
    const bundle = {
      sinDependencies: (oracle as unknown as Record<string, unknown>).sinDependencies,
    };
    const actual = create(bundle);
    const expected = oracle.create(bundle as Parameters<typeof oracle.create>[0]);
    expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
    expect(actual.sin(0.25)).toBe(expected.sin(0.25));
  });

  it('matches MathJS when each built-in factory is selected on its own', () => {
    const expectedFactories = oracle.all!;
    const names = Object.keys(expectedFactories).sort();
    expect(Object.keys(all).sort()).toEqual(names);
    for (const name of names) {
      const builtin = all[name as keyof typeof all];
      const reference = expectedFactories[name as keyof typeof expectedFactories];
      expect(
        selectedFactoryOutcome(() => create({ [name]: builtin }), builtin.fn),
        name
      ).toEqual(selectedFactoryOutcome(() => oracle.create({ [name]: reference }), builtin.fn));
    }
  });

  it('rejects a raw custom function as mathjs does (#1853)', () => {
    const answer = () => 42;
    expect(() => oracle.create({ answer } as never)).toThrow(
      new TypeError('Factory, Object, or Array expected')
    );
    expect(() => create({ answer })).toThrow(new TypeError('Factory, Object, or Array expected'));
  });
});

function missingDependencyOutcome(factory: (...args: never[]) => unknown, scope: object = {}) {
  try {
    Reflect.apply(factory, undefined, [scope]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.message, Object.keys(error)];
  }
  throw new Error('Expected a missing dependency error');
}

it('projects direct factory dependency errors through the same named and bundled factory', async () => {
  const compat = await import('../../../src/index.js');
  for (const name of [
    'createAbs',
    'createSin',
    'createHypot',
    'createFibonacciHeapClass',
    'createE',
    'createPi',
    'createTau',
    'createPhi',
    'createLN2',
    'createLN10',
    'createLOG2E',
    'createLOG10E',
    'createSQRT1_2',
    'createSQRT2',
    'createInfinity',
    'createNaN',
    'createI',
    'createUppercaseE',
    'createUppercasePi',
  ] as const) {
    const native = compat[name];
    const reference = Reflect.get(oracle, name) as typeof native;
    expect(native).toBe(compat.all[name]);
    if (name in compat.default) expect(Reflect.get(compat.default, name)).toBe(native);
    expect(native.fn).toBe(reference.fn);
    expect(native.dependencies).toEqual(reference.dependencies);
    expect(Reflect.get(native, 'meta')).toEqual(Reflect.get(reference, 'meta'));
    expect(missingDependencyOutcome(native)).toEqual(missingDependencyOutcome(reference));
  }
});

it('reads constant factory dependencies in MathJS order and computes the configured value', async () => {
  const compat = await import('../../../src/index.js');
  function invoke(factory: typeof compat.createPi) {
    const reads: string[] = [];
    const scope = {
      get config() {
        reads.push('config');
        return { number: 'number' };
      },
      get BigNumber() {
        reads.push('BigNumber');
        return compat.BigNumber;
      },
    };
    return [Reflect.apply(factory, undefined, [scope]), reads];
  }
  expect(invoke(compat.createPi)).toEqual(invoke(Reflect.get(oracle, 'createPi')));
});

it('matches direct factory diagnostics for empty and partially satisfied dependency scopes', async () => {
  const compat = await import('../../../src/index.js');
  for (const [name, reference] of Object.entries(oracle.all)) {
    if (typeof reference !== 'function') throw new Error('Expected a factory: ' + name);
    const factory = Reflect.get(compat.all, name);
    const dependencies: string[] = Reflect.get(reference, 'dependencies');
    const required = dependencies.filter((dependency) => !dependency.startsWith('?'));
    if (required.length === 0) continue;
    const scopes: Record<string, unknown>[] = [{}];
    for (const supplied of required.slice(0, -1)) scopes.push({ [supplied]: true });
    for (const scope of scopes) {
      expect(missingDependencyOutcome(factory, scope), name).toEqual(
        missingDependencyOutcome(reference, scope)
      );
    }
  }
});
