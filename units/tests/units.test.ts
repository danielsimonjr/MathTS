import { describe, it, expect } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  Unit,
  isUnit,
  isUnitValue,
  DIMENSIONLESS,
  BASE_UNITS,
  ALL_UNITS,
  getUnitDef,
  SI_PREFIXES,
  getPrefix,
  toSiDimensionVector,
  fromSiDimensionVector,
  REFUSED_UNIT_SPELLINGS,
  type UnitInstance,
} from '../src/index.js';

/**
 * Re-export of the dimensional-analysis system from
 * `@danielsimonjr/mathts-core`. `Unit` is directly instantiable, so these are
 * real end-to-end checks. Full unit behaviour is covered by core's own tests.
 */
describe('@danielsimonjr/mathts-units re-export surface', () => {
  it('constructs and converts units', () => {
    const u = new Unit(5, 'km');
    expect(isUnit(u)).toBe(true);
    expect(isUnitValue(u)).toBe(true);
    expect(u.type).toBe('Unit');
    expect(u.value).toBe(5000); // normalized to the base unit (metres)
    expect(u.to('m').value).toBe(5000);
    expect(typeof u.toBest).toBe('function');
  });

  it('exposes the unit registries and prefix helpers', () => {
    expect(typeof getUnitDef).toBe('function');
    expect(typeof getPrefix).toBe('function');
    expect(typeof BASE_UNITS).toBe('object');
    expect(typeof ALL_UNITS).toBe('object');
    expect(typeof SI_PREFIXES).toBe('object');
    expect(DIMENSIONLESS).toBeDefined();
  });

  it('re-exports SI dimension converters with Fraction exponents', () => {
    const newton = new Unit(1, 'N');
    const si = toSiDimensionVector(newton.dimensions);
    expect(si[0].equals(new Fraction(1n, 1n))).toBe(true);
    expect(si[1].equals(new Fraction(1n, 1n))).toBe(true);
    expect(si[2].equals(new Fraction(-2n, 1n))).toBe(true);
    expect(fromSiDimensionVector([1, 1, -2, 0, 0, 0, 0])).toEqual(newton.dimensions);
  });
});

/**
 * The facade is an entry point, not a copy: its runtime surface is exactly what it re-exports
 * from core. Adding or dropping an export must be a deliberate change to this list.
 */
