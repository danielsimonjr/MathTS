/**
 * Unit systems registry, inspection, compatibility checking, separation,
 * and plot-axis unit preparation.
 *
 * Implements MATLAB/Mathcad/Wolfram unit-system operations (`unitSystems`,
 * `getUnitSystem`, `setUnitSystem`, `$UnitSystem`, `newUnitSystem`,
 * `removeUnitSystem`, `removeUnit`, `toSI`, `toUnitSystem`, `findUnits`,
 * `unitInfo`, `checkUnits`, `separateUnits`, `prepareUnitAxis`) against core's
 * native `Unit` class without mutating compat's isolated `createCompatUnitClass`
 * instances.
 *
 * @module @danielsimonjr/mathts-core/types/unit/unit-systems
 */

import { isUnit } from '../../type-guards/is.js';
import { Unit } from './index.js';
import { DimensionMismatchError, UnitParseError } from './errors.js';
import {
  fromSiDimensions,
  fromSiDimensionVector,
  SI_DIMENSION_LENGTH,
  toSiDimensions,
  toSiDimensionVector,
  type SiDimensionVector,
} from './si-dimension-vector.js';
import type { Dimensions } from './unit-definitions.js';
import { UNIT_ROWS, UNIT_ROW_ALIASES, getUnitRow, unitRowExactScale } from './unit-table.js';
import { exactScaleToNumber } from './exact-scale.js';
import type {
  Numeric,
  PrefixDef,
  UnitComponent,
  UnitDef,
  UnitInstance,
  UnitSystem,
} from './unit-types.js';

/** Names of the built-in unit systems that cannot be overwritten or removed. */
export const BUILTIN_UNIT_SYSTEMS: readonly string[] = /* #__PURE__ */ Object.freeze([
  'si',
  'cgs',
  'us',
  'mks',
  'uscs',
  'auto',
]);

const BUILTIN_SYSTEM_SET = /* #__PURE__ */ new Set<string>(BUILTIN_UNIT_SYSTEMS);

/** Friendly / Wolfram / Mathcad system aliases mapped to canonical built-in names. */
const SYSTEM_NAME_ALIASES: Readonly<Record<string, string>> = /* #__PURE__ */ Object.freeze({
  si: 'si',
  metric: 'si',
  cgs: 'cgs',
  us: 'us',
  imperial: 'us',
  uscs: 'uscs',
  mks: 'mks',
  auto: 'auto',
});

/** Friendly dimension aliases mapped to `Unit.BASE_UNITS` keys. */
const DIMENSION_KEY_ALIASES: Readonly<Record<string, string>> = /* #__PURE__ */ Object.freeze({
  none: 'NONE',
  dimensionless: 'NONE',
  mass: 'MASS',
  length: 'LENGTH',
  distance: 'LENGTH',
  time: 'TIME',
  duration: 'TIME',
  current: 'CURRENT',
  electriccurrent: 'CURRENT',
  electric_current: 'CURRENT',
  temperature: 'TEMPERATURE',
  luminousintensity: 'LUMINOUS_INTENSITY',
  luminous_intensity: 'LUMINOUS_INTENSITY',
  luminosity: 'LUMINOUS_INTENSITY',
  amount: 'AMOUNT_OF_SUBSTANCE',
  amountofsubstance: 'AMOUNT_OF_SUBSTANCE',
  amount_of_substance: 'AMOUNT_OF_SUBSTANCE',
  force: 'FORCE',
  area: 'SURFACE',
  surface: 'SURFACE',
  volume: 'VOLUME',
  energy: 'ENERGY',
  work: 'ENERGY',
  power: 'POWER',
  pressure: 'PRESSURE',
  stress: 'PRESSURE',
  charge: 'ELECTRIC_CHARGE',
  electriccharge: 'ELECTRIC_CHARGE',
  electric_charge: 'ELECTRIC_CHARGE',
  capacitance: 'ELECTRIC_CAPACITANCE',
  electriccapacitance: 'ELECTRIC_CAPACITANCE',
  electric_capacitance: 'ELECTRIC_CAPACITANCE',
  voltage: 'ELECTRIC_POTENTIAL',
  potential: 'ELECTRIC_POTENTIAL',
  electricpotential: 'ELECTRIC_POTENTIAL',
  electric_potential: 'ELECTRIC_POTENTIAL',
  resistance: 'ELECTRIC_RESISTANCE',
  electricresistance: 'ELECTRIC_RESISTANCE',
  electric_resistance: 'ELECTRIC_RESISTANCE',
  inductance: 'ELECTRIC_INDUCTANCE',
  electricinductance: 'ELECTRIC_INDUCTANCE',
  electric_inductance: 'ELECTRIC_INDUCTANCE',
  conductance: 'ELECTRIC_CONDUCTANCE',
  electricconductance: 'ELECTRIC_CONDUCTANCE',
  electric_conductance: 'ELECTRIC_CONDUCTANCE',
  magneticflux: 'MAGNETIC_FLUX',
  magnetic_flux: 'MAGNETIC_FLUX',
  magneticfluxdensity: 'MAGNETIC_FLUX_DENSITY',
  magnetic_flux_density: 'MAGNETIC_FLUX_DENSITY',
  magneticfield: 'MAGNETIC_FLUX_DENSITY',
  frequency: 'FREQUENCY',
  angle: 'ANGLE',
  planeangle: 'ANGLE',
  bit: 'BIT',
  information: 'BIT',
  solidangle: 'SOLID_ANGLE',
  solid_angle: 'SOLID_ANGLE',
  velocity: 'VELOCITY',
  speed: 'VELOCITY',
  acceleration: 'ACCELERATION',
  radiationdose: 'RADIATION_DOSE',
  radiation_dose: 'RADIATION_DOSE',
  catalyticactivity: 'CATALYTIC_ACTIVITY',
  catalytic_activity: 'CATALYTIC_ACTIVITY',
  viscosity: 'VISCOSITY',
  dynamicviscosity: 'VISCOSITY',
  kinematicviscosity: 'KINEMATIC_VISCOSITY',
  kinematic_viscosity: 'KINEMATIC_VISCOSITY',
  acousticimpedance: 'ACOUSTIC_IMPEDANCE',
  acoustic_impedance: 'ACOUSTIC_IMPEDANCE',
  spectralfluxdensity: 'SPECTRAL_FLUX_DENSITY',
  spectral_flux_density: 'SPECTRAL_FLUX_DENSITY',
  luminousflux: 'LUMINOUS_FLUX',
  luminous_flux: 'LUMINOUS_FLUX',
  illuminance: 'ILLUMINANCE',
  molarconcentration: 'MOLAR_CONCENTRATION',
  molar_concentration: 'MOLAR_CONCENTRATION',
  concentration: 'MOLAR_CONCENTRATION',
});

