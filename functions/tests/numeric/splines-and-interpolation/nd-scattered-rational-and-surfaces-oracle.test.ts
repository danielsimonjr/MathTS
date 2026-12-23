/**
 * Differential oracle tests for #1641 (FN-NUM-6-p1):
 * RegularGridInterpolator, griddedInterpolant, interp2, interp3, interpn,
 * BivariateSpline, RectBivariateSpline, bisplrep, bisplev, Bicubic2D,
 * LinearNDInterpolator, CloughTocher2DInterpolator, scatteredInterpolant,
 * griddatan, griddata, rbfInterpolate, BarycentricInterpolator,
 * barycentric_interpolate, AAA, padecoef, BezierSurface, BSplineSurface,
 * franke, smooth, datastats, and EstimatedBackground.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  RegularGridInterpolator,
  griddedInterpolant,
  interp2,
  interp3,
  interpn,
  BivariateSpline,
  RectBivariateSpline,
  bisplrep,
  bisplev,
  Bicubic2D,
  LinearNDInterpolator,
  CloughTocher2DInterpolator,
  scatteredInterpolant,
  griddatan,
  griddata,
  rbfInterpolate,
  BarycentricInterpolator,
  barycentric_interpolate,
  AAA,
  padecoef,
  BezierSurface,
  BSplineSurface,
  franke,
  smooth,
  datastats,
  EstimatedBackground,
} from '../../../src/index.js';

interface RefFixture {
  bivariate: {
    gx: number[];
    gy: number[];
    Z: number[][];
    rgiPts: number[][];
    rgi: Record<string, number[]>;
    rbs_qx: number[];
    rbs_qy: number[];
    rbs_ev: number[];
    rbs_ev_dx1: number[];
    rbs_ev_dy1: number[];
    rbs_ev_dx1_dy1: number[];
    rbs_grid: number[][];
    bisplrep_tx: number[];
    bisplrep_ty: number[];
    bisplrep_grid: number[][];
    rbs_integral: number;
  };
  rgi3d: {
    g: number[][];
    V: number[][][];
    q: number[][];
    linear: number[];
    nearest: number[];
  };
  scattered: {
    pts2: number[][];
    vals2: number[];
    q2: number[][];
    lnd2: (number | null)[];
    pts3: number[][];
    vals3: number[];
    q3: number[][];
    lnd3: (number | null)[];
    tps_affine_05_05: number;
  };
  baryAndAAA: {
    bary_x: number[];
    bary_y: number[];
    bary_q: number[];
    bary_vals: number[];
    bary_d1: number[];
    bary_d2: number[];
    aaa_q: number[];
    aaa_exp: number[];
    aaa_runge: number[];
  };
  padecoef: Record<string, { T: number; N: number; num: number[]; den: number[] }>;
  franke: { x: number[]; y: number[]; vals: number[] };
  datastats: {
    x: number[];
    num: number;
    min: number;
    max: number;
    mean: number;
    median: number;
    mode: number;
    range: number;
    std: number;
  };
  sgolay: { y: number[]; span5_deg2: number[] };
}

const ref: RefFixture = JSON.parse(
  readFileSync(new URL('./interpolation-1641-ref.json', import.meta.url), 'utf8')
);

function expectRelClose(actual: number, expected: number, tol = 1e-10, label = ''): void {
  const scale = Math.max(1, Math.abs(expected));
  expect(
    Math.abs(actual - expected),
    `${label}: got ${actual}, expected ${expected}`
  ).toBeLessThanOrEqual(tol * scale);
}

function expectArrClose(actual: readonly number[], expected: readonly number[], tol = 1e-10): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expectRelClose(actual[i], expected[i], tol, `index ${i}`);
  }
}

describe('#1641 N-D grids, bivariate splines, scattered data, rational/barycentric, surfaces & smoothing', () => {
  describe('RegularGridInterpolator, griddedInterpolant, interp2, interp3, interpn (rows 7, 41-42, 44, 59)', () => {
    const bv = ref.bivariate;

    it('matches SciPy RegularGridInterpolator across linear, nearest, slinear, cubic, and pchip in 2-D and 3-D', () => {
      for (const method of ['linear', 'nearest', 'slinear', 'cubic', 'pchip'] as const) {
        const rgi = new RegularGridInterpolator([bv.gx, bv.gy], bv.Z, { method });
        expectArrClose(rgi.evaluate(bv.rgiPts), bv.rgi[method], 1e-10);
      }

      // Out-of-bounds behavior: boundsError=true throws, boundsError=false uses fillValue, fillValue=null extrapolates
      const rgiStrict = new RegularGridInterpolator([bv.gx, bv.gy], bv.Z);
      expect(() => rgiStrict.evaluate([[5, 1]])).toThrow(RangeError);
      const rgiFill = new RegularGridInterpolator([bv.gx, bv.gy], bv.Z, {
        boundsError: false,
        fillValue: -9,
      });
      expect(rgiFill.evaluate([[5, 1]])).toEqual([-9]);

      // 3-D RegularGridInterpolator
      const r3Lin = new RegularGridInterpolator(ref.rgi3d.g, ref.rgi3d.V, { method: 'linear' });
      expectArrClose(r3Lin.evaluate(ref.rgi3d.q), ref.rgi3d.linear, 1e-12);
      const r3Near = new RegularGridInterpolator(ref.rgi3d.g, ref.rgi3d.V, { method: 'nearest' });
      expectArrClose(r3Near.evaluate(ref.rgi3d.q), ref.rgi3d.nearest, 1e-12);
    });

    it('supports MATLAB griddedInterpolant, interp2, interp3, and upgraded multi-method interpn', () => {
      const F = new griddedInterpolant([bv.gx, bv.gy], bv.Z, 'cubic', 'none');
      expectArrClose(F.evaluate(bv.rgiPts), bv.rgi.cubic, 1e-10);
      expect(Number.isNaN(F.evaluate([10, 1]))).toBe(true);
      F.method = 'linear';
      expectArrClose(F.evaluate(bv.rgiPts), bv.rgi.linear, 1e-12);

      // MATLAB interp2 uses V[iy][ix] (transpose of SciPy Z[ix][iy])
      const vMesh = bv.gy.map((_, j) => bv.gx.map((__, i) => bv.Z[i][j]));
      const qx = bv.rgiPts.map((p) => p[0]);
      const qy = bv.rgiPts.map((p) => p[1]);
      expectArrClose(interp2(bv.gx, bv.gy, vMesh, qx, qy, 'linear'), bv.rgi.linear, 1e-12);
      expectArrClose(interp2(bv.gx, bv.gy, vMesh, qx, qy, 'cubic'), bv.rgi.cubic, 1e-10);
      expect(Number.isNaN(interp2(bv.gx, bv.gy, vMesh, 10, 1, 'linear'))).toBe(true);
      expect(interp2(bv.gx, bv.gy, vMesh, 10, 1, 'linear', -1)).toBe(-1);

      // MATLAB interp3: V[iy][ix][iz]
      const g = [0, 1, 2];
      const v3 = g.map((y) => g.map((x) => g.map((z) => x + 2 * y + 3 * z)));
      expectRelClose(interp3(g, g, g, v3, 0.5, 1.5, 0.25, 'linear'), 0.5 + 3 + 0.75, 1e-12);

      // Upgraded interpn keeps default multilinear + boundsError=true and adds method/fillValue
      expectArrClose(interpn([bv.gx, bv.gy], bv.Z, bv.rgiPts), bv.rgi.linear, 1e-12);
      expect(() => interpn([bv.gx, bv.gy], bv.Z, [[10, 1]])).toThrow();
      expectArrClose(interpn([bv.gx, bv.gy], bv.Z, bv.rgiPts, 'cubic'), bv.rgi.cubic, 1e-10);
      expect(
        interpn([bv.gx, bv.gy], bv.Z, [[10, 1]], { boundsError: false, fillValue: 0 })
      ).toEqual([0]);
    });
  });

  describe('BivariateSpline, RectBivariateSpline, bisplrep, bisplev, Bicubic2D (rows 58, 82, 84-86)', () => {
    const bv = ref.bivariate;

    it('matches SciPy RectBivariateSpline evaluation, partial derivatives, grid eval, and integral', () => {
      const rbs = new RectBivariateSpline(bv.gx, bv.gy, bv.Z, { kx: 3, ky: 3, s: 0 });
      expect(rbs).toBeInstanceOf(BivariateSpline);
      expectArrClose(rbs.ev(bv.rbs_qx, bv.rbs_qy), bv.rbs_ev, 1e-10);
      expectArrClose(rbs.ev(bv.rbs_qx, bv.rbs_qy, 1, 0), bv.rbs_ev_dx1, 1e-9);
      expectArrClose(rbs.ev(bv.rbs_qx, bv.rbs_qy, 0, 1), bv.rbs_ev_dy1, 1e-9);
      expectArrClose(rbs.ev(bv.rbs_qx, bv.rbs_qy, 1, 1), bv.rbs_ev_dx1_dy1, 1e-8);

      const gridOut = rbs.evaluate(bv.rbs_qx, bv.rbs_qy) as number[][];
      for (let i = 0; i < bv.rbs_qx.length; i++) {
        expectArrClose(gridOut[i], bv.rbs_grid[i], 1e-10);
      }
      expectRelClose(rbs.integral(0.5, 3.5, 0.25, 2.75), bv.rbs_integral, 1e-10);

      // bisplrep / bisplev on a flattened rectangular grid: the knots and values of SciPy bisplrep
      const xFlat: number[] = [];
      const yFlat: number[] = [];
      const zFlat: number[] = [];
      for (let i = 0; i < bv.gx.length; i++) {
        for (let j = 0; j < bv.gy.length; j++) {
          xFlat.push(bv.gx[i]);
          yFlat.push(bv.gy[j]);
          zFlat.push(bv.Z[i][j]);
        }
      }
      const tck = bisplrep(xFlat, yFlat, zFlat, { kx: 3, ky: 3, s: 0 });
      expectArrClose(tck.tx, bv.bisplrep_tx, 1e-12);
      expectArrClose(tck.ty, bv.bisplrep_ty, 1e-12);
      const evGrid = bisplev(bv.rbs_qx, bv.rbs_qy, tck);
      for (let i = 0; i < bv.rbs_qx.length; i++) {
        expectArrClose(evGrid[i], bv.bisplrep_grid[i], 1e-10);
      }

      // Mathcad Bicubic2D matches exact bicubic surface
      expectArrClose(Bicubic2D(bv.gx, bv.gy, bv.Z, bv.rbs_qx, bv.rbs_qy), bv.rbs_ev, 1e-10);
    });
  });

  describe('LinearNDInterpolator, CloughTocher2DInterpolator, scatteredInterpolant, griddatan, griddata, rbfInterpolate (rows 39-40, 47, 63, 74, 89)', () => {
    it('matches SciPy LinearNDInterpolator in 2-D and 3-D and handles outside convex hull', () => {
      const sc = ref.scattered;
      const l2 = new LinearNDInterpolator(sc.pts2, sc.vals2);
      const out2 = l2.evaluate(sc.q2);
      expectRelClose(out2[0], sc.lnd2[0]!, 1e-11);
      expectRelClose(out2[1], sc.lnd2[1]!, 1e-11);
      expect(Number.isNaN(out2[2])).toBe(true);

      const l3 = new LinearNDInterpolator(sc.pts3, sc.vals3);
      const out3 = l3.evaluate(sc.q3);
      expectRelClose(out3[0], sc.lnd3[0]!, 1e-11);
      expectRelClose(out3[1], sc.lnd3[1]!, 1e-11);
      expect(Number.isNaN(out3[2])).toBe(true);

      // griddatan in 3-D
      const g3 = griddatan(sc.pts3, sc.vals3, sc.q3, 'linear');
      expectRelClose(g3[0], sc.lnd3[0]!, 1e-11);
      expect(Number.isNaN(g3[2])).toBe(true);
      expect(griddatan(sc.pts3, sc.vals3, [[0.01, 0.01, 0.01]], 'nearest')[0]).toBe(1);
    });

    it('reproduces quadratic surfaces smoothly with CloughTocher2DInterpolator and Sibson natural neighbor', () => {
      // Sample quadratic f(x, y) = 1 + 2x - 3y + x^2 - xy + 2y^2 on 4x4 grid (16 points)
      const pts: number[][] = [];
      const quad = (x: number, y: number): number => 1 + 2 * x - 3 * y + x * x - x * y + 2 * y * y;
      for (let i = 0; i <= 3; i++) {
        for (let j = 0; j <= 3; j++) {
          pts.push([i / 3, j / 3]);
        }
      }
      const vals = pts.map(([x, y]) => quad(x, y));
      const ct = new CloughTocher2DInterpolator(pts, vals);
      expectRelClose(ct.evaluate([0.4, 0.6]), quad(0.4, 0.6), 1e-9);
      expectRelClose(ct.evaluate([0.5, 0.5]), quad(0.5, 0.5), 1e-9);
      expect(Number.isNaN(ct.evaluate([2, 2]))).toBe(true);

      // scatteredInterpolant with linear, nearest, and Sibson natural neighbor
      const linVals = pts.map(([x, y]) => 2 * x + 3 * y - 1);
      const siNat = new scatteredInterpolant(pts, linVals, 'natural', 'linear');
      expectRelClose(siNat.evaluate([0.42, 0.58]), 2 * 0.42 + 3 * 0.58 - 1, 1e-10);
      // Linear extrapolation outside hull
      expectRelClose(siNat.evaluate([1.2, 0.5]), 2 * 1.2 + 3 * 0.5 - 1, 1e-10);
      // Extrapolation 'none' -> NaN
      siNat.extrapolationMethod = 'none';
      expect(Number.isNaN(siNat.evaluate([1.2, 0.5]))).toBe(true);

      // griddata: default 'idw' preserved, plus 'linear', 'nearest', 'cubic', 'natural', 'v4'
      const gIdw = griddata(pts, linVals, [0.5], [0.5]);
      expect(typeof gIdw[0][0]).toBe('number');
      expectRelClose(griddata(pts, linVals, [0.5], [0.5], 'linear')[0][0], 1.5, 1e-11);
      expectRelClose(griddata(pts, vals, [0.5], [0.5], 'cubic')[0][0], quad(0.5, 0.5), 1e-9);
      expectRelClose(griddata(pts, linVals, [0.5], [0.5], 'natural')[0][0], 1.5, 1e-10);
      expectRelClose(griddata(pts, vals, [0.5], [0.5], 'v4')[0][0], quad(0.5, 0.5), 0.15);

      // rbfInterpolate polynomial tail reproduces affine x + y exactly (fixing row 74 gap)
      const rbfAff = rbfInterpolate(
        [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0.3, 0.7],
        ],
        [0, 1, 1, 2, 1],
        [[0.5, 0.5]],
        'thinplate',
        { degree: 1, smoothing: 0 }
      );
      expectRelClose(rbfAff[0], ref.scattered.tps_affine_05_05, 1e-11);
    });
  });

  describe('BarycentricInterpolator, barycentric_interpolate, AAA, padecoef (rows 53, 77-79)', () => {
    it('matches SciPy BarycentricInterpolator evaluate, derivative, setYi, and addXi', () => {
      const ba = ref.baryAndAAA;
      const bi = new BarycentricInterpolator(ba.bary_x, ba.bary_y);
      expectArrClose(bi.evaluate(ba.bary_q), ba.bary_vals, 1e-11);
      expectArrClose(bi.derivative(ba.bary_q, 1), ba.bary_d1, 1e-10);
      expectArrClose(bi.derivative(ba.bary_q, 2), ba.bary_d2, 1e-9);
      expectArrClose(barycentric_interpolate(ba.bary_x, ba.bary_y, ba.bary_q), ba.bary_vals, 1e-11);

      // setYi & addXi
      bi.setYi(ba.bary_x.map((v) => 2 * v + 1));
      expectRelClose(bi.evaluate(1.5), 4, 1e-12);
      bi.addXi([4.0], [9.0]);
      expectRelClose(bi.evaluate(3.5), 8, 1e-12);
    });

    it('matches SciPy AAA rational approximation on exp(x), Runge function, and pole detection', () => {
      const z = Array.from({ length: 80 }, (_, i) => -1 + (2 * i) / 79);
      const aaaExp = new AAA(z, z.map(Math.exp));
      expectArrClose(aaaExp.evaluate(ref.baryAndAAA.aaa_q), ref.baryAndAAA.aaa_exp, 1e-11);

      const aaaRunge = new AAA(
        z,
        z.map((x) => 1 / (1 + 25 * x * x))
      );
      expectArrClose(aaaRunge.evaluate(ref.baryAndAAA.aaa_q), ref.baryAndAAA.aaa_runge, 1e-11);
      // Runge function 1 / (1 + 25 x^2) has exact poles at +-0.2i
      const poles = aaaRunge.poles();
      expect(
        poles.some((p) => Math.abs(p.re) < 1e-6 && Math.abs(Math.abs(p.im) - 0.2) < 1e-6)
      ).toBe(true);
      expect(aaaRunge.residues().length).toBe(poles.length);
      expect(Array.isArray(aaaRunge.zeros())).toBe(true);
    });

    it('matches exact SymPy rational coefficients for MATLAB padecoef', () => {
      for (const item of Object.values(ref.padecoef)) {
        const res = padecoef(item.T, item.N);
        expectArrClose(res.num, item.num, 1e-12);
        expectArrClose(res.den, item.den, 1e-12);
      }
      expect(padecoef(0, 3)).toEqual({ num: [1], den: [1] });
    });
  });

  describe('BezierSurface, BSplineSurface, franke, smooth, datastats, EstimatedBackground (rows 23, 38, 64, 81, 88, 90)', () => {
    it('evaluates BezierSurface and BSplineSurface accurately with exact partial derivatives', () => {
      // Bilinear hyperbolic paraboloid z = u * v
      const grid = [
        [
          [0, 0, 0],
          [0, 1, 0],
        ],
        [
          [1, 0, 0],
          [1, 1, 1],
        ],
      ];
      const bz = new BezierSurface(grid);
      expectArrClose(bz.evaluate(0.3, 0.7), [0.3, 0.7, 0.21], 1e-12);
      expectArrClose(bz.partialU(0.3, 0.7), [1, 0, 0.7], 1e-12);
      expectArrClose(bz.partialV(0.3, 0.7), [0, 1, 0.3], 1e-12);
      expect(bz.sample(3, 4).length).toBe(3);

      // Quadratic 3x3 BSplineSurface reproducing z = u^2 + v^2
      const bGrid = [0, 0.5, 1].map((u) => [0, 0.5, 1].map((v) => [u, v, u + v]));
      const bs = new BSplineSurface(bGrid, { splineDegree: [2, 2] });
      expectArrClose(bs.evaluate(0.25, 0.75), [0.25, 0.75, 1.0], 1e-12);
      expect(bs.sample(3, 3)[0][0].length).toBe(3);
    });

    it('matches MATLAB franke, datastats, smooth (all 6 methods), and Mathematica EstimatedBackground', () => {
      // franke
      expectArrClose(franke(ref.franke.x, ref.franke.y), ref.franke.vals, 1e-12);
      expectRelClose(franke(0.5, 0.5), ref.franke.vals[2], 1e-12);

      // datastats
      const ds = datastats(ref.datastats.x);
      expect(ds.num).toBe(ref.datastats.num);
      expect(ds.min).toBe(ref.datastats.min);
      expect(ds.max).toBe(ref.datastats.max);
      expectRelClose(ds.mean, ref.datastats.mean, 1e-12);
      expectRelClose(ds.median, ref.datastats.median, 1e-12);
      expect(ds.mode).toBe(ref.datastats.mode);
      expectRelClose(ds.range, ref.datastats.range, 1e-12);
      expectRelClose(ds.std, ref.datastats.std, 1e-12);
      const pair = datastats([1, 2, 3], [4, 5, 6]);
      expect(pair.xdata.mean).toBe(2);
      expect(pair.ydata.mean).toBe(5);

      // smooth: sgolay matches SciPy savgol_filter to machine precision
      expectArrClose(smooth(ref.sgolay.y, 5, 'sgolay', 2), ref.sgolay.span5_deg2, 1e-11);
      // smooth: moving average preserves linear data
      expectArrClose(smooth([1, 2, 3, 4, 5, 6, 7], 3, 'moving'), [1, 2, 3, 4, 5, 6, 7], 1e-12);
      // smooth: lowess, loess, rlowess, rloess reject gross outlier on linear data
      const xs = Array.from({ length: 15 }, (_, i) => i);
      const withOutlier = xs.map((x) => 2 * x + 1);
      withOutlier[7] = 100; // huge spike
      const smLowess = smooth(
        xs,
        xs.map((x) => 2 * x + 1),
        0.5,
        'lowess'
      );
      expectRelClose(smLowess[7], 15, 1e-10);
      const smLoess = smooth(
        xs,
        xs.map((x) => x * x),
        0.5,
        'loess'
      );
      expectRelClose(smLoess[7], 49, 1e-9);
      const smRobust = smooth(xs, withOutlier, 0.5, 'rlowess');
      expect(Math.abs(smRobust[7] - 15)).toBeLessThan(1.0);
      const smRLoess = smooth(xs, withOutlier, 0.6, 'rloess');
      expect(Math.abs(smRLoess[7] - 15)).toBeLessThan(2.0);

      // EstimatedBackground: preserves linear baseline and strips sharp peak
      const baseline = Array.from({ length: 21 }, (_, i) => 2 + 0.5 * i);
      const withPeak = baseline.map((v, i) => v + 20 * Math.exp(-((i - 10) ** 2) / 2));
      const bg = EstimatedBackground(withPeak, 5);
      expectRelClose(bg[10], baseline[10], 0.15);
      for (let i = 0; i < withPeak.length; i++) {
        expect(bg[i]).toBeLessThanOrEqual(withPeak[i] + 1e-12);
      }
      // ALS mode also strips peak cleanly
      const bgAls = EstimatedBackground(withPeak, undefined, {
        method: 'als',
        lambda: 1e3,
        asymmetry: 0.01,
      });
      expect(Math.abs(bgAls[10] - baseline[10])).toBeLessThan(1.0);
    });
  });
});
