/**
 * Differential oracle tests for #1641 (FN-NUM-6-p1):
 * BSpline, make_interp_spline, splrep/splev, UnivariateSpline, Binterp,
 * MATLAB knot utilities (sorted, brk2knt, knt2brk, knt2mlt, augknt, aveknt,
 * aptknt, chbpnt, optknt, newknt), MATLAB spline forms (spmak, spapi, spap2,
 * spaps, spcrv, csaps, cscvn, rpmak, rsmak, rscvn, stmak, tpaps), and the
 * entire MATLAB fn* suite (fnval, fn2fm, fnbrk, fnchg, fncmb, fnder, fndir,
 * fnint, fnjmp, fnmin, fnrfn, fntlr, fnxtr, fnzeros).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BSpline,
  make_interp_spline,
  splrep,
  splev,
  UnivariateSpline,
  Binterp,
  sorted,
  brk2knt,
  knt2brk,
  knt2mlt,
  augknt,
  aveknt,
  aptknt,
  chbpnt,
  optknt,
  newknt,
  spmak,
  spapi,
  spap2,
  spaps,
  spcrv,
  csaps,
  cscvn,
  rpmak,
  rsmak,
  rscvn,
  stmak,
  tpaps,
  fnval,
  fn2fm,
  fnbrk,
  fnchg,
  fncmb,
  fnder,
  fndir,
  fnint,
  fnjmp,
  fnmin,
  fnrfn,
  fntlr,
  fnxtr,
  fnzeros,
  csapi,
  mkpp,
  bsplineFit,
  bsplineEval,
} from '../../../src/index.js';

interface RefFixture {
  bspline: {
    x: number[];
    y: number[];
    xq: number[];
    makeInterpK3: number[];
    makeInterpK3_d1: number[];
    makeInterpK3_anti: number[];
    makeInterpK3_int: number;
    makeInterpK3_nat: number[];
    makeInterpK5: number[];
    smooth_t: number[];
    smooth_c: number[];
    smooth_fp: number;
    splev_d0: number[];
    splev_d1: number[];
    splev_d2: number[];
    uspl: number[];
    uspl_int: number;
    basis_t: number[];
    basis_q: number[];
    basis_vals: number[];
    designMatrix: number[][];
    bspl3_t: number[];
  };
  naturalSquare: number;
  csaps: {
    x: number[];
    y: number[];
    xq: number[];
    cases: Record<string, number[]>;
  };
  scattered: {
    tps_affine_05_05: number;
  };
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

describe('#1641 B-splines, knot utilities, MATLAB forms, and fn* operations', () => {
  describe('BSpline, make_interp_spline, splrep, splev, UnivariateSpline, Binterp (rows 18, 48, 70-71, 75, 83)', () => {
    const b = ref.bspline;

    it('matches SciPy make_interp_spline (k=3 not-a-knot, natural, k=5), derivatives, antiderivative, integral, knot insertion, basisElement, designMatrix', () => {
      const s3 = make_interp_spline(b.x, b.y, 3);
      expectArrClose(s3.evaluate(b.xq), b.makeInterpK3, 1e-11);
      expectArrClose(s3.derivative(1).evaluate(b.xq), b.makeInterpK3_d1, 1e-11);
      expectArrClose(s3.antiderivative(1).evaluate(b.xq), b.makeInterpK3_anti, 1e-11);
      expectRelClose(s3.integrate(0.5, 4.5), b.makeInterpK3_int, 1e-11);

      // Boehm knot insertion must not change function values
      const refined = s3.insertKnot(1.7, 2);
      expect(refined.t.length).toBe(s3.t.length + 2);
      expectArrClose(refined.evaluate(b.xq), b.makeInterpK3, 1e-11);

      // Lossless PPoly round-trip
      const pp = s3.toPPoly();
      expectArrClose(pp.evaluate(b.xq), b.makeInterpK3, 1e-11);
      const back = BSpline.fromPowerBasis(pp);
      expectArrClose(back.evaluate(b.xq), b.makeInterpK3, 1e-10);

      // Natural BC & quintic k=5
      const s3Nat = make_interp_spline(b.x, b.y, 3, { bc_type: 'natural' });
      expectArrClose(s3Nat.evaluate(b.xq), b.makeInterpK3_nat, 1e-11);

      const s5 = make_interp_spline(b.x, b.y, 5);
      expectArrClose(s5.evaluate(b.xq), b.makeInterpK5, 1e-10);

      // basisElement & designMatrix
      const el = BSpline.basisElement(b.basis_t);
      expectArrClose(el.evaluate(b.basis_q), b.basis_vals, 1e-12);
      const dm = BSpline.designMatrix(b.xq, b.bspl3_t, 3);
      for (let i = 0; i < b.xq.length; i++) {
        expectArrClose(dm[i], b.designMatrix[i], 1e-12);
      }
    });

    it('matches SciPy splrep, splev, and UnivariateSpline while preserving bsplineFit/bsplineEval', () => {
      const tck = splrep(b.x, b.y, { k: 3, s: 0 });
      expectArrClose(splev(b.xq, tck, 0), b.splev_d0, 1e-11);
      expectArrClose(splev(b.xq, tck, 1), b.splev_d1, 1e-11);
      expectArrClose(splev(b.xq, tck, 2), b.splev_d2, 1e-10);

      // Smoothing splrep with s > 0: the knots, coefficients and residual of SciPy. FITPACK
      // accepts a residual that differs from s by at most 0.001 s.
      const noisyY = b.y.map((v, i) => v + (i % 2 === 0 ? 0.05 : -0.05));
      const tckSmooth = splrep(b.x, noisyY, { k: 3, s: 0.05 });
      const evalSmooth = splev(b.x, tckSmooth);
      const sse = evalSmooth.reduce((acc, v, i) => acc + (v - noisyY[i]) ** 2, 0);
      expect(Math.abs(sse - 0.05)).toBeLessThanOrEqual(0.001 * 0.05);
      expectRelClose(sse, b.smooth_fp, 1e-10);
      expectArrClose(tckSmooth.t, b.smooth_t, 0);
      expectArrClose(tckSmooth.c, b.smooth_c, 1e-10);

      // UnivariateSpline
      const us = new UnivariateSpline(b.x, b.y, { k: 3, s: 0 });
      expectArrClose(us.evaluate(b.xq), b.uspl, 1e-11);
      expectRelClose(us.integral(0.5, 4.5), b.uspl_int, 1e-11);
      expectArrClose(us.derivative(1).evaluate(b.xq), b.splev_d1, 1e-11);

      // Existing bsplineFit / bsplineEval compatibility
      const legacy = bsplineFit(b.x, b.y);
      expectRelClose(bsplineEval(legacy, b.x[2]), b.y[2], 1e-11);
    });

    it('supports Mathcad Binterp (Durbin-Watson knot selection)', () => {
      const xs = Array.from({ length: 25 }, (_, i) => (i * 2 * Math.PI) / 24);
      const ys = xs.map((t) => Math.sin(t) + 0.01 * Math.cos(3 * t));
      const fit = Binterp(xs, ys);
      expect(fit.spline).toBeInstanceOf(BSpline);
      expect(Number.isFinite(fit.dw)).toBe(true);
      expectRelClose(fit.evaluate(Math.PI / 2), 1.0, 0.05);
    });
  });

  describe('MATLAB knot utilities (rows 14-17, 19, 45-46, 51-52, 65)', () => {
    it('implements sorted, brk2knt, knt2brk, knt2mlt, augknt, aveknt, aptknt, chbpnt, optknt, newknt', () => {
      expect(sorted([0, 1, 2, 3], [-0.5, 0, 1.5, 3, 4])).toEqual([0, 1, 2, 4, 4]);
      expect(brk2knt([0, 1, 2], [3, 1, 3])).toEqual([0, 0, 0, 1, 2, 2, 2]);
      expect(knt2brk([0, 0, 0, 1, 1, 2, 2, 2])).toEqual({
        breaks: [0, 1, 2],
        mults: [3, 2, 3],
      });
      expect(knt2mlt([0, 0, 0, 1, 1, 2, 2, 2])).toEqual({
        m: [0, 1, 2, 0, 1, 0, 1, 2],
        t: [0, 0, 0, 1, 1, 2, 2, 2],
      });
      expect(augknt([0, 1, 2, 3], 4)).toEqual([0, 0, 0, 0, 1, 2, 3, 3, 3, 3]);
      expect(augknt([0, 1, 2, 3], 4, 2)).toEqual([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3]);
      expectArrClose(aveknt([0, 0, 0, 0, 1, 2, 3, 3, 3, 3], 4), [0, 1 / 3, 1, 2, 8 / 3, 3], 1e-12);

      const tau = [0, 1, 2, 3, 4, 5];
      const apt = aptknt(tau, 4);
      expect(apt.length).toBe(tau.length + 4);
      expect(apt[0]).toBe(0);
      expect(apt[apt.length - 1]).toBe(5);

      const chb = chbpnt(apt, 4);
      expect(chb.length).toBe(tau.length);
      for (let i = 1; i < chb.length; i++) expect(chb[i]).toBeGreaterThan(chb[i - 1]);

      const opt = optknt(tau, 4);
      expect(opt.length).toBe(tau.length + 4);
      expect(opt[0]).toBe(0);
      expect(opt[opt.length - 1]).toBe(5);

      // newknt(pp, 4) returns an order-4 augmented knot vector for 4 pieces (3 interior + 4 + 4 = 11 knots)
      const pp = csapi([0, 1, 2, 3, 4, 5], [0, 0.1, 0.5, 4, 15, 25]);
      const nk = newknt(pp, 4);
      expect(nk.length).toBe(11);
      expect(nk[0]).toBe(0);
      expect(nk[nk.length - 1]).toBe(5);
    });
  });

  describe('MATLAB csaps, cscvn, spmak, spapi, spap2, spaps, spcrv, rpmak, rsmak, rscvn, stmak, tpaps (rows 21-22, 60-62, 66-69, 72-74)', () => {
    it('matches SciPy make_smoothing_spline exactly in csaps for p=0.9, 0.5, 0.1 and endpoint limits p=1, p=0', () => {
      const { x, y, xq, cases } = ref.csaps;
      for (const pStr of ['0.9', '0.5', '0.1']) {
        const p = Number(pStr);
        const vals = csaps(x, y, p, xq);
        expectArrClose(vals, cases[pStr], 1e-10);
      }
      // p = 1 -> exact natural cubic spline interpolation
      const ppExact = csaps(x, y, 1);
      expect(ppExact.smoothing).toBe(1);
      for (let i = 0; i < x.length; i++) {
        expectRelClose(fnval(ppExact, x[i]) as number, y[i], 1e-11);
      }
      // p = 0 -> exact straight line fit (zero 2nd & 3rd derivative)
      const ppLine = csaps(x, y, 0);
      expect(
        ppLine.coefs.every((row) => Math.abs(row[0]) < 1e-12 && Math.abs(row[1]) < 1e-12)
      ).toBe(true);
    });

    it('constructs open and closed centripetal cubic spline curves via cscvn', () => {
      const pts = [
        [0, 0],
        [1, 1],
        [2, 0],
        [3, 1],
      ];
      const openCurve = cscvn(pts);
      expect(openCurve.dim).toBe(2);
      for (let i = 0; i < pts.length; i++) {
        const v = fnval(openCurve, openCurve.breaks[i]) as number[];
        expectArrClose(v, pts[i], 1e-12);
      }

      // Closed periodic curve
      const loop = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ];
      const closedCurve = cscvn(loop);
      expect(closedCurve.extrapolate).toBe('periodic');
      const d1 = fnder(closedCurve, 1);
      const tEnd = closedCurve.breaks[closedCurve.breaks.length - 1];
      expectArrClose(fnval(d1, 0) as number[], fnval(d1, tEnd) as number[], 1e-10);
    });

    it('implements spmak, spapi, spap2, spaps, and spcrv', () => {
      const xs = [0, 1, 2, 3, 4, 5];
      const ys = xs.map((t) => t * t - 2 * t + 1);
      const b1 = spapi(4, xs, ys);
      expect(b1.form).toBe('B-');
      expectRelClose(fnval(b1, 2.5) as number, 2.5 * 2.5 - 5 + 1, 1e-11);

      const bMade = spmak(b1.knots, b1.coefs);
      expectRelClose(fnval(bMade, 2.5) as number, 2.5 * 2.5 - 5 + 1, 1e-11);

      const b2 = spap2(2, 4, xs, ys);
      expectRelClose(fnval(b2, 2.5) as number, 2.5 * 2.5 - 5 + 1, 1e-10);

      const smoothRes = spaps(xs, ys, 1e-8);
      // spaps minimises the integral of f''^2, so its limit is the natural spline and not the
      // parabola. The distance to the limit is proportional to sqrt(tol) (2.5e-5 for tol = 1e-8).
      expectRelClose(fnval(smoothRes.sp, 2.5) as number, ref.naturalSquare, 2e-5);
      const nearLimit = spaps(xs, ys, 1e-16);
      expectRelClose(fnval(nearLimit.sp, 2.5) as number, ref.naturalSquare, 2e-9);

      const curve = spcrv(
        [
          [0, 0],
          [1, 2],
          [2, 0],
          [3, 2],
        ],
        3,
        30
      );
      expect(curve.length).toBeGreaterThanOrEqual(30);
      expectArrClose(curve[0], [0, 0], 1e-12);
      expectArrClose(curve[curve.length - 1], [3, 2], 1e-12);
    });

    it('implements rpmak, rsmak (circle & arc), and rscvn (biarc circular curve)', () => {
      // Rational x / (1 + x) on [0, 2]
      const rp = rpmak(
        [0, 2],
        [
          [1, 0],
          [1, 1],
        ],
        1
      );
      expectRelClose(fnval(rp, 0.5) as number, 0.5 / 1.5, 1e-12);
      expectRelClose(fnval(rp, 1.5) as number, 1.5 / 2.5, 1e-12);

      // Exact unit circle via rsmak('circle', 2, [1, -1])
      const circle = rsmak('circle', 2, [1, -1]);
      for (const u of [0, 0.1, 0.25, 0.4, 0.63, 0.88, 1]) {
        const [px, py] = fnval(circle, u) as number[];
        expectRelClose(Math.hypot(px - 1, py + 1), 2, 1e-12);
      }

      // Exact quarter-circle arc via rsmak('arc', 3, [0, 0], [0, pi/2])
      const arc = rsmak('arc', 3, [0, 0], [0, Math.PI / 2]);
      const [ax, ay] = fnval(arc, 0.5) as number[];
      expectRelClose(Math.hypot(ax, ay), 3, 1e-12);

      // rscvn biarc interpolating (0,0) with tangent (1,0) and (1,1) with tangent (0,1) -> exact quarter circle!
      const biarc = rscvn(
        [
          [0, 0],
          [1, 1],
        ],
        [
          [1, 0],
          [0, 1],
        ]
      );
      expectArrClose(fnval(biarc, 0) as number[], [0, 0], 1e-12);
      expectArrClose(fnval(biarc, 1) as number[], [1, 1], 1e-12);
      const mid = fnval(biarc, 0.5) as number[];
      // Quarter circle centered at (0, 1) of radius 1 passes through (sqrt(2)/2, 1 - sqrt(2)/2)
      expectRelClose(Math.hypot(mid[0], mid[1] - 1), 1, 1e-10);
    });

    it('implements stmak and tpaps with exact affine reproduction (matching SciPy RBFInterpolator degree=1)', () => {
      const pts = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [0.3, 0.7],
      ];
      const vals = pts.map(([x, y]) => x + y);
      const st = tpaps(pts, vals, 1);
      expect(st.form).toBe('st');
      expectRelClose(fnval(st, [0.5, 0.5]) as number, ref.scattered.tps_affine_05_05, 1e-11);
      expectRelClose(fnval(st, [0.2, 0.8]) as number, 1.0, 1e-11);

      // Partial derivatives of affine thin-plate spline are exact constants [1, 1]
      const dfdx = fnder(st, [1, 0]);
      const dfdy = fnder(st, [0, 1]);
      expectRelClose(fnval(dfdx, [0.5, 0.5]) as number, 1.0, 1e-10);
      expectRelClose(fnval(dfdy, [0.5, 0.5]) as number, 1.0, 1e-10);

      // Direct stmak round-trip
      const rebuilt = stmak(st.centers, st.coefs, st.type, st.interv);
      expectRelClose(fnval(rebuilt, [0.5, 0.5]) as number, 1.0, 1e-11);
    });
  });

  describe('MATLAB fn* suite (rows 24-37)', () => {
    it('supports fnval, fn2fm, fnbrk, fnchg, fncmb, fnder, fndir, fnint, fnjmp, fnmin, fnrfn, fntlr, fnxtr, fnzeros', () => {
      // f(x) = x^2 - 2 on [-2, 2]
      const xs = [-2, -1, 0, 1, 2];
      const ys = xs.map((x) => x * x - 2);
      const pp = csapi(xs, ys);

      // fn2fm: pp <-> B- <-> rp <-> rB
      const bf = fn2fm(pp, 'B-');
      expect(bf.form).toBe('B-');
      expectRelClose(fnval(bf, 0.75) as number, 0.75 * 0.75 - 2, 1e-11);

      const ppBack = fn2fm(bf, 'pp');
      expectRelClose(fnval(ppBack, 0.75) as number, 0.75 * 0.75 - 2, 1e-11);

      const rp = fn2fm(pp, 'rp');
      expect(rp.form).toBe('rp');
      expectRelClose(fnval(rp, 0.75) as number, 0.75 * 0.75 - 2, 1e-11);

      const rb = fn2fm(rp, 'rB');
      expect(rb.form).toBe('rB');
      expectRelClose(fnval(rb, 0.75) as number, 0.75 * 0.75 - 2, 1e-10);

      // fnbrk: inspect parts & subinterval restriction
      expect(fnbrk(pp, 'form')).toBe('pp');
      expect(fnbrk(pp, 'interval')).toEqual([-2, 2]);
      expect(fnbrk(pp, 'pieces')).toBe(4);
      const sub = fnbrk(pp, [-1, 1]) as typeof pp;
      expect(fnbrk(sub, 'interval')).toEqual([-1, 1]);
      expectRelClose(fnval(sub, 0.5) as number, 0.25 - 2, 1e-11);

      // fnchg
      const changed = fnchg(pp, 'extrapolate', false);
      expect(Number.isNaN(fnval(changed, 5) as number)).toBe(true);

      // fncmb: scaling, sum, difference, product, linear combination
      const g = csapi(
        xs,
        xs.map((x) => x + 1)
      );
      const scaled = fncmb(pp, 3);
      expectRelClose(fnval(scaled, 1.5) as number, 3 * (2.25 - 2), 1e-11);
      const sum = fncmb(pp, '+', g);
      expectRelClose(fnval(sum, 1.5) as number, 2.25 - 2 + 2.5, 1e-11);
      const prod = fncmb(pp, '*', g);
      expectRelClose(fnval(prod, 1.5) as number, (2.25 - 2) * 2.5, 1e-11);
      const lin = fncmb(pp, 2, g, -3);
      expectRelClose(fnval(lin, 1.5) as number, 2 * (2.25 - 2) - 3 * 2.5, 1e-11);

      // fnder & fnint
      const d1 = fnder(pp, 1);
      expectRelClose(fnval(d1, 1.5) as number, 3.0, 1e-11);
      const anti = fnint(pp, 10);
      expectRelClose(fnval(anti, -2) as number, 10, 1e-12);
      // int_{-2}^{2} (x^2 - 2) dx = [x^3/3 - 2x]_{-2}^2 = (8/3 - 4) - (-8/3 + 4) = 16/3 - 8 = -8/3
      expectRelClose((fnval(anti, 2) as number) - 10, -8 / 3, 1e-11);

      // fnder on rational rp-form: d/dx (x / (1 + x)) = 1 / (1 + x)^2
      const rat = rpmak(
        [0, 2],
        [
          [1, 0],
          [1, 1],
        ],
        1
      );
      const drat = fnder(rat, 1);
      expectRelClose(fnval(drat, 1.0) as number, 0.25, 1e-11);

      // fndir on 2-D pp2d surface f(x, y) = 2x + 3y
      const gx = [0, 1, 2];
      const gy = [0, 1, 2];
      const surf = csapi(
        [gx, gy],
        gx.map((a) => gy.map((b) => 2 * a + 3 * b))
      );
      const dirDeriv = fndir(surf, [4, 5]);
      expectRelClose(fnval(dirDeriv, [1.2, 0.8]) as number, 4 * 2 + 5 * 3, 1e-11);

      // fnjmp on discontinuous piecewise constant
      const step = mkpp([0, 1, 2], [[2], [7]]);
      expect(fnjmp(step, 1)).toBe(5);
      expect(fnjmp(step, 0.5)).toBe(0);

      // fnmin: minimum of x^2 - 2 on [-2, 2] is -2 at x = 0
      const minRes = fnmin(pp);
      expectRelClose(minRes.minval, -2, 1e-11);
      expectRelClose(minRes.minsite, 0, 1e-11);

      // fnrfn: insert breaks without changing values
      const refPP = fnrfn(pp, [-1.5, 0.5, 1.5]) as typeof pp;
      expect(refPP.pieces).toBe(7);
      expectRelClose(fnval(refPP, 0.75) as number, 0.75 * 0.75 - 2, 1e-11);

      // fntlr: Taylor derivatives of x^2 - 2 at x = 1.5 are [0.25, 3, 2, 0]
      expectArrClose(fntlr(pp, 4, 1.5), [0.25, 3, 2, 0], 1e-11);

      // fnxtr: linear extrapolation (order 2): at x=2, f=2, f'=4 -> f(3)=6; at x=-2, f=2, f'=-4 -> f(-3)=6
      const ext = fnxtr(pp, 2);
      expectRelClose(fnval(ext, 3) as number, 6, 1e-11);
      expectRelClose(fnval(ext, -3) as number, 6, 1e-11);

      // fnzeros: zeros of x^2 - 2 on [-2, 2] are +-sqrt(2)
      const zs = fnzeros(pp);
      expectArrClose(zs, [-Math.SQRT2, Math.SQRT2], 1e-10);
    });
  });
});