/** Options accepted by {@link newUnitSystem}. */
export interface NewUnitSystemOptions {
  /** Built-in or existing system to inherit unspecified dimensions from (default `'si'`). */
  baseSystem?: string;
  /** Allow replacing an existing custom unit system with the same name. */
  override?: boolean;
}

/** Summary returned when creating a custom unit system with {@link newUnitSystem}. */
export interface UnitSystemSummary {
  /** Registered name of the unit system. */
  readonly name: string;
  /** Parent system inherited from. */
  readonly baseSystem: string;
  /** Dimension-key to display unit string mapping. */
  readonly units: Readonly<Record<string, string>>;
}

/** Options accepted by {@link removeUnit}. */
export interface RemoveUnitOptions {
  /** Set `true` to allow removing a built-in unit; default `false` protects built-ins. */
  force?: boolean;
}

/** Options accepted by {@link findUnits}. */
export interface FindUnitsOptions {
  /** Restrict results to units defined in the named unit system (e.g. `'si'`, `'cgs'`, `'uscs'`). */
  system?: string;
}

/** Detailed unit metadata returned by {@link unitInfo}. */
export interface UnitInfoResult {
  /** Queried unit name (including any prefix). */
  readonly name: string;
  /** Canonical unit name in `Unit.UNITS`. */
  readonly canonicalName: string;
  /** Base dimension key (e.g. `'LENGTH'`, `'FORCE'`). */
  readonly baseDimension: string;
  /** Seven-component SI dimension exponents object. */
  readonly dimensions: Dimensions;
  /** Seven-component exact rational SI dimension vector. */
  readonly siDimensions: SiDimensionVector;
  /** Multiplicative scale factor to SI base units (including prefix). */
  readonly scale: number;
  /** Additive offset in the unit's own degrees (0 for non-affine units). */
  readonly offset: number;
  /** Prefix symbol applied (empty string when unprefixed). */
  readonly prefix: string;
  /** Prefix numeric multiplier (`1` when unprefixed). */
  readonly prefixFactor: number;
  /** Allowed prefix symbols for the canonical unit. */
  readonly allowedPrefixes: readonly string[];
  /** Known alias spellings for the canonical unit. */
  readonly aliases: readonly string[];
  /** Registered unit systems that designate this unit for its dimension. */
  readonly systems: readonly string[];
  /** Whether the unit is one of the seven SI base units (`m`, `kg`/`g`, `s`, `A`, `K`, `mol`, `cd`). */
  readonly isBase: boolean;
  /** Whether the unit comes from the built-in unit table. */
  readonly isBuiltIn: boolean;
  /** Whether the unit has a non-zero affine offset (e.g. `degC`, `degF`). */
  readonly isAffine: boolean;
  /** Whether the unit is logarithmic (e.g. `dB`, `dBm`, `Np`). */
  readonly isLogarithmic: boolean;
}

/** Result returned by {@link checkUnits}. */
export interface CheckUnitsResult {
  /** Whether the operands / equation have compatible dimensions. */
  readonly compatible: boolean;
  /** Whether conversion between the operands is valid. */
  readonly canConvert: boolean;
  /** Whether the checked quantity (or both sides) is dimensionless. */
  readonly isDimensionless: boolean;
  /** Whether all terms in the checked input are dimensionally consistent. */
  readonly consistent: boolean;
  /** Human-readable explanation when `compatible` or `consistent` is `false`. */
  readonly reason?: string;
}

/** Result returned by {@link separateUnits}. */
export interface SeparatedUnits {
  /** Numeric magnitude in the displayed unit. */
  readonly value: Numeric | null;
  /** Valueless `Unit` carrying only the unit expression. */
  readonly unit: UnitInstance;
}

/** Unit-aware axis payload returned by {@link prepareUnitAxis}. */
export interface PreparedUnitAxis {
  /** Numeric values converted into `unit` (or raw numbers if unitless). */
  readonly values: number[];
  /** Resolved axis display unit string, or `null` when values are unitless. */
  readonly unit: string | null;
  /** Format a human-readable axis label incorporating the unit when present. */
  formatLabel(baseLabel?: string): string;
}

function resolveSystemName(name: string): string | undefined {
  if (Object.hasOwn(Unit.UNIT_SYSTEMS, name)) return name;
  const alias = SYSTEM_NAME_ALIASES[name.toLowerCase()];
  if (alias !== undefined && Object.hasOwn(Unit.UNIT_SYSTEMS, alias)) return alias;
  return undefined;
}

function cloneSystem(source: UnitSystem): UnitSystem {
  const copy: UnitSystem = {};
  for (const key of Object.keys(source)) {
    const entry = source[key]!;
    copy[key] = { unit: entry.unit, prefix: entry.prefix };
  }
  return copy;
}

function resolveDimensionKey(key: string): string {
  if (Object.hasOwn(Unit.BASE_UNITS, key)) return key;
  const upper = key.toUpperCase();
  if (Object.hasOwn(Unit.BASE_UNITS, upper)) return upper;
  const normalized = key.toLowerCase().replace(/[\s-]+/g, '_');
  const mapped =
    DIMENSION_KEY_ALIASES[normalized] ?? DIMENSION_KEY_ALIASES[normalized.replace(/_/g, '')];
  if (mapped !== undefined && Object.hasOwn(Unit.BASE_UNITS, mapped)) return mapped;
  throw new RangeError(`Unknown unit dimension "${key}"`);
}

function dimensionsMatch(a: readonly number[], b: readonly number[]): boolean {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-12) return false;
  }
  return true;
}

