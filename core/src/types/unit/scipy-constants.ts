/**
 * SciPy-compatible physical constants table (CODATA 2022, 445 entries),
 * SI/IEC numeric prefix constants, non-SI conversion constants, temperature
 * scale converter, and optical wavelength/frequency helpers.
 *
 * All CODATA values and numeric constants match `scipy.constants` (SciPy 1.18.1).
 * The shared mathjs `Unit` table (`UNIT_ROWS`) is untouched by these numeric
 * constants so compat parity (`bbl`, `mmHg`, `mach`, etc.) is preserved.
 *
 * @module @danielsimonjr/mathts-core/types/unit/scipy-constants
 */

import { SCIPY_CODATA_CURRENT_ROWS, SCIPY_CODATA_OBSOLETE_ROWS } from './scipy-codata-data.js';

/** A single CODATA entry: `[value, unit, uncertainty]`. */
export type PhysicalConstantEntry = readonly [value: number, unit: string, uncertainty: number];

/** Supported temperature scale names for {@link convert_temperature}. */
export type TemperatureScale =
  | 'Celsius'
  | 'celsius'
  | 'C'
  | 'c'
  | 'Kelvin'
  | 'kelvin'
  | 'K'
  | 'k'
  | 'Fahrenheit'
  | 'fahrenheit'
  | 'F'
  | 'f'
  | 'Rankine'
  | 'rankine'
  | 'R'
  | 'r';

/** Recursive numeric array shape accepted by elementwise constant converters. */
export type NumericArrayInput = number | Float64Array | readonly NumericArrayInput[];

const SPEED_OF_LIGHT = 299792458.0;
const ZERO_CELSIUS = 273.15;

// =============================================================================
// SI decimal prefix numeric constants (exact SciPy 1.18.1 values)
// =============================================================================

/** SI prefix quetta ($10^{30}$). */
export const quetta = 1e30;
/** SI prefix ronna ($10^{27}$). */
export const ronna = 1e27;
/** SI prefix yotta ($10^{24}$). */
export const yotta = 1e24;
/** SI prefix zetta ($10^{21}$). */
export const zetta = 1e21;
/** SI prefix exa ($10^{18}$). */
export const exa = 1e18;
/** SI prefix peta ($10^{15}$). */
export const peta = 1e15;
/** SI prefix tera ($10^{12}$). */
export const tera = 1e12;
/** SI prefix giga ($10^{9}$). */
export const giga = 1e9;
/** SI prefix mega ($10^{6}$). */
export const mega = 1e6;
/** SI prefix kilo ($10^{3}$). */
export const kilo = 1e3;
/** SI prefix hecto ($10^{2}$). */
export const hecto = 1e2;
/** SI prefix deka ($10^{1}$). */
export const deka = 1e1;
/** SI prefix deci ($10^{-1}$). */
export const deci = 1e-1;
/** SI prefix centi ($10^{-2}$). */
export const centi = 1e-2;
/** SI prefix milli ($10^{-3}$). */
export const milli = 1e-3;
/** SI prefix micro ($10^{-6}$). */
export const micro = 1e-6;
/** SI prefix nano ($10^{-9}$). */
export const nano = 1e-9;
/** SI prefix pico ($10^{-12}$). */
export const pico = 1e-12;
/** SI prefix femto ($10^{-15}$). */
export const femto = 1e-15;
/** SI prefix atto ($10^{-18}$). */
export const atto = 1e-18;
/** SI prefix zepto ($10^{-21}$). */
export const zepto = 1e-21;
/** SI prefix yocto ($10^{-24}$). */
export const yocto = 1e-24;
/** SI prefix ronto ($10^{-27}$). */
export const ronto = 1e-27;
/** SI prefix quecto ($10^{-30}$). */
export const quecto = 1e-30;

// =============================================================================
// IEC binary prefix numeric constants (exact powers of 1024)
// =============================================================================

