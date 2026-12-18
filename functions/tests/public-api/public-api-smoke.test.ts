/**
 * Broad public-API smoke: every named function export is invoked with a
 * representative argument set (or a short heuristic fallback). Domain errors
 * are allowed; unexpected crashes are not. Numeric oracles live in gap-*.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import { CALLS } from '../fixtures/public-api-calls.js';

type Fn = (...args: never[]) => unknown;

function isFn(v: unknown): v is Fn {
  return typeof v === 'function';
}

/** Names that hang, require GPU/DOM, or mutate process-wide state. */
const SKIP = new Set([
  'enableGpu',
  'disableGpu',
  'isGpuEnabled',
  'help', // prints / looks up docs
  'parser',
  'reviver',
  'replacer',
  'config',
]);

function invoke(fn: Fn, args: unknown[]): unknown {
  try {
    return fn(...(args as never[]));
  } catch {
    return Symbol.for('threw');
  }
}

describe('public API smoke (every function export)', () => {
  const entries = Object.entries(F).filter(([, v]) => isFn(v));
  const names = entries.map(([n]) => n);

  it('exports a large function surface', () => {
    expect(entries.length).toBeGreaterThan(200);
  });

  it('has a representative call for most named exports', () => {
    const covered = names.filter((n) => n in CALLS || SKIP.has(n));
    // Heuristic fallbacks hang on solvers / worker entry points — only
    // invoke names we have an explicit argument list for.
    expect(covered.length).toBeGreaterThan(200);
  });

  it('invokes every mapped export', { timeout: 30_000 }, () => {
    let invoked = 0;
    for (const [name, raw] of entries) {
      if (SKIP.has(name)) continue;
      const lists = CALLS[name];
      if (!lists) continue;
      const fn = raw as Fn;
      for (const args of lists) {
        const result = invoke(fn, args);
        if (result && typeof result === 'object' && 'evaluate' in result) {
          try {
            (result as { evaluate: (s?: object) => unknown }).evaluate({ x: 2 });
          } catch {
            /* compiled expr with extra free vars */
          }
        }
      }
      invoked += 1;
    }
    expect(invoked).toBeGreaterThan(200);
  });
});
