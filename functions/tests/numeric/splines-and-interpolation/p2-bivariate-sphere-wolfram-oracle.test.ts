/**
 * Differential oracle and edge-case tests for #1642 (FN-NUM-6-p2) bivariate,
 * spherical, and Mathematica spline option/accessor APIs.
 *
 * Pinned oracle fixtures in `parity-1642-ref.json` were generated against
 * NumPy 2.5.5, SciPy 1.18.1, and SymPy 1.14.0.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LSQBivariateSpline,
  LSQSphereBivariateSpline,
  make_splrep,
  RectSphereBivariateSpline,
  SmoothBivariateSpline,
  SmoothSphereBivariateSpline,
  SplineClosed,
  SplineDegree,
  SplineKnots,
  SplineWeights,
} from '@danielsimonjr/mathts-functions';

interface Ref1642 {
  bivariate_sphere: {
    biv: {
      x: number[];
      y: number[];
      z: number[];
      w: number[];
      tx: number[];
      ty: number[];
      qx: number[];
      qy: number[];
      lsq_coeffs: number[];
      lsq_ev: number[];
      lsq_ev_dx1: number[];
      lsq_ev_dy1: number[];
      lsq_grid: number[][];
      lsq_integral: number;
      lsq_residual: number;
      smooth_ev: number[];
      smooth_residual: number;
    };
    rect_sphere: {
      u: number[];
      v: number[];
      r: number[][];
      q_u: number[];
      q_v: number[];
      ev: number[];
      exact: number[];
    };
    scattered_sphere: {
      theta: number[];
      phi: number[];
      r: number[];
      w: number[];
      tt: number[];
      tp: number[];
      q_theta: number[];
      q_phi: number[];
      lsq_knots: [number[], number[]];
      lsq_ev: number[];
      exact: number[];
    };
  };
}

const REF: Ref1642 = JSON.parse(
  readFileSync(new URL('./parity-1642-ref.json', import.meta.url), 'utf8')
);

function expectCloseArray(
  actual: readonly number[],
  expected: readonly number[],
  tol: number
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const scale = Math.max(1, Math.abs(expected[i]));
    expect(Math.abs(actual[i] - expected[i])).toBeLessThanOrEqual(tol * scale);
  }
}

describe('#1642 LSQBivariateSpline & SmoothBivariateSpline', () => {
  const { biv } = REF.bivariate_sphere;

  it('LSQBivariateSpline matches SciPy 1.18.1 coefficients, ev, derivatives, grid, integral, and residual to 1e-11', () => {
    const spl = new LSQBivariateSpline(biv.x, biv.y, biv.z, biv.tx, biv.ty, {
      w: biv.w,
      bbox: [0, 2, 0, 2],
      kx: 3,
      ky: 3,
    });
    expectCloseArray(spl.getCoeffs(), biv.lsq_coeffs, 1e-11);
    expectCloseArray(spl.ev(biv.qx, biv.qy), biv.lsq_ev, 1e-11);
    expectCloseArray(spl.ev(biv.qx, biv.qy, 1, 0), biv.lsq_ev_dx1, 1e-10);
    expectCloseArray(spl.ev(biv.qx, biv.qy, 0, 1), biv.lsq_ev_dy1, 1e-10);
    expect(spl.integral(0.2, 1.8, 0.3, 1.7)).toBeCloseTo(biv.lsq_integral, 11);
    expect(spl.getResidual()).toBeCloseTo(biv.lsq_residual, 11);

    const grid = spl.evaluate(biv.qx, biv.qy);
    for (let i = 0; i < biv.qx.length; i++) {
      expectCloseArray(grid[i], biv.lsq_grid[i], 1e-11);
    }

    // partialDerivative object matches ev(..., dx=1, dy=0)
    const dX = spl.partialDerivative(1, 0);
    expectCloseArray(dX.ev(biv.qx, biv.qy), biv.lsq_ev_dx1, 1e-10);

    // Invalid interior knots throw RangeError
    expect(() => new LSQBivariateSpline(biv.x, biv.y, biv.z, [-1], [1])).toThrow(RangeError);
  });

  it('SmoothBivariateSpline achieves residual <= s and accurately reconstructs smooth surface', () => {
    const spl = new SmoothBivariateSpline(biv.x, biv.y, biv.z, {
      w: biv.w,
      bbox: [0, 2, 0, 2],
      kx: 3,
      ky: 3,
      s: 0.05,
    });
    expect(spl.getResidual()).toBeLessThanOrEqual(0.05 + 1e-6);
    expectCloseArray(spl.ev(biv.qx, biv.qy), biv.smooth_ev, 2e-2);
    expect(Number.isFinite(spl.integral(0.2, 1.8, 0.3, 1.7))).toBe(true);
    expect(() => new SmoothBivariateSpline([0, 1], [0, 1], [0, 1])).toThrow(RangeError);
  });
});

describe('#1642 RectSphereBivariateSpline, LSQSphereBivariateSpline, SmoothSphereBivariateSpline', () => {
  const { rect_sphere, scattered_sphere } = REF.bivariate_sphere;

  it('RectSphereBivariateSpline interpolates grid exactly, matches spherical harmonics, and wraps longitude periodically', () => {
    const rs = new RectSphereBivariateSpline(rect_sphere.u, rect_sphere.v, rect_sphere.r);
    expect(rs.getResidual()).toBeLessThan(1e-22);

    // Exact grid recovery
    const gridEval = rs.evaluate(rect_sphere.u, rect_sphere.v);
    for (let i = 0; i < rect_sphere.u.length; i++) {
      expectCloseArray(gridEval[i], rect_sphere.r[i], 1e-12);
    }

    // Matches true spherical function and SciPy 1.18.1 smoothly off-grid
    expectCloseArray(rs.ev(rect_sphere.q_u, rect_sphere.q_v), rect_sphere.exact, 5e-3);
    expectCloseArray(rs.ev(rect_sphere.q_u, rect_sphere.q_v), rect_sphere.ev, 5e-3);

    // Exact 2*pi periodicity in longitude phi
    for (let i = 0; i < rect_sphere.q_u.length; i++) {
      const v0 = rs.ev(rect_sphere.q_u[i], rect_sphere.q_v[i]);
      const vPlus = rs.ev(rect_sphere.q_u[i], rect_sphere.q_v[i] + 2 * Math.PI);
      const vMinus = rs.ev(rect_sphere.q_u[i], rect_sphere.q_v[i] - 2 * Math.PI);
      expect(vPlus).toBeCloseTo(v0, 12);
      expect(vMinus).toBeCloseTo(v0, 12);
    }

    // Pole continuity & explicit poleValues
    const rsPole = new RectSphereBivariateSpline(rect_sphere.u, rect_sphere.v, rect_sphere.r, {
      poleContinuity: true,
      poleValues: [0.4, -0.4],
    });
    expect(rsPole.ev(0, 0.5)).toBeCloseTo(0.4, 12);
    expect(rsPole.ev(0, 3.7)).toBeCloseTo(0.4, 12);
    expect(rsPole.ev(Math.PI, 1.2)).toBeCloseTo(-0.4, 12);

    // Domain validation
    expect(
      () =>
        new RectSphereBivariateSpline([0, 0.5, 1.0, 2.0], rect_sphere.v, rect_sphere.r.slice(0, 4))
    ).toThrow(RangeError);
  });

  it('LSQSphereBivariateSpline matches SciPy 1.18.1 knot layout and evaluates smooth spherical field accurately', () => {
    const lsq = new LSQSphereBivariateSpline(
      scattered_sphere.theta,
      scattered_sphere.phi,
      scattered_sphere.r,
      scattered_sphere.tt,
      scattered_sphere.tp,
      { w: scattered_sphere.w }
    );
    const [kt, kp] = lsq.getKnots();
    expectCloseArray(kt, scattered_sphere.lsq_knots[0], 1e-12);
    expectCloseArray(kp, scattered_sphere.lsq_knots[1], 1e-12);

    const vals = lsq.ev(scattered_sphere.q_theta, scattered_sphere.q_phi);
    expectCloseArray(vals, scattered_sphere.exact, 5e-2);
    expectCloseArray(vals, scattered_sphere.lsq_ev, 5e-2);

    // Exact 2*pi periodicity
    expect(lsq.ev(1.2, 0.5 + 2 * Math.PI)).toBeCloseTo(lsq.ev(1.2, 0.5), 12);
  });

  it('SmoothSphereBivariateSpline fits scattered spherical observations with residual <= s and periodic longitude', () => {
    const sm = new SmoothSphereBivariateSpline(
      scattered_sphere.theta,
      scattered_sphere.phi,
      scattered_sphere.r,
      { w: scattered_sphere.w, s: 0.05 }
    );
    expect(sm.getResidual()).toBeLessThanOrEqual(0.05 + 1e-6);
    expectCloseArray(
      sm.ev(scattered_sphere.q_theta, scattered_sphere.q_phi),
      scattered_sphere.exact,
      5e-2
    );
    expect(sm.ev(1.2, 0.8 + 2 * Math.PI)).toBeCloseTo(sm.ev(1.2, 0.8), 12);
    expect(() => new SmoothSphereBivariateSpline([0.5, 1.0], [0.1, 0.2], [1, 2])).toThrow(
      RangeError
    );
  });
});

describe('#1642 Mathematica SplineClosed, SplineDegree, SplineKnots, SplineWeights', () => {
  it('constructs canonical option specs and inspects spline objects accurately', () => {
    // SplineClosed
    expect(SplineClosed(true)).toEqual({ splineClosed: true });
    expect(SplineClosed([true, false])).toEqual({ splineClosed: [true, false] });
    const xs = Array.from({ length: 10 }, (_, i) => (i * 2 * Math.PI) / 9);
    const openSpl = make_splrep(xs, xs.map(Math.sin), { k: 3, s: 0 });
    const perSpl = make_splrep(xs, xs.map(Math.sin), { k: 3, s: 1e-3, bcType: 'periodic' });
    expect(SplineClosed(openSpl)).toBe(false);
    expect(SplineClosed(perSpl)).toBe(true);
    expect(SplineClosed({ splineClosed: [true, false] })).toEqual([true, false]);

    // SplineDegree
    expect(SplineDegree(3)).toEqual({ splineDegree: 3 });
    expect(SplineDegree([3, 2])).toEqual({ splineDegree: [3, 2] });
    expect(SplineDegree(openSpl)).toBe(3);
    expect(SplineDegree([openSpl.t, openSpl.c as number[], openSpl.k])).toBe(3);
    expect(SplineDegree({ order: [4, 3] })).toEqual([3, 2]);
    expect(() => SplineDegree(-1)).toThrow(RangeError);

    // SplineKnots — Wolfram Clamped, Unclamped, Closed generators & extractors
    expectCloseArray(SplineKnots(5, 3, 'Clamped'), [0, 0, 0, 0, 0.5, 1, 1, 1, 1], 1e-15);
    expectCloseArray(
      SplineKnots(4, 2, 'Unclamped'),
      [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1],
      1e-15
    );
    expectCloseArray(
      SplineKnots(4, 2, 'Closed'),
      [-0.5, -0.25, 0, 0.25, 0.5, 0.75, 1, 1.25, 1.5],
      1e-15
    );
    expect(SplineKnots('Clamped')).toEqual({ splineKnots: 'Clamped' });
    expect(SplineKnots([0, 0, 0.5, 1, 1])).toEqual({ splineKnots: [0, 0, 0.5, 1, 1] });
    expectCloseArray(SplineKnots(openSpl) as number[], openSpl.t, 1e-15);
    expect(() => SplineKnots([0, 1, 0.5])).toThrow(RangeError);

    // SplineWeights
    expect(SplineWeights('Automatic')).toEqual({ splineWeights: 'Automatic' });
    expect(SplineWeights([1, 2, 1])).toEqual({ splineWeights: [1, 2, 1] });
    expect(
      SplineWeights([
        [1, 2],
        [3, 4],
      ])
    ).toEqual({
      splineWeights: [
        [1, 2],
        [3, 4],
      ],
    });
    expect(SplineWeights({ splineWeights: [1, 0.5, 1] })).toEqual([1, 0.5, 1]);
    expect(SplineWeights(openSpl)).toEqual(
      new Array<number>((openSpl.c as number[]).length).fill(1)
    );
    expect(() => SplineWeights([1, 0, 1])).toThrow(RangeError);
    expect(() => SplineWeights([1, -2, 1])).toThrow(RangeError);
  });
});
