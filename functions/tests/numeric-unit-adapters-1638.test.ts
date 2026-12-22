import { describe, it, expect } from 'vitest';
import { Unit } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import {
  attachDerivativeUnit,
  attachIntegralUnit,
  convertToUnitScale,
  createUnitCallbackAdapter,
  createUnitResidualAdapter,
  createUnitVectorCallbackAdapter,
  derivedUnitScale,
  denseOfSize,
  extractHeterogeneousUnitVector,
  extractNumericOrUnitVector,
  isUnitValue,
  normalizeLimits,
  normalizeScalarUnit,
  normalizeUnitBounds,
  packUnitVectorResult,
  valuelessUnit,
  wrapUnit,
  wrapUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';

describe('numeric-unit-adapters (#1638)', () => {
  const m = valuelessUnit(new Unit(1, 'm'));
  const cm = valuelessUnit(new Unit(1, 'cm'));
  const s = valuelessUnit(new Unit(1, 's'));
  const kg = valuelessUnit(new Unit(1, 'kg'));

  it('attaches derivative and integral units with dimensionless cancellation', () => {
    const vel = attachDerivativeUnit(10, m, s);
    expect(isUnitValue(vel)).toBe(true);
    if (isUnitValue(vel)) expect(vel.toNumeric('m/s')).toBeCloseTo(10, 12);

    const rate = attachDerivativeUnit(2, null, s);
    expect(isUnitValue(rate)).toBe(true);
    if (isUnitValue(rate)) expect(rate.toNumeric('s^-1')).toBeCloseTo(2, 12);

    expect(attachDerivativeUnit(3, m, null)).toBeInstanceOf(Unit);
    expect(attachDerivativeUnit(100, cm, m)).toBeCloseTo(1, 12);
    expect(attachDerivativeUnit(Number.NaN, m, s)).toBeNaN();
    expect(attachIntegralUnit(2, m, s)).toBeInstanceOf(Unit);
  });

  it('computes derivedUnitScale and convertToUnitScale across prefixes and dimensions', () => {
    const diffScale = derivedUnitScale(cm, s, 1, 2);
    expect(convertToUnitScale('test', new Unit(1e-4, 'm^2/s'), diffScale, 'D')).toBeCloseTo(1, 12);

    const ratioScale = derivedUnitScale(cm, m);
    expect(ratioScale).toBeCloseTo(0.01, 12);
    expect(convertToUnitScale('test', 1, ratioScale, 'slope')).toBeCloseTo(100, 12);
    expect(
      convertToUnitScale('test', new Unit(1, 'm').divide(new Unit(1, 'm')), ratioScale, 'slope')
    ).toBeCloseTo(100, 12);

    expect(() => convertToUnitScale('test', 5, diffScale, 'D')).toThrow(TypeError);
    expect(() => convertToUnitScale('test', new Unit(1, 'm/s'), diffScale, 'D')).toThrow(
      DimensionError
    );
    expect(() => convertToUnitScale('test', new Unit(1, 'm'), 1, 'dimless')).toThrow(
      DimensionError
    );
    expect(() => convertToUnitScale('test', 'bad', 1, 'dimless')).toThrow(TypeError);
    expect(() => convertToUnitScale('test', Number.POSITIVE_INFINITY, 1, 'dimless')).toThrow(
      RangeError
    );
  });

  it('normalizes scalar units, limits, vectors, and boxed matrix packing', () => {
    expect(normalizeScalarUnit('fn', new Unit(5, 'm'), 'x').value).toBe(5);
    expect(normalizeScalarUnit('fn', 3, 'x')).toEqual({ value: 3, unit: null });
    expect(() => normalizeScalarUnit('fn', m, 'x')).toThrow(TypeError);
    expect(() => normalizeScalarUnit('fn', 'bad', 'x')).toThrow(TypeError);
    expect(() => normalizeLimits('fn', 'bad', 1)).toThrow(TypeError);

    const vec = extractNumericOrUnitVector('fn', [new Unit(1, 'm'), new Unit(50, 'cm')], 'x');
    expect(vec.values).toEqual([1, 0.5]);

    const het = extractHeterogeneousUnitVector('fn', [new Unit(2, 's'), 5], 'p');
    expect(het.hasUnits).toBe(true);
    expect(het.values).toEqual([2, 5]);
    expect(wrapUnitVector([2, 5], het.units)[1]).toBe(5);

    const mat1d = denseOfSize([new Unit(1, 'm'), new Unit(2, 'm')], [2]);
    expect(packUnitVectorResult(mat1d, [wrapUnit(3, m), wrapUnit(4, m)]).size()).toEqual([2]);
    const matRow = denseOfSize([[new Unit(1, 'm'), new Unit(2, 'm')]], [1, 2]);
    expect(packUnitVectorResult(matRow, [wrapUnit(3, m), wrapUnit(4, m)]).size()).toEqual([1, 2]);
    const matCol = denseOfSize([[new Unit(1, 'm')], [new Unit(2, 'm')]], [2, 1]);
    expect(packUnitVectorResult(matCol, [wrapUnit(3, m), wrapUnit(4, m)]).size()).toEqual([2, 1]);
  });

  it('adapts scalar, vector, residual callbacks and unit box bounds', () => {
    const scalarAd = createUnitCallbackAdapter(
      'fn',
      (x: unknown) => (isUnitValue(x) ? x : 0),
      m,
      'f'
    );
    expect(scalarAd.call(3)).toBe(3);
    expect(scalarAd.getYUnit()?.formatUnits()).toBe('m');

    const vecAd = createUnitVectorCallbackAdapter(
      'fn',
      (v: unknown) => (Array.isArray(v) && isUnitValue(v[0]) ? v[0] : 0),
      [m, null],
      'obj'
    );
    expect(vecAd.call([4, 1])).toBe(4);
    expect(vecAd.getYUnit()?.formatUnits()).toBe('m');

    const resAd = createUnitResidualAdapter(
      'fsolve',
      (v: unknown) => (Array.isArray(v) ? [v[0], v[1]] : []),
      [m, s],
      false,
      2
    );
    expect(resAd.call([2, 3])).toEqual([2, 3]);
    expect(resAd.getResUnits()?.map((u) => u?.formatUnits())).toEqual(['m', 's']);

    const bounds = normalizeUnitBounds(
      'opt',
      [
        [Number.NEGATIVE_INFINITY, new Unit(200, 'cm')],
        [0, 5],
      ],
      [m, null]
    );
    expect(bounds).toEqual([
      [Number.NEGATIVE_INFINITY, 2],
      [0, 5],
    ]);
    expect(() => normalizeUnitBounds('opt', [[new Unit(0, 's'), new Unit(1, 's')]], [m])).toThrow(
      DimensionError
    );
    expect(() => normalizeUnitBounds('opt', [[0, new Unit(1, 'm')]], [m])).toThrow(TypeError);
    expect(() => normalizeUnitBounds('opt', [[new Unit(0, 'm'), 1]], [null])).toThrow(TypeError);
    expect(() => normalizeUnitBounds('opt', [[0, 1, 2]], [null])).toThrow(RangeError);
    expect(() => normalizeUnitBounds('opt', 'bad', [kg])).toThrow(TypeError);
  });
});
