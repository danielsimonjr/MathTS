/**
 * #2682 PR 13: the expression namespace is merged from the scope layers on the first
 * evaluate, not at module load. A binding added to `factoryScope` after import but before the
 * first evaluate is therefore visible; an eager merge at load would not see it.
 * This file must not evaluate anything before the probe below.
 */
import { describe, it, expect } from 'vitest';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { evaluate } from '../../src/factories/evaluate.js';

describe('expression scope is built on first use', () => {
  it('sees a scope-layer binding added after import', () => {
    const layer: Record<string, unknown> = factoryScope;
    layer.lazyScopeProbe2682 = 41;
    try {
      expect(evaluate('lazyScopeProbe2682 + 1')).toBe(42);
    } finally {
      delete layer.lazyScopeProbe2682;
    }
  });
});
