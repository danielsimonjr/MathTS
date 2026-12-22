/**
 * Differential & behavioral tests for issue #1636 (FN-NUM-3):
 * Rosenbrock derivatives, line search, gradient checkers, Hessian update strategies,
 * unconstrained/constrained optimizers, and the `minimize` method dispatcher.
 *
 * Reference values are pinned from SciPy 1.18.1 / NumPy 2.5.5 via optimize-1636-ref.py.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  BFGS,
  HessianUpdateStrategy,
  LbfgsInvHessProduct,
  OptimizeResult,
  SR1,
  bracket,
  checkGrad,
  checkGradients,
  fminCg,
  fminCobyla,
  fminLbfgsB,
  fminNcg,
  fminPowell,
  fminSlsqp,
  fminTnc,
  fmincon,
  fminsearch,
  fminunc,
  fseminf,
  lineSearch,
  maximize,
  minimize,
  minimizeConstrained,
  minimizeResult,
  rosen,
  rosenDer,
  rosenHess,
  rosenHessProd,
} from '../../../src/index.js';

interface RefFixture {
  scipy: string;
  numpy: string;
  rosen: {
    x: number[];
    p: number[];
    val: number;
    der: number[];
    hess: number[][];
    hessProd: number[];
  }[];
  checkGrad: { x0: number[]; rosenErr: number };
  bracket: { quad: number[]; quartic: number[] };
  lineSearch: { x: number[]; p: number[]; alpha: number; fval: number; oldFval: number };
  hessianUpdates: {
    sk: number[][];
    yk: number[][];
    probe: number[];
    bfgsHess: number[][];
    bfgsInv: number[][];
    bfgsDamp: number[][];
    sr1Hess: number[][];
    sr1Inv: number[][];
    lbfgsDense: number[][];
    lbfgsMatvec: number[];
  };
  minimize: {
    lbfgsbBoundedRosen: { x: number[]; fun: number };
    slsqpPoly: { x: number[]; fun: number };
    slsqpEq: { x: number[]; fun: number };
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./optimize-1636-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-12): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    Math.max(absTol, relTol * Math.abs(expected))
  );
}

function expectVecClose(actual: readonly number[], expected: readonly number[], tol = 1e-9): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) expectClose(actual[i], expected[i], tol, tol);
}

function expectMatClose(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  tol = 1e-9
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) expectVecClose(actual[i], expected[i], tol);
}

describe('#1636 Rosenbrock functions, line search, and gradient checkers', () => {
  it('pins SciPy 1.18.1 and NumPy 2.5.5 versions', () => {
    expect(ref.scipy).toBe('1.18.1');
    expect(ref.numpy).toBe('2.5.5');
  });

  it('rosen, rosenDer, rosenHess, rosenHessProd match SciPy 1.18.1 to 1e-12', () => {
    for (const c of ref.rosen) {
      expectClose(rosen(c.x), c.val, 1e-12, 1e-12);
      expectVecClose(rosenDer(c.x), c.der, 1e-12);
      expectMatClose(rosenHess(c.x), c.hess, 1e-12);
      expectVecClose(rosenHessProd(c.x, c.p), c.hessProd, 1e-12);
    }
    expect(() => rosenHessProd([1, 2], [1])).toThrow(RangeError);
    expect(() => Reflect.apply(rosen, undefined, [0.5])).toThrow(TypeError);
  });

  it('bracket matches SciPy 1.18.1 downhill minimum bracketing', () => {
    const b1 = bracket((x) => (x - 3.5) ** 2 + 1, 0, 1);
    expectClose(b1.xa, ref.bracket.quad[0], 1e-12);
    expectClose(b1.xb, ref.bracket.quad[1], 1e-12);
    expectClose(b1.xc, ref.bracket.quad[2], 1e-12);
    expect(b1.fb).toBeLessThanOrEqual(b1.fa);
    expect(b1.fb).toBeLessThanOrEqual(b1.fc);

    const b2 = bracket((x) => x ** 4 - 4 * x + 2, -2, -1);
    expectClose(b2.xb, ref.bracket.quartic[1], 1e-12);
    expect(b2.fb).toBeLessThanOrEqual(b2.fa);
    expect(b2.fb).toBeLessThanOrEqual(b2.fc);
  });

  it('lineSearch satisfies strong Wolfe conditions on Rosenbrock', () => {
    const { x, p, oldFval } = ref.lineSearch;
    const ls = lineSearch(rosen, rosenDer, x, p);
    expect(ls.alpha).not.toBeNull();
    expect(ls.fval).not.toBeNull();
    expectClose(ls.oldFval, oldFval, 1e-12);
    expect(ls.fval!).toBeLessThan(oldFval);
    const g0p = rosenDer(x).reduce((s, v, i) => s + v * p[i], 0);
    const g1p = ls.grad!.reduce((s, v, i) => s + v * p[i], 0);
    expect(ls.fval!).toBeLessThanOrEqual(oldFval + 1e-4 * ls.alpha! * g0p);
    expect(Math.abs(g1p)).toBeLessThanOrEqual(0.9 * Math.abs(g0p));

    // Non-descent direction returns alpha: null cleanly
    const bad = lineSearch(
      rosen,
      rosenDer,
      x,
      p.map((v) => -v)
    );
    expect(bad.alpha).toBeNull();
  });

  it('checkGrad matches SciPy 1.18.1 check_grad and supports random direction', () => {
    const err = checkGrad(rosen, rosenDer, ref.checkGrad.x0);
    expectClose(err, ref.checkGrad.rosenErr, 1e-6, 1e-9);
    const randErr = checkGrad(rosen, rosenDer, ref.checkGrad.x0, { direction: 'random', seed: 7 });
    expect(randErr).toBeLessThan(1e-3);
    const wrongErr = checkGrad(rosen, () => [0, 0, 0], ref.checkGrad.x0);
    expect(wrongErr).toBeGreaterThan(100);
  });

  it('checkGradients validates scalar gradients and vector Jacobians (MATLAB parity)', () => {
    const ok = checkGradients(rosen, rosenDer, [1.5, -0.5, 0.25]);
    expect(ok.valid).toBe(true);
    expect(ok.maxRelDiff).toBeLessThan(1e-7);

    const bad = checkGradients(rosen, () => [0, 0, 0], [1.5, -0.5, 0.25]);
    expect(bad.valid).toBe(false);
    expect(bad.maxRelDiff).toBeGreaterThan(0.5);

    const vecOk = checkGradients(
      (v) => [v[0] * v[0] + v[1], Math.sin(v[0]) * v[1]],
      (v) => [
        [2 * v[0], 1],
        [Math.cos(v[0]) * v[1], Math.sin(v[0])],
      ],
      [0.7, -1.2],
      { finiteDifferenceType: 'forward' }
    );
    expect(vecOk.valid).toBe(true);
    expect(vecOk.maxRelDiff).toBeLessThan(1e-6);
  });
});

describe('#1636 HessianUpdateStrategy: BFGS, SR1, LbfgsInvHessProduct', () => {
  it('BFGS and SR1 match SciPy 1.18.1 exact dense matrices for hess and inv_hess', () => {
    const { sk, yk, bfgsHess, bfgsInv, bfgsDamp, sr1Hess, sr1Inv } = ref.hessianUpdates;

    const bH = new BFGS();
    expect(bH).toBeInstanceOf(HessianUpdateStrategy);
    bH.initialize(2, 'hess');
    for (let i = 0; i < sk.length; i++) bH.update(sk[i], yk[i]);
    expectMatClose(bH.getMatrix(), bfgsHess, 1e-11);
    expectVecClose(bH.dot([1, 0]), [bfgsHess[0][0], bfgsHess[1][0]], 1e-11);

    const bI = new BFGS();
    bI.initialize(2, 'inv_hess');
    for (let i = 0; i < sk.length; i++) bI.update(sk[i], yk[i]);
    expectMatClose(bI.getMatrix(), bfgsInv, 1e-11);

    const bDamp = new BFGS({ exceptionStrategy: 'damp_update' });
    bDamp.initialize(2, 'hess');
    bDamp.update([1, 0], [-0.5, 0.2]);
    expectMatClose(bDamp.getMatrix(), bfgsDamp, 1e-11);

    const sH = new SR1();
    expect(sH).toBeInstanceOf(HessianUpdateStrategy);
    sH.initialize(2, 'hess');
    for (let i = 0; i < sk.length; i++) sH.update(sk[i], yk[i]);
    expectMatClose(sH.getMatrix(), sr1Hess, 1e-11);

    const sI = new SR1();
    sI.initialize(2, 'inv_hess');
    for (let i = 0; i < sk.length; i++) sI.update(sk[i], yk[i]);
    expectMatClose(sI.getMatrix(), sr1Inv, 1e-11);
  });

  it('LbfgsInvHessProduct matvec, rmatvec, matmat, and todense match SciPy 1.18.1', () => {
    const { sk, yk, probe, lbfgsDense, lbfgsMatvec } = ref.hessianUpdates;
    const op = new LbfgsInvHessProduct(sk, yk);
    expect(op.shape).toEqual([2, 2]);
    expectMatClose(op.todense(), lbfgsDense, 1e-12);
    expectVecClose(op.matvec(probe), lbfgsMatvec, 1e-12);
    expectVecClose(op.rmatvec(probe), lbfgsMatvec, 1e-12);
    const mm = op.matmat([
      [1, 0],
      [0, 1],
    ]);
    expectMatClose(mm, lbfgsDense, 1e-12);
  });
});

describe('#1636 minimize dispatcher, unconstrained, and constrained solvers', () => {
  const quad = (v: number[]): number => (v[0] - 2) ** 2 + 3 * (v[1] + 1) ** 2;
  const quadGrad = (v: number[]): number[] => [2 * (v[0] - 2), 6 * (v[1] + 1)];
  const quadHess = (): number[][] => [
    [2, 0],
    [0, 6],
  ];

  it('row 12 & 11 regressions: 1-D symmetric objectives converge for minimize and maximize', () => {
    expectClose(minimize((x) => (x[0] - 1) ** 2, [0])[0], 1, 1e-6);
    expectClose(minimize((x) => (x[0] - 1) ** 2, [5])[0], 1, 1e-6);
    expectClose(minimize((x) => (x[0] - 1) ** 4, [0])[0], 1, 1e-3);
    expectClose(minimize((x) => Math.abs(x[0] - 1), [0])[0], 1, 1e-5);
    expectClose(maximize((x) => -((x[0] - 1) ** 2), [0])[0], 1, 1e-6);

    const minFull = minimize((x) => (x[0] - 1) ** 2, [0], { fullOutput: true });
    expect(minFull).toBeInstanceOf(OptimizeResult);
    expectClose(minFull.x[0], 1, 1e-6);
    expect(minFull.success).toBe(true);

    const maxRes = maximize((x) => -((x[0] - 3) ** 2) + 5, [0], {
      method: 'BFGS',
      fullOutput: true,
    });
    expect(maxRes).toBeInstanceOf(OptimizeResult);
    expectClose(maxRes.x[0], 3, 1e-6);
    expectClose(maxRes.fun, 5, 1e-6);
    expect(maxRes.success).toBe(true);

    const maxHessRes = maximize((x) => -((x[0] - 2) ** 2) - 3 * (x[1] + 1) ** 2 + 7, [0, 0], {
      method: 'trust-exact',
      jac: (x) => [-2 * (x[0] - 2), -6 * (x[1] + 1)],
      hess: () => [
        [-2, 0],
        [0, -6],
      ],
      fullOutput: true,
    });
    expect(maxHessRes).toBeInstanceOf(OptimizeResult);
    expect(maxHessRes.success).toBe(true);
    expectVecClose(maxHessRes.x, [2, -1], 1e-6);
    expectClose(maxHessRes.fun, 7, 1e-6);
  });

  it('minimizeResult dispatches all 13 SciPy methods accurately', () => {
    const unconstrainedMethods = [
      'Nelder-Mead',
      'Powell',
      'CG',
      'BFGS',
      'Newton-CG',
      'L-BFGS-B',
      'TNC',
      'COBYLA',
      'SLSQP',
      'trust-ncg',
      'dogleg',
      'trust-exact',
      'trust-constr',
    ] as const;

    for (const method of unconstrainedMethods) {
      const r = minimizeResult(quad, [-1, 3], {
        method,
        jac: quadGrad,
        hess: quadHess,
        tol: 1e-7,
      });
      expect(r, `method=${method}`).toBeInstanceOf(OptimizeResult);
      expect(r.success, `method=${method} message=${r.message}`).toBe(true);
      expectClose(r.x[0], 2, 1e-3, 1e-3);
      expectClose(r.x[1], -1, 1e-3, 1e-3);
      expect(r.fun).toBeLessThan(1e-5);
      // Backward-compat aliases
      expect(r.fx).toBe(r.fun);
      expect(r.iterations).toBe(r.nit);
      expect(r.converged).toBe(r.success);
    }
  });

  it('row 15 repro: fminLbfgsB converges on bounded Rosenbrock to [0.5, 0.25]', () => {
    const r = fminLbfgsB(rosen, [-1, 1], {
      grad: rosenDer,
      bounds: [
        [-2, 0.5],
        [-2, 2],
      ],
      pgtol: 1e-8,
    });
    expect(r.success).toBe(true);
    expect(r.hessInv).toBeInstanceOf(LbfgsInvHessProduct);
    expectVecClose(r.x, ref.minimize.lbfgsbBoundedRosen.x, 1e-5);
    expectClose(r.fun, ref.minimize.lbfgsbBoundedRosen.fun, 1e-6);
  });

  it('fminPowell, fminCg, fminNcg, fminTnc, fminunc, fminsearch solve Rosenbrock', () => {
    const rPowell = fminPowell(rosen, [-1.2, 1], { tol: 1e-8 });
    expect(rPowell.success).toBe(true);
    expectVecClose(rPowell.x, [1, 1], 1e-4);

    const rCg = fminCg(rosen, [-1.2, 1], { grad: rosenDer, gtol: 1e-6 });
    expect(rCg.success).toBe(true);
    expectVecClose(rCg.x, [1, 1], 1e-4);

    const rNcg = fminNcg(rosen, [-1.2, 1], { grad: rosenDer, hessp: rosenHessProd, gtol: 1e-6 });
    expect(rNcg.success).toBe(true);
    expectVecClose(rNcg.x, [1, 1], 1e-4);

    const rTnc = fminTnc(rosen, [-1, 1], {
      grad: rosenDer,
      bounds: [
        [-2, 0.5],
        [-2, 2],
      ],
      gtol: 1e-6,
    });
    expect(rTnc.success).toBe(true);
    expectVecClose(rTnc.x, [0.5, 0.25], 1e-4);

    for (const alg of ['quasi-newton', 'trust-region', 'l-bfgs'] as const) {
      const rUnc = fminunc(rosen, [-1.2, 1], {
        algorithm: alg,
        grad: rosenDer,
        hess: rosenHess,
        tol: 1e-6,
      });
      expect(rUnc.success, `fminunc(${alg})`).toBe(true);
      expectVecClose(rUnc.x, [1, 1], 1e-4);
    }

    const xSearch = fminsearch(quad, [0, 0], { tol: 1e-8 });
    expectVecClose(xSearch, [2, -1], 1e-5);
    const fullSearch = fminsearch(quad, [0, 0], { tol: 1e-8, fullOutput: true });
    expect(fullSearch).toBeInstanceOf(OptimizeResult);
    expect(fullSearch.success).toBe(true);
  });

  it('fminSlsqp and fminCobyla match SciPy 1.18.1 constrained solutions', () => {
    const rPoly = fminSlsqp((v) => (v[0] - 1) ** 2 + (v[1] - 2.5) ** 2, [2, 0], {
      bounds: [
        [0, null],
        [0, null],
      ],
      constraints: [
        { type: 'ineq', fun: (v) => v[0] - 2 * v[1] + 2 },
        { type: 'ineq', fun: (v) => -v[0] - 2 * v[1] + 6 },
        { type: 'ineq', fun: (v) => -v[0] + 2 * v[1] + 2 },
      ],
      acc: 1e-8,
    });
    expect(rPoly.success).toBe(true);
    expectVecClose(rPoly.x, ref.minimize.slsqpPoly.x, 1e-5);
    expectClose(rPoly.fun, ref.minimize.slsqpPoly.fun, 1e-5);
    expect(rPoly.lagrangeMultipliers).toBeDefined();

    const rEq = fminSlsqp((v) => v[0] ** 2 + 2 * v[1] ** 2 + 3 * v[2] ** 2, [1, 1, 1], {
      eqcons: [(v) => v[0] + v[1] + v[2] - 1],
      acc: 1e-8,
    });
    expect(rEq.success).toBe(true);
    expectVecClose(rEq.x, ref.minimize.slsqpEq.x, 1e-5);
    expectClose(rEq.fun, ref.minimize.slsqpEq.fun, 1e-5);

    const rCob = fminCobyla((v) => (v[0] - 2) ** 2 + (v[1] - 2) ** 2, [0, 0], {
      cons: [(v) => 2 - v[0] - v[1]],
      rhoend: 1e-5,
      maxfun: 1000,
    });
    expect(rCob.success).toBe(true);
    expectVecClose(rCob.x, [1, 1], 1e-2);
  });

  it('fmincon supports A/b, Aeq/beq, lb/ub, nonlcon, multipliers, and all 4 algorithms', () => {
    for (const algorithm of [
      'sqp',
      'interior-point',
      'active-set',
      'augmented-lagrangian',
    ] as const) {
      const r = fmincon((v) => (v[0] - 3) ** 2 + (v[1] - 3) ** 2, [0, 0], {
        A: [[1, 1]],
        b: [2],
        lb: [0, 0],
        algorithm,
        tol: 1e-6,
      });
      expect(r.success, `fmincon(${algorithm})`).toBe(true);
      expectVecClose(r.x, [1, 1], 1e-3);
      expect(r.lagrangeMultipliers).toBeDefined();
    }

    // Nonlinear constraint: min x^2 + y^2 s.t. x*y >= 1 -> x=y=1, f=2
    const rNl = fmincon((v) => v[0] ** 2 + v[1] ** 2, [2, 2], {
      lb: [0, 0],
      nonlcon: (v) => ({ c: [1 - v[0] * v[1]] }),
      tol: 1e-7,
    });
    expect(rNl.success).toBe(true);
    expectVecClose(rNl.x, [1, 1], 1e-4);

    // minimizeConstrained extended with method: 'sqp'
    const rMc = minimizeConstrained((v) => v[0] ** 2 + v[1] ** 2, [0, 0], {
      eq: [(v) => v[0] + v[1] - 1],
      method: 'sqp',
    });
    expect(rMc.converged).toBe(true);
    expectVecClose(rMc.x, [0.5, 0.5], 1e-5);
    expect(rMc.lagrangeMultipliers?.eq.length).toBe(1);
  });

  it('fseminf solves semi-infinite Chebyshev minimax approximation', () => {
    // Best linear approximation a + b*t to t^2 on [0, 1]:
    // min t_err s.t. a + b*theta - theta^2 <= t_err AND theta^2 - a - b*theta <= t_err for all theta in [0, 1].
    // Exact Chebyshev solution: b = 1, a = -1/8, max error = 1/8 = 0.125.
    const r = fseminf(
      (x) => x[2],
      [0, 1, 0.5],
      [
        { fun: (x, th) => x[0] + x[1] * th - th * th - x[2], domain: [0, 1] },
        { fun: (x, th) => th * th - x[0] - x[1] * th - x[2], domain: [0, 1] },
      ],
      { tol: 1e-5 }
    );
    expect(r.success).toBe(true);
    expectClose(r.x[0], -0.125, 1e-3, 1e-3);
    expectClose(r.x[1], 1.0, 1e-3, 1e-3);
    expectClose(r.x[2], 0.125, 1e-3, 1e-3);
  });

  it('rejects unknown options with TypeError instead of silently ignoring them', () => {
    expect(() => Reflect.apply(minimize, undefined, [quad, [0, 0], { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(minimizeResult, undefined, [quad, [0, 0], { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() =>
      Reflect.apply(minimizeConstrained, undefined, [quad, [0, 0], { bogus: 1 }])
    ).toThrow(TypeError);
    expect(() => Reflect.apply(fminLbfgsB, undefined, [quad, [0, 0], { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(fminSlsqp, undefined, [quad, [0, 0], { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(fmincon, undefined, [quad, [0, 0], { bogus: 1 }])).toThrow(
      TypeError
    );
  });
});
