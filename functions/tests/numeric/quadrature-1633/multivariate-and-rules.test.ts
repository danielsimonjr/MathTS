/**
 * Differential and edge-case tests for Issue #1633 (FN-NUM-1):
 * `fixedQuad`, `newtonCotes`, `lebedevRule`, `cubature`, `nquad`, `dblquad`/`tplquad`
 * (infinite bounds), `integral2`, `integral3`, `quad2d`, `qmcQuad`, `nsum`, and
 * `integralInterpolant` / `IntegralInterpolant`.
 *
 * Reference values pinned from SciPy 1.18.1 via `./generate-ref-fixtures.py`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import {
  cubature,
  dblquad,
  fixedQuad,
  Halton,
  integral2,
  integral3,
  integralInterpolant,
  IntegralInterpolant,
  LatinHypercube,
  lebedevRule,
  newtonCotes,
  nquad,
  nsum,
  qmcQuad,
  quad2d,
  Sobol,
  tplquad,
} from '../../../src/index.js';

interface LebedevEntry {
  degree: number;
  weight_sum: number;
  int_exp_x: number;
  int_poly: number;
  int_cos: number;
  points?: number[][];
  weights?: number[];
}

interface RefFixture {
  fixed_quad: Record<string, number>;
  newton_cotes: Record<string, [number[], number]>;
  lebedev_rule: Record<string, LebedevEntry>;
  cubature: {
    c2d_cos: number;
    c3d_gm: number;
    c2d_inf: number;
    c2d_vec: number[];
  };
  nquad: Record<string, number>;
  nsum: Record<string, number>;
}

const ref = JSON.parse(
  readFileSync(new URL('./parity-1633-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectRelClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-11): void {
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(bound);
}

describe('#1633 multivariate quadrature, fixed rules, QMC, nsum, and integralInterpolant', () => {
  describe('fixedQuad (scipy.integrate.fixed_quad)', () => {
    it('matches SciPy for any single-interval order n >= 1', () => {
      expectRelClose(
        fixedQuad((x) => 2 * x + 1, 0, 2, 1),
        ref.fixed_quad.n1,
        1e-12
      );
      expectRelClose(
        fixedQuad((x) => x ** 7 - 3 * x ** 4 + 2, 0, 1, 4),
        ref.fixed_quad.n4_deg7,
        1e-12
      );
      expectRelClose(fixedQuad(Math.sin, 0, Math.PI, 10), ref.fixed_quad.n10_sin, 1e-12);
      expectRelClose(
        fixedQuad((x) => Math.exp(-x) * Math.cos(5 * x), 0, 3, 20),
        ref.fixed_quad.n20_exp_cos,
        1e-12
      );
      // Reversed and equal bounds
      expectRelClose(fixedQuad(Math.sin, Math.PI, 0, 10), -ref.fixed_quad.n10_sin, 1e-12);
      expect(fixedQuad(Math.sin, 1, 1, 5)).toBe(0);
    });

    it('rejects non-finite limits, n < 1, and wrong types', () => {
      expect(() => fixedQuad(Math.sin, 0, Infinity, 5)).toThrow(RangeError);
      expect(() => fixedQuad(Math.sin, 0, 1, 0)).toThrow(RangeError);
      expect(() => fixedQuad(Math.sin, 0, 1, 2.5)).toThrow(RangeError);
      expect(() => invokeRuntime(fixedQuad, 'not-fn', 0, 1, 5)).toThrow(TypeError);
      expect(() => invokeRuntime(fixedQuad, Math.sin, '0', 1, 5)).toThrow(TypeError);
    });
  });

  describe('newtonCotes (scipy.integrate.newton_cotes)', () => {
    it('matches SciPy on equal orders 1..15 and unequally spaced positions', () => {
      for (const n of [1, 2, 4, 8, 14, 15]) {
        const [refW, refB] = ref.newton_cotes[`equal_${n}`];
        const actual = newtonCotes(n, true);
        expect(actual.weights.length).toBe(refW.length);
        for (let i = 0; i < refW.length; i++) {
          expectRelClose(actual.weights[i], refW[i], 1e-10, 1e-11);
        }
        // For N <= 14 SciPy uses an exact rational table; for N = 15 SciPy's float64 Vandermonde
        // loses ~6 digits (~2e-6 rel err), whereas our Peano nodal integral matches the exact rational.
        if (n <= 14) {
          expectRelClose(actual.errorCoeff, refB, 1e-12, 1e-13);
        } else {
          expectRelClose(actual.errorCoeff, refB, 1e-5, 1e-8);
          expectRelClose(actual.errorCoeff, -6.428992862647135e-3, 1e-11, 1e-13);
        }
      }

      const [refW2, refB2] = ref.newton_cotes.unequal_2;
      const u2 = newtonCotes([0, 0.5, 2]);
      for (let i = 0; i < refW2.length; i++) expectRelClose(u2.weights[i], refW2[i], 1e-12);
      expectRelClose(u2.errorCoeff, refB2, 1e-12);

      const [refW3, refB3] = ref.newton_cotes.unequal_3;
      const u3 = newtonCotes([0, 0.25, 1.5, 3]);
      for (let i = 0; i < refW3.length; i++) expectRelClose(u3.weights[i], refW3[i], 1e-11);
      expectRelClose(u3.errorCoeff, refB3, 1e-11);

      // Equal flag with array input
      const eqArr = newtonCotes([0, 0.1, 2], true);
      expectRelClose(eqArr.weights[1], 4 / 3, 1e-12);
    });

    it('rejects invalid orders, invalid endpoints, duplicate positions, and wrong types', () => {
      expect(() => newtonCotes(0)).toThrow(RangeError);
      expect(() => newtonCotes([0])).toThrow(RangeError);
      expect(() => newtonCotes([0, 1, 3])).toThrow(RangeError);
      expect(() => newtonCotes([0, 0, 2])).toThrow(RangeError);
      expect(() => invokeRuntime(newtonCotes, 'bad')).toThrow(TypeError);
      expect(() => invokeRuntime(newtonCotes, [0, NaN, 2])).toThrow(TypeError);
    });
  });

  describe('lebedevRule (scipy.integrate.lebedev_rule)', () => {
    it('matches SciPy 1.18.1 across orders 3..131 (degrees, weight sum, sphere integrals, coordinates)', () => {
      for (const [orderStr, expected] of Object.entries(ref.lebedev_rule)) {
        const order = Number(orderStr);
        const {
          points: [xs, ys, zs],
          weights,
        } = lebedevRule(order);
        expect(weights.length).toBe(expected.degree);
        expect(xs.length).toBe(expected.degree);
        expect(ys.length).toBe(expected.degree);
        expect(zs.length).toBe(expected.degree);

        let wSum = 0;
        let intExp = 0;
        let intPoly = 0;
        let intCos = 0;
        for (let i = 0; i < weights.length; i++) {
          // Every point lies on the unit sphere
          expect(xs[i] * xs[i] + ys[i] * ys[i] + zs[i] * zs[i]).toBeCloseTo(1, 13);
          wSum += weights[i];
          intExp += weights[i] * Math.exp(xs[i]);
          intPoly += weights[i] * xs[i] ** 4 * ys[i] ** 2 * zs[i] ** 2;
          intCos += weights[i] * Math.cos(xs[i] + 2 * ys[i] - 3 * zs[i]);
        }
        expectRelClose(wSum, expected.weight_sum, 1e-13);
        expectRelClose(intExp, expected.int_exp_x, 1e-13);
        expectRelClose(intPoly, expected.int_poly, 1e-12, 1e-13);
        expectRelClose(intCos, expected.int_cos, 1e-12, 1e-13);

        // Exact point-by-point coordinate and weight check on pinned orders 3, 7, 11
        if (expected.points && expected.weights) {
          for (let i = 0; i < expected.weights.length; i++) {
            expectRelClose(xs[i], expected.points[0][i], 1e-14, 1e-14);
            expectRelClose(ys[i], expected.points[1][i], 1e-14, 1e-14);
            expectRelClose(zs[i], expected.points[2][i], 1e-14, 1e-14);
            expectRelClose(weights[i], expected.weights[i], 1e-14, 1e-14);
          }
        }
      }
    });

    it('rejects unavailable orders and non-integers', () => {
      expect(() => lebedevRule(4)).toThrow(RangeError);
      expect(() => lebedevRule(133)).toThrow(RangeError);
      expect(() => lebedevRule(3.5)).toThrow(TypeError);
      expect(() => invokeRuntime(lebedevRule, '7')).toThrow(TypeError);
    });
  });

  describe('cubature (scipy.integrate.cubature)', () => {
    it('matches SciPy on 2-D GK21, 3-D Genz-Malik, infinite bounds, vector output, and points', () => {
      const r2d = cubature((x) => Math.cos(x[0]) + Math.cos(x[1]), [0, 0], [1, 1]);
      expect(r2d.converged).toBe(true);
      expect(r2d.status).toBe('converged');
      expectRelClose(r2d.value, ref.cubature.c2d_cos, 1e-9);

      const r3d = cubature(
        (x) => Math.exp(-(x[0] * x[0] + x[1] * x[1] + x[2] * x[2])),
        [0, 0, 0],
        [1, 1, 1],
        { rule: 'genz-malik', rtol: 1e-8 }
      );
      expect(r3d.converged).toBe(true);
      expectRelClose(r3d.value, ref.cubature.c3d_gm, 1e-8);

      const rInf = cubature((x) => Math.exp(-x[0] - x[1]), [0, 0], [Infinity, Infinity], {
        rule: 'gk15',
      });
      expect(rInf.converged).toBe(true);
      expectRelClose(rInf.value, ref.cubature.c2d_inf, 1e-8);

      const rVec = cubature((x) => [x[0] * x[1], x[0] * x[0] + x[1] * x[1]], [0, 0], [1, 2]);
      expect(rVec.converged).toBe(true);
      const vecVal = rVec.value as number[];
      expectRelClose(vecVal[0], ref.cubature.c2d_vec[0], 1e-9);
      expectRelClose(vecVal[1], ref.cubature.c2d_vec[1], 1e-9);

      // Breakpoints & vectorized batch mode & zero-width degenerate box
      const rPts = cubature((x) => Math.abs(x[0] - 0.5), [0], [1], { points: [[0.5]] });
      expectRelClose(rPts.value, 0.25, 1e-10);

      const rBatch = cubature((xs) => xs.map((p) => p[0] * p[1]), [0, 0], [1, 2], {
        vectorized: true,
        rule: 'gk15',
      });
      expectRelClose(rBatch.value as number, 1, 1e-10);

      const rZero = cubature((x) => x[0] + x[1], [0, 1], [0, 2]);
      expect(rZero.value).toBe(0);
      expect(rZero.converged).toBe(true);
    });

    it('rejects invalid bounds, rules, and types', () => {
      expect(() => cubature((x) => x[0], [], [])).toThrow(RangeError);
      expect(() => cubature((x) => x[0], [0], [1, 2])).toThrow(RangeError);
      expect(() => cubature((x) => x[0], [0], [1], { rule: 'genz-malik' })).toThrow(RangeError);
      expect(() => invokeRuntime(cubature, 'bad', [0], [1])).toThrow(TypeError);
      expect(() => invokeRuntime(cubature, (x: number[]) => x[0], [0], [1], { bad: 1 })).toThrow(
        TypeError
      );
    });
  });

  describe('nquad, integral2, integral3, quad2d, and dblquad/tplquad infinite bounds', () => {
    it('matches SciPy nquad and MATLAB integral2/integral3/quad2d argument orders', () => {
      const rTri = nquad((y, x) => x * y, [(x) => [0, x], [0, 1]]);
      expect(rTri.converged).toBe(true);
      expectRelClose(rTri.value, ref.nquad.triangle, 1e-9);

      const rBox = nquad(
        (z, y, x) => x * y * z,
        [
          [0, 1],
          [0, 2],
          [0, 3],
        ],
        [{ tol: 1e-9 }, { tol: 1e-9 }, { tol: 1e-9 }]
      );
      expect(rBox.converged).toBe(true);
      expectRelClose(rBox.value, ref.nquad.box3d, 1e-9);

      const rInf = nquad(
        (y, x) => Math.exp(-x - 2 * y),
        [
          [0, Infinity],
          [0, Infinity],
        ]
      );
      expect(rInf.converged).toBe(true);
      expectRelClose(rInf.value, ref.nquad.semi_inf_2d, 1e-8);

      // MATLAB f(x, y) order: asymmetric integrand x^2 * y proves order is (x, y) not (y, x)!
      // ∫_0^1 ∫_0^x x^2 * y dy dx = ∫_0^1 (x^4 / 2) dx = 1/10 = 0.1
      const i2 = integral2(
        (x, y) => x * x * y,
        0,
        1,
        0,
        (x) => x,
        { relTol: 1e-10 }
      );
      expect(i2.converged).toBe(true);
      expectRelClose(i2.value, 0.1, 1e-9);

      const q2 = quad2d(
        (x, y) => x * x * y,
        0,
        1,
        0,
        (x) => x
      );
      expectRelClose(q2.value, 0.1, 1e-9);

      // MATLAB f(x, y, z) order: ∫_0^1 ∫_0^x ∫_0^y x * y * z dz dy dx = 1/48
      const i3 = integral3(
        (x, y, z) => x * y * z,
        0,
        1,
        0,
        (x) => x,
        0,
        (_x, y) => y
      );
      expect(i3.converged).toBe(true);
      expectRelClose(i3.value, 1 / 48, 1e-9);

      // dblquad / tplquad infinite bounds
      expectRelClose(
        dblquad((y, x) => Math.exp(-x - 2 * y), 0, Infinity, 0, Infinity).value,
        0.5,
        1e-8
      );
      expectRelClose(
        tplquad((z, y, x) => Math.exp(-x - y - z), 0, Infinity, 0, Infinity, 0, Infinity).value,
        1,
        1e-7
      );

      expect(() => nquad(() => 1, [])).toThrow(RangeError);
      expect(() => invokeRuntime(integral2, 'bad', 0, 1, 0, 1)).toThrow(TypeError);
      expect(() => invokeRuntime(integral3, 'bad', 0, 1, 0, 1, 0, 1)).toThrow(TypeError);
      expect(() => invokeRuntime(quad2d, 'bad', 0, 1, 0, 1)).toThrow(TypeError);
    });
  });

  describe('qmcQuad (scipy.integrate.qmc_quad)', () => {
    it('integrates 1-D, 2-D, reversed bounds, custom engines, and log mode accurately', () => {
      const r1 = qmcQuad((x) => Math.sin(Math.PI * x[0]), 0, 1, {
        nEstimates: 8,
        nPoints: 1024,
        seed: 42,
      });
      expectRelClose(r1.integral, 2 / Math.PI, 1e-3);
      expect(r1.standardError).toBeGreaterThanOrEqual(0);
      expect(r1.standardError).toBeLessThan(1e-2);

      const r2 = qmcQuad((x) => x[0] * x[0] + x[1] * x[1], [0, 0], [1, 1], {
        qrng: 'sobol',
        nEstimates: 4,
        nPoints: 512,
        seed: 7,
      });
      expectRelClose(r2.integral, 2 / 3, 2e-3);

      // Custom QMCEngine instances (Halton, Sobol, LHS)
      const rCustom = qmcQuad((x) => x[0] * x[1], [0, 0], [2, 3], {
        qrng: new Halton(2, { scramble: true, seed: 11 }),
        nEstimates: 4,
        nPoints: 512,
        seed: 11,
      });
      expectRelClose(rCustom.integral, 9, 5e-3);

      const rLhs = qmcQuad((x) => x[0], [0], [2], {
        qrng: new LatinHypercube(1, { seed: 3 }),
        nEstimates: 4,
        nPoints: 256,
        seed: 3,
      });
      expectRelClose(rLhs.integral, 2, 1e-2);

      // Reversed bounds flip sign
      const rRev = qmcQuad((x) => x[0], [1], [0], { nEstimates: 2, nPoints: 256, seed: 5 });
      expectRelClose(rRev.integral, -0.5, 5e-3);

      // Zero volume
      expect(qmcQuad((x) => x[0], [1], [1]).integral).toBe(0);

      // Log-space integration: ∫_0^1 exp(-x) dx = 1 - 1/e
      const rLog = qmcQuad((x) => -x[0], 0, 1, {
        log: true,
        nEstimates: 4,
        nPoints: 512,
        seed: 9,
      });
      expectRelClose(rLog.integral, Math.log(1 - Math.exp(-1)), 2e-3);

      // Validation errors
      expect(() => qmcQuad((x) => x[0], [0], [1], { qrng: new Sobol(2) })).toThrow(RangeError);
      expect(() => qmcQuad((x) => x[0], [1], [0], { log: true })).toThrow(RangeError);
      expect(() => qmcQuad((x) => x[0], [0], [Infinity])).toThrow(RangeError);
      expect(() => invokeRuntime(qmcQuad, 'bad', [0], [1])).toThrow(TypeError);
      expect(() => invokeRuntime(qmcQuad, (x: number[]) => x[0], [0], [1], { bad: 1 })).toThrow(
        TypeError
      );
    });
  });

  describe('nsum (scipy.integrate.nsum)', () => {
    it('matches SciPy 1.18.1 on finite, large finite, infinite, stepped, and log-mode series', () => {
      const z2 = nsum((k) => 1 / (k * k), 1, Infinity);
      expect(z2.converged).toBe(true);
      expectRelClose(z2.sum, ref.nsum.zeta2, 1e-10);

      const z3 = nsum((k) => 1 / (k * k * k), 1, Infinity);
      expect(z3.converged).toBe(true);
      expectRelClose(z3.sum, ref.nsum.zeta3, 1e-10);

      const lor = nsum((k) => 1 / (k * k + 1), 1, Infinity);
      expect(lor.converged).toBe(true);
      expectRelClose(lor.sum, ref.nsum.lorentz_series, 1e-10);

      const expHalf = nsum((k) => Math.exp(-k), 0, Infinity, { step: 0.5 });
      expect(expHalf.converged).toBe(true);
      expectRelClose(expHalf.sum, ref.nsum.exp_step_half, 1e-10);

      const largeFin = nsum((k) => 1 / (k * k), 1, 100000);
      expect(largeFin.converged).toBe(true);
      expectRelClose(largeFin.sum, ref.nsum.finite_large, 1e-10);

      const logZ2 = nsum((k) => -2 * Math.log(k), 1, Infinity, { log: true });
      expect(logZ2.converged).toBe(true);
      expectRelClose(logZ2.sum, ref.nsum.log_zeta2, 1e-9);

      // Short finite exact sum & empty range b < a
      expect(nsum((k) => k, 1, 100).sum).toBe(5050);
      expect(nsum((k) => k, 5, 2).sum).toBe(0);
    });

    it('rejects invalid bounds, step, and unknown options', () => {
      expect(() => nsum((k) => k, Infinity, Infinity)).toThrow(RangeError);
      expect(() => nsum((k) => k, NaN, 10)).toThrow(RangeError);
      expect(() => nsum((k) => k, 1, 10, { step: 0 })).toThrow(RangeError);
      expect(() => invokeRuntime(nsum, 'bad', 1, 10)).toThrow(TypeError);
      expect(() => invokeRuntime(nsum, (k: number) => k, 1, 10, { unknown: true })).toThrow(
        TypeError
      );
    });
  });

  describe('integralInterpolant (MATLAB R2026b)', () => {
    it('evaluates scalar, array, sub-interval, derivative, waypoints, and reversed bounds accurately', () => {
      const F = integralInterpolant(Math.sin, 0, Math.PI);
      expect(F).toBeInstanceOf(IntegralInterpolant);
      expectRelClose(F.total, 2, 1e-12);
      expectRelClose(F.evaluate(0), 0, 1e-12);
      expectRelClose(F.evaluate(Math.PI / 2), 1, 1e-11);
      expectRelClose(F.evaluate(Math.PI), 2, 1e-11);
      const pts = F.evaluate([0, Math.PI / 3, Math.PI / 2, Math.PI]);
      expectRelClose(pts[1], 1 - Math.cos(Math.PI / 3), 1e-11);
      expectRelClose(F.integrate(Math.PI / 4, (3 * Math.PI) / 4), Math.SQRT2, 1e-11);
      expectRelClose(F.derivative(Math.PI / 6), 0.5, 1e-11);

      // Waypoints at kink |x - 0.3|
      const G = integralInterpolant((x) => Math.abs(x - 0.3), 0, 1, { waypoints: [0.3] });
      expectRelClose(G.evaluate(0.3), 0.045, 1e-12);
      expectRelClose(G.evaluate(1), 0.29, 1e-12);

      // Reversed bounds [pi, 0]: F(x) = ∫_pi^x sin(t) dt = -1 - cos(x)
      const R = integralInterpolant(Math.sin, Math.PI, 0);
      expectRelClose(R.total, -2, 1e-11);
      expectRelClose(R.evaluate(Math.PI), 0, 1e-11);
      expectRelClose(R.evaluate(0), -2, 1e-11);

      // Zero width & NaN query & out-of-range errors
      const Z = integralInterpolant(Math.sin, 1, 1);
      expect(Z.evaluate(1)).toBe(0);
      expect(F.evaluate(NaN)).toBeNaN();
      expect(() => F.evaluate(-0.1)).toThrow(RangeError);
      expect(() => F.derivative(4)).toThrow(RangeError);
      expect(() => integralInterpolant(Math.sin, 0, Infinity)).toThrow(RangeError);
      expect(() => invokeRuntime(integralInterpolant, 'bad', 0, 1)).toThrow(TypeError);
    });
  });
});