function isDimensionlessVector(dims: readonly number[]): boolean {
  for (let i = 0; i < dims.length; i++) {
    if (Math.abs(dims[i] ?? 0) > 1e-12) return false;
  }
  return true;
}

function toUnitInstance(input: UnitInstance | string, caller: string): UnitInstance {
  if (isUnit(input)) return input;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.length === 0) {
      throw new UnitParseError(`${caller}: unit string must not be empty`);
    }
    return Unit.parse(trimmed, { allowNoUnits: true });
  }
  throw new TypeError(`${caller}: expected a Unit instance or unit string`);
}

function singleUnitComponent(spec: string, caller: string): { unit: UnitDef; prefix: PrefixDef } {
  const trimmed = spec.trim();
  const found = Unit._findUnit(trimmed);
  if (found !== null) return found;
  const parsed = Unit.parse(trimmed);
  if (parsed.units.length === 1 && parsed.units[0]!.power === 1) {
    return { unit: parsed.units[0]!.unit, prefix: parsed.units[0]!.prefix };
  }
  throw new RangeError(`${caller}: "${spec}" must be a single unit (optionally prefixed)`);
}

function summarizeSystem(name: string, baseSystem: string, sys: UnitSystem): UnitSystemSummary {
  const units: Record<string, string> = {};
  for (const key of Object.keys(sys)) {
    const entry = sys[key]!;
    if (entry.unit.name) {
      units[key] = `${entry.prefix.name}${entry.unit.name}`;
    }
  }
  return Object.freeze({ name, baseSystem, units: Object.freeze(units) });
}

// =============================================================================
// Public unit-system controls
// =============================================================================

/**
 * List the names of all registered unit systems (built-in `si`, `cgs`, `us`,
 * `mks`, `uscs`, `auto`, plus any user-defined systems added via {@link newUnitSystem}).
 *
 * @returns Array of registered unit system names
 */
export function unitSystems(): string[] {
  return Object.keys(Unit.UNIT_SYSTEMS);
}

/**
 * Return the name of the currently active unit system (default `'auto'`).
 *
 * @returns Active unit system name
 */
export function getUnitSystem(): string {
  return Unit.getUnitSystem() ?? 'auto';
}

/**
 * Select the active unit system used by `Unit#simplify()`.
 * Accepts built-in names (`'si'`, `'cgs'`, `'us'`, `'mks'`, `'uscs'`, `'auto'`),
 * case-insensitive aliases (`'SI'`, `'Metric'`, `'Imperial'`, `'USCS'`, `'CGS'`, `'MKS'`),
 * and any custom system created with {@link newUnitSystem}.
 *
 * @param name - Unit system name or alias
 * @throws TypeError if `name` is not a string
 * @throws RangeError if no matching unit system exists
 */
export function setUnitSystem(name: string): void {
  if (typeof name !== 'string') {
    throw new TypeError('setUnitSystem: system name must be a string');
  }
  const resolved = resolveSystemName(name.trim());
  if (resolved === undefined) {
    throw new RangeError(
      `Unit system "${name}" does not exist. Choices are: ${Object.keys(Unit.UNIT_SYSTEMS).join(', ')}`
    );
  }
  Unit.setUnitSystem(resolved);
}

/** Live accessor interface for {@link $UnitSystem}. */
export interface UnitSystemAccessor {
  /** Active unit system name; assigning switches the active unit system. */
  value: string;
  /** Read the current active unit system name. */
  readonly get: () => string;
  /** Set the active unit system name. */
  readonly set: (name: string) => void;
  /** String representation (the active unit system name). */
  readonly toString: () => string;
  /** Primitive string value (the active unit system name). */
  readonly valueOf: () => string;
}

/**
 * Wolfram-style live accessor for the active default unit system (`$UnitSystem`).
 * Read `.value` (or coerce to string) to inspect the current system; assign `.value`
 * or call `.set(name)` to switch systems.
 */
export const $UnitSystem: UnitSystemAccessor = /* #__PURE__ */ (() => {
  const accessor: UnitSystemAccessor = {
    get value(): string {
      return getUnitSystem();
    },
    set value(name: string) {
      setUnitSystem(name);
    },
    get(): string {
      return getUnitSystem();
    },
    set(name: string): void {
      setUnitSystem(name);
    },
    toString(): string {
      return getUnitSystem();
    },
    valueOf(): string {
      return getUnitSystem();
    },
  };
  return Object.freeze(accessor) as UnitSystemAccessor;
})();

/**
 * Create and register a custom unit system (MATLAB `newUnitSystem` / Mathcad
 * custom unit systems). Does not mutate compat's isolated `Unit` class.
 *
 * @param name - Unique identifier for the new unit system
 * @param spec - Either an array of unit strings (e.g. `['cm', 'g', 's', 'dyn']`) or a map from dimension names to unit strings (e.g. `{ LENGTH: 'cm', MASS: 'g' }`)
 * @param options - Optional parent `baseSystem` (default `'si'`) and `override` flag
 * @returns Frozen summary of the registered unit system
 * @throws TypeError on invalid argument types
 * @throws RangeError if `name` is empty, built-in, already exists without `override`, or a unit has incompatible dimension
 */
