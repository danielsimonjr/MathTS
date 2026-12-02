import { describe, it, expect, beforeEach } from 'vitest';
import type { UnaryFastPathGlobal } from './unary-fast-path-mock.js';

const KEYS = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'abs', 'exp', 'log'] as const;

export async function registerUnaryFastPathSuite(
  create: (typeof import('../../src/index.js'))['create'],
  all: (typeof import('../../src/index.js'))['all']
) {
  const g = globalThis as UnaryFastPathGlobal;
  const counts = (g.__fpCounts ??= { runWithConfig: 0, typed: {} });

  const total = () => counts.runWithConfig + Object.values(counts.typed).reduce((a, b) => a + b, 0);

  describe('unary number fast path (#889)', () => {
    beforeEach(() => {
      counts.runWithConfig = 0;
      counts.typed = {};
    });

    for (const key of KEYS) {
      it(`${key}(number) in the real domain skips the config wrapper and the typed function`, () => {
        const mt = create(all, { precision: 32 });
        const f = (mt as unknown as Record<string, (x: unknown) => unknown>)[key];
        for (const x of [0.5, 0, 1]) f(x);
        expect(total()).toBe(0);
      });

      it(`${key} still reaches the typed function for a non-number argument`, () => {
        const mt = create(all);
        const f = (mt as unknown as Record<string, (x: unknown) => unknown>)[key];
        // #1789, #1868: one Complex argument of these functions runs the complex.js
        // formula in compat and does not call typed; a boolean still does.
        const complexInCompat = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan'].includes(key);
        const arg = complexInCompat ? true : mt.complex(0.5, 0.25);
        f(arg);
        expect(counts.typed[key]).toBeGreaterThan(0);
      });
    }

    it('a number outside the real domain (sqrt(-1), asin(2)) is not answered by the fast path', () => {
      const mt = create(all);
      mt.sqrt(-1);
      expect(counts.typed.sqrt).toBe(1);
      // #1789: asin of a number outside [-1, 1] is the complex.js value of
      // mathjs, computed in compat; the fast path would return Math.asin(2), NaN.
      const z = mt.asin(2) as { re: number; im: number };
      expect(z.re).toBe(Math.PI / 2);
      expect(z.im).toBeCloseTo(-1.3169578969248166, 15);
    });

    it('config() after creation still reaches the wrapper for non-number input', () => {
      const mt = create(all);
      mt.config({ number: 'BigNumber', precision: 32 });
      counts.runWithConfig = 0;
      mt.sin(0.5);
      expect(counts.runWithConfig).toBe(0);
      mt.sin(mt.bignumber(0.5));
      expect(counts.runWithConfig).toBeGreaterThan(0);
    });
  });
}
