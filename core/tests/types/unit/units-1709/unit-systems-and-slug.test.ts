/**
 * Unit systems, registry breadth, USCS slug conversion, Hz vs rad/s,
 * checkUnits, separateUnits, unitInfo, findUnits, and prepareUnitAxis tests (#1709).
 *
 * Differential unit-conversion oracle values come from Pint 0.26.2 pinned in
 * `units-1709-oracle.json`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  Unit,
  DimensionMismatchError,
  BUILTIN_UNIT_SYSTEMS,
  $UnitSystem,
  unitSystems,
  getUnitSystem,
  setUnitSystem,
  newUnitSystem,
  removeUnitSystem,
  removeUnit,
  toSI,
  toUnitSystem,
  findUnits,
  unitInfo,
  checkUnits,
  separateUnits,
  prepareUnitAxis,
  QuantityArray,
  dim,
  toSiDimensionVector,
} from '../../../../src/index.js';

interface PintOracle {
  pintConversions: Record<string, number>;
}

const oracle: PintOracle = JSON.parse(
  readFileSync(new URL('./units-1709-oracle.json', import.meta.url), 'utf8')
);

afterEach(() => {
  setUnitSystem('auto');
  for (const name of unitSystems()) {
    if (!BUILTIN_UNIT_SYSTEMS.includes(name)) {
      removeUnitSystem(name);
    }
  }
  for (const custom of ['test_furlong_1709', 'test_widget_1709']) {
    if (Object.hasOwn(Unit.UNITS, custom)) {
      Unit.deleteUnit(custom);
    }
  }
});

describe('USCS slug and frequency vs angular velocity (Pint 0.26.2 oracle, #1709)', () => {
  it('parses and converts slug/slugs without ambiguity against Pint oracle', () => {
    const oneSlug = Unit.parse('1 slug');
    expect(oneSlug.formatUnits()).toBe('slug');
    expect(Unit.parse('2 slugs').toNumeric('slug')).toBe(2);

    const kg = oneSlug.toNumeric('kg') as number;
    const lb = oneSlug.toNumeric('lbm') as number;
    const g = oneSlug.toNumeric('g') as number;
    const oz = oneSlug.toNumeric('oz') as number;
    expect(Math.abs(kg / oracle.pintConversions.slug_to_kg - 1)).toBeLessThan(1e-12);
    expect(Math.abs(lb / oracle.pintConversions.slug_to_lb - 1)).toBeLessThan(1e-12);
    expect(Math.abs(g / oracle.pintConversions.slug_to_g - 1)).toBeLessThan(1e-12);
    expect(Math.abs(oz / oracle.pintConversions.slug_to_oz - 1)).toBeLessThan(1e-12);

    // F = m * a => 10 lbf / 1 slug = 10 ft/s^2
    const accel = new Unit(10, 'lbf').divide(new Unit(1, 'slug'));
    expect(typeof accel === 'object' && accel !== null && 'toNumeric' in accel).toBe(true);
    const accelFt = (accel as typeof oneSlug).toNumeric('ft/s^2') as number;
    expect(accelFt).toBeCloseTo(oracle.pintConversions['10_lbf_div_1_slug_in_ft_s2']!, 12);
  });

  it('converts Hz and rpm to rad/s consistently with Pint turn/s and rpm', () => {
    const hzToRad = new Unit(1, 'Hz').toNumeric('rad/s') as number;
    const rpmToRad = new Unit(60, 'rpm').toNumeric('rad/s') as number;
    expect(hzToRad).toBeCloseTo(oracle.pintConversions['1_turn_per_s_to_rad_per_s']!, 12);
    expect(rpmToRad).toBeCloseTo(oracle.pintConversions['60_rpm_to_rad_per_s']!, 12);
  });
});

describe('unit systems registry & display controls (#1709)', () => {
  it('lists built-in systems including SI, CGS, US, MKS, USCS, auto and switches via setUnitSystem / $UnitSystem', () => {
    const list = unitSystems();
    for (const sys of BUILTIN_UNIT_SYSTEMS) {
      expect(list).toContain(sys);
    }
    expect(getUnitSystem()).toBe('auto');
    expect($UnitSystem.value).toBe('auto');
    expect($UnitSystem.get()).toBe('auto');
    expect(String($UnitSystem)).toBe('auto');
    expect($UnitSystem.valueOf()).toBe('auto');

    setUnitSystem('uscs');
    expect(getUnitSystem()).toBe('uscs');
    expect(new Unit(5, 'm').simplify().toNumeric('ft')).toBeCloseTo(
      oracle.pintConversions['5_m_to_ft']!,
      12
    );

    $UnitSystem.value = 'Metric';
    expect(getUnitSystem()).toBe('si');
    $UnitSystem.set('Imperial');
    expect(getUnitSystem()).toBe('us');
    setUnitSystem('mks');
    expect(getUnitSystem()).toBe('mks');

    expect(() => setUnitSystem('nonexistent_sys')).toThrow(RangeError);
    expect(() => Reflect.apply(setUnitSystem, undefined, [42])).toThrow(TypeError);
  });

  it('creates and removes custom unit systems via newUnitSystem / removeUnitSystem', () => {
    const summaryArr = newUnitSystem('astro_1709', ['cm', 'g', 's', 'dyn', 'erg']);
    expect(summaryArr.name).toBe('astro_1709');
    expect(summaryArr.baseSystem).toBe('si');
    expect(summaryArr.units.LENGTH).toBe('cm');
    expect(summaryArr.units.FORCE).toBe('dyn');
    expect(unitSystems()).toContain('astro_1709');

    setUnitSystem('astro_1709');
    expect(getUnitSystem()).toBe('astro_1709');
    // Removing active custom system resets to 'auto'
    removeUnitSystem('astro_1709');
    expect(getUnitSystem()).toBe('auto');
    expect(unitSystems()).not.toContain('astro_1709');

    // Object dimension-map form with override and baseSystem
    const summaryMap = newUnitSystem(
      'eng_1709',
      { length: 'inch', mass: 'slug', force: 'lbf' },
      { baseSystem: 'uscs' }
    );
    expect(summaryMap.units.LENGTH).toBe('inch');
    expect(summaryMap.units.MASS).toBe('slug');
    expect(toUnitSystem('1 m', 'eng_1709').toNumeric('inch')).toBeCloseTo(1 / 0.0254, 10);

    // Override existing custom system
    const overridden = newUnitSystem('eng_1709', { LENGTH: 'ft' }, { override: true });
    expect(overridden.units.LENGTH).toBe('ft');

    // Error paths
    expect(() => newUnitSystem('eng_1709', ['m'])).toThrow(RangeError);
    expect(() => newUnitSystem('si', ['m'])).toThrow(RangeError);
    expect(() => newUnitSystem('', ['m'])).toThrow(RangeError);
    expect(() => Reflect.apply(newUnitSystem, undefined, [123, ['m']])).toThrow(TypeError);
    expect(() => newUnitSystem('bad_base', ['m'], { baseSystem: 'nope' })).toThrow(RangeError);
    expect(() => newUnitSystem('bad_dim', { LENGTH: 'kg' })).toThrow(DimensionMismatchError);
    expect(() => newUnitSystem('bad_compound', ['m/s'])).toThrow(RangeError);
    expect(() => Reflect.apply(newUnitSystem, undefined, ['bad_spec', 99])).toThrow(TypeError);
    expect(() => removeUnitSystem('si')).toThrow(RangeError);
    expect(() => removeUnitSystem('does_not_exist')).toThrow(RangeError);
    expect(() => Reflect.apply(removeUnitSystem, undefined, [99])).toThrow(TypeError);
  });

  it('removes user-defined units via removeUnit while protecting built-ins', () => {
    Unit.createUnitSingle('test_furlong_1709', '201.168 m');
    expect(Object.hasOwn(Unit.UNITS, 'test_furlong_1709')).toBe(true);
    removeUnit('test_furlong_1709');
    expect(Object.hasOwn(Unit.UNITS, 'test_furlong_1709')).toBe(false);

    expect(() => removeUnit('m')).toThrow(RangeError);
    expect(() => removeUnit('not_a_unit_1709')).toThrow(RangeError);
    expect(() => Reflect.apply(removeUnit, undefined, [123])).toThrow(TypeError);
  });

  it('converts units via toSI and toUnitSystem without mutating global system', () => {
    setUnitSystem('auto');
    expect(toSI('5 km').toNumeric('m')).toBe(5000);
    expect(toSI(new Unit(1, 'N')).formatUnits()).toBe('(kg m) / s^2');
    const arrSI = toSI(['1 km', new Unit(2, 'min')]);
    expect(arrSI.map((u) => u.toNumeric())).toEqual([1000, 120]);

    expect(toUnitSystem('5 m', 'cgs').toNumeric('cm')).toBeCloseTo(
      oracle.pintConversions['5_m_to_cm']!,
      12
    );
    expect(toUnitSystem('10 N', 'cgs').toNumeric('dyn')).toBeCloseTo(
      oracle.pintConversions['10_N_to_dyn']!,
      10
    );
    expect(toUnitSystem('10 N', 'uscs').toNumeric('lbf')).toBeCloseTo(
      oracle.pintConversions['10_N_to_lbf']!,
      10
    );
    expect(toUnitSystem('1 J', 'cgs').toNumeric('erg')).toBeCloseTo(
      oracle.pintConversions['1_J_to_erg']!,
      10
    );
    // Compound unit conversion in CGS
    const speedCgs = toUnitSystem('1 m / s', 'cgs');
    expect(speedCgs.toNumeric('cm / s')).toBeCloseTo(100, 10);
    // Dimensionless passthrough
    expect(toUnitSystem(new Unit(5), 'cgs').value).toBe(5);
    expect(getUnitSystem()).toBe('auto');

    expect(() => toUnitSystem('1 m', 'unknown_sys')).toThrow(RangeError);
    expect(() => Reflect.apply(toUnitSystem, undefined, ['1 m', 99])).toThrow(TypeError);
  });
});

describe('findUnits, unitInfo, checkUnits, separateUnits, prepareUnitAxis (#1709)', () => {
  it('finds units by dimension name, unit expression, Unit, Dimensions, SiDimensionVector, and system', () => {
    const all = findUnits();
    expect(all.length).toBeGreaterThan(100);
    expect(findUnits('*')).toEqual(all);

    const massUnits = findUnits('mass');
    expect(massUnits).toContain('g');
    expect(massUnits).toContain('lbm');
    expect(massUnits).toContain('slug');
    expect(massUnits).not.toContain('meter');

    expect(findUnits('FORCE')).toContain('N');
    expect(findUnits('N')).toContain('lbf');
    expect(findUnits(new Unit(1, 'm'))).toContain('ft');
    expect(findUnits(dim({ length: 1 }))).toContain('meter');
    expect(findUnits(toSiDimensionVector(new Unit(1, 'N').dimensions))).toContain('dyn');

    const cgsForce = findUnits('force', { system: 'cgs' });
    expect(cgsForce).toContain('dyn');
    const cgsLen = findUnits('length', { system: 'cgs' });
    expect(cgsLen).toContain('cm');

    expect(() => findUnits('length', { system: 'no_such_sys' })).toThrow(RangeError);
    expect(() => Reflect.apply(findUnits, undefined, [123])).toThrow(TypeError);
  });

  it('returns rich metadata via unitInfo', () => {
    const kmInfo = unitInfo('km');
    expect(kmInfo.canonicalName).toBe('m');
    expect(kmInfo.prefix).toBe('k');
    expect(kmInfo.prefixFactor).toBe(1000);
    expect(kmInfo.scale).toBe(1000);
    expect(kmInfo.baseDimension).toBe('LENGTH');
    expect(kmInfo.dimensions.length).toBe(1);
    expect(kmInfo.isBase).toBe(true);
    expect(kmInfo.isBuiltIn).toBe(true);
    expect(kmInfo.isAffine).toBe(false);
    expect(kmInfo.isLogarithmic).toBe(false);

    const degCInfo = unitInfo('degC');
    expect(degCInfo.isAffine).toBe(true);
    expect(degCInfo.offset).toBe(273.15);

    const dbInfo = unitInfo('dB');
    expect(dbInfo.isLogarithmic).toBe(true);

    const slugInfo = unitInfo('slug');
    expect(slugInfo.canonicalName).toBe('slug');
    expect(slugInfo.aliases).toContain('slugs');
    expect(slugInfo.scale).toBeCloseTo(oracle.pintConversions.slug_to_kg, 12);

    const nInfo = unitInfo('N');
    expect(nInfo.systems).toContain('si');

    expect(() => unitInfo('not_a_unit_xyz')).toThrow(RangeError);
    expect(() => unitInfo('')).toThrow(RangeError);
    expect(() => Reflect.apply(unitInfo, undefined, [42])).toThrow(TypeError);
  });

  it('checks compatibility and equation homogeneity via checkUnits', () => {
    expect(checkUnits('5 m', '200 cm')).toEqual({
      compatible: true,
      canConvert: true,
      isDimensionless: false,
      consistent: true,
    });
    expect(checkUnits('1 Hz', '1 rad/s').compatible).toBe(true);
    const mismatch = checkUnits('5 m', '3 s');
    expect(mismatch.compatible).toBe(false);
    expect(mismatch.canConvert).toBe(false);
    expect(mismatch.consistent).toBe(false);
    expect(mismatch.reason).toBeTruthy();

    expect(checkUnits([new Unit(1, 'm'), new Unit(2, 'ft'), '3 in']).compatible).toBe(true);
    expect(checkUnits([new Unit(1, 'm'), new Unit(2, 'kg')]).compatible).toBe(false);
    expect(checkUnits([]).compatible).toBe(true);
    expect(checkUnits(new Unit(5)).isDimensionless).toBe(true);

    expect(checkUnits('5 m + 200 cm == 7 m').consistent).toBe(true);
    expect(checkUnits('5 m + 3 s == 8 m').consistent).toBe(false);
    expect(checkUnits('F = m * a', { F: 'N', m: 'kg', a: 'm/s^2' }).consistent).toBe(true);
    expect(checkUnits('F = m * v', { F: 'N', m: 'kg', v: 'm/s' }).consistent).toBe(false);
    expect(checkUnits('m * c^2', { m: 'kg', c: 'm/s' }).consistent).toBe(true);
    expect(() => Reflect.apply(checkUnits, undefined, [42])).toThrow(TypeError);
  });

  it('separates magnitude and valueless unit via separateUnits', () => {
    const s1 = separateUnits(new Unit(5, 'km'));
    expect(s1.value).toBe(5);
    expect(s1.unit.value).toBeNull();
    expect(s1.unit.formatUnits()).toBe('km');

    const s2 = separateUnits('12.5 m / s');
    expect(s2.value).toBe(12.5);
    expect(s2.unit.formatUnits()).toBe('m / s');

    const s3 = separateUnits(42);
    expect(s3.value).toBe(42);
    expect(s3.unit.formatUnits()).toBe('');

    const s4 = separateUnits(new Unit(null, 'N'));
    expect(s4.value).toBeNull();
    expect(s4.unit.formatUnits()).toBe('N');
  });

  it('prepares unit-aware plot axes via prepareUnitAxis', () => {
    const axis = prepareUnitAxis([new Unit(1, 'm'), new Unit(50, 'cm'), new Unit(0.002, 'km')]);
    expect(axis.unit).toBe('m');
    expect(axis.values[0]).toBeCloseTo(1, 12);
    expect(axis.values[1]).toBeCloseTo(0.5, 12);
    expect(axis.values[2]).toBeCloseTo(2, 12);
    expect(axis.formatLabel('Distance')).toBe('Distance (m)');
    expect(axis.formatLabel()).toBe('m');

    const inCm = prepareUnitAxis([new Unit(1, 'm'), new Unit(50, 'cm')], 'cm');
    expect(inCm.unit).toBe('cm');
    expect(inCm.values).toEqual([100, 50]);

    const qaAxis = prepareUnitAxis(QuantityArray([1, 2, 3], 'km'), 'm');
    expect(qaAxis.unit).toBe('m');
    expect(qaAxis.values).toEqual([1000, 2000, 3000]);

    const plainAxis = prepareUnitAxis([1, 2, 3]);
    expect(plainAxis.unit).toBeNull();
    expect(plainAxis.formatLabel('Index')).toBe('Index');
    expect(prepareUnitAxis(new Float64Array([1, 2])).values).toEqual([1, 2]);
    expect(prepareUnitAxis([]).values).toEqual([]);

    expect(() => prepareUnitAxis([new Unit(1, 'm'), new Unit(2, 's')])).toThrow(
      DimensionMismatchError
    );
    expect(() => prepareUnitAxis([new Unit(1, 'm'), 5])).toThrow(DimensionMismatchError);
    expect(() => Reflect.apply(prepareUnitAxis, undefined, [123])).toThrow(TypeError);
    expect(() => Reflect.apply(prepareUnitAxis, undefined, [[1], 123])).toThrow(TypeError);
  });
});