/** IEC binary prefix kibi ($2^{10} = 1024$). */
export const kibi = 1024;
/** IEC binary prefix mebi ($2^{20}$). */
export const mebi = 1024 ** 2;
/** IEC binary prefix gibi ($2^{30}$). */
export const gibi = 1024 ** 3;
/** IEC binary prefix tebi ($2^{40}$). */
export const tebi = 1024 ** 4;
/** IEC binary prefix pebi ($2^{50}$). */
export const pebi = 1024 ** 5;
/** IEC binary prefix exbi ($2^{60}$). */
export const exbi = 1024 ** 6;
/** IEC binary prefix zebi ($2^{70}$). */
export const zebi = 1024 ** 7;
/** IEC binary prefix yobi ($2^{80}$). */
export const yobi = 1024 ** 8;

// =============================================================================
// SciPy numeric unit-conversion constants (SI magnitudes, SciPy 1.18.1)
// =============================================================================

const INCH_M = 0.0254;
const FOOT_M = 12 * INCH_M;
const POUND_KG = 0.45359237;
const STANDARD_GRAVITY = 9.80665;
const US_GALLON_M3 = 231 * INCH_M * INCH_M * INCH_M;

/** Oil barrel in cubic meters (42 US gallons, matching `scipy.constants.barrel`). */
export const barrel = 42 * US_GALLON_M3;
/** Oil barrel alias in cubic meters (42 US gallons, matching `scipy.constants.bbl`). */
export const bbl = barrel;
/** Inch-version of the slug (`lbf·s²/in`) in kilograms (`scipy.constants.blob`). */
export const blob = (POUND_KG * STANDARD_GRAVITY) / INCH_M;
/** Thermochemical British thermal unit in joules (`scipy.constants.Btu_th`). */
export const Btu_th = (POUND_KG * 1e3 * 4.184) / 1.8;
/** International Table calorie in joules (`scipy.constants.calorie_IT`). */
export const calorie_IT = 4.1868;
/** Metric carat in kilograms ($200\,\text{mg}$, `scipy.constants.carat`). */
export const carat = 200e-6;
/** Fermi (femtometer) in meters (`scipy.constants.fermi`). */
export const fermi = 1e-15;
/** Imperial fluid ounce in cubic meters (`scipy.constants.fluid_ounce_imp`). */
export const fluid_ounce_imp = 4.54609e-3 / 160;
/** Imperial gallon in cubic meters (`scipy.constants.gallon_imp`). */
export const gallon_imp = 4.54609e-3;
/** Conventional speed of sound at 15 °C and 1 atm in m/s (`scipy.constants.mach`). */
export const mach = 340.5;
/** Micron (micrometer) in meters (`scipy.constants.micron`). */
export const micron = 1e-6;
/** Conventional torr / mmHg in pascals ($101325 / 760$, `scipy.constants.mmHg`). */
export const mmHg = 101325 / 760;
/** International nautical mile in meters (`scipy.constants.nautical_mile`). */
export const nautical_mile = 1852.0;
/** USCS mass unit slug (`lbf·s²/ft`) in kilograms (`scipy.constants.slug`). */
export const slug = (POUND_KG * STANDARD_GRAVITY) / FOOT_M;
/** US survey foot ($1200 / 3937$ m, `scipy.constants.survey_foot`). */
export const survey_foot = 1200.0 / 3937.0;
/** US survey mile ($5280 \times 1200 / 3937$ m, `scipy.constants.survey_mile`). */
export const survey_mile = 5280.0 * survey_foot;
/** One metric ton of TNT equivalent in joules (`scipy.constants.ton_TNT`). */
export const ton_TNT = 4.184e9;
/** Troy ounce in kilograms (`scipy.constants.troy_ounce`). */
export const troy_ounce = (480 * POUND_KG) / 7000;
/** Troy pound (12 troy ounces) in kilograms (`scipy.constants.troy_pound`). */
export const troy_pound = 12 * troy_ounce;