export function newUnitSystem(
  name: string,
  spec: readonly string[] | Readonly<Record<string, string>>,
  options?: NewUnitSystemOptions
): UnitSystemSummary {
  if (typeof name !== 'string') {
    throw new TypeError('newUnitSystem: name must be a string');
  }
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    throw new RangeError('newUnitSystem: name must not be empty');
  }
  if (BUILTIN_SYSTEM_SET.has(trimmedName.toLowerCase())) {
    throw new RangeError(`newUnitSystem: cannot overwrite built-in unit system "${trimmedName}"`);
  }
  if (Object.hasOwn(Unit.UNIT_SYSTEMS, trimmedName) && !options?.override) {
    throw new RangeError(
      `newUnitSystem: unit system "${trimmedName}" already exists (pass { override: true } to replace)`
    );
  }
  const baseNameInput = options?.baseSystem ?? 'si';
  if (typeof baseNameInput !== 'string') {
    throw new TypeError('newUnitSystem: options.baseSystem must be a string');
  }
  const resolvedBase = resolveSystemName(baseNameInput.trim());
  if (resolvedBase === undefined) {
    throw new RangeError(`newUnitSystem: unknown baseSystem "${baseNameInput}"`);
  }

  const system = cloneSystem(Unit.UNIT_SYSTEMS[resolvedBase]!);

  if (Array.isArray(spec)) {
    for (const unitStr of spec) {
      if (typeof unitStr !== 'string') {
        throw new TypeError('newUnitSystem: every unit entry in the array must be a string');
      }
      const comp = singleUnitComponent(unitStr, 'newUnitSystem');
      const baseKey = comp.unit.base?.key;
      if (!baseKey) {
        throw new RangeError(`newUnitSystem: unit "${unitStr}" has no base dimension key`);
      }
      system[baseKey] = { unit: comp.unit, prefix: comp.prefix };
    }
  } else if (spec !== null && typeof spec === 'object') {
    for (const [rawKey, unitStr] of Object.entries(spec)) {
      if (typeof unitStr !== 'string') {
        throw new TypeError(`newUnitSystem: unit for dimension "${rawKey}" must be a string`);
      }
      const baseKey = resolveDimensionKey(rawKey);
      const comp = singleUnitComponent(unitStr, 'newUnitSystem');
      const expectedDims = Unit.BASE_UNITS[baseKey]!.dimensions;
      const actualDims = comp.unit.dimensions ?? comp.unit.base?.dimensions ?? [];
      if (!dimensionsMatch(expectedDims, actualDims)) {
        throw new DimensionMismatchError(
          `newUnitSystem: unit "${unitStr}" does not match dimension "${baseKey}"`
        );
      }
      system[baseKey] = { unit: comp.unit, prefix: comp.prefix };
    }
  } else {
    throw new TypeError('newUnitSystem: spec must be an array of unit strings or a dimension map');
  }

  Unit.UNIT_SYSTEMS[trimmedName] = system;
  return summarizeSystem(trimmedName, resolvedBase, system);
}

/**
 * Remove a custom unit system previously registered with {@link newUnitSystem}.
 * Built-in systems (`si`, `cgs`, `us`, `mks`, `uscs`, `auto`) cannot be removed.
 * If the removed system is active, the active system resets to `'auto'`.
 *
 * @param name - Name of the custom unit system to remove
 * @throws TypeError if `name` is not a string
 * @throws RangeError if `name` is built-in or does not exist
 */
export function removeUnitSystem(name: string): void {
  if (typeof name !== 'string') {
    throw new TypeError('removeUnitSystem: name must be a string');
  }
  const trimmed = name.trim();
  if (BUILTIN_SYSTEM_SET.has(trimmed.toLowerCase())) {
    throw new RangeError(`removeUnitSystem: cannot remove built-in unit system "${trimmed}"`);
  }
  if (!Object.hasOwn(Unit.UNIT_SYSTEMS, trimmed)) {
    throw new RangeError(`removeUnitSystem: unit system "${trimmed}" does not exist`);
  }
  if (getUnitSystem() === trimmed) {
    Unit.setUnitSystem('auto');
  }
  delete Unit.UNIT_SYSTEMS[trimmed];
}

/**
 * Remove a user-defined unit from the native `Unit` registry (top-level counterpart
 * to `createUnit` / MATLAB `removeUnit`). Built-in units are protected unless
 * `{ force: true }` is passed.
 *
 * @param name - Name of the unit to remove
 * @param options - Optional `{ force: true }` to override built-in protection
 * @throws TypeError if `name` is not a string
 * @throws RangeError if the unit does not exist or is built-in without `force`
 */
export function removeUnit(name: string, options?: RemoveUnitOptions): void {
  if (typeof name !== 'string') {
    throw new TypeError('removeUnit: unit name must be a string');
  }
  if (!Object.hasOwn(Unit.UNITS, name)) {
    throw new RangeError(`removeUnit: unit "${name}" is not registered`);
  }
  const isBuiltIn = Object.hasOwn(UNIT_ROWS, name) || Object.hasOwn(UNIT_ROW_ALIASES, name);
  if (isBuiltIn && !options?.force) {
    throw new RangeError(
      `removeUnit: cannot remove built-in unit "${name}" (pass { force: true } to override)`
    );
  }
  Unit.deleteUnit(name);
}

// =============================================================================
// Conversions: toSI, toUnitSystem
// =============================================================================

function isUnitInstance(value: unknown): value is UnitInstance {
  return (
    isUnit(value) &&
    typeof (value as Partial<UnitInstance>).toNumeric === 'function' &&
    typeof (value as Partial<UnitInstance>).formatUnits === 'function'
  );
}

function isReadonlyArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/**
 * Convert a `Unit` (or parseable unit string) into SI base units.
 *
 * @param value - `Unit` instance, unit string, or array thereof
 * @returns Equivalent quantity expressed in SI base units
 * @throws TypeError if `value` is not a `Unit`, string, or array of them
 */
export function toSI(value: UnitInstance | string): UnitInstance;
export function toSI(value: readonly (UnitInstance | string)[]): UnitInstance[];
export function toSI(
  value: UnitInstance | string | readonly (UnitInstance | string)[]
): UnitInstance | UnitInstance[] {
  if (isReadonlyArray(value)) {
    return (value as readonly (UnitInstance | string)[]).map((item) =>
      toUnitInstance(item, 'toSI').toSI()
    );
  }
  return toUnitInstance(value, 'toSI').toSI();
}

/**
 * Convert a `Unit` (or parseable unit string) into the canonical unit of the
 * specified unit system (`'si'`, `'cgs'`, `'us'`, `'uscs'`, `'mks'`, or a custom
 * system registered with {@link newUnitSystem}) without changing global state.
 *
 * @param value - `Unit` instance or unit string
 * @param systemName - Target unit system name or alias
 * @returns Converted `Unit` expressed in the target system
 * @throws TypeError on non-string system name or invalid unit input
 * @throws RangeError if the unit system does not exist
 */
