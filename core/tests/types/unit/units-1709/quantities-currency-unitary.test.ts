/**
 * Tests for Wolfram Quantity family, MixedMagnitude, QuantityArray,
 * QuantityVariable*, Independent*, TargetUnits, NondimensionalizationTransform,
 * Around / AroundReplace / MeanAround, money / CurrencyConvert / InflationAdjust,
 * UnitaryMatrix / UnitaryMatrixQ, and symbolic unit evaluation (#1709).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  Complex,
  Unit,
  DimensionMismatchError,
  Quantity,
  QuantityMagnitude,
  QuantityUnit,
  MixedMagnitude,
  isMixedMagnitude,
  QuantityArray,
  isQuantityArray,
  IndependentUnitDimension,
  isIndependentUnitDimension,
  IndependentPhysicalQuantity,
  isIndependentPhysicalQuantity,
  QuantityVariable,
  isQuantityVariable,
  QuantityVariableCanonicalUnit,
  QuantityVariableDimensions,
  QuantityVariableIdentifier,
  QuantityVariablePhysicalQuantity,
  TargetUnits,
  NondimensionalizationTransform,
  Around,
  isAround,
  AroundReplace,
  MeanAround,
  CURRENCY_DIMENSION,
  CURRENCY_META,
  money,
  isCurrencyAmount,
  CurrencyConvert,
  setExchangeRates,
  getExchangeRates,
  resetExchangeRates,
  InflationAdjust,
  UnitaryMatrix,
  UnitaryMatrixQ,
  evaluateWithUnits,
  symbolicUnits,
} from '../../../../src/index.js';

interface OracleData {
  pintConversions: Record<string, number>;
  unitaryOracle: {
    real_input: number[][];
    real_polar_u: number[][];
    complex_input: Array<Array<{ re: number; im: number }>>;
    complex_polar_u: Array<Array<{ re: number; im: number }>>;
  };
  aroundOracle: {
    x2_sin_y: { value: number; uncertainty: number };
    weighted_mean: { value: number; uncertainty: number };
    sample_mean_sem: { data: number[]; value: number; uncertainty: number };
  };
}

const oracle: OracleData = JSON.parse(
  readFileSync(new URL('./units-1709-oracle.json', import.meta.url), 'utf8')
);

afterEach(() => {
  resetExchangeRates();
});

describe('Quantity, QuantityMagnitude, QuantityUnit, MixedMagnitude, QuantityArray (#1709)', () => {
  it('constructs quantities and extracts magnitudes/units', () => {
    const q1 = Quantity(5, 'km');
    expect(QuantityMagnitude(q1)).toBe(5);
    expect(QuantityMagnitude(q1, 'm')).toBe(5000);
    expect(QuantityUnit(q1)).toBe('km');

    const q2 = Quantity('250 cm');
    expect(QuantityMagnitude(q2, 'm')).toBe(2.5);
    expect(QuantityMagnitude([q1, q2], 'm')).toEqual([5000, 2.5]);
    expect(QuantityMagnitude(7)).toBe(7);
    expect(QuantityUnit(7)).toBe('');
    expect(() => QuantityMagnitude(7, 'm')).toThrow(DimensionMismatchError);
    expect(() => Reflect.apply(Quantity, undefined, [5])).toThrow(TypeError);
    expect(() => Reflect.apply(QuantityMagnitude, undefined, [{}])).toThrow(TypeError);
    expect(() => Reflect.apply(QuantityUnit, undefined, [{}])).toThrow(TypeError);
  });

  it('combines MixedMagnitude with units matching Pint oracle', () => {
    const height = MixedMagnitude([5, 11]);
    expect(isMixedMagnitude(height)).toBe(true);
    expect(height.length).toBe(2);
    expect(height.equals(MixedMagnitude([5, 11]))).toBe(true);
    expect(height.equals(MixedMagnitude([5, 10]))).toBe(false);
    expect(height.toString()).toBe('MixedMagnitude([5, 11])');
    expect(QuantityMagnitude(height)).toEqual([5, 11]);

    const heightUnit = Quantity(height, ['ft', 'in']);
    expect(heightUnit.toNumeric('in')).toBeCloseTo(71, 12);
    expect(heightUnit.toNumeric('m')).toBeCloseTo(oracle.pintConversions['5ft_11in_to_m']!, 12);

    const duration = MixedMagnitude([2, 30, 45]).toUnit(['h', 'min', 's']);
    expect(duration.toNumeric('s')).toBeCloseTo(oracle.pintConversions['2h_30min_45s_to_s']!, 12);

    // Interoperates with splitUnit
    const parts = heightUnit.splitUnit(['ft', 'in']);
    expect(parts.length).toBe(2);
    expect(parts[0]!.toNumeric()).toBe(5);
    expect(parts[1]!.toNumeric()).toBeCloseTo(11, 12);

    expect(() => MixedMagnitude([])).toThrow(RangeError);
    expect(() => height.toUnit(['ft'])).toThrow(RangeError);
    expect(() => height.toUnit(['ft', 'kg'])).toThrow(DimensionMismatchError);
  });

  it('operates on vectorized QuantityArray (1D, 2D, affine, logarithmic, arithmetic, reductions)', () => {
    const qa = Quantity([1, 2, 3, 4], 'km');
    expect(isQuantityArray(qa)).toBe(true);
    expect(qa.shape).toEqual([4]);
    expect(qa.length).toBe(4);
    expect(QuantityUnit(qa)).toBe('km');
    expect(QuantityMagnitude(qa, 'm')).toEqual([1000, 2000, 3000, 4000]);

    const inMeters = qa.to('m');
    expect(inMeters.unit).toBe('m');
    expect(inMeters.magnitudes).toEqual([1000, 2000, 3000, 4000]);
    expect(qa.toSI().magnitudes).toEqual([1000, 2000, 3000, 4000]);
    expect(qa.at(1).toNumeric('m')).toBe(2000);
    expect(qa.toUnits().length).toBe(4);
    expect(qa.sum().toNumeric('km')).toBe(10);
    expect(qa.mean().toNumeric('km')).toBe(2.5);
    expect(qa.min().toNumeric('km')).toBe(1);
    expect(qa.max().toNumeric('km')).toBe(4);
    expect(qa.scale(2).magnitudes).toEqual([2, 4, 6, 8]);
    expect(qa.add(new Unit(500, 'm')).magnitudes).toEqual([1.5, 2.5, 3.5, 4.5]);
    expect(qa.subtract(QuantityArray([100, 200, 300, 400], 'm')).magnitudes).toEqual([
      0.9, 1.8, 2.7, 3.6,
    ]);
    expect(qa.toString()).toContain('QuantityArray');

    // Affine temperature conversion in QuantityArray
    const tempsC = QuantityArray([0, 20, 100], 'degC');
    const tempsF = tempsC.to('degF');
    expect(tempsF.magnitudes[0]).toBeCloseTo(32, 11);
    expect(tempsF.magnitudes[1]).toBeCloseTo(68, 11);
    expect(tempsF.magnitudes[2]).toBeCloseTo(212, 11);

    // 2D rectangular and Float64Array
    const qa2d = QuantityArray(
      [
        [1, 2],
        [3, 4],
      ],
      'm'
    );
    expect(qa2d.shape).toEqual([2, 2]);
    expect(QuantityArray(new Float64Array([10, 20]), 's').magnitudes).toEqual([10, 20]);

    // Logarithmic conversion branch
    const dbArr = QuantityArray([0, 30], 'dBm');
    expect(dbArr.to('W').magnitudes[0]).toBeCloseTo(1e-3, 12);
    expect(dbArr.to('W').magnitudes[1]).toBeCloseTo(1, 12);

    // Empty and error checks
    const empty = QuantityArray([], 'm');
    expect(empty.length).toBe(0);
    expect(() => empty.mean()).toThrow(RangeError);
    expect(() => empty.min()).toThrow(RangeError);
    expect(() => empty.max()).toThrow(RangeError);
    expect(() => qa.at(10)).toThrow(RangeError);
    expect(() => qa.add(QuantityArray([1], 'km'))).toThrow(RangeError);
    expect(() => QuantityArray([[1, 2], [3]], 'm')).toThrow(RangeError);
  });
});

describe('QuantityVariable, Independent*, TargetUnits, NondimensionalizationTransform (#1709)', () => {
  it('creates QuantityVariable and queries identifier, physical quantity, canonical unit, and dimensions', () => {
    const v = QuantityVariable('v', 'Speed');
    expect(isQuantityVariable(v)).toBe(true);
    expect(QuantityVariableIdentifier(v)).toBe('v');
    expect(QuantityVariablePhysicalQuantity(v)).toBe('Speed');
    expect(QuantityVariableCanonicalUnit(v)).toBe('m / s');
    expect(QuantityVariableDimensions(v)).toEqual([
      ['LengthUnit', 1],
      ['TimeUnit', -1],
    ]);
    expect(QuantityUnit(v)).toBe('m / s');
    expect(v.toString()).toBe('QuantityVariable("v", "Speed")');

    // Unit string fallback
    const customDimVar = QuantityVariable('k', 'N / m');
    expect(QuantityVariableDimensions(customDimVar)).toEqual([
      ['MassUnit', 1],
      ['TimeUnit', -2],
    ]);

    // IndependentUnitDimension + IndependentPhysicalQuantity
    const wDim = IndependentUnitDimension('WidgetUnit');
    expect(isIndependentUnitDimension(wDim)).toBe(true);
    expect(wDim.dimensions).toEqual([['WidgetUnit', 1]]);

    const wPQ = IndependentPhysicalQuantity('WidgetCount', wDim, 'widgets');
    expect(isIndependentPhysicalQuantity(wPQ)).toBe(true);
    const wVar = QuantityVariable('w', wPQ);
    expect(QuantityVariableCanonicalUnit(wVar)).toBe('widgets');
    expect(QuantityVariableDimensions(wVar)).toEqual([['WidgetUnit', 1]]);
    // Also discoverable by string name once registered
    expect(QuantityVariableDimensions(QuantityVariable('w2', 'WidgetCount'))).toEqual([
      ['WidgetUnit', 1],
    ]);

    expect(() => QuantityVariable('', 'Speed')).toThrow(RangeError);
    expect(() => QuantityVariable('x', 'NotARealQuantityXYZ')).toThrow(RangeError);
    expect(() => IndependentUnitDimension('')).toThrow(RangeError);
    expect(() => IndependentPhysicalQuantity('')).toThrow(RangeError);
  });

  it('converts quantities and QuantityArrays via TargetUnits', () => {
    const toKmH = TargetUnits('km/h');
    expect(toKmH.kind).toBe('unit');
    expect(toKmH.convert('10 m/s').toNumeric('km/h')).toBeCloseTo(36, 12);
    expect(TargetUnits('ft', '1 m').toNumeric('ft')).toBeCloseTo(1 / 0.3048, 12);

    const toCgs = TargetUnits('CGS');
    expect(toCgs.kind).toBe('system');
    expect(toCgs.convert('2 N').toNumeric('dyn')).toBeCloseTo(2e5, 10);
    expect(toCgs.convert(QuantityArray([1, 2], 'm')).magnitudes).toEqual([100, 200]);

    expect(() => TargetUnits('')).toThrow(TypeError);
  });

  it('computes Buckingham pi groups via NondimensionalizationTransform', () => {
    // 1. Pendulum: T (s), L (m), g (m/s^2) => rank 2, 1 pi group (T^2 * g / L or inverse)
    const pendulum = NondimensionalizationTransform(
      [
        QuantityVariable('L', 'Length'),
        QuantityVariable('g', 'Acceleration'),
        QuantityVariable('T', 'Time'),
      ],
      { repeating: ['L', 'g'], equations: ['T = 2 * pi * sqrt(L / g)'] }
    );
    expect(pendulum.rank).toBe(2);
    expect(pendulum.piGroups.length).toBe(1);
    const pi1 = pendulum.piGroups[0]!.exponents;
    // Check exact dimensionlessness: L^a * g^b * T^c -> Length: a + b = 0, Time: -2b + c = 0
    expect((pi1.L ?? 0) + (pi1.g ?? 0)).toBeCloseTo(0, 12);
    expect(-2 * (pi1.g ?? 0) + (pi1.T ?? 0)).toBeCloseTo(0, 12);
    expect(pendulum.transformedEquations.length).toBe(1);

    // 2. Reynolds number: rho, v, L, mu => rank 3, 1 pi group (Re = rho * v * L / mu)
    const reynolds = NondimensionalizationTransform(
      [
        QuantityVariable('rho', 'MassDensity'),
        QuantityVariable('v', 'Speed'),
        QuantityVariable('L', 'Length'),
        QuantityVariable('mu', 'DynamicViscosity'),
      ],
      { repeating: ['rho', 'v', 'L'] }
    );
    expect(reynolds.rank).toBe(3);
    expect(reynolds.piGroups.length).toBe(1);
    const re = reynolds.piGroups[0]!.exponents;
    // Verify exponents satisfy exact proportionality to (rho^-1, v^-1, L^-1, mu^1)
    expect(re.mu).toBe(1);
    expect(re.rho).toBe(-1);
    expect(re.v).toBe(-1);
    expect(re.L).toBe(-1);

    expect(() => NondimensionalizationTransform([])).toThrow(RangeError);
    expect(() =>
      NondimensionalizationTransform([
        { name: 'x', unit: 'm' },
        { name: 'x', unit: 's' },
      ])
    ).toThrow(RangeError);
    expect(() =>
      NondimensionalizationTransform([{ name: 'x', unit: 'm' }], { repeating: ['missing'] })
    ).toThrow(RangeError);
  });
});

describe('Around, AroundReplace, MeanAround (#1709)', () => {
  it('propagates first-order uncertainties matching exact calculus oracle', () => {
    const ax = Around(3.0, 0.1);
    const ay = Around(0.5, 0.02);
    expect(isAround(ax)).toBe(true);
    expect(ax.symmetric).toBe(true);
    expect(ax.valueOf()).toBe(3.0);
    expect(ax.toString()).toContain('±');

    const asym = Around(10, [0.2, 0.5]);
    expect(asym.symmetric).toBe(false);
    expect(asym.lowerUncertainty).toBe(0.2);
    expect(asym.upperUncertainty).toBe(0.5);
    expect(asym.toString()).toContain('+0.5/-0.2');

    // Expression string mode
    const resExpr = AroundReplace('x^2 * sin(y)', { x: ax, y: ay });
    expect(resExpr.value).toBeCloseTo(oracle.aroundOracle.x2_sin_y.value, 12);
    expect(resExpr.uncertainty).toBeCloseTo(oracle.aroundOracle.x2_sin_y.uncertainty, 9);

    // Record callback mode
    const resObj = AroundReplace(({ x, y }) => x * x * Math.sin(y), { x: ax, y: ay });
    expect(resObj.uncertainty).toBeCloseTo(oracle.aroundOracle.x2_sin_y.uncertainty, 9);

    // Positional callback mode
    const resPos = AroundReplace((x, y) => x * x * Math.sin(y), [ax, ay]);
    expect(resPos.uncertainty).toBeCloseTo(oracle.aroundOracle.x2_sin_y.uncertainty, 9);

    expect(() => Around(5, -0.1)).toThrow(RangeError);
    expect(() => Reflect.apply(Around, undefined, [5, new Unit(1, 'm')])).toThrow(
      DimensionMismatchError
    );
  });

  it('computes sample MeanAround and inverse-variance weighted MeanAround matching oracle', () => {
    const sample = MeanAround(oracle.aroundOracle.sample_mean_sem.data);
    expect(sample.value).toBeCloseTo(oracle.aroundOracle.sample_mean_sem.value, 12);
    expect(sample.uncertainty).toBeCloseTo(oracle.aroundOracle.sample_mean_sem.uncertainty, 12);

    const weighted = MeanAround([Around(10, 1), Around(12, 2), Around(11, 0.5)]);
    expect(weighted.value).toBeCloseTo(oracle.aroundOracle.weighted_mean.value, 12);
    expect(weighted.uncertainty).toBeCloseTo(oracle.aroundOracle.weighted_mean.uncertainty, 12);

    // Unit-valued MeanAround
    const uMean = MeanAround([new Unit(1, 'm'), new Unit(200, 'cm'), new Unit(3, 'm')]);
    expect(uMean.unit).toBe('m');
    expect(uMean.valueOf()).toBeCloseTo(2, 12);
    expect(uMean.uncertainty).toBeCloseTo(1 / Math.sqrt(3), 12);

    // Unit-valued Around[] MeanAround
    const uaMean = MeanAround([
      Around(new Unit(10, 'm'), new Unit(100, 'cm')),
      Around(new Unit(1200, 'cm'), new Unit(2, 'm')),
    ]);
    expect(uaMean.unit).toBe('m');
    expect(uaMean.valueOf()).toBeCloseTo(10.4, 12);

    // Exact (zero-uncertainty) fallback branch
    const exactMean = MeanAround([Around(10, 0), Around(14, 0)]);
    expect(exactMean.value).toBe(12);
    expect(exactMean.uncertainty).toBe(0);

    expect(() => MeanAround([])).toThrow(RangeError);
  });
});

describe('money units, CurrencyConvert, InflationAdjust (#1709)', () => {
  it('supports money quantities, CurrencyConvert, and compound currency/unit rates', () => {
    expect(CURRENCY_DIMENSION.name).toBe('MoneyUnit');
    expect(CURRENCY_META.USD?.symbol).toBe('$');

    const m1 = money(100, 'USD');
    expect(isCurrencyAmount(m1)).toBe(true);
    expect(m1.currency).toBe('USD');
    expect(m1.format()).toBe('$100.00');
    expect(m1.toString()).toBe('100 USD');
    expect(m1.valueOf()).toBe(100);

    // Explicit rates conversion
    const eur = CurrencyConvert(100, 'USD', 'EUR', { rates: { USD: 1, EUR: 0.9 } });
    expect(eur.currency).toBe('EUR');
    expect(eur.amount).toBeCloseTo(90, 12);

    // Direct rate conversion
    const gbp = CurrencyConvert(m1, 'GBP', { rate: 0.8 });
    expect(gbp.amount).toBeCloseTo(80, 12);

    // Same currency identity
    expect(CurrencyConvert(50, 'USD', 'USD').amount).toBe(50);

    // Session rates
    setExchangeRates({ USD: 1, EUR: 0.95, JPY: 150 });
    expect(getExchangeRates().EUR).toBe(0.95);
    expect(CurrencyConvert(100, '$', '€').amount).toBeCloseTo(95, 12);

    // Compound money per physical unit: $3.785411784 / gal => $1.00 / L
    const gas = money(3.785411784, 'USD', 'gal');
    const gasEurPerL = gas.to('EUR', { rate: 0.9, targetPerUnit: 'L' });
    expect(gasEurPerL.currency).toBe('EUR');
    expect(gasEurPerL.perUnit).toBe('L');
    expect(gasEurPerL.amount).toBeCloseTo(0.9, 9);

    // Arithmetic on CurrencyAmount
    const sum = money(10, 'USD').add(money(9.5, 'EUR'));
    expect(sum.currency).toBe('USD');
    expect(sum.amount).toBeCloseTo(20, 12);
    expect(money(10, 'USD').subtract(money(4, 'USD')).amount).toBe(6);
    expect(money(10, 'USD').scale(3).amount).toBe(30);

    expect(() => CurrencyConvert(100, 'USD', 'ZZZ')).toThrow(RangeError);
    expect(() => setExchangeRates({ USD: -1 })).toThrow(RangeError);
    expect(() => money(10, 'USD', 'L').to('EUR', { targetPerUnit: 'kg' })).toThrow();
  });

  it('adjusts monetary values via InflationAdjust (BLS CPI-U, custom CPI, constant rate)', () => {
    // Built-in US CPI-U: 1980 (82.4) -> 2020 (258.811)
    const adj = InflationAdjust(100, 1980, 2020);
    expect(adj).toBeCloseTo(100 * (258.811 / 82.4), 9);

    // CurrencyAmount preserves currency
    const adjMoney = InflationAdjust(money(100, 'USD'), 2000, 2020);
    expect(adjMoney.currency).toBe('USD');
    expect(adjMoney.amount).toBeCloseTo(100 * (258.811 / 172.2), 9);

    // Custom CPI table (exact and interpolated)
    expect(InflationAdjust(100, 2000, 2010, { cpi: { 2000: 100, 2010: 125 } })).toBeCloseTo(
      125,
      12
    );
    expect(InflationAdjust(100, 2000, 2005, { cpi: { 2000: 100, 2010: 120 } })).toBeCloseTo(
      110,
      12
    );

    // Constant annual inflation rate
    expect(InflationAdjust(100, 2020, 2025, { rate: 0.03 })).toBeCloseTo(100 * 1.03 ** 5, 12);

    expect(() => InflationAdjust(100, 1800, 2020)).toThrow(RangeError);
    expect(() => InflationAdjust(100, 2020, 2025, { rate: -1 })).toThrow(RangeError);
    expect(() => Reflect.apply(InflationAdjust, undefined, ['100', 2000, 2020])).toThrow(TypeError);
  });
});

describe('UnitaryMatrix and UnitaryMatrixQ (SciPy polar oracle, #1709)', () => {
  it('validates real orthogonal and complex unitary matrices via UnitaryMatrixQ', () => {
    const theta = 0.7;
    const rot = [
      [Math.cos(theta), -Math.sin(theta)],
      [Math.sin(theta), Math.cos(theta)],
    ];
    expect(UnitaryMatrixQ(rot)).toBe(true);

    const s = Math.SQRT1_2;
    const hadamardPhase = [
      [new Complex(s, 0), new Complex(0, s)],
      [new Complex(0, s), new Complex(s, 0)],
    ];
    expect(UnitaryMatrixQ(hadamardPhase)).toBe(true);

    // Non-unitary, non-square, empty, NaN
    expect(
      UnitaryMatrixQ([
        [1, 1],
        [0, 1],
      ])
    ).toBe(false);
    expect(
      UnitaryMatrixQ([
        [1, 0, 0],
        [0, 1, 0],
      ])
    ).toBe(false);
    expect(UnitaryMatrixQ([])).toBe(false);
    expect(
      UnitaryMatrixQ([
        [NaN, 0],
        [0, 1],
      ])
    ).toBe(false);

    // Duck-typed Matrix with toArray()
    expect(UnitaryMatrixQ({ isMatrix: true, toArray: () => rot })).toBe(true);

    expect(() => UnitaryMatrixQ(rot, -1)).toThrow(RangeError);
    expect(() => Reflect.apply(UnitaryMatrixQ, undefined, ['bad'])).toThrow(TypeError);
  });

  it('generates Haar unitary/orthogonal matrices and computes polar unitary factors matching SciPy', () => {
    // Seeded Haar-random complex unitary and real orthogonal
    const u4 = UnitaryMatrix(4, { seed: 42 });
    expect(u4.length).toBe(4);
    expect(UnitaryMatrixQ(u4, 1e-12)).toBe(true);
    // Deterministic for same seed
    const u4Again = UnitaryMatrix(4, { seed: 42 });
    expect(u4[0]![0]!.re).toBe(u4Again[0]![0]!.re);

    const o3 = UnitaryMatrix(3, { seed: 7, real: true });
    expect(UnitaryMatrixQ(o3, 1e-12)).toBe(true);

    // Real polar factor against scipy.linalg.polar
    const uReal = UnitaryMatrix(oracle.unitaryOracle.real_input) as number[][];
    expect(UnitaryMatrixQ(uReal, 1e-12)).toBe(true);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        expect(uReal[i]![j]).toBeCloseTo(oracle.unitaryOracle.real_polar_u[i]![j]!, 11);
      }
    }

    // Complex polar factor against scipy.linalg.polar
    const cInput = oracle.unitaryOracle.complex_input.map((row) =>
      row.map((z) => new Complex(z.re, z.im))
    );
    const uComplex = UnitaryMatrix(cInput) as Complex[][];
    expect(UnitaryMatrixQ(uComplex, 1e-12)).toBe(true);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const expected = oracle.unitaryOracle.complex_polar_u[i]![j]!;
        expect(uComplex[i]![j]!.re).toBeCloseTo(expected.re, 11);
        expect(uComplex[i]![j]!.im).toBeCloseTo(expected.im, 11);
      }
    }

    expect(() => UnitaryMatrix(0)).toThrow(RangeError);
    expect(() => UnitaryMatrix(2.5)).toThrow(RangeError);
    expect(() =>
      UnitaryMatrix([
        [1, 2],
        [2, 4],
      ])
    ).toThrow(RangeError); // singular
  });
});

describe('UnitaryMatrixQ options (#1704)', () => {
  it('normalized: false accepts orthogonal columns of any length', () => {
    // Columns (1, i) and (i, 1): the inner product is conj(1)·i + conj(i)·1 = 0.
    const A = [
      [new Complex(1, 0), new Complex(0, 1)],
      [new Complex(0, 1), new Complex(1, 0)],
    ];
    expect(UnitaryMatrixQ(A)).toBe(false);
    expect(UnitaryMatrixQ(A, { normalized: false })).toBe(true);
    expect(UnitaryMatrixQ([[1.001]], { tolerance: 0.01 })).toBe(true);
    expect(
      UnitaryMatrixQ(
        [
          [1, 1],
          [0, 1],
        ],
        { normalized: false }
      )
    ).toBe(false);
    expect(() => Reflect.apply(UnitaryMatrixQ, undefined, [A, { normalized: 1 }])).toThrow(
      TypeError
    );
    expect(() => UnitaryMatrixQ(A, { tolerance: -1 })).toThrow(RangeError);
  });
});

describe('evaluateWithUnits and symbolicUnits (#1709)', () => {
  it('evaluates expressions with units and built-in CODATA constants', () => {
    const energy = evaluateWithUnits('m * c^2', { m: '1 kg' }, { targetUnit: 'J' });
    expect(typeof energy === 'object' && energy !== null && 'toNumeric' in energy).toBe(true);
    const energyJ = (energy as ReturnType<typeof Unit.parse>).toNumeric('J') as number;
    expect(Math.abs(energyJ / 299792458 ** 2 - 1)).toBeLessThan(1e-12);

    const sum = evaluateWithUnits('5 m + 200 cm', undefined, { targetUnit: 'm' });
    expect((sum as ReturnType<typeof Unit.parse>).toNumeric('m')).toBeCloseTo(7, 12);

    const cgsForce = evaluateWithUnits('m * g_0', { m: new Unit(1, 'kg') }, { system: 'cgs' });
    expect((cgsForce as ReturnType<typeof Unit.parse>).toNumeric('dyn')).toBeCloseTo(980665, 6);

    expect(evaluateWithUnits('sin(90 deg)')).toBeCloseTo(1, 12);
    const len = evaluateWithUnits('sqrt(9 m^2)');
    expect((len as ReturnType<typeof Unit.parse>).toNumeric('m')).toBeCloseTo(3, 12);

    expect(() => evaluateWithUnits('5 m + 2 s')).toThrow(DimensionMismatchError);
    expect(() => evaluateWithUnits('sin(5 m)')).toThrow(DimensionMismatchError);
    expect(() => evaluateWithUnits('exp(2 s)')).toThrow(DimensionMismatchError);
  });

  it('propagates units symbolically with QuantityVariables and CODATA constants', () => {
    const ke = symbolicUnits('0.5 * m * v^2 + m * g_0 * z', {
      m: QuantityVariable('m', 'Mass'),
      v: QuantityVariable('v', 'Speed'),
      z: QuantityVariable('z', 'Length'),
    });
    expect(ke.isDimensionless).toBe(false);
    expect(ke.dimensions).toEqual({
      length: 2,
      mass: 1,
      time: -2,
      current: 0,
      temperature: 0,
      amount: 0,
      luminosity: 0,
    });

    const photon = symbolicUnits('h * f', { f: 'Hz' });
    expect(photon.dimensions.mass).toBe(1);
    expect(photon.dimensions.length).toBe(2);
    expect(photon.dimensions.time).toBe(-2);

    const ratio = symbolicUnits('v * t / L', { v: 'm/s', t: 's', L: 'm' });
    expect(ratio.isDimensionless).toBe(true);
    expect(ratio.unitString).toBe('');

    expect(() => symbolicUnits('m * c^2 + m * v', { m: 'kg', v: 'm/s' })).toThrow(
      DimensionMismatchError
    );
  });
});
