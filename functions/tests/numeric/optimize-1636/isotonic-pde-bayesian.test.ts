/**
 * Differential & edge-case tests for issue #1636 (FN-NUM-3):
 * isotonicRegression, relax, multigrid, BayesianMinimization/BayesianMaximization,
 * guidedFilter, spherePoints, plus comprehensive invalid/empty/non-finite edge cases.
 *
 * Reference values are pinned from SciPy 1.18.1 / NumPy 2.5.5 via optimize-1636-ref.py.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  BFGS,
  BayesianMaximization,
  BayesianMaximizationObject,
  BayesianMinimization,
  BayesianMinimizationObject,
  GuidedFilter,
  LbfgsInvHessProduct,
  SR1,
  SpherePoints,
  bayesianMaximization,
  bayesianMinimization,
  bisect,
  brenth,
  checkGrad,
  checkGradients,
  curveFit,
  find,
  fminLbfgsB,
  fminSlsqp,
  fseminf,
  fzero,
  guidedFilter,
  isotonicRegression,
  laguerreRoots,
  leastSquaresNonlinear,
  lineSearch,
  lsqLinear,
  lsqlin,
  mldivide,
  multigrid,
  relax,
  rootScalar,
  rosen,
  rosenDer,
  spherePoints,
  toms748,
} from '../../../src/index.js';

interface ExtraFixture {
  isotonic: {
    weightedInc: { y: number[]; w: number[]; x: number[]; weights: number[]; blocks: number[] };
    dec: { y: number[]; x: number[]; weights: number[]; blocks: number[] };
    unweightedInc: { y: number[]; x: number[]; weights: number[]; blocks: number[] };
  };
  guidedFilter: {
    sig1d: number[];
    out1d: number[];
    img2d: number[][];
    out2d: number[][];
  };
  poisson: {
    N: number;
    rhs: number[][];
    uDiscrete: number[][];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./optimize-1636-ref.json', import.meta.url), 'utf8')
) as ExtraFixture;

function expectClose(actual: number, expected: number, relTol = 1e-11, absTol = 1e-11): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    Math.max(absTol, relTol * Math.abs(expected))
  );
}

describe('#1636 isotonicRegression, relax, multigrid', () => {
  it('isotonicRegression matches SciPy 1.18.1 PAVA exact x, weights, and blocks', () => {
    const c1 = ref.isotonic.weightedInc;
    const r1 = isotonicRegression(c1.y, { weights: c1.w, increasing: true });
    for (let i = 0; i < c1.x.length; i++) expectClose(r1.x[i], c1.x[i], 1e-12);
    expect(r1.weights).toEqual(c1.weights);
    expect(r1.blocks).toEqual(c1.blocks);

    const c2 = ref.isotonic.dec;
    const r2 = isotonicRegression(c2.y, { increasing: false });
    for (let i = 0; i < c2.x.length; i++) expectClose(r2.x[i], c2.x[i], 1e-12);
    expect(r2.weights).toEqual(c2.weights);
    expect(r2.blocks).toEqual(c2.blocks);

    const c3 = ref.isotonic.unweightedInc;
    const r3 = isotonicRegression(c3.y);
    for (let i = 0; i < c3.x.length; i++) expectClose(r3.x[i], c3.x[i], 1e-12);
    expect(r3.blocks).toEqual(c3.blocks);
  });

  it('multigrid and relax match exact discrete 2-D Poisson solution', () => {
    const { N, rhs, uDiscrete } = ref.poisson;
    const uMg = multigrid(rhs, 2);
    expect(uMg.length).toBe(N);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        expectClose(uMg[i][j], uDiscrete[i][j], 1e-7, 1e-7);
      }
    }

    // 2-argument Poisson relax expects discrete stencil u[j+1,k]+...-4u = h^2 * rhs
    const h = 1 / (N - 1);
    const fScaled = rhs.map((row) => row.map((v) => v * h * h));
    const uInit = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    const uRelax2 = relax(fScaled, uInit, { tol: 1e-11 });
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        expectClose(uRelax2[i][j], uDiscrete[i][j], 1e-7, 1e-7);
      }
    }

    // Full 8-argument Mathcad relax(a, b, c, d, e, f, u, rjac)
    const ones = (): number[][] => Array.from({ length: N }, () => new Array<number>(N).fill(1));
    const diag = Array.from({ length: N }, () => new Array<number>(N).fill(-4));
    const uInit8 = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    const uRelax8 = relax(
      ones(),
      ones(),
      ones(),
      ones(),
      diag,
      fScaled,
      uInit8,
      Math.cos(Math.PI / (N - 1))
    );
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        expectClose(uRelax8[i][j], uDiscrete[i][j], 1e-7, 1e-7);
      }
    }
  });
});

describe('#1636 BayesianMinimization, BayesianMaximization, guidedFilter, spherePoints', () => {
  it('BayesianMinimization and BayesianMaximization find global optimum deterministically', () => {
    expect(BayesianMinimization).toBe(bayesianMinimization);
    expect(BayesianMaximization).toBe(bayesianMaximization);

    const f = (x: number[]): number => (x[0] - 1.3) ** 2 + 0.2 * Math.sin(3 * x[0]);
    const resMin = bayesianMinimization(f, [[-2, 4]], {
      initialPoints: 6,
      maxIterations: 20,
      seed: 42,
    });
    expect(resMin).toBeInstanceOf(BayesianMinimizationObject);
    expect(resMin.minimumValue).toBeLessThan(0.05);
    expect(Math.abs(resMin.minimumPoint[0] - 1.16)).toBeLessThan(0.35);
    const pred = resMin.predictor(resMin.minimumPoint);
    expectClose(pred.mean, resMin.minimumValue, 0.2, 0.1);
    expect(pred.std).toBeGreaterThanOrEqual(0);

    // Deterministic under same seed
    const resMin2 = bayesianMinimization(f, [[-2, 4]], {
      initialPoints: 6,
      maxIterations: 20,
      seed: 42,
    });
    expect(resMin2.minimumPoint).toEqual(resMin.minimumPoint);

    // UCB maximization
    const resMax = bayesianMaximization((x) => -((x[0] - 2) ** 2) + 10, [[0, 4]], {
      acquisition: 'ucb',
      initialPoints: 5,
      maxIterations: 15,
      seed: 7,
    });
    expect(resMax).toBeInstanceOf(BayesianMaximizationObject);
    expect(resMax.maximumValue).toBeGreaterThan(9.8);
    expect(Math.abs(resMax.maximumPoint[0] - 2)).toBeLessThan(0.3);
  });

  it('guidedFilter / GuidedFilter matches exact NumPy reference to 1e-12 for 1-D and 2-D', () => {
    expect(GuidedFilter).toBe(guidedFilter);
    const out1 = guidedFilter(ref.guidedFilter.sig1d, { radius: 1, eps: 0.02 });
    expect(out1.length).toBe(ref.guidedFilter.out1d.length);
    for (let i = 0; i < out1.length; i++) expectClose(out1[i], ref.guidedFilter.out1d[i], 1e-12);

    const out2 = guidedFilter(ref.guidedFilter.img2d, { radius: 1, eps: 0.01 });
    for (let i = 0; i < out2.length; i++) {
      for (let j = 0; j < out2[i].length; j++) {
        expectClose(out2[i][j], ref.guidedFilter.out2d[i][j], 1e-12);
      }
    }
  });

  it('spherePoints / SpherePoints distributes unit-norm points uniformly on S^2', () => {
    expect(SpherePoints).toBe(spherePoints);
    expect(spherePoints(0)).toEqual([]);
    for (const n of [1, 2, 3, 4, 6, 12, 50]) {
      const pts = spherePoints(n);
      expect(pts.length).toBe(n);
      for (const [x, y, z] of pts) {
        expectClose(Math.hypot(x, y, z), 1, 1e-14);
      }
      if (n >= 2) {
        const cx = pts.reduce((s, p) => s + p[0], 0) / n;
        const cy = pts.reduce((s, p) => s + p[1], 0) / n;
        const cz = pts.reduce((s, p) => s + p[2], 0) / n;
        expect(Math.hypot(cx, cy, cz)).toBeLessThan(0.05);
      }
    }
  });
});

describe('#1636 Comprehensive edge cases (empty, NaN, Infinity, wrong types, invalid domains)', () => {
  it('throws clear TypeError / RangeError on invalid, empty, and non-finite inputs', () => {
    // Empty inputs
    expect(() => fminLbfgsB(rosen, [])).toThrow(TypeError);
    expect(() => fminSlsqp(rosen, [])).toThrow(TypeError);
    expect(() => leastSquaresNonlinear((x) => x, [])).toThrow(TypeError);
    expect(() => isotonicRegression([])).toThrow(TypeError);
    expect(() => mldivide([], [])).toThrow(TypeError);
    expect(() => lsqLinear([], [])).toThrow(TypeError);
    expect(() => lsqlin([], [])).toThrow(TypeError);
    expect(() => guidedFilter([])).toThrow(TypeError);
    expect(() => find([], [])).toThrow(TypeError);

    // NaN / Infinity inputs
    expect(() => bisect((x) => x, NaN, 1)).toThrow(TypeError);
    expect(() => brenth((x) => x, 0, Infinity)).toThrow(TypeError);
    expect(() => toms748((x) => x, -Infinity, 1)).toThrow(TypeError);
    expect(() => fzero((x) => x, NaN)).toThrow(TypeError);
    expect(() => fminLbfgsB(rosen, [NaN, 1])).toThrow(TypeError);
    expect(() => fminLbfgsB(rosen, [Infinity, 1])).toThrow(TypeError);
    expect(() => checkGrad(rosen, rosenDer, [NaN, 0])).toThrow(TypeError);
    expect(() => checkGradients(rosen, rosenDer, [Infinity, 0])).toThrow(TypeError);
    expect(() => isotonicRegression([1, NaN, 2])).toThrow(TypeError);
    expect(() => laguerreRoots([1, NaN])).toThrow(TypeError);
    expect(() => spherePoints(NaN)).toThrow(RangeError);
    expect(() => spherePoints(Infinity)).toThrow(RangeError);
    expect(() => spherePoints(-1)).toThrow(RangeError);
    expect(() => spherePoints(2.5)).toThrow(RangeError);

    // Unbracketed root / bad bounds / bad methods
    expect(() => bisect((x) => x * x + 1, -1, 1)).toThrow(RangeError);
    expect(() => brenth((x) => x * x + 1, -1, 1)).toThrow(RangeError);
    expect(() => toms748((x) => x * x + 1, -1, 1)).toThrow(RangeError);
    expect(() =>
      Reflect.apply(rootScalar, undefined, [(x: number) => x, { method: 'bad', bracket: [-1, 1] }])
    ).toThrow(TypeError);
    expect(() =>
      fminLbfgsB(rosen, [0, 0], {
        bounds: [
          [2, 1],
          [0, 1],
        ],
      })
    ).toThrow(RangeError);
    expect(() => leastSquaresNonlinear((x) => x, [0], { method: 'lm', bounds: [[0, 1]] })).toThrow(
      RangeError
    );
    expect(() => curveFit((x, p) => p[0] * x, [1, 2], [1], [1])).toThrow(RangeError);
    expect(() =>
      multigrid([
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ])
    ).toThrow(RangeError);
    expect(() =>
      relax(
        [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
        [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
        { rjac: 1.5 }
      )
    ).toThrow(RangeError);
    expect(() => fseminf((x) => x[0], [0], [{ fun: (x, t) => x[0] - t, domain: [1, 0] }])).toThrow(
      RangeError
    );
    expect(() => lineSearch(rosen, rosenDer, [0, 0], [1])).toThrow(RangeError);
    expect(() => new BFGS().initialize(0, 'hess')).toThrow(RangeError);
    expect(() => new SR1({ minDenominator: -1 })).toThrow(RangeError);
    expect(() => new LbfgsInvHessProduct([[1, 2]], [[1]])).toThrow(RangeError);
  });
});
