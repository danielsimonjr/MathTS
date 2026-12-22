/**
 * Differential oracle and edge-case tests for #1642 (FN-NUM-6-p2) rational,
 * Krogh/Hermite, N-D tensor-product spline, and KD-tree nearest interpolators.
 *
 * Pinned oracle fixtures in `parity-1642-ref.json` were generated against
 * NumPy 2.5.5, SciPy 1.18.1, and SymPy 1.14.0.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FloaterHormannInterpolator,
  krogh_interpolate,
  KroghInterpolator,
  NdBSpline,
  NdPPoly,
  NearestNDInterpolator,
  rationalint,
  Thiele,
  Thielecoeff,
  type P2ComplexValue,
} from '@danielsimonjr/mathts-functions';

interface Ref1642 {
  floater_hormann: {
    points: number[];
    values: number[];
    queries: number[];
    by_d: Record<
      string,
      {
        weights: number[];
        eval: number[];
        der_at_0_5: number[];
        der_at_node_0_3: number[];
        finite_poles: P2ComplexValue[];
        finite_residues: P2ComplexValue[];
        roots: P2ComplexValue[];
      }
    >;
  };
  krogh: {
    distinct: {
      xi: number[];
      yi: number[];
      queries: number[];
      eval: number[];
      der1: number[];
      der2: number[];
      derivatives_at_0_85: number[];
      krogh_interp_list: number[][];
    };
    hermite: {
      xi: number[];
      yi: number[];
      queries: number[];
      eval: number[];
      der1: number[];
      der2: number[];
      derivatives_at_0_5: number[];
    };
  };
  rational_thiele: {
    runge: { vx: number[]; vy: number[]; queries: number[]; exact: number[] };
    thiele_rat: {
      vx: number[];
      vy: number[];
      coeffs: Array<number | null>;
      queries: number[];
      exact: number[];
    };
  };
  nd_splines: {
    ndbspline_2d: {
      tx: number[];
      ty: number[];
      c: number[][];
      k: number[];
      pts: number[][];
      eval: number[];
      der10: number[];
      der11: number[];
      design_matrix: number[][];
    };
    ndbspline_3d: {
      t: number[][];
      c: number[][][];
      k: number[];
      pts: number[][];
      eval: number[];
      der101: number[];
    };
    ndppoly_2d: {
      c: number[][][][];
      x: number[][];
      pts: number[][];
      eval: number[];
      der10: number[];
      anti11: number[];
      int1d_x_at_y: number[];
      integrate_full: number;
    };
    nearest_nd: {
      pts: number[][];
      vals: number[];
      vec_vals: number[][];
      queries: number[][];
      eval_raw: number[];
      eval_rescaled: number[];
      eval_vec: number[][];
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

function sortComplex(arr: readonly P2ComplexValue[]): P2ComplexValue[] {
  return [...arr].sort((a, b) => (Math.abs(a.re - b.re) > 1e-8 ? a.re - b.re : a.im - b.im));
}

function expectCloseComplexSet(
  actual: readonly P2ComplexValue[],
  expected: readonly P2ComplexValue[],
  tol: number
): void {
  expect(actual.length).toBe(expected.length);
  const sA = sortComplex(actual);
  const sE = sortComplex(expected);
  for (let i = 0; i < sE.length; i++) {
    const scale = Math.max(1, Math.hypot(sE[i].re, sE[i].im));
    expect(Math.hypot(sA[i].re - sE[i].re, sA[i].im - sE[i].im)).toBeLessThanOrEqual(tol * scale);
  }
}

describe('#1642 FloaterHormannInterpolator', () => {
  const { points, values, queries, by_d } = REF.floater_hormann;

  it('matches SciPy 1.18.1 weights, evaluations, SymPy derivatives, poles, residues, and roots across d=0..3', () => {
    for (const d of [0, 1, 2, 3]) {
      const refD = by_d[String(d)];
      const fh = new FloaterHormannInterpolator(points, values, { d });
      expect(fh.d).toBe(d);
      expectCloseArray(fh.weights, refD.weights, 1e-12);
      expectCloseArray(fh.evaluate(queries), refD.eval, 1e-12);

      // Exact derivatives off-node (0.5) and on-node (0.3) verified via SymPy 1.14.0
      expectCloseArray(fh.derivatives(0.5, 3), refD.der_at_0_5, 1e-11);
      expectCloseArray(fh.derivatives(0.3, 3), refD.der_at_node_0_3, 1e-11);
      expect(fh.derivative(0.5, 1)).toBeCloseTo(refD.der_at_0_5[1], 11);

      // Complex roots, finite poles, and residues
      expectCloseComplexSet(fh.roots(), refD.roots, 1e-9);
      expectCloseComplexSet(fh.poles(), refD.finite_poles, 1e-9);
      expectCloseComplexSet(fh.residues(), refD.finite_residues, 1e-8);
    }

    // Handles unsorted input points by sorting internally
    const fhRev = new FloaterHormannInterpolator([...points].reverse(), [...values].reverse(), 2);
    expectCloseArray(fhRev.evaluate(queries), by_d['2'].eval, 1e-12);

    // Edge cases
    expect(Number.isNaN(fhRev.evaluate(NaN))).toBe(true);
    expect(() => new FloaterHormannInterpolator([], [])).toThrow(RangeError);
    expect(() => new FloaterHormannInterpolator([0, 0, 1], [1, 2, 3])).toThrow(RangeError);
    expect(() => new FloaterHormannInterpolator(points, values, { d: 5 })).toThrow(RangeError);
  });
});

describe('#1642 KroghInterpolator & krogh_interpolate', () => {
  it('matches SciPy 1.18.1 on distinct nodes for evaluate, derivative, derivatives, and krogh_interpolate', () => {
    const d = REF.krogh.distinct;
    const kr = new KroghInterpolator(d.xi, d.yi);
    expectCloseArray(kr.evaluate(d.queries), d.eval, 1e-12);
    expectCloseArray(kr.derivative(d.queries, 1), d.der1, 1e-12);
    expectCloseArray(kr.derivative(d.queries, 2), d.der2, 1e-12);
    expectCloseArray(kr.derivatives(0.85, 4), d.derivatives_at_0_85, 1e-12);

    expectCloseArray(krogh_interpolate(d.xi, d.yi, d.queries, 0), d.eval, 1e-12);
    expectCloseArray(krogh_interpolate(d.xi, d.yi, d.queries, 1), d.der1, 1e-12);
    const multi = krogh_interpolate(d.xi, d.yi, d.queries, [0, 1, 2]);
    for (let r = 0; r < 3; r++) {
      expectCloseArray(multi[r], d.krogh_interp_list[r], 1e-12);
    }
  });

  it('matches SciPy 1.18.1 on Hermite / confluent repeated nodes to 1e-12', () => {
    const h = REF.krogh.hermite;
    const kh = new KroghInterpolator(h.xi, h.yi);
    expectCloseArray(kh.evaluate(h.queries), h.eval, 1e-12);
    expectCloseArray(kh.derivative(h.queries, 1), h.der1, 1e-12);
    expectCloseArray(kh.derivative(h.queries, 2), h.der2, 1e-12);
    expectCloseArray(kh.derivatives(0.5, 5), h.derivatives_at_0_5, 1e-12);

    // Exact Hermite constraints at endpoints
    expect(kh.evaluate(0)).toBeCloseTo(1, 14);
    expect(kh.derivative(0, 1)).toBeCloseTo(0, 14);
    expect(kh.evaluate(1)).toBeCloseTo(2, 14);
    expect(kh.derivative(1, 1)).toBeCloseTo(-1, 14);
    expect(kh.derivative(1, 2)).toBeCloseTo(4, 14);

    // Non-adjacent duplicates rejected cleanly
    expect(() => new KroghInterpolator([0, 1, 0], [1, 2, 3])).toThrow(RangeError);
    expect(() => new KroghInterpolator([], [])).toThrow(RangeError);
  });
});

describe('#1642 rationalint, Thielecoeff, Thiele (Mathcad)', () => {
  it('reconstructs Runge 1/(1+25x^2) and rational (1+2x)/(1+x+x^2) exactly to 1e-12', () => {
    const { runge, thiele_rat } = REF.rational_thiele;

    // Bulirsch-Stoer diagonal rational interpolation recovers Runge's function exactly
    expectCloseArray(rationalint(runge.vx, runge.vy, runge.queries), runge.exact, 1e-12);
    expect(rationalint(runge.vx, runge.vy, 0.0)).toBe(1.0);
    expect(Number.isNaN(rationalint(runge.vx, runge.vy, NaN))).toBe(true);

    // Thielecoeff matches exact SymPy 1.14.0 reciprocal differences
    const coeffs = Thielecoeff(thiele_rat.vx, thiele_rat.vy);
    expect(coeffs.length).toBe(thiele_rat.coeffs.length);
    for (let i = 0; i < coeffs.length; i++) {
      const expC = thiele_rat.coeffs[i];
      if (expC === null) {
        expect(Number.isFinite(coeffs[i])).toBe(false);
      } else {
        expect(coeffs[i]).toBeCloseTo(expC, 12);
      }
    }

    // Thiele evaluates both directly from (vx, vy) and from precomputed Thielecoeff
    expectCloseArray(
      Thiele(thiele_rat.vx, thiele_rat.vy, thiele_rat.queries),
      thiele_rat.exact,
      1e-12
    );
    expectCloseArray(
      Thiele(thiele_rat.vx, coeffs, thiele_rat.queries, { fromCoeffs: true }),
      thiele_rat.exact,
      1e-12
    );

    // Exact node reproduction
    expectCloseArray(Thiele(thiele_rat.vx, thiele_rat.vy, thiele_rat.vx), thiele_rat.vy, 1e-12);

    // Validation
    expect(() => rationalint([], [], 0)).toThrow(RangeError);
    expect(() => rationalint([0, 0], [1, 2], 0.5)).toThrow(RangeError);
    expect(() => Thielecoeff([0, 1], [1])).toThrow(RangeError);
    expect(() => Thiele([0, 1], [1, NaN], 0.5, { fromCoeffs: true })).toThrow(RangeError);
  });
});

describe('#1642 NdBSpline, NdPPoly, NearestNDInterpolator', () => {
  const { ndbspline_2d, ndbspline_3d, ndppoly_2d, nearest_nd } = REF.nd_splines;

  it('NdBSpline matches SciPy 1.18.1 in 2-D and 3-D (evaluate, derivative, design_matrix) to 1e-12', () => {
    const b2 = new NdBSpline([ndbspline_2d.tx, ndbspline_2d.ty], ndbspline_2d.c, ndbspline_2d.k);
    expectCloseArray(b2.evaluate(ndbspline_2d.pts), ndbspline_2d.eval, 1e-12);
    expect(b2.evaluate(ndbspline_2d.pts[0])).toBeCloseTo(ndbspline_2d.eval[0], 12);
    expectCloseArray(b2.evaluate(ndbspline_2d.pts, { nu: [1, 0] }), ndbspline_2d.der10, 1e-12);
    expectCloseArray(b2.derivative([1, 0]).evaluate(ndbspline_2d.pts), ndbspline_2d.der10, 1e-12);
    expectCloseArray(b2.derivative([1, 1]).evaluate(ndbspline_2d.pts), ndbspline_2d.der11, 1e-12);

    const dm = NdBSpline.design_matrix(
      ndbspline_2d.pts,
      [ndbspline_2d.tx, ndbspline_2d.ty],
      ndbspline_2d.k
    );
    expect(dm.length).toBe(ndbspline_2d.design_matrix.length);
    for (let i = 0; i < dm.length; i++) {
      expectCloseArray(dm[i], ndbspline_2d.design_matrix[i], 1e-12);
    }

    // 3-D NdBSpline
    const b3 = new NdBSpline(ndbspline_3d.t, ndbspline_3d.c, ndbspline_3d.k);
    expectCloseArray(b3.evaluate(ndbspline_3d.pts), ndbspline_3d.eval, 1e-12);
    expectCloseArray(
      b3.derivative([1, 0, 1]).evaluate(ndbspline_3d.pts),
      ndbspline_3d.der101,
      1e-12
    );

    // extrapolate: false returns NaN outside domain
    const bNoExtrap = new NdBSpline(
      [ndbspline_2d.tx, ndbspline_2d.ty],
      ndbspline_2d.c,
      ndbspline_2d.k,
      {
        extrapolate: false,
      }
    );
    expect(Number.isNaN(bNoExtrap.evaluate([-0.5, 0.5]))).toBe(true);
  });

  it('NdPPoly matches SciPy 1.18.1 (evaluate, derivative, antiderivative, integrate_1d, integrate) to 1e-12', () => {
    const p2 = new NdPPoly(ndppoly_2d.c, ndppoly_2d.x);
    expectCloseArray(p2.evaluate(ndppoly_2d.pts), ndppoly_2d.eval, 1e-12);
    expect(p2.evaluate(ndppoly_2d.pts[0])).toBeCloseTo(ndppoly_2d.eval[0], 12);
    expectCloseArray(p2.derivative([1, 0]).evaluate(ndppoly_2d.pts), ndppoly_2d.der10, 1e-12);
    expectCloseArray(p2.antiderivative([1, 1]).evaluate(ndppoly_2d.pts), ndppoly_2d.anti11, 1e-12);

    const p1d = p2.integrate_1d(0.2, 1.8, 0);
    expect(p1d).toBeInstanceOf(NdPPoly);
    const p1dObj = p1d as NdPPoly;
    expect(p1dObj.evaluate(0.5)).toBeCloseTo(ndppoly_2d.int1d_x_at_y[0], 12);
    expect(p1dObj.evaluate(2.0)).toBeCloseTo(ndppoly_2d.int1d_x_at_y[1], 12);

    // Both SciPy ranges form [[a0, b0], [a1, b1]] and paired ([a0, a1], [b0, b1])
    expect(
      p2.integrate([
        [0.2, 1.8],
        [0.5, 2.5],
      ])
    ).toBeCloseTo(ndppoly_2d.integrate_full, 12);
    expect(p2.integrate([0.2, 0.5], [1.8, 2.5])).toBeCloseTo(ndppoly_2d.integrate_full, 12);
  });

  it('NearestNDInterpolator matches SciPy 1.18.1 (raw, rescale=true, multi-output) exactly', () => {
    const nnRaw = new NearestNDInterpolator(nearest_nd.pts, nearest_nd.vals, { rescale: false });
    expectCloseArray(nnRaw.evaluate(nearest_nd.queries) as number[], nearest_nd.eval_raw, 1e-15);
    expect(nnRaw.evaluate(nearest_nd.queries[0])).toBe(nearest_nd.eval_raw[0]);

    const nnScaled = new NearestNDInterpolator(nearest_nd.pts, nearest_nd.vals, { rescale: true });
    expectCloseArray(
      nnScaled.evaluate(nearest_nd.queries) as number[],
      nearest_nd.eval_rescaled,
      1e-15
    );
    // Rescaling changes nearest neighbor of [2.0, 0.45] (raw nearest [0,0]=1 vs rescaled nearest [5,0.5]=5)
    expect(nnRaw.evaluate([2.0, 0.45])).toBe(1);
    expect(nnScaled.evaluate([2.0, 0.45])).toBe(5);

    const nnVec = new NearestNDInterpolator(nearest_nd.pts, nearest_nd.vec_vals);
    const outVec = nnVec.evaluate(nearest_nd.queries) as number[][];
    for (let i = 0; i < outVec.length; i++) {
      expectCloseArray(outVec[i], nearest_nd.eval_vec[i], 1e-15);
    }

    // 1-D support & NaN handling
    const nn1d = new NearestNDInterpolator([0, 2, 5], [10, 20, 50]);
    expect(nn1d.evaluate(1.8)).toBe(20);
    expect(Number.isNaN(nn1d.evaluate(NaN))).toBe(true);
    expect(() => new NearestNDInterpolator([], [])).toThrow(RangeError);
  });
});
