/**
 * mathjs 15.3.0 unit surface for compat: `Unit.UNITS` keys and
 * `Unit.isValuelessUnit` match the oracle, not native core's wider table (#1577).
 *
 * **Owner:** G14 PR #1730 (`wrapCompatUnitClass` / `wrapCompatUnitSources`).
 * G01 PR #1731 also needed `isValuelessUnit('d') === false` (#1557). That name is
 * not a mathjs `Unit.UNITS` key, so {@link isCompatValuelessUnitName} is false.
 * Extra core names stay on the closed-over table (so `createUnit` override and
 * `_findUnit` still see them) but are hidden from `Object.keys` and from
 * `isValuelessUnit`. Do not wrap `isValuelessUnit` again in `instance-api.ts`.
 * Never assign onto `factory_compatBridge.constructors.Unit`.
 */

import { NEW_OPERATOR_MESSAGE } from '../instance/constructors-without-new.js';
import { toCompatError } from '../errors/error-mapping.js';
import { defineLazyTypedSurface } from '../function-metadata.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { Complex, isUnit } from '@danielsimonjr/mathts-core';
import { bigintToNumber, deepMap, isCollection } from '@danielsimonjr/mathts-core/internal';
import { compatJsonTag } from '../serialization/json-type-key.js';
import {
  COMPAT_PREFIX_GROUPS,
  COMPAT_UNIT_NAMES,
  COMPAT_UNIT_PREFIX_GROUP,
} from './unit-names.generated.js';
import { patchCompatUnitTypeConverters } from './patch-unit-converters.js';
import { patchCompatUnitParity, type CompatUnitParityClass } from './patch-unit-parity.js';

const COMPAT_UNIT_NAME_SET = new Set(COMPAT_UNIT_NAMES);

const COMPAT_UNIT_STATIC_KEYS = [
  'parse',
  'isValuelessUnit',
  'fromJSON',
  'setUnitSystem',
  'getUnitSystem',
  'typeConverters',
  '_getNumberConverter',
  'isValidAlpha',
  'createUnit',
  'createUnitSingle',
  'deleteUnit',
  'PREFIXES',
  'BASE_DIMENSIONS',
  'BASE_UNITS',
  'UNIT_SYSTEMS',
  'UNITS',
] as const;
const COMPAT_PREFIX_GROUP_SETS = new Map(
  Object.entries(COMPAT_PREFIX_GROUPS).map(([group, prefixes]) => [group, new Set(prefixes)])
);
const COMPAT_UNITS_LONGEST_FIRST = [...COMPAT_UNIT_NAMES].sort((a, b) => b.length - a.length);

/** True when `name` is a mathjs 15.3.0 valueless unit (base or allowed `prefix+base`). */
export function isCompatValuelessUnitName(name: string): boolean {
  if (COMPAT_UNIT_NAME_SET.has(name)) return true;
  for (const unit of COMPAT_UNITS_LONGEST_FIRST) {
    if (name.length <= unit.length || !name.endsWith(unit)) continue;
    const group = COMPAT_UNIT_PREFIX_GROUP[unit];
    const prefixes = group === undefined ? undefined : COMPAT_PREFIX_GROUP_SETS.get(group);
    if (prefixes?.has(name.slice(0, name.length - unit.length))) return true;
  }
  return false;
}

/** Per-instance unit constructor: `isValuelessUnit` plus the `UNITS` table. */
export type CompatUnitConstructorLike = {
  prototype: { toJSON?: unknown };
  isValuelessUnit(name: string): boolean;
  UNITS: Record<string, unknown>;
};

/**
 * mathjs 15.3.0 units that native `core` lacks but that have a real definition in
 * mathjs: the stub copies the named core unit and may override its scale.
 * `Ah` is an electric charge of 3600 C (`new Unit(1.4, 'Ah').value === 5040`).
 */
const COMPAT_UNIT_CLONES: Readonly<Record<string, { from: string; value?: number }>> = {
  Ah: { from: 'C', value: 3600 },
  ton: { from: 'shortton' },
  tons: { from: 'shortton' },
};

