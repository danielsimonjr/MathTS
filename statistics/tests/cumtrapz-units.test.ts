import { describe, it, expect } from 'vitest';
import { Unit } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { denseOfSize, isUnitValue } from '@danielsimonjr/mathts-matrix/internal';
import { cumtrapz } from '../src/index.js';

describe('cumtrapz with Units (#1638)', () => {
  it('integrates Unit y over Unit x, scalar Unit dx, and dimensionless cancellation', () => {
    const res = cumtrapz(
      [new Unit(1, 'N'), new Unit(2000, 'mN'), new Unit(4, 'N')],
      [new Unit(0, 'm'), new Unit(100, 'cm'), new Unit(3, 'm')]
    );
    expect(res).toHaveLength(3);
    expect(isUnitValue(res[0])).toBe(true);
    if (isUnitValue(res[1]) && isUnitValue(res[2])) {
      expect(res[1].toNumeric('J')).toBeCloseTo(1.5, 12);
      expect(res[2].toNumeric('J')).toBeCloseTo(7.5, 12);
    }

    const dxRes = cumtrapz([new Unit(2, 'm/s'), new Unit(4, 'm/s')], new Unit(500, 'ms'));
    expect(isUnitValue(dxRes[1])).toBe(true);
    if (isUnitValue(dxRes[1])) expect(dxRes[1].toNumeric('m')).toBeCloseTo(1.5, 12);

    const uniform = cumtrapz([new Unit(1, 'm'), new Unit(3, 'm')]);
    if (isUnitValue(uniform[1])) expect(uniform[1].toNumeric('m')).toBeCloseTo(2, 12);

    const numSpacing = cumtrapz([new Unit(1, 'm'), new Unit(3, 'm')], 2);
    if (isUnitValue(numSpacing[1])) expect(numSpacing[1].toNumeric('m')).toBeCloseTo(4, 12);

    const dimless = cumtrapz(
      [new Unit(1, 's^-1'), new Unit(3, 's^-1')],
      [new Unit(0, 's'), new Unit(2, 's')]
    );
    expect(dimless).toEqual([0, 4]);

    const matIn = denseOfSize([new Unit(1, 'N'), new Unit(2, 'N')], [2]);
    const matOut = cumtrapz(matIn, [new Unit(0, 'm'), new Unit(1, 'm')]);
    const entries = matOut.toArray();
    expect(Array.isArray(entries)).toBe(true);
    if (Array.isArray(entries)) {
      expect(entries).toHaveLength(2);
      if (isUnitValue(entries[1])) expect(entries[1].toNumeric('J')).toBeCloseTo(1.5, 12);
    }
  });

  it('rejects incompatible dimensions and valueless/non-finite Unit inputs', () => {
    expect(() =>
      cumtrapz([new Unit(1, 'N'), new Unit(2, 'm')], [new Unit(0, 'm'), new Unit(1, 'm')])
    ).toThrow(DimensionError);
    const badDx = new Unit(1, 'm');
    badDx.value = Number.NaN;
    expect(() => cumtrapz([new Unit(1, 'N'), new Unit(2, 'N')], badDx)).toThrow(RangeError);
  });
});