export function toUnitSystem(value: UnitInstance | string, systemName: string): UnitInstance {
  if (typeof systemName !== 'string') {
    throw new TypeError('toUnitSystem: systemName must be a string');
  }
  const resolved = resolveSystemName(systemName.trim());
  if (resolved === undefined) {
    throw new RangeError(
      `toUnitSystem: unit system "${systemName}" does not exist. Choices are: ${Object.keys(Unit.UNIT_SYSTEMS).join(', ')}`
    );
  }
  const u = toUnitInstance(value, 'toUnitSystem');
  if (isDimensionlessVector(u.dimensions)) {
    return u.clone();
  }
  const targetSys = Unit.UNIT_SYSTEMS[resolved]!;

  // 1. Direct match on a named base/derived dimension in the target system
  for (const key of Object.keys(targetSys)) {
    const baseDef = Unit.BASE_UNITS[key];
    if (baseDef !== undefined && dimensionsMatch(u.dimensions, baseDef.dimensions)) {
      const entry = targetSys[key]!;
      const targetStr = `${entry.prefix.name}${entry.unit.name}`;
      if (targetStr.length > 0) {
        return u.to(targetStr);
      }
    }
  }

  // 2. Compound dimension: build product of base dimensions from the target system
  const components: UnitComponent[] = [];
  for (let i = 0; i < Unit.BASE_DIMENSIONS.length; i++) {
    const power = u.dimensions[i] ?? 0;
    if (Math.abs(power) <= 1e-12) continue;
    const baseDim = Unit.BASE_DIMENSIONS[i]!;
    const entry = targetSys[baseDim] ?? Unit.UNIT_SYSTEMS.si[baseDim];
    if (entry === undefined) {
      throw new RangeError(
        `toUnitSystem: cannot express base dimension "${baseDim}" in system "${resolved}"`
      );
    }
    components.push({ unit: entry.unit, prefix: entry.prefix, power });
  }
  const target = new Unit(null);
  target.units = components;
  target.dimensions = u.dimensions.slice();
  target.fixPrefix = true;
  target.skipAutomaticSimplification = true;
  return u.value !== null ? u.to(target) : target;
}

// =============================================================================
// Discovery & inspection: findUnits, unitInfo
// =============================================================================

function isDimensionsRecord(value: unknown): value is Dimensions {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = ['length', 'mass', 'time', 'current', 'temperature', 'amount', 'luminosity'];
  return keys.every((k) => typeof (value as Record<string, unknown>)[k] === 'number');
}

function isSiVector(value: unknown): value is SiDimensionVector {
  return (
    Array.isArray(value) &&
    value.length === SI_DIMENSION_LENGTH &&
    value.every((entry) => entry !== null && typeof entry === 'object' && 'numerator' in entry)
  );
}

/**
 * Find registered units matching a dimension query (MATLAB `findUnits`).
 *
 * Accepts:
 * - omitted or `'*'` — returns all registered unit names
 * - dimension name string (e.g. `'length'`, `'force'`, `'energy'`, `'pressure'`)
 * - unit expression string (e.g. `'m/s'`, `'kg*m/s^2'`)
 * - `Unit` instance, `Dimensions` object, or `SiDimensionVector`
 *
 * @param query - Optional dimension or unit query
 * @param options - Optional `{ system }` filter
 * @returns Sorted array of matching unit names
 * @throws TypeError on unsupported query type
 * @throws RangeError if `options.system` is unknown
 */
export function findUnits(
  query?: string | UnitInstance | Dimensions | SiDimensionVector,
  options?: FindUnitsOptions
): string[] {
  let systemUnits: Set<string> | null = null;
  if (options?.system !== undefined) {
    if (typeof options.system !== 'string') {
      throw new TypeError('findUnits: options.system must be a string');
    }
    const resolved = resolveSystemName(options.system.trim());
    if (resolved === undefined) {
      throw new RangeError(`findUnits: unknown unit system "${options.system}"`);
    }
    const sys = Unit.UNIT_SYSTEMS[resolved]!;
    systemUnits = new Set<string>();
    for (const entry of Object.values(sys)) {
      if (entry.unit.name) {
        systemUnits.add(entry.unit.name);
        if (entry.prefix.name) {
          systemUnits.add(`${entry.prefix.name}${entry.unit.name}`);
        }
      }
    }
  }

  let targetDims: number[] | null = null;
  if (query === undefined || query === '*') {
    targetDims = null;
  } else if (typeof query === 'string') {
    const trimmed = query.trim();
    if (trimmed === '' || trimmed === '*') {
      targetDims = null;
    } else {
      const normalized = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
      const baseKey =
        (Object.hasOwn(Unit.BASE_UNITS, trimmed) ? trimmed : undefined) ??
        (Object.hasOwn(Unit.BASE_UNITS, trimmed.toUpperCase())
          ? trimmed.toUpperCase()
          : undefined) ??
        DIMENSION_KEY_ALIASES[normalized] ??
        DIMENSION_KEY_ALIASES[normalized.replace(/_/g, '')];
      if (baseKey !== undefined && Object.hasOwn(Unit.BASE_UNITS, baseKey)) {
        targetDims = Unit.BASE_UNITS[baseKey]!.dimensions;
      } else {
        targetDims = Unit.parse(trimmed).dimensions;
      }
    }
  } else if (isUnit(query)) {
    targetDims = query.dimensions;
  } else if (isSiVector(query)) {
    targetDims = fromSiDimensionVector(query);
  } else if (isDimensionsRecord(query)) {
    targetDims = fromSiDimensions(query);
  } else {
    throw new TypeError(
      'findUnits: query must be a dimension name, unit string, Unit, Dimensions, or SiDimensionVector'
    );
  }

  const out: string[] = [];
  for (const name of Object.keys(Unit.UNITS)) {
    const def = Unit.UNITS[name]!;
    if (systemUnits !== null && !systemUnits.has(name)) continue;
    if (targetDims !== null) {
      const dims = def.dimensions ?? def.base?.dimensions ?? [];
      if (!dimensionsMatch(dims, targetDims)) continue;
    }
    out.push(name);
  }
  if (systemUnits !== null) {
    // Also include prefixed system units like 'cm' or 'kg' when filtering by system.
    for (const candidate of systemUnits) {
      if (Object.hasOwn(Unit.UNITS, candidate)) continue;
      const found = Unit._findUnit(candidate);
      if (found === null) continue;
      const dims = found.unit.dimensions ?? found.unit.base?.dimensions ?? [];
      if (targetDims === null || dimensionsMatch(dims, targetDims)) {
        out.push(candidate);
      }
    }
  }
  return out.sort();
}