// =============================================================================
// CODATA 2022 physical_constants table & lookup helpers
// =============================================================================

function buildPhysicalConstants(): Readonly<Record<string, PhysicalConstantEntry>> {
  const table: Record<string, PhysicalConstantEntry> = {};
  for (const [k, v, u, unc] of SCIPY_CODATA_CURRENT_ROWS) {
    table[k] = Object.freeze([v, u, unc] as const);
  }
  for (const [k, v, u, unc] of SCIPY_CODATA_OBSOLETE_ROWS) {
    table[k] = Object.freeze([v, u, unc] as const);
  }
  return Object.freeze(table);
}

/**
 * Full CODATA 2022 physical constants dictionary keyed by SciPy constant name
 * (445 entries: 355 current + 90 retained obsolete keys). Each entry is a frozen
 * 3-tuple `[value, unit, uncertainty]`.
 */
export const physical_constants: Readonly<Record<string, PhysicalConstantEntry>> =
  /* #__PURE__ */ buildPhysicalConstants();

function buildCurrentCodataKeys(): readonly string[] {
  return Object.freeze(SCIPY_CODATA_CURRENT_ROWS.map(([key]) => key));
}

const CURRENT_CODATA_KEYS: readonly string[] = /* #__PURE__ */ buildCurrentCodataKeys();

function requireConstantEntry(key: string, caller: string): PhysicalConstantEntry {
  if (typeof key !== 'string') {
    throw new TypeError(`${caller}: key must be a string`);
  }
  if (!Object.hasOwn(physical_constants, key)) {
    throw new RangeError(`${caller}: unknown physical constant "${key}"`);
  }
  return physical_constants[key]!;
}

/**
 * Return the numeric value of a CODATA physical constant by its SciPy key name.
 *
 * @param key - Exact key in {@link physical_constants} (e.g. `'elementary charge'`)
 * @returns Numeric value in the constant's published unit
 * @throws TypeError if `key` is not a string
 * @throws RangeError if `key` is not in {@link physical_constants}
 */
export function value(key: string): number {
  return requireConstantEntry(key, 'value')[0];
}

/**
 * Return the unit string of a CODATA physical constant by its SciPy key name
 * (corresponds to `scipy.constants.unit(key)`).
 *
 * @param key - Exact key in {@link physical_constants} (e.g. `'proton mass'`)
 * @returns Unit string (e.g. `'kg'`, `'m s^-1'`, or `''` for dimensionless constants)
 * @throws TypeError if `key` is not a string
 * @throws RangeError if `key` is not in {@link physical_constants}
 */
export function constantUnit(key: string): string {
  return requireConstantEntry(key, 'constantUnit')[1];
}

/**
 * Return the relative uncertainty (`uncertainty / value`) of a CODATA physical
 * constant by its SciPy key name, matching `scipy.constants.precision(key)`.
 *
 * @param key - Exact key in {@link physical_constants} (e.g. `'electron mass'`)
 * @returns Relative precision (`0` for exact constants; signed like `scipy.constants.precision`)
 * @throws TypeError if `key` is not a string
 * @throws RangeError if `key` is not in {@link physical_constants}
 */
export function constantPrecision(key: string): number {
  const entry = requireConstantEntry(key, 'precision');
  return entry[2] / entry[0];
}

/**
 * Search current CODATA 2022 keys in {@link physical_constants} containing `sub`
 * (case-insensitive), matching `scipy.constants.find(sub)`.
 *
 * @param sub - Substring to match; omit or pass `null` to return all current keys
 * @returns Sorted array of matching constant names
 * @throws TypeError if `sub` is neither `undefined`, `null`, nor a string
 */
