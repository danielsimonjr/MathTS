import { describe, it, expect, vi } from 'vitest';
import { typed } from '../../../src/typed.js';
import { importFactory as publicImportFactory } from '../../../src/factory-substrate/index.js';
import { importFactory } from '../../../src/factory-substrate/runtime/import.js';
import { factory, type FactoryFunction } from '../../../src/factory-substrate/runtime/factory.js';

type ImportFactoryArgs = Parameters<typeof importFactory>;

describe('importFactory', () => {
  function createImporter() {
    const math: Parameters<typeof publicImportFactory>[2] = {
      expression: { transform: {}, mathWithTransform: {} },
      emit: vi.fn(),
    };
    const register = publicImportFactory(typed, (factory) => factory.fn, math, {});
    return { math, register };
  }

  it('registers a constant and preserves it on duplicate imports', () => {
    const { math, register } = createImporter();
    register({ dozen: 12 });
    expect(math.dozen).toBe(12);
    expect(math.expression.mathWithTransform.dozen).toBe(12);
    expect(() => register({ dozen: 13 })).toThrow('Cannot import "dozen": already exists');
    register({ dozen: 13 }, { silent: true });
    expect(math.dozen).toBe(12);
  });

  it('merges typed overloads and replaces the signature table on override', () => {
    const { math, register } = createImporter();
    register({ twice: typed('twice', { number: (n: number) => 2 * n }) });
    register({ twice: typed('twice', { string: (s: string) => s + s }) });
    const merged = math.twice;
    if (!typed.isTypedFunction(merged)) throw new Error('Expected a typed function');
    expect(merged(6)).toBe(12);
    expect(merged('ab')).toBe('abab');

    register({ twice: typed('replacement', { number: () => 0 }) }, { override: true });
    const replaced = math.twice;
    if (!typed.isTypedFunction(replaced)) throw new Error('Expected a typed function');
    expect(replaced.name).toBe('twice');
    expect(Object.keys(replaced.signatures)).toEqual(['number']);
    expect(replaced(6)).toBe(0);
    expect(math.expression.mathWithTransform.twice).toBe(replaced);
  });

  it('should support non-lazy factories', () => {
    // Mock typed function
    const typed = Object.assign(
      vi.fn((...args: unknown[]) => args),
      {
        isTypedFunction: vi.fn(() => false),
      }
    );
    const _load = vi.fn((factory: FactoryFunction) => factory.fn);

    const math: ImportFactoryArgs[2] = {
      expression: {
        transform: {},
        mathWithTransform: {},
      },
      emit: vi.fn(),
    };

    const importedFactories: ImportFactoryArgs[3] = {};

    const mathImport = importFactory(typed, _load, math, importedFactories);

    let factoryCalled = false;
    const nonLazyFactory = factory(
      'myFunction',
      [],
      () => {
        factoryCalled = true;
        return () => 42;
      },
      { lazy: false }
    );

    expect(factoryCalled).toBe(false);

    mathImport([nonLazyFactory]);

    expect(factoryCalled).toBe(true);
    expect((math.myFunction as () => number)()).toBe(42);
  });
});
