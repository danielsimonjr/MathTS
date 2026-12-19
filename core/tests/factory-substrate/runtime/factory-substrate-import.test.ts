import { describe, it, expect, vi } from 'vitest';
import { importFactory } from '../../../src/factory-substrate/runtime/import.js';
import { factory, type FactoryFunction } from '../../../src/factory-substrate/runtime/factory.js';

type ImportFactoryArgs = Parameters<typeof importFactory>;

describe('importFactory', () => {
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