const SI_BASE_UNIT_NAMES = /* #__PURE__ */ new Set([
  'm',
  'meter',
  'g',
  'gram',
  'kg',
  'kilogram',
  's',
  'second',
  'A',
  'ampere',
  'K',
  'kelvin',
  'mol',
  'mole',
  'cd',
  'candela',
]);

/**
 * Return structured metadata about a unit (MATLAB `unitInfo`): canonical name,
 * base dimension, SI dimension vector, scale, offset, prefixes, aliases, and
 * containing unit systems.
 *
 * @param name - Unit symbol or name (unprefixed or prefixed, e.g. `'N'`, `'km'`, `'degC'`, `'slug'`)
 * @returns Frozen {@link UnitInfoResult} metadata object
 * @throws TypeError if `name` is not a string
 * @throws RangeError if `name` is not a recognized unit
 */
export function unitInfo(name: string): UnitInfoResult {
  if (typeof name !== 'string') {
    throw new TypeError('unitInfo: unit name must be a string');
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new RangeError('unitInfo: unit name must not be empty');
  }
  const found = Unit._findUnit(trimmed);
  if (found === null) {
    throw new RangeError(`unitInfo: unknown unit "${name}"`);
  }
  const { unit: def, prefix } = found;
  const canonicalName = Object.hasOwn(UNIT_ROW_ALIASES, def.name)
    ? UNIT_ROW_ALIASES[def.name]!
    : def.name;
  const row = getUnitRow(canonicalName);
  const rawDims = def.dimensions ?? def.base?.dimensions ?? [];
  const exactScale = unitRowExactScale(canonicalName);
  const baseScale =
    exactScale !== undefined
      ? exactScaleToNumber(exactScale)
      : typeof def.value === 'number'
        ? def.value
        : Number(def.value ?? 1);
  const scale = baseScale * prefix.value;

  const aliases: string[] = [];
  for (const [alias, target] of Object.entries(UNIT_ROW_ALIASES)) {
    if (target === canonicalName && alias !== canonicalName) {
      aliases.push(alias);
    }
  }
  aliases.sort();

  const allowedPrefixes = def.prefixes
    ? Object.keys(def.prefixes)
        .filter((p) => p !== '')
        .sort()
    : [];

  const systems: string[] = [];
  for (const [sysName, sys] of Object.entries(Unit.UNIT_SYSTEMS)) {
    const matched = Object.values(sys).some(
      (entry) =>
        entry.unit.name === def.name && (prefix.name === '' || entry.prefix.name === prefix.name)
    );
    if (matched) systems.push(sysName);
  }
  systems.sort();

  return Object.freeze({
    name: trimmed,
    canonicalName,
    baseDimension: def.base?.key ?? 'NONE',
    dimensions: toSiDimensions(rawDims),
    siDimensions: toSiDimensionVector(rawDims),
    scale,
    offset: def.offset ?? 0,
    prefix: prefix.name,
    prefixFactor: prefix.value,
    allowedPrefixes: Object.freeze(allowedPrefixes),
    aliases: Object.freeze(aliases),
    systems: Object.freeze(systems),
    isBase: SI_BASE_UNIT_NAMES.has(trimmed) || SI_BASE_UNIT_NAMES.has(canonicalName),
    isBuiltIn: row !== undefined,
    isAffine: (def.offset ?? 0) !== 0,
    isLogarithmic: def.logarithmic !== undefined,
  });
}

// =============================================================================
// Dimensional checking & separation: checkUnits, separateUnits
// =============================================================================

function canConvertPair(a: UnitInstance, b: UnitInstance): boolean {
  if (a.equalBase(b)) return true;
  // Also allow cycle-frequency bridges such as Hz <-> rad/s.
  try {
    const probe = a.value === null ? new Unit(1, a.formatUnits()) : a;
    probe.to(b.formatUnits());
    return true;
  } catch {
    return false;
  }
}

/**
 * Simple recursive-descent dimensional evaluator for equation/expression checking
 * in {@link checkUnits}.
 */
function inferExpressionUnit(
  expr: string,
  bindings: Readonly<Record<string, UnitInstance>>
): UnitInstance {
  const src = expr.trim();
  let pos = 0;

  const skipWs = (): void => {
    while (pos < src.length && /\s/.test(src[pos]!)) pos++;
  };

  const parseAdd = (): UnitInstance => {
    let left = parseMul();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch !== '+' && ch !== '-') break;
      pos++;
      const right = parseMul();
      if (!canConvertPair(left, right)) {
        throw new DimensionMismatchError(
          `Incompatible dimensions in "${ch}": ${left.formatUnits() || 'dimensionless'} vs ${right.formatUnits() || 'dimensionless'}`
        );
      }
      left = left.clone();
    }
    return left;
  };

  const parseMul = (): UnitInstance => {
    let left = parsePow();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === '*' || ch === '/') {
        pos++;
        const right = parsePow();
        const combined = ch === '*' ? left.multiply(right) : left.divide(right);
        left = isUnit(combined) ? combined : new Unit(1);
      } else {
        break;
      }
    }
    return left;
  };

  const parsePow = (): UnitInstance => {
    let base = parseUnary();
    skipWs();
    if (src[pos] === '^') {
      pos++;
      skipWs();
      const sign = src[pos] === '-' ? (pos++, -1) : src[pos] === '+' ? (pos++, 1) : 1;
      skipWs();
      const numMatch = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(src.slice(pos));
      if (!numMatch) {
        throw new UnitParseError(`checkUnits: expected numeric exponent at position ${pos}`);
      }
      pos += numMatch[0].length;
      const exp = sign * Number(numMatch[0]);
      const powered = base.pow(exp);
      base = isUnit(powered) ? powered : new Unit(1);
    }
    return base;
  };

  const parseUnary = (): UnitInstance => {
    skipWs();
    if (src[pos] === '+' || src[pos] === '-') {
      pos++;
      return parseUnary();
    }
    if (src[pos] === '(') {
      pos++;
      const inner = parseAdd();
      skipWs();
      if (src[pos] !== ')') {
        throw new UnitParseError('checkUnits: missing closing parenthesis');
      }
      pos++;
      return inner;
    }
    // Try numeric literal optionally followed by a unit token (e.g. `5 m`, `200 cm`)
    const numMatch = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(pos));
    if (numMatch) {
      pos += numMatch[0].length;
      skipWs();
      // Check if an identifier follows directly (e.g. `5 m` or `5 km/h` -> only consume single unit token here; `/` is handled by parseMul)
      const unitMatch = /^[A-Za-z_µ°ΩÅ][A-Za-z0-9_°]*/.exec(src.slice(pos));
      if (unitMatch && !Object.hasOwn(bindings, unitMatch[0])) {
        const token = unitMatch[0];
        if (Unit._findUnit(token) !== null) {
          pos += token.length;
          return new Unit(Number(numMatch[0]), token);
        }
      }
      return new Unit(Number(numMatch[0]));
    }
    const idMatch = /^[A-Za-z_µ°ΩÅ][A-Za-z0-9_°]*/.exec(src.slice(pos));
    if (idMatch) {
      pos += idMatch[0].length;
      const ident = idMatch[0];
      if (Object.hasOwn(bindings, ident)) {
        return bindings[ident]!.clone();
      }
      if (Unit._findUnit(ident) !== null) {
        return new Unit(1, ident);
      }
      throw new RangeError(`checkUnits: unknown symbol or unit "${ident}"`);
    }
    throw new UnitParseError(`checkUnits: unexpected token at "${src.slice(pos)}"`);
  };

  const result = parseAdd();
  skipWs();
  if (pos < src.length) {
    throw new UnitParseError(`checkUnits: unexpected trailing input "${src.slice(pos)}"`);
  }
  return result;
}

