/**
 * The compat configuration types, in a module of their own.
 *
 * `instance-api.ts` and `kernel.ts` need `MathJSConfig`, and `index.ts` imports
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
import type { UnitInstance } from '@danielsimonjr/mathts-core';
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
export interface CompatConfig extends Partial<FunctionsRuntimeConfig> {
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
 * Old name of {@link CompatConfig}.
 *
 * @deprecated Use {@link CompatConfig}.
 */
export type MathJSConfig = CompatConfig;
/**
 * Options for `format`. The numeric fields are the native number formatter's
 * options. `fraction` is mathjs 15.3.0 `FormatOptions.fraction` (`types/index.d.ts`).
 * `truncate` is the field the generic formatter reads.
 */
export type FormatOptions = NumberFormatOptions & {
  truncate?: number;
  fraction?: 'ratio' | 'decimal';
};

/**
 * mathjs 15.3.0 `CreateUnitOptions` (`types/index.d.ts`): `prefixes`, `aliases`,
 * `offset`, and `override`. Native `CreateUnitOptions` is only `override`.
 * `aliases` and `offset` are the fields of `CreateUnitDefObject`. `prefixes` is
 * the mathjs union, which is narrower than that object's `string`.
 */
export type CreateUnitOptions = NativeCreateUnitOptions &
  Pick<CreateUnitDefObject, 'aliases' | 'offset'> & {
    prefixes?: 'none' | 'short' | 'long' | 'binary_short' | 'binary_long';
  };

/**
 * Instance `createUnit` (mathjs 15.3.0 declarations): a name with an optional
 * definition, or a record of definitions, gives the last unit created. Both
 * runtimes return a `Unit` for each form.
 */
export interface CompatCreateUnit {
  (
    name: string,
    definition?: string | CreateUnitDefObject | UnitInstance,
    options?: CreateUnitOptions
  ): UnitInstance;
  (
    units: Record<string, string | CreateUnitDefObject | UnitInstance>,
    options?: CreateUnitOptions
  ): UnitInstance;
}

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

/** Marker type for mathjs `*Dependencies` factory dependency bundles. */
export type CompatFactoryDependencies = void;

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
}
