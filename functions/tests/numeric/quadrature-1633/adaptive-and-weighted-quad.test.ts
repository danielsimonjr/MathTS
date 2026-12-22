/**
 * Differential and edge-case tests for Issue #1633 (FN-NUM-1):
 * `quad`, `nintegrate`, `quadVec`, `integral`, `quadgk`, and `tanhSinh` with
 * infinite limits, breakpoints/waypoints, SciPy QUADPACK weights, `fullOutput`,
 * array-valued integrands, and strict option-key validation.
 *
 * Reference values pinned from SciPy 1.18.1 via `./generate-ref-fixtures.py`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Unit } from '@danielsimonjr/mathts-core';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { integral, nintegrate, quad, quadgk, quadVec, tanhSinh } from '../../../src/index.js';

interface RefFixture {
  versions: { numpy: string; scipy: string; sympy: string; mpmath: string };
  quad: Record<string, number>;
  quad_vec: {
    vec_finite: number[];
    mat_finite: number[][];
    vec_inf: number[];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./parity-1633-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectRelClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-11): void {
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(bound);
}

describe('#1633 adaptive quadrature: quad, quadVec, integral, quadgk, tanhSinh', () => {
  it('records pinned NumPy/SciPy/SymPy/mpmath reference versions', () => {
    expect(ref.versions.scipy).toBe('1.18.1');
    expect(ref.versions.numpy).toBe('2.5.5');
  });

  describe('quad infinite bounds, breakpoints, fullOutput, and strict option validation', () => {
    it('matches SciPy on infinite integration limits', () => {
      expectRelClose(quad((x) => Math.exp(-x * x), -Infinity, Infinity).value, ref.quad.gauss_inf);
      expectRelClose(quad((x) => Math.exp(-x), 0, Infinity).value, ref.quad.exp_pos_inf);
      expectRelClose(quad((x) => 1 / (1 + x * x), -Infinity, Infinity).value, ref.quad.lorentz_inf);
      expectRelClose(quad(Math.exp, -Infinity, 0).value, ref.quad.exp_neg_inf);
      expectRelClose(quad((x) => Math.exp(-x), Infinity, 0).value, -ref.quad.exp_pos_inf);
    });

    it('handles interior breakpoints via points and waypoints', () => {
      const r1 = quad((x) => Math.abs(x - 0.3), 0, 1, { points: [0.3] });
      expect(r1.converged).toBe(true);
      expectRelClose(r1.value, ref.quad.points_abs, 1e-12);

      const r2 = quad((x) => 1 / Math.sqrt(Math.abs(x - 0.5)), 0, 1, { points: [0.5] });
      expect(r2.converged).toBe(true);
      expectRelClose(r2.value, ref.quad.points_interior_sing, 1e-6);

      // waypoints alias works identically, including on infinite intervals
      const r3 = quad((x) => Math.exp(-Math.abs(x)), -Infinity, Infinity, { waypoints: [0] });
      expect(r3.converged).toBe(true);
      expectRelClose(r3.value, 2, 1e-10);
    });

    it('returns neval and subdivisions when fullOutput is true, and keeps default keys unchanged', () => {
      const plain = quad(Math.sin, 0, Math.PI);
      expect(Object.keys(plain).sort()).toEqual(['converged', 'error', 'value']);

      const full = quad(Math.sin, 0, Math.PI, { fullOutput: true, limit: 100 });
      expect(full.converged).toBe(true);
      expectRelClose(full.value, 2, 1e-12);
      expect(typeof full.neval).toBe('number');
      expect(full.neval).toBeGreaterThan(0);
      expect(typeof full.subdivisions).toBe('number');
      expect(full.subdivisions).toBeGreaterThanOrEqual(1);
    });

    it('supports array-valued integrands automatically and with arrayValued: true', () => {
      const auto = quad((x) => [x, x * x], 0, 1);
      expect(auto.converged).toBe(true);
      expectRelClose(auto.value[0], 0.5, 1e-12);
      expectRelClose(auto.value[1], 1 / 3, 1e-12);

      const explicit = quad((x) => [Math.sin(x), Math.cos(x)], 0, Math.PI / 2, {
        arrayValued: true,
      });
      expect(explicit.converged).toBe(true);
      expectRelClose(explicit.value[0], 1, 1e-12);
      expectRelClose(explicit.value[1], 1, 1e-12);
    });

    it('rejects unknown option keys and invalid types with clear TypeError / RangeError', () => {
      // Unknown option keys must never be silently ignored
      expect(() => invokeRuntime(quad, (x: number) => x, 0, 1, { bogusOption: 123 })).toThrow(
        TypeError
      );
      expect(() => quad(() => 1, 0, 1, { weight: 'cos' })).toThrow(TypeError); // missing wvar
      expect(() => invokeRuntime(quad, () => 1, 0, 1, { weight: 'invalid', wvar: 1 })).toThrow(
        TypeError
      );
      expect(() => quad(() => 1, 0, 1, { wvar: 1 })).toThrow(TypeError);
      expect(() => quad(() => 1, 0, 1, { points: [0.5], waypoints: [0.5] })).toThrow(TypeError);
      expect(() => invokeRuntime(quad, 'not-a-fn', 0, 1)).toThrow(TypeError);
      expect(() => quad((x) => x, 0, 1, { limit: 0 })).toThrow(RangeError);
      expect(() => quad((x) => x, 0, 1, { points: [NaN] })).toThrow(RangeError);
      expect(() => quad((x) => x, Infinity, Infinity)).toThrow(RangeError);
      expect(() => quad((x) => x, NaN, 1)).toThrow(RangeError);
    });

    it('preserves Unit support alongside new options', () => {
      const r = quad((_t) => new Unit(2, 'm/s'), new Unit(0, 's'), new Unit(3, 's'), {
        fullOutput: true,
      });
      expect(r.converged).toBe(true);
      expect(r.value instanceof Unit).toBe(true);
      if (r.value instanceof Unit) {
        expectRelClose(Number(r.value.toNumeric('m')), 6, 1e-10);
      }
    });
  });

  describe('quad QUADPACK weights: cos, sin, alg, alg-loga, alg-logb, alg-log, cauchy', () => {
    it('matches SciPy on oscillatory cos and sin weights (low and high frequency)', () => {
      expectRelClose(quad(() => 1, 0, 1, { weight: 'cos', wvar: 1 }).value, ref.quad.weight_cos_1);
      expectRelClose(
        quad(Math.exp, 0, 2, { weight: 'cos', wvar: 10 }).value,
        ref.quad.weight_cos_10
      );
      expectRelClose(
        quad((x) => 1 / (1 + x * x), 0, 1, { weight: 'cos', wvar: 100 }).value,
        ref.quad.weight_cos_100
      );
      expectRelClose(
        quad((x) => x * Math.exp(-x), 0, 2, { weight: 'sin', wvar: 50 }).value,
        ref.quad.weight_sin_50
      );
      // wvar = 0 edge cases
      expectRelClose(quad((x) => x, 0, 2, { weight: 'cos', wvar: 0 }).value, 2, 1e-12);
      expectRelClose(quad((x) => x, 0, 2, { weight: 'sin', wvar: 0 }).value, 0, 1e-12);
      // Reversed finite limits
      expectRelClose(
        quad(Math.exp, 2, 0, { weight: 'cos', wvar: 10 }).value,
        -ref.quad.weight_cos_10
      );
    });

    it('matches SciPy on semi-infinite oscillatory cos and sin weights', () => {
      expectRelClose(
        quad((x) => Math.exp(-x), 0, Infinity, { weight: 'cos', wvar: 5 }).value,
        ref.quad.weight_cos_semi_inf,
        1e-8
      );
      expectRelClose(
        quad((x) => Math.exp(-x), 0, Infinity, { weight: 'sin', wvar: 5 }).value,
        ref.quad.weight_sin_semi_inf,
        1e-8
      );
      // (-Infinity, 0] via symmetry
      expectRelClose(
        quad((x) => Math.exp(x), -Infinity, 0, { weight: 'cos', wvar: 5 }).value,
        ref.quad.weight_cos_semi_inf,
        1e-8
      );
      // (-Infinity, Infinity) even integrand
      expectRelClose(
        quad((x) => Math.exp(-Math.abs(x)), -Infinity, Infinity, { weight: 'cos', wvar: 3 }).value,
        2 / (1 + 9),
        1e-7
      );
    });

    it('matches SciPy on algebraic and algebraic-logarithmic weights', () => {
      expectRelClose(
        quad(Math.exp, 0, 1, { weight: 'alg', wvar: [-0.5, -0.5] }).value,
        ref.quad.weight_alg,
        1e-9
      );
      expectRelClose(
        quad(Math.cos, 1, 3, { weight: 'alg', wvar: [-0.3, 0.5] }).value,
        ref.quad.weight_alg_asym,
        1e-9
      );
      expectRelClose(
        quad((x) => Math.exp(-x), 0, 1, { weight: 'alg-loga', wvar: [-0.25, 0.5] }).value,
        ref.quad.weight_alg_loga,
        1e-8
      );
      expectRelClose(
        quad((x) => 1 + x, 0, 2, { weight: 'alg-logb', wvar: [0, -0.5] }).value,
        ref.quad.weight_alg_logb,
        1e-8
      );
      expectRelClose(
        quad(() => 1, 0, 1, { weight: 'alg-log', wvar: [0, 0] }).value,
        ref.quad.weight_alg_log,
        1e-8
      );
      // Invalid exponents / infinite limits
      expect(() => quad(Math.exp, 0, 1, { weight: 'alg', wvar: [-1, 0] })).toThrow(RangeError);
      expect(() => quad(Math.exp, 0, Infinity, { weight: 'alg', wvar: [0, 0] })).toThrow(
        RangeError
      );
    });

    it('matches SciPy on Cauchy principal value weight', () => {
      expectRelClose(
        quad(Math.exp, 0, 1, { weight: 'cauchy', wvar: 0.3 }).value,
        ref.quad.weight_cauchy_interior,
        1e-9
      );
      expectRelClose(
        quad(Math.cos, -1, 2, { weight: 'cauchy', wvar: 0 }).value,
        ref.quad.weight_cauchy_asym,
        1e-9
      );
      expectRelClose(
        quad((x) => x * x, 0, 1, { weight: 'cauchy', wvar: 2 }).value,
        ref.quad.weight_cauchy_outside,
        1e-10
      );
      // Pole at endpoint throws RangeError
      expect(() => quad(Math.exp, 0, 1, { weight: 'cauchy', wvar: 0 })).toThrow(RangeError);
      expect(() => quad(Math.exp, 0, Infinity, { weight: 'cauchy', wvar: 1 })).toThrow(RangeError);
    });

    it('forwards points and weights through nintegrate', () => {
      expectRelClose(
        nintegrate((x) => Math.abs(x - 0.3), 0, 1, { points: [0.3] }),
        ref.quad.points_abs,
        1e-12
      );
      expectRelClose(
        nintegrate(() => 1, 0, 1, { weight: 'cos', wvar: 1 }),
        ref.quad.weight_cos_1,
        1e-10
      );
    });
  });

  describe('quadVec, integral, quadgk, and tanhSinh infinite bounds', () => {
    it('quadVec matches SciPy on vector, matrix, and infinite-bound integrands', () => {
      const rv = quadVec((x) => [x, x * x, Math.sin(Math.PI * x)], 0, 1);
      expect(rv.converged).toBe(true);
      for (let i = 0; i < 3; i++) expectRelClose(rv.value[i], ref.quad_vec.vec_finite[i], 1e-10);

      const rm = quadVec(
        (x) => [
          [1, x],
          [x * x, Math.exp(-x)],
        ],
        0,
        1,
        {
          norm: 'max',
          fullOutput: true,
        }
      );
      expect(rm.converged).toBe(true);
      expect(rm.status).toBe(0);
      expect(rm.neval).toBeGreaterThan(0);
      const mat = rm.value as number[][];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          expectRelClose(mat[i][j], ref.quad_vec.mat_finite[i][j], 1e-10);
        }
      }

      const rinf = quadVec((x) => [Math.exp(-x), Math.exp(-2 * x), 1 / (1 + x * x)], 0, Infinity);
      expect(rinf.converged).toBe(true);
      for (let i = 0; i < 3; i++) expectRelClose(rinf.value[i], ref.quad_vec.vec_inf[i], 1e-9);

      // GK15 and trapezoid rules + zero-width interval
      const rTrap = quadVec((x) => [x * x, Math.sin(x)], 0, 1, {
        quadrature: 'trapezoid',
        epsrel: 1e-7,
      });
      expect(rTrap.converged).toBe(true);
      expectRelClose(rTrap.value[0], 1 / 3, 1e-6);
      expectRelClose(rTrap.value[1], 1 - Math.cos(1), 1e-6);

      const rZero = quadVec((x) => [x, x * x], 2, 2, { fullOutput: true });
      expect(rZero.value).toEqual([0, 0]);
      expect(rZero.converged).toBe(true);

      // Error handling
      expect(() => quadVec((x) => x, 0, 1, { norm: 'l1' as '2' })).toThrow(TypeError);
      expect(() => quadVec((x) => x, 0, 1, { quadrature: 'bogus' as 'gk21' })).toThrow(TypeError);
      expect(() => quadVec((x) => x, 0, 1, { limit: 0 })).toThrow(RangeError);
    });

    it('integral and quadgk match MATLAB conventions with waypoints, infinite limits, and arrays', () => {
      expectRelClose(
        integral((x) => Math.exp(-x * x), -Infinity, Infinity),
        ref.quad.gauss_inf
      );
      expectRelClose(
        integral((x) => Math.abs(x - 0.3), 0, 1, { waypoints: [0.3] }),
        ref.quad.points_abs,
        1e-12
      );
      const arrVal = integral((x) => [x, x * x, Math.sin(Math.PI * x)], 0, 1, {
        arrayValued: true,
      });
      for (let i = 0; i < 3; i++) expectRelClose(arrVal[i], ref.quad_vec.vec_finite[i], 1e-10);

      const gk = quadgk((x) => Math.exp(-x * x), -Infinity, Infinity, { waypoints: [0] });
      expect(gk.converged).toBe(true);
      expectRelClose(gk.value, ref.quad.gauss_inf, 1e-9);
    });

    it('tanhSinh supports convergent infinite bounds and throws RangeError on divergent ones', () => {
      const r1 = tanhSinh((x) => Math.exp(-x), 0, Infinity);
      expect(r1.converged).toBe(true);
      expectRelClose(r1.value, 1, 1e-10);

      const r2 = tanhSinh((x) => Math.exp(-x * x), -Infinity, Infinity);
      expect(r2.converged).toBe(true);
      expectRelClose(r2.value, Math.sqrt(Math.PI), 1e-10);

      expect(() => tanhSinh(Math.exp, 0, Infinity)).toThrow(RangeError);
    });
  });
});