export function find(sub?: string | null): string[] {
  if (sub === undefined || sub === null) {
    return CURRENT_CODATA_KEYS.slice();
  }
  if (typeof sub !== 'string') {
    throw new TypeError('find: substring must be a string, null, or undefined');
  }
  const needle = sub.toLowerCase();
  const matches: string[] = [];
  for (const key of CURRENT_CODATA_KEYS) {
    if (key.toLowerCase().includes(needle)) {
      matches.push(key);
    }
  }
  return matches;
}

/** Alias of {@link find} for unambiguous top-level imports. */
export const findConstant = find;

// =============================================================================
// Temperature & optical wavelength/frequency converters
// =============================================================================

type CanonicalTempScale = 'c' | 'k' | 'f' | 'r';

function parseTemperatureScale(scale: string, label: string): CanonicalTempScale {
  if (typeof scale !== 'string') {
    throw new TypeError(`convert_temperature: ${label} must be a string`);
  }
  const lower = scale.toLowerCase();
  if (lower === 'celsius' || lower === 'c') return 'c';
  if (lower === 'kelvin' || lower === 'k') return 'k';
  if (lower === 'fahrenheit' || lower === 'f') return 'f';
  if (lower === 'rankine' || lower === 'r') return 'r';
  throw new RangeError(
    `convert_temperature: unsupported scale "${scale}"; supported scales are Celsius, Kelvin, Fahrenheit, and Rankine`
  );
}

function convertTempScalar(v: number, from: CanonicalTempScale, to: CanonicalTempScale): number {
  let kelvin: number;
  if (from === 'c') {
    kelvin = v + ZERO_CELSIUS;
  } else if (from === 'k') {
    kelvin = v;
  } else if (from === 'f') {
    kelvin = ((v - 32) * 5) / 9 + ZERO_CELSIUS;
  } else {
    kelvin = (v * 5) / 9;
  }
  if (to === 'c') return kelvin - ZERO_CELSIUS;
  if (to === 'k') return kelvin;
  if (to === 'f') return ((kelvin - ZERO_CELSIUS) * 9) / 5 + 32;
  return (kelvin * 9) / 5;
}

function mapNumericStructure(
  input: unknown,
  fn: (x: number) => number,
  caller: string
): NumericArrayInput {
  if (typeof input === 'number') {
    return fn(input);
  }
  if (input instanceof Float64Array) {
    const out = new Float64Array(input.length);
    for (let i = 0; i < input.length; i++) {
      out[i] = fn(input[i]!);
    }
    return out;
  }
  if (Array.isArray(input)) {
    const out: NumericArrayInput[] = new Array<NumericArrayInput>(input.length);
    for (let i = 0; i < input.length; i++) {
      out[i] = mapNumericStructure(input[i], fn, caller);
    }
    return out;
  }
  throw new TypeError(`${caller}: expected a number, number array, or Float64Array`);
}

/**
 * Convert temperature value(s) between Celsius, Kelvin, Fahrenheit, and Rankine,
 * matching `scipy.constants.convert_temperature`.
 *
 * @param val - Scalar temperature, `Float64Array`, or (possibly nested) array of temperatures
 * @param old_scale - Source scale (`'Celsius'`/`'C'`, `'Kelvin'`/`'K'`, `'Fahrenheit'`/`'F'`, `'Rankine'`/`'R'`; case-insensitive)
 * @param new_scale - Target scale (same choices as `old_scale`)
 * @returns Converted temperature(s) with the same container shape as `val`
 * @throws TypeError if `val` is not numeric or a scale name is not a string
 * @throws RangeError if either scale name is unsupported
 */
