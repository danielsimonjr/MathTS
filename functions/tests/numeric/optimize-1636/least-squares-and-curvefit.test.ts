/**
 * Differential & behavioral tests for issue #1636 (FN-NUM-3):
 * leastSquaresNonlinear (trf/dogbox/lm + robust losses + bounds), curveFit/curvefit
 * (pcov, 1-D/2-D sigma, absoluteSigma, bounds), lsqnonlin, lsqcurvefit, lsqLinear
 * (trf/bvls/sparse), lsqlin, mldivide, minerr, and find.
 *
 * Reference values are pinned from SciPy 1.18.1 / NumPy 2.5.5 via optimize-1636-ref.py.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  OptimizeResult,
  curveFit,
  curvefit,
  find,
  leastSquaresNonlinear,
  levenbergMarquardt,
  lsqLinear,
  lsqcurvefit,
  lsqlin,
  lsqnonlin,
  minerr,
  mldivide,
} from '../../../src/index.js';

interface LsqFixture {
  curveFit: {
    xs: number[];
    ys: number[];
    sigma1d: number[];
    cov2d: number[][];
    unweighted: { popt: number[]; pcov: number[][] };
    sigmaRel: { popt: number[]; pcov: number[][] };
    sigmaAbs: { popt: number[]; pcov: number[][] };
    sigma2d: { popt: number[]; pcov: number[][] };
    bounded: { popt: number[]; pcov: number[][] };
  };
  leastSquares: {
    t: number[];
    y: number[];
    robust: Record<string, { x: number[]; cost: number }>;
    trfBounded: { x: number[]; cost: number };
    dogboxBounded: { x: number[]; cost: number };
  };
  lsqLinear: {
    A: number[][];
    b: number[];
    lb: number[];
    ub: number[];
    trf: { x: number[]; cost: number };
    bvls: { x: number[]; cost: number };
  };
  lsqlin: {
    C: number[][];
    d: number[];
    A: number[][];
    b: number[];
    x: number[];
    resnorm: number;
  };
  mldivide: {
    A_sq: number[][];
    b_sq: number[];
    x_sq: number[];
    B_multi: number[][];
    X_multi: number[][];
    A_over: number[][];
    b_over: number[];
    x_over: number[];
    A_under: number[][];
    b_under: number[];
    x_under: number[];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./optimize-1636-ref.json', import.meta.url), 'utf8')
) as LsqFixture;

function expectClose(actual: number, expected: number, relTol = 1e-6, absTol = 1e-8): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    Math.max(absTol, relTol * Math.abs(expected))
  );
}

function expectVecClose(actual: readonly number[], expected: readonly number[], tol = 1e-5): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) expectClose(actual[i], expected[i], tol, tol);
}

function expectMatClose(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  tol = 1e-4
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) expectVecClose(actual[i], expected[i], tol);
}

describe('#1636 curveFit, curvefit, and lsqcurvefit', () => {
  const expModel = (x: number, p: number[]): number => p[0] * Math.exp(-p[1] * x);

  it('curveFit matches SciPy 1.18.1 popt and pcov across unweighted, 1-D sigma, 2-D sigma, and bounds', () => {
    const { xs, ys, sigma1d, cov2d } = ref.curveFit;

    const r0 = curveFit(expModel, xs, ys, [1, 0.5]);
    expect(r0.success).toBe(true);
    expectVecClose(r0.popt, ref.curveFit.unweighted.popt, 1e-5);
    expectMatClose(r0.pcov, ref.curveFit.unweighted.pcov, 1e-3);

    const rRel = curveFit(expModel, xs, ys, [1, 0.5], { sigma: sigma1d, absoluteSigma: false });
    expectVecClose(rRel.popt, ref.curveFit.sigmaRel.popt, 1e-5);
    expectMatClose(rRel.pcov, ref.curveFit.sigmaRel.pcov, 1e-3);

    const rAbs = curveFit(expModel, xs, ys, [1, 0.5], { sigma: sigma1d, absoluteSigma: true });
    expectVecClose(rAbs.popt, ref.curveFit.sigmaAbs.popt, 1e-5);
    expectMatClose(rAbs.pcov, ref.curveFit.sigmaAbs.pcov, 1e-3);

    const r2d = curveFit(expModel, xs, ys, [1, 0.5], { sigma: cov2d, absoluteSigma: true });
    expectVecClose(r2d.popt, ref.curveFit.sigma2d.popt, 1e-5);
    expectMatClose(r2d.pcov, ref.curveFit.sigma2d.pcov, 1e-3);

    const rBnd = curveFit(expModel, xs, ys, [1.5, 0.3], {
      bounds: { lb: [0, 0], ub: [2.2, 0.4] },
    });
    expect(rBnd.success).toBe(true);
    expectVecClose(rBnd.popt, ref.curveFit.bounded.popt, 1e-4);
    expect(rBnd.popt[0]).toBeLessThanOrEqual(2.2 + 1e-9);
    expect(rBnd.popt[1]).toBeLessThanOrEqual(0.4 + 1e-9);
  });

  it('curvefit preserves 4-arg array return and supports 5th options arg + fullOutput', () => {
    const { xs, ys, sigma1d } = ref.curveFit;
    const bare = curvefit(expModel, xs, ys, [1, 0.5]);
    expect(Array.isArray(bare)).toBe(true);
    expectVecClose(bare, ref.curveFit.unweighted.popt, 1e-4);

    const weighted = curvefit(expModel, xs, ys, [1, 0.5], { sigma: sigma1d });
    expect(Array.isArray(weighted)).toBe(true);
    expectVecClose(weighted, ref.curveFit.sigmaRel.popt, 1e-4);

    const full = curvefit(expModel, xs, ys, [1, 0.5], { sigma: sigma1d, fullOutput: true });
    expectVecClose(full.popt, ref.curveFit.sigmaRel.popt, 1e-4);
    expectMatClose(full.pcov, ref.curveFit.sigmaRel.pcov, 1e-3);

    expect(() =>
      Reflect.apply(curvefit, undefined, [expModel, xs, ys, [1, 0.5], { unknownOpt: 1 }])
    ).toThrow(TypeError);
  });

  it('lsqcurvefit enforces lb/ub bounds and returns MATLAB-aligned result fields', () => {
    const { xs, ys } = ref.curveFit;
    const r = lsqcurvefit(expModel, [1.5, 0.3], xs, ys, [0, 0], [2.2, 0.4]);
    expect(r.success).toBe(true);
    expect(r.exitflag).toBe(1);
    expectVecClose(r.x, ref.curveFit.bounded.popt, 1e-4);
    expect(r.resnorm).toBeGreaterThan(0);
    expect(r.residual.length).toBe(xs.length);
    expect(r.jacobian.length).toBe(xs.length);
  });
});

describe('#1636 leastSquaresNonlinear, levenbergMarquardt bounds/loss, and lsqnonlin', () => {
  it('all 5 robust losses match SciPy 1.18.1 on outlier-contaminated data', () => {
    const { t, y, robust } = ref.leastSquares;
    const resFn = (p: number[]): number[] => t.map((ti, i) => p[0] * ti + p[1] - y[i]);

    for (const loss of ['linear', 'soft_l1', 'huber', 'cauchy', 'arctan'] as const) {
      const r = leastSquaresNonlinear(resFn, [1, 0], { loss, fScale: 1.0 });
      expect(r).toBeInstanceOf(OptimizeResult);
      expect(r.success, `loss=${loss}`).toBe(true);
      expectVecClose(r.x, robust[loss].x, 1e-3);
      expectClose(r.cost!, robust[loss].cost, 1e-3, 1e-4);
    }
  });

  it('trf and dogbox match SciPy 1.18.1 bounded nonlinear least squares', () => {
    const rosenRes = (p: number[]): number[] => [1 - p[0], 10 * (p[1] - p[0] * p[0])];
    const bounds = { lb: [-2, -2], ub: [0.5, 2] };

    const rTrf = leastSquaresNonlinear(rosenRes, [-1, 1], { bounds, method: 'trf' });
    expect(rTrf.success).toBe(true);
    expectVecClose(rTrf.x, ref.leastSquares.trfBounded.x, 1e-5);
    expectClose(rTrf.cost!, ref.leastSquares.trfBounded.cost, 1e-5);

    const rDog = leastSquaresNonlinear(rosenRes, [-1, 1], { bounds, method: 'dogbox' });
    expect(rDog.success).toBe(true);
    expectVecClose(rDog.x, ref.leastSquares.dogboxBounded.x, 1e-5);

    // Row 7 repro: levenbergMarquardt honors bounds and rejects unknown options
    const rLmBnd = levenbergMarquardt((p) => [p[0] - 1], [0], { bounds: [[0, 0.5]] });
    expect(rLmBnd.converged).toBe(true);
    expectClose(rLmBnd.x[0], 0.5, 1e-6);
    expect(() =>
      Reflect.apply(levenbergMarquardt, undefined, [
        (p: number[]) => [p[0] - 1],
        [0],
        { bogus: true },
      ])
    ).toThrow(TypeError);

    const rLsqNl = lsqnonlin(rosenRes, [-1, 1], [-2, -2], [0.5, 2]);
    expect(rLsqNl.success).toBe(true);
    expectVecClose(rLsqNl.x, ref.leastSquares.trfBounded.x, 1e-5);
  });
});

describe('#1636 lsqLinear, lsqlin, mldivide, minerr, and find', () => {
  it('lsqLinear matches SciPy 1.18.1 trf & bvls on dense and SparseMatrix inputs', () => {
    const { A, b, lb, ub, trf, bvls } = ref.lsqLinear;

    const rTrf = lsqLinear(A, b, { bounds: { lb, ub }, method: 'trf' });
    expect(rTrf.success).toBe(true);
    expectVecClose(rTrf.x, trf.x, 1e-6);
    expectClose(rTrf.cost!, trf.cost, 1e-6);

    const rBvls = lsqLinear(A, b, { bounds: { lb, ub }, method: 'bvls' });
    expect(rBvls.success).toBe(true);
    expectVecClose(rBvls.x, bvls.x, 1e-6);

    const sparseA = SparseMatrix.fromDense(DenseMatrix.fromArray(A));
    const rSparse = lsqLinear(sparseA, b, { bounds: { lb, ub }, method: 'trf' });
    expectVecClose(rSparse.x, trf.x, 1e-6);
  });

  it('lsqlin handles general A x <= b, Aeq x = beq, and box bounds', () => {
    const { C, d, A, b, x, resnorm } = ref.lsqlin;
    const r = lsqlin(C, d, { A, b, lb: [0, 0] });
    expect(r.success).toBe(true);
    expect(r.exitflag).toBe(1);
    expectVecClose(r.x, x, 1e-5);
    expectClose(r.resnorm, resnorm, 1e-5);
    expect(r.lambda.ineq.length).toBe(1);

    // Equality-constrained lsqlin: min ||I x - [3, 5]||^2 s.t. x0 + x1 = 4 -> [1, 3]
    const rEq = lsqlin(
      [
        [1, 0],
        [0, 1],
      ],
      [3, 5],
      { Aeq: [[1, 1]], beq: [4] }
    );
    expect(rEq.success).toBe(true);
    expectVecClose(rEq.x, [1, 3], 1e-8);
  });

  it('mldivide matches NumPy 2.5.5 for square, multi-RHS, overdetermined, underdetermined, and SparseMatrix', () => {
    const m = ref.mldivide;
    expectVecClose(mldivide(m.A_sq, m.b_sq), m.x_sq, 1e-11);
    expectMatClose(mldivide(m.A_sq, m.B_multi), m.X_multi, 1e-11);
    expectVecClose(mldivide(m.A_over, m.b_over), m.x_over, 1e-11);
    expectVecClose(mldivide(m.A_under, m.b_under), m.x_under, 1e-10);

    const spA = SparseMatrix.fromDense(DenseMatrix.fromArray(m.A_sq));
    expectVecClose(mldivide(spA, m.b_sq), m.x_sq, 1e-11);
  });

  it('find and minerr solve nonlinear equations with inequalities and distinguish infeasible systems', () => {
    // System x^2 + y^2 = 25, x - y = 1 with inequality y >= 0 (i.e. -y <= 0) -> [4, 3]
    const eqs = [(v: number[]) => v[0] * v[0] + v[1] * v[1] - 25, (v: number[]) => v[0] - v[1] - 1];
    const sol = find(eqs, [2, 1], { ineq: [(v) => -v[1]] });
    expectVecClose(sol, [4, 3], 1e-6);

    // Overdetermined inconsistent system: x = 1 and x = 3 -> minerr returns x = 2 with err = sqrt(2), find throws
    const approx = minerr([(v) => v[0] - 1, (v) => v[0] - 3], [0]);
    expectClose(approx.x[0], 2, 1e-6);
    expectClose(approx.err, Math.SQRT2, 1e-6);
    expect(approx.converged).toBe(false);

    expect(() => find([(v) => v[0] - 1, (v) => v[0] - 3], [0])).toThrow(/find: no solution found/);
  });
});
