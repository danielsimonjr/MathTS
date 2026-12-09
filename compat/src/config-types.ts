/**
 * The compat configuration types, in a module of their own.
 *
 * `instance-api.ts` and `mathjs-kernel.ts` need `MathJSConfig`, and `index.ts` imports
 * both of them. With the interface declared in `index.ts`, each of those type imports
 * closed a type-only import cycle through the barrel.
 */

import type { FactoryFunction } from '@danielsimonjr/mathts-core';
import type * as mathFunctions from '@danielsimonjr/mathts-functions';

/**
 * The shared functions runtime config that `config()` forwards to and merges back.
 */
export type FunctionsRuntimeConfig = ReturnType<typeof mathFunctions.config>;

/**
 * mathjs-compatible configuration interface.
 *
 * Every runtime key is here (`relTol`, `absTol`, `numberFallback`, `predictable`,
 * `legacySubset`, ...), because `config()` returns the merged functions config: a
 * narrower type hid keys the returned object always carries.
 */
export interface MathJSConfig extends Partial<FunctionsRuntimeConfig> {
  /** Numeric precision for BigNumber (default: 64) */
  precision?: number;
  /** Matrix type: 'Matrix' or 'Array' */
  matrix?: 'Matrix' | 'Array';
  /** Number type for parsing */
  number?: FunctionsRuntimeConfig['number'];
  /** Epsilon for floating point comparisons (mathjs < 13; superseded by `relTol`) */
  epsilon?: number;
  /** Predictable random seed */
  randomSeed?: string | null;
}

/**
 * Nested map of native factories. `create` flattens this the way the core
 * factory loader walks a factory list.
 */
export type FactoryFunctionMap = {
  [key: string]: FactoryFunction | FactoryFunctionMap;
};
