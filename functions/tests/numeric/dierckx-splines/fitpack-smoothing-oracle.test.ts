/**
 * Differential oracle tests for smoothing with FITPACK: splrep, UnivariateSpline,
 * bisplrep, RectBivariateSpline, and for the MATLAB functions spaps and spap2.
 *
 * Expected values are pinned from SciPy 1.18.1 by ./fitpack-smoothing-ref.py and, for
 * RectBivariateSpline, from SciPy 1.14.1 by ./rect-grid-ref.py (the reason is given there).
 * MATLAB is not available: the generator computes spaps from its definition in 40-digit
 * arithmetic, and spap2 with numpy.linalg.lstsq.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BSpline,
  RectBivariateSpline,
  UnivariateSpline,
  bisplrep,
  spap2,
  spaps,
  splrep,
  type BisplrepOptions,
  type RectBivariateSplineOptions,
  type SplrepOptions,
} from '../../../src/numeric/splines-and-interpolation/index.js';

interface CurveCase {
  x: number[];
  y: number[];
  o: SplrepOptions;
  t: number[];
  c: number[];
  fp: number | null;
  ier: number;
}
interface SurfaceCase<O> {
  x: number[];
  y: number[];
  z: O;
  tx: number[];
  ty: number[];
  c: number[];
  fp: number;
}
interface Ref {
  splrep: CurveCase[];
  univariate: {
    x: number[];
    y: number[];
    w: number[];
    k: number;
    fits: { s: number | null; knots: number[]; c: number[]; fp: number; ier: number }[];
  }[];
  scattered: (SurfaceCase<number[]> & { o: BisplrepOptions })[];
  gridAsPoints: SurfaceCase<number[]>;
  spaps: {
    x: number[];
    y: number[];
    w: number[] | null;
    m: 1 | 2 | 3;
    rho: number;
    tol: number;
    values: number[];
    knots: number[];
    c: number[];
  }[];
  spap2: { x: number[]; y: number[]; w: number[]; order: number; t: number[]; c: number[] }[];
}

const load = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const ref = load('./fitpack-smoothing-ref.json') as Ref;
const grids = load('./rect-grid-ref.json') as (SurfaceCase<number[][]> & {
  o: RectBivariateSplineOptions;
})[];

/** Largest difference relative to the largest expected entry; the lengths must agree. */
function expectNear(
  actual: ArrayLike<number>,
  expected: readonly number[],
  tol: number,
  label: string
): void {
  expect(actual.length, `${label}: length`).toBe(expected.length);
  let error = 0;
  let size = 1;
  expected.forEach((v, i) => {
    error = Math.max(error, Math.abs(v - actual[i]));
    size = Math.max(size, Math.abs(v));
  });
  expect(error / size, label).toBeLessThanOrEqual(tol);
}

const label = (o: object): string =>
  JSON.stringify(o, (key, v: unknown) => (key === 'w' ? '[w]' : v));

describe('one-dimensional smoothing', () => {
  it('splrep has the knots and coefficients of SciPy', () => {
    for (const r of ref.splrep) {
      const tck = splrep(r.x, r.y, r.o);
      expectNear(tck.t, r.t, 1e-14, `${label(r.o)} knots`);
      // ier = 3: FITPACK stops after 20 steps without convergence, and the last step is
      // sensitive to rounding (difference 1.4e-7 in the one case of this kind).
      expectNear(tck.c, r.c, r.ier === 3 ? 1e-6 : 1e-9, `${label(r.o)} coefficients`);
    }
  });

  it('splrep satisfies the smoothing condition within the FITPACK tolerance', () => {
    for (const r of ref.splrep) {
      if (r.ier !== 0 || r.fp === null || r.o.s === undefined || r.o.t !== undefined) continue;
      const { t, c, k } = splrep(r.x, r.y, r.o);
      const spline = new BSpline(t, c, k, true);
      const w = r.o.w as number[] | undefined;
      let fp = 0;
      r.x.forEach((x, i) => (fp += ((w?.[i] ?? 1) * (r.y[i] - spline.evaluate(x))) ** 2));
      expect(Math.abs(fp - r.o.s), label(r.o)).toBeLessThanOrEqual(0.001 * r.o.s);
    }
  });

  it('UnivariateSpline and setSmoothingFactor agree with SciPy', () => {
    for (const r of ref.univariate) {
      let spline: UnivariateSpline | null = null;
      for (const fit of r.fits) {
        const name = `n=${r.x.length} k=${r.k} s=${fit.s}`;
        if (spline === null) {
          spline = new UnivariateSpline(r.x, r.y, { w: r.w, k: r.k, s: fit.s ?? undefined });
        } else spline.setSmoothingFactor(fit.s ?? NaN);
        expectNear(spline.getKnots(), fit.knots, 1e-14, `${name} knots`);
        expectNear(spline.getCoeffs(), fit.c, 1e-9, `${name} coefficients`);
        expect(Math.abs(spline.getResidual() - fit.fp), `${name} residual`).toBeLessThanOrEqual(
          1e-9 * Math.max(1, fit.fp)
        );
      }
    }
  });

  it('setSmoothingFactor(0) interpolates', () => {
    const { x, y } = ref.univariate[0];
    const spline = new UnivariateSpline(x, y, { s: 1 });
    spline.setSmoothingFactor(0);
    expectNear(spline.evaluate(x), y, 1e-12, 'values');
    expectNear(spline.getCoeffs(), splrep(x, y).c, 1e-10, 'coefficients');
  });

  it('rejects options without effect', () => {
    const x = [0, 1, 2, 3, 4, 5];
    const y = [0, 1, 0, 1, 0, 1];
    expect(() => splrep(x, y, { task: -1 })).toThrow(/needs the interior knots/);
    expect(() => splrep(x, y, { task: 1 })).toThrow(/setSmoothingFactor/);
    expect(() => splrep(x, y, { s: NaN })).toThrow(RangeError);
    expect(() => splrep(x, y, { t: [0.1, 0.2, 0.3, 0.4] })).toThrow(RangeError);
    expect(() => new UnivariateSpline(x, y, { bbox: [1, 5] })).toThrow(/bbox/);
    expect(() => new UnivariateSpline(x, y.slice(1))).toThrow(/same length/);
  });
});

