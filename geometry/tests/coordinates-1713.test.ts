/**
 * Direct unit tests for Mathcad coordinate converters in @danielsimonjr/mathts-geometry (#1713).
 *
 * Mathcad conventions (angles in radians):
 * - pol2xy(r, theta)       -> [r * cos(theta), r * sin(theta)]
 * - xy2pol(x, y)           -> [hypot(x, y), atan2(y, x)]
 * - cyl2xyz(r, theta, z)   -> [r * cos(theta), r * sin(theta), z]
 * - xyz2cyl(x, y, z)       -> [hypot(x, y), atan2(y, x), z]
 * - sph2xyz(r, theta, phi) -> [r * sin(phi) * cos(theta), r * sin(phi) * sin(theta), r * cos(phi)]
 * - xyz2sph(x, y, z)       -> [hypot(x, y, z), atan2(y, x), r === 0 ? 0 : acos(clamp(z / r, -1, 1))]
 */
import { describe, it, expect } from 'vitest';
import {
  coordinateTransform,
  cyl2xyz,
  pol2xy,
  sph2xyz,
  xy2pol,
  xyz2cyl,
  xyz2sph,
} from '../src/index.js';

describe('Mathcad coordinate converters in geometry (#1713)', () => {
  it('converts between 2-D polar and Cartesian coordinates', () => {
    const [x, y] = pol2xy(2, Math.PI / 3);
    expect(x).toBeCloseTo(1, 12);
    expect(y).toBeCloseTo(Math.sqrt(3), 12);
    const [r, th] = xy2pol(x, y);
    expect(r).toBeCloseTo(2, 12);
    expect(th).toBeCloseTo(Math.PI / 3, 12);
    expect(pol2xy([3, Math.PI])[0]).toBeCloseTo(-3, 12);
    expect(xy2pol([0, 0])).toEqual([0, 0]);
    expect(pol2xy([])).toEqual([]);
    expect(xy2pol([])).toEqual([]);
  });

  it('converts between 3-D cylindrical and Cartesian coordinates', () => {
    const [x, y, z] = cyl2xyz(5, Math.atan2(4, 3), -2.5);
    expect(x).toBeCloseTo(3, 12);
    expect(y).toBeCloseTo(4, 12);
    expect(z).toBe(-2.5);
    const [r, th, z2] = xyz2cyl(x, y, z);
    expect(r).toBeCloseTo(5, 12);
    expect(th).toBeCloseTo(Math.atan2(4, 3), 12);
    expect(z2).toBe(-2.5);
    expect(cyl2xyz([[1, 0, 2]])).toEqual([[1, 0, 2]]);
    expect(xyz2cyl(new Float64Array([0, 2, 7]))[0]).toBeCloseTo(2, 12);
  });

  it('converts between 3-D spherical and Cartesian coordinates matching coordinateTransform', () => {
    const sph = xyz2sph(1, 1, 1);
    const ref = coordinateTransform([1, 1, 1], 'cartesian', 'spherical');
    expect(sph[0]).toBeCloseTo(ref[0], 12);
    expect(sph[1]).toBeCloseTo(ref[1], 12);
    expect(sph[2]).toBeCloseTo(ref[2], 12);

    const back = sph2xyz(sph);
    expect(back[0]).toBeCloseTo(1, 12);
    expect(back[1]).toBeCloseTo(1, 12);
    expect(back[2]).toBeCloseTo(1, 12);

    expect(xyz2sph(0, 0, 0)).toEqual([0, 0, 0]);
    expect(xyz2sph(0, 0, 4)).toEqual([4, 0, 0]);
    expect(xyz2sph(0, 0, -4)).toEqual([4, 0, Math.PI]);
    expect(sph2xyz(new Float64Array([2, 0, Math.PI / 2]))[0]).toBeCloseTo(2, 12);
  });

  it('propagates NaN and rejects wrong types or lengths', () => {
    expect(pol2xy(NaN, 0).every(Number.isNaN)).toBe(true);
    expect(xy2pol(NaN, Infinity).every(Number.isNaN)).toBe(true);
    expect(xyz2sph(NaN, Infinity, 0).every(Number.isNaN)).toBe(true);

    const call = (fn: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
      Reflect.apply(fn, undefined, args);
    expect(() => call(pol2xy, 'bad', 0)).toThrow(TypeError);
    expect(() => call(pol2xy, [1])).toThrow(RangeError);
    expect(() => call(sph2xyz, 1, 2)).toThrow(TypeError);
    expect(() => call(xyz2sph, [1, 2])).toThrow(RangeError);
  });
});
