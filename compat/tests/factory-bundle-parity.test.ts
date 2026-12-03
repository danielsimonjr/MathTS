import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import { all, create } from '../src/index.js';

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
      ({ initial }) =>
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