function compatMissingStubs(units: Record<string, unknown>): void {
  for (const name of COMPAT_UNIT_NAMES) {
    if (Object.hasOwn(units, name)) continue;
    const clone = Object.hasOwn(COMPAT_UNIT_CLONES, name) ? COMPAT_UNIT_CLONES[name] : undefined;
    const source = clone === undefined ? undefined : units[clone.from];
    if (clone !== undefined && typeof source === 'object' && source !== null) {
      const copy: Record<string, unknown> = { ...(source as Record<string, unknown>), name };
      if (clone.value !== undefined) {
        copy.value = clone.value;
        delete copy.exact;
        delete copy.exactOffset;
      }
      units[name] = Object.freeze(copy);
      continue;
    }
    units[name] = Object.freeze({
      name,
      value: 1,
      dimensions: [],
      prefixes: Object.freeze({ '': Object.freeze({ name: '', value: 1, scientific: true }) }),
      offset: 0,
    });
  }
}

/**
 * `VAR` is `i` volt-amperes. The function layer builds the class without a `Complex.I`,
 * which leaves `UNITS.VAR.value` undefined and breaks `evaluate('4000 VAR')` (#1784).
 */
function restoreReactivePowerScale(units: Record<string, unknown>): void {
  const reactive = units.VAR as { value?: unknown } | undefined;
  if (reactive !== undefined && reactive.value === undefined) {
    reactive.value = new Complex(0, 1);
  }
}