describe('surfaces', () => {
  it('RectBivariateSpline has the knots and coefficients of FITPACK', () => {
    for (const r of grids) {
      const f = new RectBivariateSpline(r.x, r.y, r.z, r.o);
      expectNear(f.tx, r.tx, 1e-14, `${label(r.o)} tx`);
      expectNear(f.ty, r.ty, 1e-14, `${label(r.o)} ty`);
      // The bbox beyond the data makes the outer coefficients less certain (largest
      // difference 1.3e-9).
      expectNear(f.c, r.c, 1e-8, `${label(r.o)} coefficients`);
      expect(Math.abs(f.getResidual() - r.fp)).toBeLessThanOrEqual(1e-9 * Math.max(1, r.fp));
    }
  });

  it('bisplrep has the knots and coefficients of SciPy', () => {
    for (const r of [...ref.scattered, { ...ref.gridAsPoints, o: { s: 0 } }]) {
      const tck = bisplrep(r.x, r.y, r.z, r.o);
      expectNear(tck.tx, r.tx, 1e-12, `${label(r.o)} tx`);
      expectNear(tck.ty, r.ty, 1e-12, `${label(r.o)} ty`);
      expectNear(tck.c, r.c, 1e-9, `${label(r.o)} coefficients`);
    }
  });

  it('rejects invalid and incomplete options', () => {
    const { x, y, z } = ref.scattered[0];
    expect(() => bisplrep(x, y, z, { tx: [0, 0, 0, 0, 3, 3, 3, 3] })).toThrow(/both tx and ty/);
    expect(() => bisplrep(x, y, z, { s: -1 })).toThrow(RangeError);
    expect(() => bisplrep(x, y, z, { xb: 1 })).toThrow(/contain the data/);
    expect(() => bisplrep(x, y, z, { nxest: 3 })).toThrow(/nxest/);
    const g = grids[0];
    expect(() => new RectBivariateSpline(g.x, g.y, g.z, { bbox: [1, 4, -1, 2] })).toThrow(/bbox/);
    expect(() => new RectBivariateSpline(g.x, g.y, g.z, { maxit: 0 })).toThrow(/maxit/);
  });
});

describe('MATLAB spaps and spap2', () => {
  it('spaps is the variational smoothing spline, from the tolerance and from rho', () => {
    for (const r of ref.spaps) {
      const name = `n=${r.x.length} m=${r.m} rho=${r.rho} ${r.w === null ? '' : 'weighted'}`;
      const w = r.w ?? undefined;
      const byTolerance = spaps(r.x, r.y, r.tol, w, r.m);
      // Close to the polynomial, rho depends strongly on the tolerance (largest error 1.2e-9).
      expect(Math.abs(byTolerance.rho / r.rho - 1), name).toBeLessThanOrEqual(1e-8);
      const byRho = spaps(r.x, r.y, -r.rho, w, r.m);
      expect(byRho.rho).toBe(r.rho);
      for (const fit of [byTolerance, byRho]) {
        expectNear(fit.values, r.values, 1e-9, `${name} values`);
        expectNear(fit.sp.knots, r.knots, 1e-14, `${name} knots`);
        expectNear(fit.sp.coefs as number[], r.c, 1e-9, `${name} coefficients`);
      }
    }
  });

  it('spaps has the natural interpolant and the polynomial as its limits', () => {
    const { x, y } = ref.spaps[0];
    const exact = spaps(x, y, 0);
    expect(exact.rho).toBe(Infinity);
    expectNear(exact.values, y, 0, 'values');
    const natural = new BSpline(exact.sp.knots, exact.sp.coefs as number[], 3, true);
    expect(Math.abs(natural.evaluate(x[0], 2))).toBeLessThanOrEqual(1e-10);
    const line = spaps(x, y, 1e6);
    expect(line.rho).toBe(0);
    const spline = new BSpline(line.sp.knots, line.sp.coefs as number[], 3, true);
    for (const v of x) expect(Math.abs(spline.evaluate(v, 2))).toBeLessThanOrEqual(1e-10);
    expect(() => spaps(x, y, NaN)).toThrow(RangeError);
    expect(() => spaps(x, y, 1, [1, 2])).toThrow(RangeError);
  });

  it('spap2 weights the squared residuals', () => {
    for (const r of ref.spap2) {
      expectNear(spap2(r.t, r.order, r.x, r.y, r.w).coefs as number[], r.c, 1e-11, 'coefficients');
    }
    const { x, y } = ref.spap2[0];
    expect(() => spap2(2, 4, x, y, [1])).toThrow(/one positive finite weight/);
  });
});
