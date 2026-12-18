import { describe, it, expect } from 'vitest';
import * as fns from '@danielsimonjr/mathts-functions';
import * as factories from '@danielsimonjr/mathts-functions/internal/factories';

/**
 * GC4 — mathjs canonical-name parity. Five functions were only exported under a
 * `factory_`-prefixed or renamed identifier; `help` was missing entirely. This
 * pins the bare mathjs spellings so `import { cumsum } from '...'` works.
 */
describe('GC4: mathjs canonical-name aliases', () => {
  it('bare names alias their renamed source exports', () => {
    expect(Reflect.get(fns, 'cumsum')).toBe(factories.factory_cumsum);
    expect(Reflect.get(fns, 'ctranspose')).toBe(factories.factory_ctranspose);
    expect(Reflect.get(fns, 'createUnit')).toBe(factories.factory_createUnit);
    expect(Reflect.get(fns, 'apply')).toBe(Reflect.get(fns, 'mapSlices'));
    expect(Reflect.get(fns, 'index')).toBe(Reflect.get(fns, 'indexFn'));
  });

  it('cumsum computes a cumulative sum', () => {
    expect((fns as { cumsum: (a: number[]) => number[] }).cumsum([1, 2, 3, 4])).toEqual([
      1, 3, 6, 10,
    ]);
  });

  it('help returns documentation for a function name', () => {
    const help = (fns as { help: (s: string) => unknown }).help;
    expect(typeof help).toBe('function');
    const doc = help('sin');
    expect(String(doc)).toMatch(/sin/i);
  });

  it('help throws for an unknown name', () => {
    const help = (fns as { help: (s: string) => unknown }).help;
    expect(() => help('not_a_real_function_xyz')).toThrow(/No documentation/);
  });
});
