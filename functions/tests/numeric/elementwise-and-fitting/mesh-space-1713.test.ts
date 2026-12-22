/**
 * Direct unit tests for createMesh, createSpace, and Mathcad coordinate converters
 * exported from @danielsimonjr/mathts-functions (#1713).
 */
import { describe, it, expect } from 'vitest';
import { Unit } from '@danielsimonjr/mathts-core';
import {
  createMesh,
  createSpace,
  cyl2xyz,
  pol2xy,
  sph2xyz,
  xy2pol,
  xyz2cyl,
  xyz2sph,
} from '../../../src/index.js';

describe('createMesh & createSpace in @danielsimonjr/mathts-functions (#1713)', () => {
  it('generates explicit and parametric meshes with indexing="ij" (sGrid x tGrid)', () => {
    const m = createMesh((x: number, y: number) => x + 2 * y, 0, 2, 0, 3, 3, 4);
    expect(m.X.length).toBe(3);
    expect(m.X[0].length).toBe(4);
    expect(m.X[2][0]).toBeCloseTo(2, 12);
    expect(m.Y[0][3]).toBeCloseTo(3, 12);
    expect(m.Z[2][3]).toBeCloseTo(8, 12);

    const mapped = createMesh((r: number, th: number): [number, number, number] => [r, th, 1], {
      s0: 1,
      s1: 2,
      t0: 0,
      t1: Math.PI / 2,
      sGrid: 2,
      tGrid: 2,
      map: cyl2xyz,
    });
    expect(mapped.X[1][0]).toBeCloseTo(2, 12);
    expect(mapped.Y[1][1]).toBeCloseTo(2, 12);
    expect(mapped.Z[0][0]).toBe(1);
  });

  it('generates 1-parameter 3-D curves and 2-parameter surfaces via createSpace', () => {
    const curve = createSpace(
      (t: number): [number, number, number] => [Math.cos(t), Math.sin(t), t],
      0,
      Math.PI,
      5
    );
    expect(curve.X.length).toBe(5);
    expect(curve.X[0]).toBeCloseTo(1, 12);
    expect(curve.Y[2]).toBeCloseTo(1, 12);
    expect(curve.Z[4]).toBeCloseTo(Math.PI, 12);

    const surf = createSpace((u: number, v: number): [number, number, number] => [u, v, u * v], {
      s0: 0,
      s1: 1,
      t0: 0,
      t1: 2,
      sGrid: 2,
      tGrid: 3,
    });
    expect(surf.Z[1][2]).toBeCloseTo(2, 12);
  });

  it('supports Unit bounds and Unit callback outputs', () => {
    const m = createMesh(
      (x: number | Unit, y: number | Unit) => {
        const xm = typeof x === 'number' ? x : Number(x.toNumeric('m'));
        const ym = typeof y === 'number' ? y : Number(y.toNumeric('m'));
        return new Unit(xm + ym, 'm');
      },
      new Unit(0, 'm'),
      new Unit(100, 'cm'),
      new Unit(0, 'm'),
      new Unit(2, 'm'),
      2,
      2
    );
    expect(m.X[1][0]).toBeCloseTo(1, 12);
    expect(m.Z[1][1]).toBeCloseTo(3, 12);
    expect(m.zUnit).toBe('m');
  });

  it('exports all 6 Mathcad coordinate converters on @danielsimonjr/mathts-functions', () => {
    expect(pol2xy(1, 0)).toEqual([1, 0]);
    expect(xy2pol(0, 2)[0]).toBeCloseTo(2, 12);
    expect(cyl2xyz(1, Math.PI / 2, 3)[1]).toBeCloseTo(1, 12);
    expect(xyz2cyl(3, 4, -1)[0]).toBeCloseTo(5, 12);
    expect(sph2xyz(2, 0, Math.PI / 2)[0]).toBeCloseTo(2, 12);
    expect(xyz2sph(0, 0, -3)[2]).toBeCloseTo(Math.PI, 12);
  });
});