export function convert_temperature(val: number, old_scale: string, new_scale: string): number;
export function convert_temperature(
  val: Float64Array,
  old_scale: string,
  new_scale: string
): Float64Array;
export function convert_temperature(
  val: readonly number[],
  old_scale: string,
  new_scale: string
): number[];
export function convert_temperature(
  val: NumericArrayInput,
  old_scale: string,
  new_scale: string
): NumericArrayInput;
export function convert_temperature(
  val: NumericArrayInput,
  old_scale: string,
  new_scale: string
): NumericArrayInput {
  const from = parseTemperatureScale(old_scale, 'old_scale');
  const to = parseTemperatureScale(new_scale, 'new_scale');
  return mapNumericStructure(val, (x) => convertTempScalar(x, from, to), 'convert_temperature');
}

/**
 * Convert vacuum wavelength (in meters) to optical frequency (in hertz):
 * $\nu = c / \lambda$, matching `scipy.constants.lambda2nu`.
 *
 * @param lambda_ - Wavelength(s) in meters (scalar, array, or `Float64Array`)
 * @returns Optical frequency in hertz with the same shape as `lambda_`
 * @throws TypeError if `lambda_` is not a number, array of numbers, or `Float64Array`
 */
export function lambda2nu(lambda_: number): number;
export function lambda2nu(lambda_: Float64Array): Float64Array;
export function lambda2nu(lambda_: readonly number[]): number[];
export function lambda2nu(lambda_: NumericArrayInput): NumericArrayInput;
export function lambda2nu(lambda_: NumericArrayInput): NumericArrayInput {
  return mapNumericStructure(lambda_, (w) => SPEED_OF_LIGHT / w, 'lambda2nu');
}

/**
 * Convert optical frequency (in hertz) to vacuum wavelength (in meters):
 * $\lambda = c / \nu$, matching `scipy.constants.nu2lambda`.
 *
 * @param nu - Optical frequency(ies) in hertz (scalar, array, or `Float64Array`)
 * @returns Vacuum wavelength in meters with the same shape as `nu`
 * @throws TypeError if `nu` is not a number, array of numbers, or `Float64Array`
 */
export function nu2lambda(nu: number): number;
export function nu2lambda(nu: Float64Array): Float64Array;
export function nu2lambda(nu: readonly number[]): number[];
export function nu2lambda(nu: NumericArrayInput): NumericArrayInput;
export function nu2lambda(nu: NumericArrayInput): NumericArrayInput {
  return mapNumericStructure(nu, (f) => SPEED_OF_LIGHT / f, 'nu2lambda');
}

/**
 * Aggregated `scipy.constants`-shaped namespace exposing `physical_constants`,
 * `value`, `unit`, `precision`, `find`, `convert_temperature`, `lambda2nu`,
 * `nu2lambda`, SI/IEC prefixes, and SI conversion factors. `year` and `Julian_year` are here only: a
 * top-level `year` would take the place of the Unit in an expression.
 */
export const scipyConstants = /* #__PURE__ */ Object.freeze({
  physical_constants,
  value,
  unit: constantUnit,
  precision: constantPrecision,
  find,
  convert_temperature,
  lambda2nu,
  nu2lambda,
  quetta,
  ronna,
  yotta,
  zetta,
  exa,
  peta,
  tera,
  giga,
  mega,
  kilo,
  hecto,
  deka,
  deci,
  centi,
  milli,
  micro,
  nano,
  pico,
  femto,
  atto,
  zepto,
  yocto,
  ronto,
  quecto,
  kibi,
  mebi,
  gibi,
  tebi,
  pebi,
  exbi,
  zebi,
  yobi,
  barrel,
  bbl,
  blob,
  Btu_th,
  calorie_IT,
  carat,
  fermi,
  fluid_ounce_imp,
  gallon_imp,
  mach,
  micron,
  mmHg,
  nautical_mile,
  slug,
  survey_foot,
  survey_mile,
  ton_TNT,
  troy_ounce,
  troy_pound,
  /** 365 days in seconds, as SciPy defines it; the Unit `year` is the Julian year, as in mathjs. */
  year: 365 * 86400,
  /** 365.25 days in seconds (`scipy.constants.Julian_year`). */
  Julian_year: 365.25 * 86400,
});