const EXPECTED_RUNTIME_EXPORTS = [
  '$UnitSystem',
  'ALL_UNITS',
  'Around',
  'AroundReplace',
  'BASE_UNITS',
  'BEST_PREFIXES',
  'BUILTIN_UNIT_SYSTEMS',
  'Btu_th',
  'CURRENCY_DIMENSION',
  'CURRENCY_META',
  'CurrencyConvert',
  'DERIVED_UNITS',
  'DIMENSIONLESS',
  'DimensionMismatchError',
  'IndependentPhysicalQuantity',
  'IndependentUnitDimension',
  'InflationAdjust',
  'LN2_EXACT_SCALE',
  'MeanAround',
  'MixedMagnitude',
  'NAMED_IRRATIONALS',
  'NAMED_SCALES',
  'NondimensionalizationTransform',
  'PI_EXACT_SCALE',
  'Quantity',
  'QuantityArray',
  'QuantityMagnitude',
  'QuantityUnit',
  'QuantityVariable',
  'QuantityVariableCanonicalUnit',
  'QuantityVariableDimensions',
  'QuantityVariableIdentifier',
  'QuantityVariablePhysicalQuantity',
  'REFUSED_UNIT_SPELLINGS',
  'SI_DIMENSION_LENGTH',
  'SI_PREFIXES',
  'TargetUnits',
  'UNIT_ALIASES',
  'UNIT_DIMENSION_LENGTH',
  'UNIT_EXACT_SCALE',
  'UNIT_PREFIX_SETS',
  'UNIT_ROWS',
  'UNIT_ROW_ALIASES',
  'Unit',
  'UnitParseError',
  'UnitaryMatrix',
  'UnitaryMatrixQ',
  'VectorAround',
  'addExactScales',
  'atto',
  'barrel',
  'bbl',
  'binaryExactScale',
  'blob',
  'calorie_IT',
  'carat',
  'centi',
  'checkUnits',
  'clearExactScaleNumberCache',
  'constantPrecision',
  'constantUnit',
  'convert_temperature',
  'deci',
  'decimalExactScale',
  'deka',
  'dim',
  'divideExactScales',
  'evaluateWithUnits',
  'exa',
  'exactScaleNumberCacheSize',
  'exactScaleOf',
  'exactScaleToNumber',
  'exactScalesEqual',
  'exbi',
  'femto',
  'fermi',
  'find',
  'findConstant',
  'findUnits',
  'fluid_ounce_imp',
  'formatExactScale',
  'fromSiDimensionVector',
  'fromSiDimensions',
  'gallon_imp',
  'getExchangeRates',
  'getPrefix',
  'getUnitDef',
  'getUnitPrefix',
  'getUnitRow',
  'getUnitSystem',
  'gibi',
  'giga',
  'hecto',
  'irrationalPower',
  'isAround',
  'isCurrencyAmount',
  'isIndependentPhysicalQuantity',
  'isIndependentUnitDimension',
  'isMixedMagnitude',
  'isQuantityArray',
  'isQuantityVariable',
  'isRationalScale',
  'isUnit',
  'isUnitValue',
  'isVectorAround',
  'kibi',
  'kilo',
  'lambda2nu',
  'mach',
  'mebi',
  'mega',
  'micro',
  'micron',
  'milli',
  'mmHg',
  'money',
  'multiplyExactScales',
  'namedExactScale',
  'namedIrrationalScale',
  'nano',
  'nautical_mile',
  'newUnitSystem',
  'nu2lambda',
  'pebi',
  'peta',
  'physical_constants',
  'pico',
  'powerExactScale',
  'prepareUnitAxis',
  'quecto',
  'quetta',
  'ratioExactScale',
  'readScaleExpression',
  'readUnitScale',
  'removeUnit',
  'removeUnitSystem',
  'resetExchangeRates',
  'ronna',
  'ronto',
  'scipyConstants',
  'separateUnits',
  'setExchangeRates',
  'setUnitSystem',
  'slug',
  'survey_foot',
  'survey_mile',
  'symbolicUnits',
  'tebi',
  'tera',
  'toSI',
  'toSiDimensionVector',
  'toSiDimensions',
  'toUnitSystem',
  'ton_TNT',
  'troy_ounce',
  'troy_pound',
  'unitInfo',
  'unitPrefixExactScale',
  'unitRowExactOffset',
  'unitRowExactScale',
  'unitRowValue',
  'unitSystems',
  'value',
  'yobi',
  'yocto',
  'yotta',
  'zebi',
  'zepto',
  'zetta',
];

describe('units facade export surface', () => {
  it('exports exactly the pinned runtime names', async () => {
    const facade = await import('../src/index.js');
    expect(Object.keys(facade).sort()).toEqual([...EXPECTED_RUNTIME_EXPORTS].sort());
  });

  it('re-exports the same bindings as core, not copies', async () => {
    const facade = (await import('../src/index.js')) as Record<string, unknown>;
    const core = (await import('@danielsimonjr/mathts-core')) as Record<string, unknown>;
    for (const name of EXPECTED_RUNTIME_EXPORTS) {
      expect(facade[name], name).toBe(core[name]);
    }
  });
});

describe('units facade type surface', () => {
  it('exposes UnitInstance and REFUSED_UNIT_SPELLINGS', () => {
    const u: UnitInstance = new Unit(5, 'm');
    expect(u.toString()).toBe('5 m');
    expect(Object.keys(REFUSED_UNIT_SPELLINGS).length).toBeGreaterThan(0);
  });
});