/** Materialize MathJS's public Unit statics on the compatibility-owned class. */
function ownCompatUnitStatics(Unit: object): void {
  for (const name of COMPAT_UNIT_STATIC_KEYS) {
    const value = Reflect.get(Unit, name);
    Reflect.deleteProperty(Unit, name);
    Object.defineProperty(Unit, name, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
}

/** Keep native Unit fields under the MathJS tag on a compatibility-owned class. */
export function ownCompatUnitJson(Base: CompatUnitConstructorLike): void {
  // Unit is built by a per-instance native factory. Keep its native field
  // serialization, but make the class-owned envelope match MathJS (#1869).
  const unitPrototype = Base.prototype;
  const nativeToJSON = unitPrototype.toJSON;
  if (typeof nativeToJSON === 'function') {
    Object.defineProperty(unitPrototype, 'toJSON', {
      configurable: true,
      writable: true,
      value: function toJSON(this: unknown) {
        return compatJsonTag(
          (nativeToJSON as (this: unknown) => Parameters<typeof compatJsonTag>[0]).call(this)
        );
      },
    });
  }
}

/**
 * Pin `UNITS` enumeration and `isValuelessUnit` on a per-instance unit class to
 * mathjs 15.3.0. The proxy target is the table the class closed over, so
 * `createUnit` / `_findUnit` keep working. `Base` is from `createCompatUnitSources`
 * for this instance; `create(all)` must not rewrite `core` `Unit.UNITS`.
 */
export function wrapCompatUnitClass<T extends CompatUnitConstructorLike>(
  Base: T,
  registeredNames: Set<string>
): T {
  ownCompatUnitJson(Base);
  // Native arithmetic still calls these extensions on the compatibility Unit.
  for (const key of ['exactScale', 'add']) {
    Object.defineProperty(Reflect.get(Base, 'prototype'), key, { enumerable: false });
  }
  const units = Base.UNITS;
  const originalKeys = new Set(Object.keys(units));
  compatMissingStubs(units);
  restoreReactivePowerScale(units);

  const isVisibleKey = (prop: string): boolean =>
    COMPAT_UNIT_NAME_SET.has(prop) || !originalKeys.has(prop) || registeredNames.has(prop);

  Base.isValuelessUnit = (name: string): boolean => {
    if (isCompatValuelessUnitName(name) || registeredNames.has(name)) return true;
    if (!Object.hasOwn(units, name)) return false;
    if (typeof units[name] === 'string') return true;
    if (!originalKeys.has(name)) return true;
    const entry = units[name];
    return typeof entry === 'object' && entry !== null && registeredNames.has(name);
  };

  Base.UNITS = new Proxy(units, {
    get(target, prop, receiver) {
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      return Reflect.set(target, prop, value, receiver);
    },
    has(target, prop) {
      return Reflect.has(target, prop);
    },
    ownKeys(target) {
      return Reflect.ownKeys(target).filter((key) => typeof key !== 'string' || isVisibleKey(key));
    },
    getOwnPropertyDescriptor(target, prop) {
      const desc = Reflect.getOwnPropertyDescriptor(target, prop);
      if (desc === undefined || typeof prop !== 'string') return desc;
      return { ...desc, enumerable: isVisibleKey(prop) };
    },
  }) as Record<string, unknown>;

  return Base;
}

/** mathjs 15.3.0 parses these; native `core` throws or reads a different table. */
const COMPAT_UNIT_PARSE_ALIASES: Readonly<Record<string, string>> = {
  ton: 'shortton',
  tons: 'shortton',
};

function rewriteCompatUnitString(uStr: string): string {
  const trimmed = uStr.trim();
  return COMPAT_UNIT_PARSE_ALIASES[trimmed] ?? trimmed;
}

/** Single-token unit strings native `core` exposes but mathjs 15.3.0 rejects in `unit()`. */
const COMPAT_REJECTED_UNIT_TOKENS = new Set(['c']);

function rejectCompatIncompatibleUnitToken(uStr: string): void {
  const trimmed = uStr.trim();
  if (!trimmed.includes(' ') && COMPAT_REJECTED_UNIT_TOKENS.has(trimmed)) {
    throw new SyntaxError(`Unit "${trimmed}" not found.`);
  }
}

type LocalUnitSources = {
  Unit: CompatUnitConstructorLike;
  unit: (...args: unknown[]) => unknown;
  createUnit: (...args: unknown[]) => unknown;
  update: (current: unknown, previous: unknown) => void;
};

/** The part of an instance unit class that builds a unit with a non-finite magnitude. */
type NonFiniteUnitClass = new (
  value: null,
  valuelessUnit?: unknown
) => {
  value: unknown;
  _normalize(value: unknown): unknown;
};

function isValuelessUnitLike(candidate: unknown): boolean {
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    (candidate as { isUnit?: boolean }).isUnit === true &&
    (candidate as { value?: unknown }).value === null
  );
}

/**
 * Build a unit whose magnitude is NaN or +/-Infinity. Native `core` refuses these in its
 * constructor; mathjs 15.3.0 stores them (`isNaN`, `isFinite` and `isBounded` read them).
 */
function constructNonFiniteUnit<U extends { value: unknown; _normalize(value: unknown): unknown }>(
  Ctor: new (value: null, valuelessUnit?: unknown) => U,
  value: number,
  valuelessUnit: unknown,
  newTarget: Function = Ctor
): U {
  const built = Reflect.construct(Ctor, [null, valuelessUnit], newTarget) as U;
  built.value = built._normalize(value);
  return built;
}

/** Coerce matrix literal aliases from `evaluate` into plain arrays for mathjs parity. */
function normalizeCreateUnitDefinitionArg(def: unknown): unknown {
  if (!def || typeof def !== 'object' || Array.isArray(def)) return def;
  const aliases = (def as { aliases?: unknown }).aliases;
  if (aliases !== null && typeof aliases === 'object' && !Array.isArray(aliases)) {
    const matrix = aliases as { data?: unknown; _data?: unknown };
    const data = Array.isArray(matrix.data)
      ? matrix.data
      : Array.isArray(matrix._data)
        ? matrix._data
        : undefined;
    if (data !== undefined) {
      return { ...(def as Record<string, unknown>), aliases: data.slice() };
    }
  }
  return def;
}

/** Aliases from a definition object (plain arrays or matrix literals from `evaluate`). */
function readCreateUnitAliasList(def: unknown): string[] {
  if (!def || typeof def !== 'object' || Array.isArray(def)) return [];
  const aliases = (def as { aliases?: unknown }).aliases;
  if (Array.isArray(aliases)) {
    return aliases.filter((entry): entry is string => typeof entry === 'string');
  }
  if (aliases !== null && typeof aliases === 'object') {
    const matrix = aliases as { data?: unknown; _data?: unknown };
    const data = Array.isArray(matrix.data)
      ? matrix.data
      : Array.isArray(matrix._data)
        ? matrix._data
        : undefined;
    if (data !== undefined) {
      return data.filter((entry): entry is string => typeof entry === 'string');
    }
    if (typeof (aliases as { forEach?: unknown }).forEach === 'function') {
      return Array.from(aliases as Iterable<unknown>).filter(
        (entry): entry is string => typeof entry === 'string'
      );
    }
  }
  return [];
}

/** Record names `createUnit` just registered so `isValuelessUnit` can see overrides. */
function rememberCreateUnitNames(args: unknown[], registeredNames: Set<string>): void {
  const head = args[0];
  if (typeof head === 'string') {
    registeredNames.add(head);
    for (const alias of readCreateUnitAliasList(args[1])) registeredNames.add(alias);
    return;
  }
  if (head && typeof head === 'object')
    for (const key of Object.keys(head as object)) registeredNames.add(key);
}

function exposeUnitSignatures(
  name: 'unit' | 'createUnit',
  source: (...args: unknown[]) => unknown,
  wrapper: (...args: unknown[]) => unknown
): void {
  let typed: object | undefined;
  defineLazyTypedSurface(
    wrapper,
    () =>
      (typed ??= factory_compatBridge.createCompatTyped()(
        name,
        Object.fromEntries(
          Object.keys(Reflect.get(source, 'signatures')).map((signature) => [signature, wrapper])
        )
      ))
  );
}

/** The units of the native registry that mathjs 15.3.0 does not have. */
const NATIVE_UNIT_NAMES = [
  ...['knot', 'knots', 'mph', 'slug', 'slugs'],
  ...['barrel', 'barrels', 'carat', 'carats', 'micron', 'microns'],
] as const;

/**
 * Wrap one compatibility instance's unit constructor, `unit()`, and `createUnit()`.
 * Pins `UNITS` keys and `isValuelessUnit` to mathjs 15.3.0 without changing native core.
 */
export function wrapCompatUnitSources<T extends LocalUnitSources>(
  sources: T,
  numberMode: () => string | undefined = () => undefined
): T {
  const registeredNames = new Set<string>();
  // The native class includes logarithmic units outside the MathJS 15.3.0 registry.
  // Remove their defaults from the instance table so callers can define those names.
  for (const [name, definition] of Object.entries(sources.Unit.UNITS)) {
    if (
      !COMPAT_UNIT_NAME_SET.has(name) &&
      typeof definition === 'object' &&
      definition !== null &&
      'logarithmic' in definition
    ) {
      delete sources.Unit.UNITS[name];
    }
  }
  // MathJS leaves these names available for user-defined units.
  for (const name of NATIVE_UNIT_NAMES) {
    delete sources.Unit.UNITS[name];
  }
  const builtinUnitKeys = new Set(Object.keys(sources.Unit.UNITS));
  const Unit = wrapCompatUnitClass(sources.Unit, registeredNames) as T['Unit'] &
    CompatUnitParityClass &
    NonFiniteUnitClass & {
      typeConverters: Record<string, (x: unknown) => unknown>;
    };
  // `createUnit` keeps protecting every native name (#739); only a direct
  // `Unit.createUnitSingle` may redefine a name that mathjs 15.3.0 does not have.
  let insideCreateUnit = false;
  patchCompatUnitParity(Unit, {
    numberMode,
    isCoreOnlyUnit: (name) =>
      !insideCreateUnit &&
      builtinUnitKeys.has(name) &&
      !COMPAT_UNIT_NAME_SET.has(name) &&
      !registeredNames.has(name),
    onUnitsCreated: (names) => {
      for (const name of names) registeredNames.add(name);
    },
  });
  patchCompatUnitTypeConverters(Unit);
  const { unit, createUnit, update } = sources;
  const wrappedUnit = (...args: unknown[]): unknown => {
    try {
      if (args.length >= 2 && typeof args[1] === 'string') {
        rejectCompatIncompatibleUnitToken(args[1]);
        args = [args[0], rewriteCompatUnitString(args[1]), ...args.slice(2)];
      }
      if (args.length === 1 && isCollection(args[0])) {
        return deepMap(args[0], (entry: unknown) => wrappedUnit(entry));
      }
      const unitArg = args[1];
      if (
        typeof args[0] === 'bigint' &&
        (args.length === 1 ||
          (args.length === 2 && (typeof unitArg === 'string' || isUnit(unitArg))))
      ) {
        args[0] = bigintToNumber(args[0]);
      }
      const value = args[0];
      if (
        args.length <= 2 &&
        typeof value === 'number' &&
        !Number.isFinite(value) &&
        (args.length === 1 || typeof unitArg === 'string' || isValuelessUnitLike(unitArg))
      ) {
        return constructNonFiniteUnit(Unit, value, unitArg);
      }
      const valueIsNaN =
        typeof value === 'object' &&
        value !== null &&
        typeof (value as { isNaN?: () => boolean }).isNaN === 'function' &&
        (value as { isNaN(): boolean }).isNaN();
      if (args.length >= 2 && typeof unitArg === 'string' && valueIsNaN) {
        return constructNonFiniteUnit(Unit, NaN, unitArg);
      }
      return unit(...args);
    } catch (error) {
      throw toCompatError(error);
    }
  };
  const wrappedCreateUnit = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args.length >= 2) {
      args[1] = normalizeCreateUnitDefinitionArg(args[1]);
    }
    try {
      insideCreateUnit = true;
      const result = createUnit(...args);
      rememberCreateUnitNames(args, registeredNames);
      return result;
    } finally {
      insideCreateUnit = false;
    }
  };

  exposeUnitSignatures('unit', unit, wrappedUnit);
  exposeUnitSignatures('createUnit', createUnit, wrappedCreateUnit);
  return {
    Unit: Unit as T['Unit'],
    unit: wrappedUnit,
    createUnit: wrappedCreateUnit as T['createUnit'],
    update,
  } as T;
}

