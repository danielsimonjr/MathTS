/**
 * The compat configuration types, in a module of their own.
 *
 * `instance-api.ts` and `mathjs-kernel.ts` need `MathJSConfig`, and `index.ts` imports
 * both of them. With the interface declared in `index.ts`, each of those type imports
 * closed a type-only import cycle through the barrel.
 */

import type {
  CreateUnitDefObject,
  CreateUnitOptions as NativeCreateUnitOptions,
  FormatOptions as NumberFormatOptions,
  JsonTagged,
  UnitDef,
} from '@danielsimonjr/mathts-core/internal';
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
 * Options for `format`. The numeric fields are the native number formatter's
 * options; `fraction` and `truncate` are the fields the generic formatter reads.
 */
export type FormatOptions = NumberFormatOptions & {
  truncate?: number;
  fraction?: 'ratio' | 'decimal';
};

/**
 * Options for `createUnit`. `override` is the native third-argument flag.
 * Prefix, alias, and offset are the definition fields mathjs types on this bag.
 */
export type CreateUnitOptions = NativeCreateUnitOptions &
  Pick<CreateUnitDefObject, 'prefixes' | 'aliases' | 'offset'>;

/** Numerator and denominator of a fraction literal (`{ a, b }`). */
export interface FractionDefinition {
  a: number;
  b: number;
}

/** The random-number bag mathjs names `Distribution`: `random`, `randomInt`, and `pickRandom`. */
export interface Distribution {
  random(size: unknown, min?: unknown, max?: unknown): unknown;
  randomInt(min: unknown, max?: unknown): unknown;
  pickRandom(array: unknown): unknown;
}

/** A factory of the dependency scope. `create` calls it with the resolved dependencies. */
export type FactoryFunction<T = unknown> = (scope: Record<string, unknown>) => T;

/**
 * Nested map of {@link FactoryFunction} values. `create` flattens this the way
 * the core factory loader walks a factory list.
 */
export type FactoryFunctionMap = {
  [key: string]: FactoryFunction<unknown> | FactoryFunctionMap;
};

/** Unit JSON: a `Unit` tag plus the value, unit name, and prefix flag `toJSON` writes. */
export type MathJSON = JsonTagged<
  'Unit',
  {
    value: number;
    unit: string;
    fixPrefix?: boolean;
    skipSimp?: boolean;
  }
>;

/** One factor of a unit product. `prefix` is the prefix name (`'k'`, `''`). */
export interface UnitComponent {
  unit: UnitDef;
  prefix: string;
  power: number;
};
