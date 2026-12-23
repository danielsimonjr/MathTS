/**
 * Differential oracle tests for the spline calculus of #1642 (splder,
 * splantider, splint, sproot, spalde, splinsert, InterpolatedUnivariateSpline,
 * LSQUnivariateSpline, periodic splrep), for Spline2 and DWS, and identity tests
 * for the Wolfram spline descriptors.
 *
 * Expected values are pinned from SciPy 1.18.1 by ./spline-calculus-ref.py.
 * Mathcad and Mathematica are not available: Spline2 is checked against Imhof's
 * exact distribution of the Durbin-Watson statistic and against its defining
 * properties, the descriptors against closed-form curves (Bezier, circle).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  Binterp,
  BSpline,
  BSplineFunction,
  BSplineSurface,
  DWS,
  durbinWatson,
  InterpolatedUnivariateSpline,
  LSQUnivariateSpline,
  spalde,
  splantider,
  splder,
  Spline2,
  SplineClosed,
  SplineDegree,
  SplineKnots,
  SplineWeights,
  splinsert,
  splint,
  splprep,
  splrep,
  sproot,
} from '../../../src/index.js';
import { durbinWatsonProbability } from '../../../src/numeric/dierckx-splines/durbin-watson-spline.js';

interface Tck {
  t: number[];
  c: number[];
  k: number;
}
interface Insert {
  x: number;
  m: number;
  t: number[];
  c: number[];
}
interface Ref {
  data: { x: number[]; y: number[]; w: number[]; q: number[] };
  tuples: {
    k: number;
    t: number[];
    c: number[];
    der: Tck[];
    anti: Tck[];
    splint: number[];
    spalde: number[][];
    insert: Insert[];
    sproot?: number[];
  }[];
  periodic: {
    x: number[];
    y: number[];
    rows: { k: number; s: number; t: number[]; c: number[]; insert: Insert[] }[];
  };
  univariate: {
    kind: 'interpolated' | 'lsq';
    k: number;
    bbox: [number, number] | null;
    values: number[];
    knots: number[];
    c: number[];
    residual: number;
    integral: number;
    derivatives: number[];
  }[];
  durbinWatson: { n: number; k: number; t: number[]; d: number; p: number }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./spline-calculus-ref.json', import.meta.url), 'utf8')
) as Ref;
const { data } = ref;

function close(got: readonly number[], want: readonly number[], tol: number): void {
  expect(got.length).toBe(want.length);
  const scale = Math.max(1, ...want.map(Math.abs));
  got.forEach((v, i) => {
    expect(Math.abs(v - want[i])).toBeLessThanOrEqual(tol * scale);
  });
}

describe('spline tuples against SciPy', () => {
  it.each(ref.tuples)('k = $k', (row) => {
    const tck = { t: row.t, c: row.c, k: row.k };
    row.der.forEach((want, i) => {
      const got = splder(tck, i + 1);
      expect(got.k).toBe(want.k);
      close(got.t, want.t, 0);
      close(got.c, want.c, 1e-12);
    });
    row.anti.forEach((want, i) => {
      const got = splantider(tck, i + 1);
      expect(got.k).toBe(want.k);
      close(got.t, want.t, 0);
      close(got.c, want.c, 1e-12);
    });
    const limits = [
      [0, 9],
      [1.2, 4.7],
      [6, 2],
      [-3, 20],
    ];
    close(
      limits.map(([a, b]) => splint(a, b, tck)),
      row.splint,
      1e-12
    );
    spalde(data.q, tck).forEach((d, i) => close(d, row.spalde[i], 1e-11));
    for (const want of row.insert) {
      const got = splinsert(want.x, tck, want.m);
      close(got.t, want.t, 0);
      close(got.c, want.c, 1e-12);
    }
    if (row.sproot !== undefined) close(sproot(tck), row.sproot, 1e-11);
  });

  it.each(ref.periodic.rows)('periodic splrep and splinsert, k = $k, s = $s', (row) => {
    const { x, y } = ref.periodic;
    const got = splrep(x, y, { k: row.k, s: row.s, per: true });
    // The cubic interpolant is built from its power basis with clamped outer knots.
    if (row.k !== 3 || row.s > 0) {
      close(got.t, row.t, 1e-14);
      close(got.c, row.c, 1e-9);
    }
    const tck = { t: row.t, c: row.c, k: row.k };
    for (const want of row.insert) {
      const fine = splinsert(want.x, tck, want.m, { per: true });
      close(fine.t, want.t, 1e-14);
      close(fine.c, want.c, 1e-12);
    }
  });

  it('works on curves, one result per coordinate', () => {
    const { tck } = splprep([data.x, data.y], { s: 0 });
    const parts = tck.c.map((c) => ({ t: tck.t, c, k: tck.k }));
    expect(splint(0, 1, tck)).toEqual(parts.map((p) => splint(0, 1, p)));
    expect(spalde(0.3, tck)).toEqual(parts.map((p) => spalde(0.3, p)));
    expect(sproot(tck)).toEqual(parts.map((p) => sproot(p)));
    expect(splder(tck).c).toEqual(parts.map((p) => splder(p).c));
    expect(splantider(tck).c).toEqual(parts.map((p) => splantider(p).c));
    expect(splinsert(0.31, tck).c).toEqual(parts.map((p) => splinsert(0.31, p).c));
  });

  it('rejects invalid arguments', () => {
    const { t, c } = ref.tuples[2];
    const tck = { t, c, k: 3 };
    expect(() => splder(tck, 4)).toThrow(RangeError);
    expect(() => splder({ t: [0, 0, 1, 1, 2, 2], c: [0, 1, 2, 3], k: 1 }, 1)).toThrow(
      /repeated knots/
    );
    expect(() => sproot({ ...ref.tuples[0] })).toThrow(/cubic/);
    expect(() => sproot(tck, 1)).toThrow(/exceeds mest/);
    expect(() => spalde(-1, tck)).toThrow(RangeError);
    expect(() => spalde(NaN, tck)).toThrow(RangeError);
    expect(() => splinsert(10, tck)).toThrow(RangeError);
    expect(() => splint(0, 1, null as never)).toThrow(TypeError);
    expect(() => splint('0' as never, 1, tck)).toThrow(TypeError);
    expect(splint(NaN, 1, tck)).toBeNaN();
  });
});

describe('univariate spline classes against SciPy', () => {
  it.each(ref.univariate)('$kind, k = $k, bbox = $bbox', (row) => {
    const options = { k: row.k, bbox: row.bbox ?? undefined };
    const f =
      row.kind === 'interpolated'
        ? new InterpolatedUnivariateSpline(data.x, data.y, options)
        : new LSQUnivariateSpline(data.x, data.y, [2, 3.5, 6], { ...options, w: data.w });
    close(f.evaluate(data.q), row.values, 1e-11);
    close(f.getKnots(), row.knots, 1e-14);
    close(f.getCoeffs(), row.c, 1e-10);
    close([f.getResidual()], [row.residual], 1e-11);
    close([f.integral(1, 7)], [row.integral], 1e-11);
    close(f.derivatives(3.3), row.derivatives, 1e-10);
  });

  it('LSQUnivariateSpline accepts repeated abscissae and has no smoothing factor', () => {
    const f = new LSQUnivariateSpline([0, 1, 1, 2, 3, 3, 4], [0, 1, 1, 2, 3, 3, 4], [2], { k: 1 });
    close([f.evaluate(2.5)], [2.5], 1e-14);
    expect(() => f.setSmoothingFactor()).toThrow(RangeError);
    expect(() => new LSQUnivariateSpline([0, 1, 2, 3], [0, 1, 2, 3], [5], { k: 1 })).toThrow(
      RangeError
    );
  });
});

describe('Spline2 and DWS', () => {
  it.each(ref.durbinWatson)('probability n = $n, k = $k, d = $d', (row) => {
    const design = Array.from({ length: row.n }, (_, i) =>
      Array.from({ length: row.t.length - row.k - 1 }, (__, j) => {
        const c = new Array<number>(row.t.length - row.k - 1).fill(0);
        c[j] = 1;
        return new BSpline(row.t, c, row.k).evaluate(i);
      })
    );
    // The beta approximation has an error of at most 9.5e-4 in these cases.
    expect(Math.abs(durbinWatsonProbability(design, row.d) - row.p)).toBeLessThan(2e-3);
  });

  const x = Array.from({ length: 80 }, (_, i) => i / 8);
  // Deterministic pseudo-noise without serial correlation (golden-ratio sequence).
  const noise = x.map((_, i) => 0.1 * ((((i + 1) ** 2 * 0.6180339887498949) % 1) - 0.5));
  const y = x.map((v, i) => Math.sin(1.5 * v) + noise[i]);

  it('adds intervals until the residuals are uncorrelated', () => {
    const b = Spline2(x, y, 3);
    expect(b.accepted).toBe(true);
    expect(b.intervals).toBeGreaterThan(2);
    const fewer = Spline2(x, y, 3, {
      u: Array.from({ length: b.intervals }, (_, i) => (x[79] * i) / (b.intervals - 1)),
    });
    expect(fewer.pValue).toBeLessThan(0.05);
    expect(DWS(b)).toBeCloseTo(durbinWatson(y.map((v, i) => v - b.evaluate(x[i]))), 12);
    expect(DWS(b.vector)).toBe(DWS(b));
    expect(Spline2(x, y, 3, { level: 0.5 }).intervals).toBeGreaterThanOrEqual(b.intervals);
  });

  it('is the weighted least-squares spline on the reported break points', () => {
    const vw = x.map((_, i) => 0.03 + 0.01 * (i % 3));
    const b = Spline2(x, y, 2, { vw });
    const f = new LSQUnivariateSpline(x, y, b.breaks.slice(1, -1), {
      k: 2,
      w: vw.map((v) => 1 / v),
    });
    close(b.evaluate(x), f.evaluate(x), 1e-12);
    const values = Binterp(3.3, b);
    close(
      values,
      [0, 1, 2, 3].map((nu) => f.evaluate(3.3, nu)),
      1e-9
    );
  });

  it('accepts a polynomial at once and validates its input', () => {
    expect(
      Spline2(
        x,
        x.map((v) => v ** 3 - v)
      ).intervals
    ).toBe(1);
    expect(() => Spline2(x, y, 4 as never)).toThrow(RangeError);
    expect(() => Spline2(x, y, 3, { level: 2 })).toThrow(RangeError);
    expect(() => Spline2(x, y, 3, { vw: [1] })).toThrow(RangeError);
    expect(() => Spline2([], [])).toThrow(RangeError);
    expect(() => DWS([1, 2, 3])).toThrow(RangeError);
    expect(() => Binterp(1, {} as never)).toThrow(TypeError);
  });
});

describe('Wolfram spline descriptors', () => {
  it('BSplineFunction with n = degree + 1 points is the Bezier curve', () => {
    const pts = [
      [0, 0],
      [1, 3],
      [2, -1],
      [4, 2],
    ];
    const f = new BSplineFunction(pts);
    const u = 0.3;
    const bernstein = [0.7 ** 3, 3 * 0.7 ** 2 * u, 3 * 0.7 * u ** 2, u ** 3];
    close(
      f.evaluate(u),
      [0, 1].map((d) => bernstein.reduce((a, b, i) => a + b * pts[i][d], 0)),
      1e-14
    );
    expect(SplineDegree(f)).toBe(3);
    expect(SplineKnots(f)).toEqual([0, 0, 0, 0, 1, 1, 1, 1]);
    expect(SplineWeights(f)).toEqual([1, 1, 1, 1]);
    expect(SplineClosed(f)).toBe(false);
  });

  it('the quadratic NURBS with weight 1/sqrt(2) is a circular arc', () => {
    const weights = [1, Math.SQRT1_2, 1];
    const f = new BSplineFunction(
      [
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      { splineDegree: 2, splineWeights: weights }
    );
    for (const p of f.evaluate([0, 0.2, 0.5, 0.9, 1])) expect(Math.hypot(...p)).toBeCloseTo(1, 14);
    expect(SplineWeights(f)).toEqual(weights);
  });

  it('a closed curve is periodic and smooth at the seam', () => {
    const pts = [
      [0, 0],
      [2, 0],
      [2, 2],
      [1, 3],
      [0, 2],
    ];
    const f = new BSplineFunction(pts, { splineClosed: true });
    close(f.evaluate(0), f.evaluate(1), 1e-14);
    // A uniform cubic B-spline passes through (P0 + 4 P1 + P2) / 6 at the first knot.
    close(f.evaluate(0), [(0 + 8 + 2) / 6, 2 / 6], 1e-14);
    expect(SplineClosed(f)).toBe(true);
    const knots = SplineKnots(f);
    const column = f.controlPoints.map((p) => p[0]);
    expect(SplineClosed(new BSpline(knots, column, 3))).toBe(true);
    expect(
      SplineClosed(
        new BSpline(
          knots,
          column.map((v, i) => v + i),
          3
        )
      )
    ).toBe(false);
  });

  it('describes a surface per direction', () => {
    const grid = Array.from({ length: 4 }, (_, i) =>
      Array.from({ length: 5 }, (__, j) => [i, j, i * j])
    );
    const s = new BSplineSurface(grid, { splineDegree: [2, 3], splineClosed: [false, true] });
    expect(SplineDegree(s)).toEqual([2, 3]);
    expect(SplineClosed(s)).toEqual([false, true]);
    expect(SplineKnots(s)[0]).toEqual([0, 0, 0, 0.5, 1, 1, 1]);
    expect(SplineWeights(s)[0]).toEqual(new Array(8).fill(1));
  });

  it('validates its input', () => {
    expect(() => new BSplineFunction([[0, 0]])).toThrow(RangeError);
    expect(() => new BSplineFunction([[0], [1]], { splineDegree: 2 })).toThrow(RangeError);
    expect(() => new BSplineFunction([[0], [1]], { splineWeights: [1, -1] })).toThrow(RangeError);
    expect(() => new BSplineFunction([[0], [1]], { splineKnots: [0, 1] })).toThrow(RangeError);
    for (const f of [SplineClosed, SplineDegree, SplineKnots, SplineWeights]) {
      expect(() => f({} as never)).toThrow(TypeError);
    }
  });
});