/**
 * Per-instance constructor that does not rewrite `Base.isValuelessUnit` (#1557).
 * G14 pins the mathjs catalog on the instance Unit via {@link wrapCompatUnitClass};
 * this wrapper still exists so `create(all)` and isolation tests do not mutate
 * the native `Unit` class. `'d'` stays false even if a caller passes core `Unit`.
 */
type CompatUnitConstructable = (new (...args: never[]) => unknown) & {
  isValuelessUnit: (name: string) => boolean;
};

/** Return a real constructor that delegates to `Base` without rewriting `Base`. */
export function wrapCompatUnitConstructor<T extends CompatUnitConstructable>(Base: T): T {
  const baseIsValuelessUnit = Base.isValuelessUnit.bind(Base);

  function CompatUnit(this: unknown, ...args: unknown[]): unknown {
    const newTarget = new.target;
    if (!newTarget) throw new Error(NEW_OPERATOR_MESSAGE);
    const value = args[0];
    if (args.length <= 2 && typeof value === 'number' && !Number.isFinite(value)) {
      return constructNonFiniteUnit(Base as T & NonFiniteUnitClass, value, args[1], newTarget);
    }
    return Reflect.construct(Base, args, newTarget);
  }

  Object.setPrototypeOf(CompatUnit, Base);
  CompatUnit.prototype = Base.prototype;
  Object.defineProperty(CompatUnit, 'name', { value: Base.name });
  Object.defineProperty(CompatUnit, 'length', { value: 2 });
  CompatUnit.isValuelessUnit = (name: string): boolean => {
    if (name === 'd') return false;
    return baseIsValuelessUnit(name);
  };
  ownCompatUnitStatics(CompatUnit);
  return new Proxy(CompatUnit, {
    defineProperty(target, key, descriptor) {
      if (!Reflect.defineProperty(target, key, descriptor)) return false;
      // The native parser closes over the scoped class rather than this public wrapper.
      if (key === 'isValidAlpha' && Object.hasOwn(descriptor, 'value')) {
        Reflect.set(Base, key, descriptor.value);
      }
      return true;
    },
  }) as typeof CompatUnit & T;
}