/**
 * Check dimensional compatibility and consistency of units or an equation
 * (MATLAB `checkUnits`).
 *
 * Overloads:
 * - `checkUnits(u1, u2)` — compares two `Unit` instances or unit strings
 * - `checkUnits([u1, u2, ...])` — checks that all elements share compatible dimensions
 * - `checkUnits(expr, bindings?)` — validates dimensional homogeneity of an expression
 *   or equation (`lhs == rhs` / `lhs = rhs`) using optional symbol-to-unit bindings
 *
 * @param first - First `Unit`, unit/equation string, or array of units
 * @param second - Optional second `Unit`/unit string or symbol-to-unit binding map
 * @returns Frozen {@link CheckUnitsResult} summary
 * @throws TypeError on invalid argument types
 */
export function checkUnits(
  first: UnitInstance | string | readonly (UnitInstance | string)[],
  second?: UnitInstance | string | Readonly<Record<string, UnitInstance | string>>
): CheckUnitsResult {
  // 1. Array of units
  if (isReadonlyArray(first)) {
    if (first.length === 0) {
      return Object.freeze({
        compatible: true,
        canConvert: true,
        isDimensionless: true,
        consistent: true,
      });
    }
    const parsed = (first as readonly (UnitInstance | string)[]).map((item) =>
      toUnitInstance(item, 'checkUnits')
    );
    const ref = parsed[0]!;
    for (let i = 1; i < parsed.length; i++) {
      if (!canConvertPair(ref, parsed[i]!)) {
        return Object.freeze({
          compatible: false,
          canConvert: false,
          isDimensionless: false,
          consistent: false,
          reason: `Element 0 (${ref.formatUnits() || 'dimensionless'}) is incompatible with element ${i} (${parsed[i]!.formatUnits() || 'dimensionless'})`,
        });
      }
    }
    const dimless = isDimensionlessVector(ref.dimensions);
    return Object.freeze({
      compatible: true,
      canConvert: true,
      isDimensionless: dimless,
      consistent: true,
    });
  }

  // 2. Pairwise unit comparison: checkUnits(u1, u2)
  if (second !== undefined && (isUnitInstance(second) || typeof second === 'string')) {
    const a = toUnitInstance(first, 'checkUnits');
    const b = toUnitInstance(second, 'checkUnits');
    const ok = canConvertPair(a, b);
    const dimless = isDimensionlessVector(a.dimensions) && isDimensionlessVector(b.dimensions);
    return ok
      ? Object.freeze({
          compatible: true,
          canConvert: true,
          isDimensionless: dimless,
          consistent: true,
        })
      : Object.freeze({
          compatible: false,
          canConvert: false,
          isDimensionless: false,
          consistent: false,
          reason: `Incompatible units: "${a.formatUnits() || 'dimensionless'}" vs "${b.formatUnits() || 'dimensionless'}"`,
        });
  }

  // 3. Single Unit instance
  if (isUnitInstance(first)) {
    const dimless = isDimensionlessVector(first.dimensions);
    return Object.freeze({
      compatible: true,
      canConvert: true,
      isDimensionless: dimless,
      consistent: true,
    });
  }

  // 4. Equation or expression string with optional symbol-to-unit bindings
  if (typeof first === 'string') {
    const bindings: Record<string, UnitInstance> = {};
    if (second !== undefined) {
      if (second === null || typeof second !== 'object' || Array.isArray(second)) {
        throw new TypeError(
          'checkUnits: second argument must be a Unit, unit string, or bindings map'
        );
      }
      for (const [sym, unitSpec] of Object.entries(second)) {
        bindings[sym] = toUnitInstance(unitSpec, 'checkUnits');
      }
    }
    const eqParts = first.includes('==') ? first.split('==') : first.split('=');
    try {
      if (eqParts.length === 2) {
        const lhs = inferExpressionUnit(eqParts[0]!, bindings);
        const rhs = inferExpressionUnit(eqParts[1]!, bindings);
        const ok = canConvertPair(lhs, rhs);
        const dimless =
          isDimensionlessVector(lhs.dimensions) && isDimensionlessVector(rhs.dimensions);
        return ok
          ? Object.freeze({
              compatible: true,
              canConvert: true,
              isDimensionless: dimless,
              consistent: true,
            })
          : Object.freeze({
              compatible: false,
              canConvert: false,
              isDimensionless: false,
              consistent: false,
              reason: `Equation sides have incompatible dimensions: "${lhs.formatUnits() || 'dimensionless'}" vs "${rhs.formatUnits() || 'dimensionless'}"`,
            });
      }
      if (eqParts.length > 2) {
        throw new UnitParseError('checkUnits: equation may contain at most one "=" or "=="');
      }
      const res = inferExpressionUnit(first, bindings);
      return Object.freeze({
        compatible: true,
        canConvert: true,
        isDimensionless: isDimensionlessVector(res.dimensions),
        consistent: true,
      });
    } catch (error) {
      if (error instanceof DimensionMismatchError) {
        return Object.freeze({
          compatible: false,
          canConvert: false,
          isDimensionless: false,
          consistent: false,
          reason: error.message,
        });
      }
      throw error;
    }
  }

  throw new TypeError('checkUnits: expected a Unit, unit/equation string, or array of units');
}

