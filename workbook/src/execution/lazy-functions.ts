/**
 * Lazy loader for `@danielsimonjr/mathts-functions`.
 *
 * Defers importing the full mathematical function factory graph (~1.8 s cold load)
 * until a workbook actually evaluates a code/test/tensor cell or explicitly opts
 * into the WASM/WebGPU compute backend. Non-executing paths (document open/save,
 * validation, dependency graphs, static HTML/TeX/JSON/MDZ export) pay zero cost.
 */

import { createRequire } from 'node:module';
import type * as MathFunctions from '@danielsimonjr/mathts-functions';

type MathFunctionsModule = typeof MathFunctions;

let cached: MathFunctionsModule | undefined;
let pending: Promise<MathFunctionsModule> | undefined;

/** Return the already-loaded `@danielsimonjr/mathts-functions` module, or `undefined`. */
export function getLoadedFunctions(): MathFunctionsModule | undefined {
  return cached;
}

/** Asynchronously load and cache `@danielsimonjr/mathts-functions` via native ESM `import()`. */
export async function loadFunctionsAsync(): Promise<MathFunctionsModule> {
  if (cached) return cached;
  if (!pending) {
    pending = import('@danielsimonjr/mathts-functions').then((mod) => {
      cached = mod;
      return mod;
    });
  }
  return pending;
}

/**
 * Synchronously return `@danielsimonjr/mathts-functions`, loading it on first call
 * via Node/Bun's `createRequire` ESM interop when not already preloaded asynchronously.
 */
export function getFunctionsSync(): MathFunctionsModule {
  if (cached) return cached;
  const req = createRequire(import.meta.url);
  cached = req('@danielsimonjr/mathts-functions') as MathFunctionsModule;
  return cached;
}
