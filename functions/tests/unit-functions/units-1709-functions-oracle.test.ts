/**
 * Functions-barrel tests for issue #1709:
 *  - simplify('sin(x)^2 + cos(x)^2') & fullSimplify Pythagorean identities
 *  - rewrite(expr, target) verified differentially against SymPy 1.14 oracle
 *  - USCS slug via functions.unit()
 *  - Re-exported unit systems, SciPy constants, Wolfram quantities, currency,
 *    unitary matrix, and symbolic units on `@danielsimonjr/mathts-functions`
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  simplify,
  fullSimplify,
  rewrite,
  evaluate,
  unit,
  to,
  getUnitDef,
  physical_constants,
  scipyConstants,
  value,
  constantUnit,
  constantPrecision,
  find,
  convert_temperature,
  lambda2nu,
  nu2lambda,
  slug,
  barrel,
  kilo,
  kibi,
  unitSystems,
  getUnitSystem,
  setUnitSystem,
  $UnitSystem,
  newUnitSystem,
  removeUnitSystem,
  toSI,
  toUnitSystem,
  findUnits,
  unitInfo,
  checkUnits,
  separateUnits,
  Quantity,
  QuantityMagnitude,
  QuantityUnit,
  MixedMagnitude,
  QuantityArray,
  QuantityVariable,
  QuantityVariableCanonicalUnit,
  QuantityVariableDimensions,
  QuantityVariableIdentifier,
  QuantityVariablePhysicalQuantity,
  TargetUnits,
  NondimensionalizationTransform,
  Around,
  AroundReplace,
  MeanAround,
  money,
  CurrencyConvert,
  InflationAdjust,
  UnitaryMatrix,
  UnitaryMatrixQ,
  evaluateWithUnits,
  symbolicUnits,
} from '../../src/index.js';

interface SymPyRewriteEntry {
  expr: string;
  target: string;
  xs: number[];
  vals: number[];
}

interface OracleFile {
  sympyRewrite: Record<string, SymPyRewriteEntry>;
  pintConversions: Record<string, number>;
}

const oracle: OracleFile = JSON.parse(
  readFileSync(
    new URL('../../../core/tests/types/unit/units-1709/units-1709-oracle.json', import.meta.url),
    'utf8'
  )
);

afterEach(() => {
  setUnitSystem('auto');
  for (const name of unitSystems()) {
    if (name.startsWith('fn_test_')) removeUnitSystem(name);
  }
});

describe('simplify & fullSimplify Pythagorean identities (#1709 row 5)', () => {
  it('reduces sin(x)^2 + cos(x)^2 and related identities to 1', () => {
    expect(String(simplify('sin(x)^2 + cos(x)^2'))).toBe('1');
    expect(String(simplify('cos(x)^2 + sin(x)^2'))).toBe('1');
    expect(String(simplify('3 * sin(x)^2 + 3 * cos(x)^2'))).toBe('3');
    expect(String(simplify('a + sin(x)^2 + cos(x)^2'))).toBe('a + 1');
    expect(String(simplify('cosh(x)^2 - sinh(x)^2'))).toBe('1');
    expect(String(simplify('sec(x)^2 - tan(x)^2'))).toBe('1');
    expect(String(simplify('csc(x)^2 - cot(x)^2'))).toBe('1');

    expect(fullSimplify('sin(x)^2 + cos(x)^2')).toBe('1');
    expect(fullSimplify('cos(x)^2 + sin(x)^2')).toBe('1');
    expect(fullSimplify('cosh(x)^2 - sinh(x)^2')).toBe('1');
    // Existing non-Pythagorean form remains untouched
    expect(String(simplify('2*sin(x)^2 + 2'))).toBe('2 * (sin(x) ^ 2 + 1)');
    expect(fullSimplify('2*sin(x)^2 + 2')).toBe('2*sin(x)^2 + 2');
  });
});

describe('rewrite(expr, target) differential SymPy 1.14 oracle (#1709 row 16)', () => {
  for (const [label, row] of Object.entries(oracle.sympyRewrite)) {
    it(`rewrites ${label} (${row.expr} -> ${row.target}) matching SymPy numerically`, () => {
      const rewritten = rewrite(row.expr, row.target);
      expect(typeof rewritten).toBe('string');
      expect(rewritten).not.toBe(row.expr);
      for (let i = 0; i < row.xs.length; i++) {
        const val = evaluate(rewritten, { x: row.xs[i]! });
        const num =
          typeof val === 'number'
            ? val
            : typeof val === 'object' && val !== null && 're' in val
              ? (val as { re: number }).re
              : Number(val);
        expect(
          Math.abs(num - row.vals[i]!),
          `${label} at x=${row.xs[i]}: ${rewritten}`
        ).toBeLessThan(1e-11);
      }
    });
  }

  it('supports sin, cos, cot, tanh, sinh, cosh, asin, acos, atan, hypot->sqrt targets and validates errors', () => {
    expect(rewrite('cos(x)', 'sin')).toContain('sin');
    expect(evaluate(rewrite('cos(x)', 'sin'), { x: 0.7 })).toBeCloseTo(Math.cos(0.7), 12);
    expect(evaluate(rewrite('sin(x)', 'cos'), { x: 0.7 })).toBeCloseTo(Math.sin(0.7), 12);
    expect(evaluate(rewrite('tan(x)', 'cot'), { x: 0.7 })).toBeCloseTo(Math.tan(0.7), 12);
    expect(evaluate(rewrite('sinh(x)', 'tanh'), { x: 0.7 })).toBeCloseTo(Math.sinh(0.7), 12);
    expect(evaluate(rewrite('tanh(x)', 'sinh'), { x: 0.7 })).toBeCloseTo(Math.tanh(0.7), 12);
    expect(evaluate(rewrite('sech(x)', 'cosh'), { x: 0.7 })).toBeCloseTo(1 / Math.cosh(0.7), 12);
    expect(evaluate(rewrite('acos(x)', 'asin'), { x: 0.4 })).toBeCloseTo(Math.acos(0.4), 12);
    expect(evaluate(rewrite('asin(x)', 'acos'), { x: 0.4 })).toBeCloseTo(Math.asin(0.4), 12);
    expect(evaluate(rewrite('asin(x)', 'atan'), { x: 0.4 })).toBeCloseTo(Math.asin(0.4), 12);
    expect(evaluate(rewrite('hypot(x, 4)', 'sqrt'), { x: 3 })).toBeCloseTo(5, 12);
    expect(evaluate(rewrite('log10(x)', 'log'), { x: 100 })).toBeCloseTo(2, 12);
    expect(evaluate(rewrite('log2(x)', 'ln'), { x: 8 })).toBeCloseTo(3, 12);

    expect(() => rewrite('sin(x)', 'bogus_target')).toThrow(RangeError);
    expect(() => Reflect.apply(rewrite, undefined, [123, 'exp'])).toThrow(TypeError);
    expect(() => Reflect.apply(rewrite, undefined, ['sin(x)', 123])).toThrow(TypeError);
  });
});

describe('functions barrel re-exports for #1709 units & constants', () => {
  it('keeps unit() as the Unit constructor and supports USCS slug', () => {
    const s = unit('1 slug');
    const converted = to(s, 'kg');
    expect(QuantityMagnitude(converted as ReturnType<typeof Quantity>)).toBeCloseTo(
      oracle.pintConversions.slug_to_kg,
      12
    );
    expect(getUnitDef('slug')?.multiplier).toBeCloseTo(oracle.pintConversions.slug_to_kg, 12);
  });

  it('surfaces SciPy constants, unit systems, Wolfram quantities, currency, unitary, and symbolic units', () => {
    expect(Object.keys(physical_constants).length).toBe(445);
    expect(value('speed of light in vacuum')).toBe(299792458);
    expect(constantUnit('proton mass')).toBe('kg');
    expect(scipyConstants.unit('proton mass')).toBe('kg');
    expect(constantPrecision('speed of light in vacuum')).toBe(0);
    expect(find('boltzmann').length).toBe(5);
    expect(convert_temperature(20, 'C', 'F')).toBeCloseTo(68, 12);
    expect(lambda2nu(500e-9)).toBeCloseTo(299792458 / 500e-9, 4);
    expect(nu2lambda(5e14)).toBeCloseTo(299792458 / 5e14, 15);
    expect(slug).toBeCloseTo(oracle.pintConversions.slug_to_kg, 12);
    expect(barrel).toBeCloseTo(0.158987294928, 12);
    expect(kilo).toBe(1000);
    expect(kibi).toBe(1024);

    expect(unitSystems()).toContain('uscs');
    expect(getUnitSystem()).toBe('auto');
    expect($UnitSystem.value).toBe('auto');
    newUnitSystem('fn_test_sys', ['cm', 'g', 's']);
    expect(toUnitSystem('2 m', 'fn_test_sys').toNumeric('cm')).toBeCloseTo(200, 12);
    expect(toSI('1 km').toNumeric('m')).toBe(1000);
    expect(findUnits('mass')).toContain('slug');
    expect(unitInfo('slug').canonicalName).toBe('slug');
    expect(checkUnits('1 m', '1 ft').compatible).toBe(true);
    expect(separateUnits('5 km').value).toBe(5);

    const q = Quantity(5, 'km');
    expect(QuantityMagnitude(q, 'm')).toBe(5000);
    expect(QuantityUnit(q)).toBe('km');
    expect(Quantity(MixedMagnitude([1, 6]), ['ft', 'in']).toNumeric('in')).toBeCloseTo(18, 12);
    expect(QuantityArray([1, 2], 'km').to('m').magnitudes).toEqual([1000, 2000]);

    const qv = QuantityVariable('v', 'Speed');
    expect(QuantityVariableIdentifier(qv)).toBe('v');
    expect(QuantityVariablePhysicalQuantity(qv)).toBe('Speed');
    expect(QuantityVariableCanonicalUnit(qv)).toBe('m / s');
    expect(QuantityVariableDimensions(qv).length).toBe(2);
    expect(TargetUnits('m', '2 km').toNumeric('m')).toBe(2000);
    expect(
      NondimensionalizationTransform([
        QuantityVariable('L', 'Length'),
        QuantityVariable('g', 'Acceleration'),
        QuantityVariable('T', 'Time'),
      ]).piGroups.length
    ).toBe(1);

    expect(AroundReplace('2*x', { x: Around(5, 0.1) }).uncertainty).toBeCloseTo(0.2, 9);
    expect(MeanAround([2, 4, 6]).value).toBe(4);
    expect(CurrencyConvert(money(100, 'USD'), 'EUR', { rate: 0.9 }).amount).toBeCloseTo(90, 12);
    expect(InflationAdjust(100, 2000, 2010, { rate: 0.02 })).toBeCloseTo(100 * 1.02 ** 10, 12);
    expect(UnitaryMatrixQ(UnitaryMatrix(3, { seed: 9 }))).toBe(true);
    expect(
      (evaluateWithUnits('1 m + 50 cm', undefined, { targetUnit: 'm' }) as typeof q).toNumeric('m')
    ).toBeCloseTo(1.5, 12);
    expect(symbolicUnits('m * c^2', { m: 'kg' }).dimensions.length).toBe(2);
  });
});