/**
 * Separate a quantity into its numeric magnitude and its valueless unit
 * (MATLAB `separateUnits`).
 *
 * @param input - `Unit` instance, unit string (e.g. `'5 km'`), or plain number
 * @returns Frozen `{ value, unit }` pair where `unit` is valueless
 * @throws TypeError if `input` is not a `Unit`, string, or number
 */
export function separateUnits(input: UnitInstance | string | number): SeparatedUnits {
  if (typeof input === 'number') {
    return Object.freeze({ value: input, unit: new Unit(null) });
  }
  const u = toUnitInstance(input, 'separateUnits');
  const unitOnly = u.clone();
  unitOnly.value = null;
  unitOnly.clearExactSI();
  return Object.freeze({
    value: u.value === null ? null : u.toNumeric(),
    unit: unitOnly,
  });
}

// =============================================================================
// Plot axis unit extraction (Row 22: units in plots / axis units)
// =============================================================================

/** Structural view of a QuantityArray-like value accepted by {@link prepareUnitAxis}. */
export interface QuantitySeriesLike {
  readonly isQuantityArray: true;
  readonly unit: string;
  toNumeric(targetUnit?: string): number[];
}

function isQuantitySeriesLike(value: unknown): value is QuantitySeriesLike {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isQuantityArray' in value &&
    (value as { isQuantityArray?: unknown }).isQuantityArray === true &&
    typeof (value as { toNumeric?: unknown }).toNumeric === 'function'
  );
}

/**
 * Prepare a 1-D series of `Unit`s, a `QuantityArray`, or plain numbers for
 * plotting with automatic unit conversion and axis-unit labeling.
 *
 * When `values` contains `Unit` elements, every element is converted into
 * `targetUnit` (or the first element's display unit when `targetUnit` is omitted),
 * throwing {@link DimensionMismatchError} if any element has an incompatible dimension.
 *
 * @param values - Array of numbers or `Unit`s, `Float64Array`, or `QuantityArray`
 * @param targetUnit - Optional target display unit string for the axis
 * @returns Numeric magnitudes, resolved unit string, and a label formatter
 * @throws TypeError on non-iterable/non-numeric input or non-string `targetUnit`
 * @throws DimensionMismatchError if elements have incompatible dimensions
 */
export function prepareUnitAxis(
  values: readonly (number | UnitInstance)[] | Float64Array | QuantitySeriesLike,
  targetUnit?: string
): PreparedUnitAxis {
  if (targetUnit !== undefined && typeof targetUnit !== 'string') {
    throw new TypeError('prepareUnitAxis: targetUnit must be a string');
  }
  const makeLabelFormatter =
    (unitStr: string | null) =>
    (baseLabel?: string): string => {
      if (!unitStr) return baseLabel ?? '';
      if (!baseLabel || baseLabel.trim() === '') return unitStr;
      return `${baseLabel} (${unitStr})`;
    };

  if (isQuantitySeriesLike(values)) {
    const resolvedUnit = targetUnit ?? values.unit;
    const nums = values.toNumeric(resolvedUnit);
    return {
      values: nums,
      unit: resolvedUnit || null,
      formatLabel: makeLabelFormatter(resolvedUnit || null),
    };
  }

  if (values instanceof Float64Array) {
    const unitStr = targetUnit ?? null;
    return {
      values: Array.from(values),
      unit: unitStr,
      formatLabel: makeLabelFormatter(unitStr),
    };
  }

  if (!Array.isArray(values)) {
    throw new TypeError('prepareUnitAxis: values must be an array, Float64Array, or QuantityArray');
  }

  if (values.length === 0) {
    const unitStr = targetUnit ?? null;
    return {
      values: [],
      unit: unitStr,
      formatLabel: makeLabelFormatter(unitStr),
    };
  }

  const hasUnitElement = values.some((v) => isUnitInstance(v));
  if (!hasUnitElement) {
    const nums: number[] = [];
    for (const v of values) {
      if (typeof v !== 'number') {
        throw new TypeError('prepareUnitAxis: plain series must contain numbers');
      }
      nums.push(v);
    }
    const unitStr = targetUnit ?? null;
    return {
      values: nums,
      unit: unitStr,
      formatLabel: makeLabelFormatter(unitStr),
    };
  }

  const firstUnit = values.find((v): v is UnitInstance => isUnitInstance(v))!;
  const resolvedUnit = targetUnit ?? firstUnit.formatUnits();
  const targetProbe = resolvedUnit ? Unit.parse(resolvedUnit) : new Unit(null);

  const nums: number[] = [];
  for (const item of values) {
    if (!isUnitInstance(item)) {
      throw new DimensionMismatchError(
        'prepareUnitAxis: cannot mix bare numbers and Unit values on the same axis'
      );
    }
    if (!canConvertPair(item, targetProbe)) {
      throw new DimensionMismatchError(
        `prepareUnitAxis: unit "${item.formatUnits()}" is incompatible with axis unit "${resolvedUnit}"`
      );
    }
    const numeric = resolvedUnit ? item.toNumeric(resolvedUnit) : item.toNumeric();
    nums.push(typeof numeric === 'number' ? numeric : Number(numeric));
  }

  return {
    values: nums,
    unit: resolvedUnit || null,
    formatLabel: makeLabelFormatter(resolvedUnit || null),
  };
}
