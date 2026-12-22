/**
 * Differential and edge-case tests for Issue #1633 (FN-NUM-1):
 * `riddersDerivative` (any-order Ridders extrapolation), `differentiate`,
 * `differentiateJacobian`, `differentiateHessian` (SciPy `scipy.differentiate`),
 * and `DenseOutput`, `HermiteDenseOutput`, `PolynomialDenseOutput`, `OdeSolution`
 * (SciPy `scipy.integrate.DenseOutput` / `OdeSolution`).
 *
 * Reference values pinned from SciPy 1.18.1 via `./generate-ref-fixtures.py`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import {
  DenseOutput,
  differentiate,
  differentiateHessian,
  differentiateJacobian,
  HermiteDenseOutput,
  OdeSolution,
  PolynomialDenseOutput,
  riddersDerivative,
} from '../../../src/index.js';

interface RefFixture {
  differentiate: {
    sin_0p5: number;
    exp_arr: number[];
    log_fwd: number;
    log_bwd: number;
    jacobian: number[][];
    hessian: number[][];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./parity-1633-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectRelClose(actual: number, expected: number, relTol = 1e-8, absTol = 1e-10): void {
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(bound);
}

describe('#1633 numerical differentiation and DenseOutput / OdeSolution', () => {
  describe('riddersDerivative (any-order Ridders extrapolation)', () => {
    it('computes 1st through 5th derivatives accurately with central and one-sided stencils', () => {
      const d1 = riddersDerivative(Math.sin, 0.5);
      expect(d1.converged).toBe(true);
      expectRelClose(d1.value, Math.cos(0.5), 1e-12);
      expect(d1.nfev).toBeGreaterThan(0);

      const d2 = riddersDerivative(Math.sin, 0.5, { order: 2 });
      expect(d2.converged).toBe(true);
      expectRelClose(d2.value, -Math.sin(0.5), 1e-10);

      const d3 = riddersDerivative(Math.exp, 1, { order: 3 });
      expect(d3.converged).toBe(true);
      expectRelClose(d3.value, Math.E, 1e-9);

      const d4 = riddersDerivative(Math.exp, 1, { order: 4, tol: 1e-7 });
      expectRelClose(d4.value, Math.E, 1e-7);

      const d5 = riddersDerivative((x) => x ** 5 + 3 * x ** 3, 2, { order: 5, tol: 1e-6 });
      expectRelClose(d5.value, 120, 1e-6);

      // Forward and backward one-sided stencils (e.g. near domain boundary x = 0 for sqrt(x+1))
      const fwd = riddersDerivative((x) => Math.log(1 + x), 0, { direction: 1 });
      expect(fwd.converged).toBe(true);
      expectRelClose(fwd.value, 1, 1e-10);

      const bwd = riddersDerivative((x) => Math.exp(2 * x), 1, { direction: -1 });
      expect(bwd.converged).toBe(true);
      expectRelClose(bwd.value, 2 * Math.exp(2), 1e-9);
    });

    it('handles non-finite x and rejects invalid options and types', () => {
      const nanRes = riddersDerivative(Math.sin, NaN);
      expect(nanRes.value).toBeNaN();
      expect(nanRes.converged).toBe(false);

      expect(() => riddersDerivative(Math.sin, 0, { order: 0 })).toThrow(RangeError);
      expect(() => riddersDerivative(Math.sin, 0, { h: 0 })).toThrow(RangeError);
      expect(() => riddersDerivative(Math.sin, 0, { stepFactor: 1 })).toThrow(RangeError);
      expect(() => riddersDerivative(Math.sin, 0, { maxIter: 1 })).toThrow(RangeError);
      expect(() => invokeRuntime(riddersDerivative, 'bad', 0)).toThrow(TypeError);
      expect(() => invokeRuntime(riddersDerivative, Math.sin, '0')).toThrow(TypeError);
      expect(() => invokeRuntime(riddersDerivative, Math.sin, 0, { bogus: 1 })).toThrow(TypeError);
    });
  });

  describe('differentiate, differentiateJacobian, differentiateHessian (scipy.differentiate)', () => {
    it('matches SciPy 1.18.1 on scalar, array, one-sided, Jacobian, and Hessian', () => {
      const rSin = differentiate(Math.sin, 0.5);
      expect(rSin.success).toBe(true);
      expect(rSin.status).toBe(0);
      expect(rSin.x).toBe(0.5);
      expectRelClose(rSin.df, ref.differentiate.sin_0p5, 1e-12);

      const rArr = differentiate(Math.exp, [0, 0.5, 1, 2], { tolerances: { rtol: 1e-10 } });
      expect(rArr.df.length).toBe(4);
      for (let i = 0; i < 4; i++) {
        expect(rArr.success[i]).toBe(true);
        expectRelClose(rArr.df[i], ref.differentiate.exp_arr[i], 1e-10);
      }

      const rFwd = differentiate(Math.log, 1, { stepDirection: 1, initialStep: 0.25 });
      expect(rFwd.success).toBe(true);
      expectRelClose(rFwd.df, ref.differentiate.log_fwd, 1e-10);

      const rBwd = differentiate(Math.log, 1, { stepDirection: -1, initialStep: 0.25 });
      expect(rBwd.success).toBe(true);
      expectRelClose(rBwd.df, ref.differentiate.log_bwd, 1e-10);

      // Higher derivative order via n option
      const r2 = differentiate(Math.cos, 0.7, { n: 2, order: 4 });
      expect(r2.success).toBe(true);
      expectRelClose(r2.df, -Math.cos(0.7), 1e-9);

      // Jacobian matching SciPy
      const jac = differentiateJacobian(
        (x) => [x[0] * x[1] + Math.sin(x[0]), Math.exp(x[1]) * x[0] * x[0]],
        [1.2, 0.7]
      );
      expect(jac.success).toBe(true);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          expectRelClose(jac.df[i][j], ref.differentiate.jacobian[i][j], 1e-9);
        }
      }

      // Hessian matching SciPy
      const hes = differentiateHessian(
        (x) => Math.sin(x[0]) * Math.cos(x[1]) + x[0] * x[0] * x[1],
        [0.6, 0.8]
      );
      expect(hes.success).toBe(true);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          expectRelClose(hes.df[i][j], ref.differentiate.hessian[i][j], 1e-6);
        }
      }
    });

    it('rejects invalid options and wrong argument types', () => {
      expect(() => invokeRuntime(differentiate, 'bad', 1)).toThrow(TypeError);
      expect(() => invokeRuntime(differentiate, Math.sin, 'bad')).toThrow(TypeError);
      expect(() => invokeRuntime(differentiate, Math.sin, 1, { badOpt: 1 })).toThrow(TypeError);
      expect(() => differentiate(Math.sin, 1, { order: 0 })).toThrow(RangeError);
      expect(() => differentiate(Math.sin, 1, { initialStep: -1 })).toThrow(RangeError);
      expect(() => differentiate(Math.sin, 1, { stepFactor: 1 })).toThrow(RangeError);
      expect(() => differentiate(Math.sin, 1, { maxiter: 0 })).toThrow(RangeError);
      expect(() => invokeRuntime(differentiateJacobian, 'bad', [1])).toThrow(TypeError);
      expect(() => invokeRuntime(differentiateHessian, 'bad', [1])).toThrow(TypeError);
    });
  });

  describe('DenseOutput, HermiteDenseOutput, PolynomialDenseOutput, and OdeSolution', () => {
    it('evaluates HermiteDenseOutput and PolynomialDenseOutput at scalar and array times', () => {
      // Exact cubic y(t) = [t^3, t^2] on [0, 1]: y'(t) = [3t^2, 2t]
      const h = new HermiteDenseOutput(0, 1, [0, 0], [1, 1], [0, 0], [3, 2]);
      expect(h).toBeInstanceOf(DenseOutput);
      expect(h.tOld).toBe(0);
      expect(h.t).toBe(1);
      expect(h.tMin).toBe(0);
      expect(h.tMax).toBe(1);

      const mid = h.evaluate(0.5);
      expectRelClose(mid[0], 0.125, 1e-13);
      expectRelClose(mid[1], 0.25, 1e-13);

      const grid = h.evaluate([0, 0.25, 0.5, 1]);
      expect(grid.length).toBe(2); // shape (n_states, n_points)
      expect(grid[0].length).toBe(4);
      expectRelClose(grid[0][1], 0.25 ** 3, 1e-13);
      expectRelClose(grid[1][2], 0.25, 1e-13);
      expect(h.evaluate([])).toEqual([[], []]);

      // PolynomialDenseOutput: y(t) = yOld + h * (q0 * theta + q1 * theta^2)
      // On [1, 3] (h = 2): theta = (t - 1) / 2; y0 = [1], q = [[1, 2]] => y(2) = 1 + 2*(0.5 + 2*0.25) = 3
      const p = new PolynomialDenseOutput(1, 3, [1], [[1, 2]]);
      expect(p).toBeInstanceOf(DenseOutput);
      expectRelClose(p.evaluate(2)[0], 3, 1e-13);
      expectRelClose(p.evaluate(3)[0], 7, 1e-13);
    });

    it('builds continuous OdeSolution for forward, backward, zero-segment, and altSegment grids', () => {
      // Harmonic oscillator y' = [y1, -y0], exact solution [cos(t), -sin(t)]
      const ts = [0, 0.25, 0.5, 0.75, 1.0];
      const ys = ts.map((t) => [Math.cos(t), -Math.sin(t)]);
      const sol = OdeSolution.fromTrajectory(ts, ys, (_t, y) => [y[1], -y[0]]);

      expect(sol.tMin).toBe(0);
      expect(sol.tMax).toBe(1);
      expect(sol.nSegments).toBe(4);

      const q = sol.evaluate(0.6);
      expectRelClose(q[0], Math.cos(0.6), 1e-4);
      expectRelClose(q[1], -Math.sin(0.6), 1e-4);

      const multi = sol.evaluate([0.1, 0.6, 0.9]);
      expect(multi.length).toBe(2);
      expect(multi[0].length).toBe(3);
      expectRelClose(multi[0][2], Math.cos(0.9), 1e-4);

      // Backward (decreasing) time grid (h = 0.25 matches O(h^4)/384 < 1e-4 accuracy)
      const tsRev = [1.0, 0.75, 0.5, 0.25, 0.0];
      const ysRev = tsRev.map((t) => [Math.exp(-t)]);
      const fsRev = tsRev.map((t) => [-Math.exp(-t)]);
      const solRev = OdeSolution.fromTrajectory(tsRev, ysRev, fsRev);
      expect(solRev.ascending).toBe(false);
      expect(solRev.tMin).toBe(0);
      expect(solRev.tMax).toBe(1);
      expectRelClose(solRev.evaluate(0.375)[0], Math.exp(-0.375), 1e-4);

      // Exact cubic polynomial on a coarse backward grid is reproduced to machine precision
      const tsCub = [2.0, 1.0, 0.0];
      const solCub = OdeSolution.fromTrajectory(
        tsCub,
        tsCub.map((t) => [t * t * t]),
        tsCub.map((t) => [3 * t * t])
      );
      expectRelClose(solCub.evaluate(1.3)[0], 1.3 ** 3, 1e-13);

      // Zero-length segment [0, 0]
      const zInterp = new HermiteDenseOutput(0, 0, [5], [5], [0], [0]);
      const solZero = new OdeSolution([0, 0], [zInterp]);
      expect(solZero.evaluate(0)).toEqual([5]);

      // altSegment selects upper segment at interior breakpoint
      const left = new PolynomialDenseOutput(0, 1, [10], [[0]]);
      const right = new PolynomialDenseOutput(1, 2, [20], [[0]]);
      const sDefault = new OdeSolution([0, 1, 2], [left, right], false);
      const sAlt = new OdeSolution([0, 1, 2], [left, right], true);
      expect(sDefault.evaluate(1)).toEqual([10]);
      expect(sAlt.evaluate(1)).toEqual([20]);
    });

    it('rejects non-monotonic ts, mismatched lengths, and invalid types', () => {
      const h = new HermiteDenseOutput(0, 1, [0], [1], [1], [1]);
      expect(() => new OdeSolution([0, 2, 1], [h, h])).toThrow(RangeError);
      expect(() => new OdeSolution([0, 1, 2], [h])).toThrow(RangeError);
      expect(() => new HermiteDenseOutput(NaN, 1, [0], [1], [0], [1])).toThrow(RangeError);
      expect(() => new HermiteDenseOutput(0, 1, [0], [1, 2], [0], [1])).toThrow(RangeError);
      expect(() => invokeRuntime(h.evaluate.bind(h), 'bad')).toThrow(TypeError);
      expect(() => invokeRuntime(OdeSolution.fromTrajectory, [0], [[1]], [[1]])).toThrow(
        RangeError
      );
    });
  });
});
