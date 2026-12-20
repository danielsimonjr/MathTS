/**
 * Regression & analytic reference tests for issue #1603:
 * Units fed to numeric routines (`linearInterp`, `cubicSpline`, `romberg`, `quad`,
 * `nintegrate`, `findRoot`, `curvefit`, `norm`, `lusolve`, `log`, `sin`).
 *
 * Analytic reference values are derived from closed-form calculus / algebra and
 * cross-checked across independent MathTS routines (e.g., `romberg` vs `quad` vs
 * `nintegrate`, `cubicSpline` vs `linearInterp` on linear data, residual round-trips
 * for `findRoot` and `curvefit`, and unit-conversion invariance).
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isUnit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { invokeRuntime } from './helpers/runtime-call.js';
import {
  add,
  cubicSpline,
  curvefit,
  divide,
  evaluate,
  findRoot,
  linearInterp,
  log,
  log10,
  log2,
  log1p,
  lusolve,
  multiply,
  nintegrate,
  norm,
  quad,
  romberg,
  subtract,
  unit,
} from '../src/index.js';

const u = (expr: string): UnitInstance => unit(expr) as UnitInstance;

function expectUnitValue(
  actual: unknown,
  expectedValue: number,
  targetUnit: string,
  digits = 12
): void {
  expect(isUnit(actual)).toBe(true);
  const u = actual as UnitInstance;
  expect(typeof u.toString()).toBe('string');
  expect(u.toString()).not.toMatch(/NaN/);
  expect(u.toNumeric(targetUnit)).toBeCloseTo(expectedValue, digits);
}

describe('issue #1603: real Unit support in numeric routines', () => {
  describe('linearInterp with Units', () => {
    it('repro: linearInterp([0 s, 1 s], [0 m, 2 m], 0.5 s) -> 1 m', () => {
      const res = linearInterp([u('0 s'), u('1 s')], [u('0 m'), u('2 m')], u('0.5 s'));
      expectUnitValue(res, 1, 'm', 12);
    });

    it('converts mixed compatible x and y units to the first element unit', () => {
      // x in s and ms; y in m and cm; query in ms -> result in m
      const res = linearInterp(
        [u('0 s'), u('1000 ms'), u('2 s')],
        [u('0 m'), u('200 cm'), u('6 m')],
        u('1500 ms')
      );
      expectUnitValue(res, 4, 'm', 12);
      expect((res as UnitInstance).formatUnits()).toBe('m');
    });

    it('supports x-only Units (dimensionless y) and y-only Units (dimensionless x)', () => {
      const yPlain = linearInterp([u('0 s'), u('2 s')], [0, 10], u('500 ms'));
      expect(typeof yPlain).toBe('number');
      expect(yPlain).toBeCloseTo(2.5, 12);

      const xPlain = linearInterp([0, 2], [u('0 m'), u('10 m')], 0.5);
      expectUnitValue(xPlain, 2.5, 'm', 12);
    });

    it('works inside evaluate with matrix literals of Units', () => {
      const res = evaluate('linearInterp([0 s, 1 s], [0 m, 2 m], 0.5 s)');
      expectUnitValue(res, 1, 'm', 12);
    });

    it('throws clean errors on mixed Unit/number or incompatible dimensions', () => {
      expect(() =>
        invokeRuntime(linearInterp, [u('0 s'), 1], [u('0 m'), u('2 m')], u('0.5 s'))
      ).toThrow(TypeError);
      expect(() => linearInterp([u('0 s'), u('1 m')], [u('0 m'), u('2 m')], u('0.5 s'))).toThrow(
        DimensionError
      );
      expect(() => linearInterp([u('0 s'), u('1 s')], [u('0 m'), u('2 m')], u('0.5 m'))).toThrow(
        DimensionError
      );
      expect(() => linearInterp([u('0 s'), u('1 s')], [u('0 m'), u('2 m')], 0.5)).toThrow(
        TypeError
      );
      expect(() => linearInterp([0, 1], [0, 2], u('0.5 s'))).toThrow(TypeError);
      expect(() => linearInterp([u('s'), u('1 s')], [u('0 m'), u('2 m')], u('0.5 s'))).toThrow(
        TypeError
      );
    });
  });

  describe('cubicSpline with Units', () => {
    it('repro: cubicSpline([0 s, 1 s, 2 s], [0 m, 2 m, 2 m])(0.5 s) -> 1.1875 m (no "0 mNaNNaNNaN")', () => {
      const spline = cubicSpline([u('0 s'), u('1 s'), u('2 s')], [u('0 m'), u('2 m'), u('2 m')]);
      const res = spline(u('0.5 s'));
      expectUnitValue(res, 1.1875, 'm', 12);
    });

    it('matches analytic natural cubic spline on [0 s, 1 s, 2 s] -> [0 m, 1 m, 4 m]', () => {
      // Natural spline through (0,0), (1,1), (2,4): S_0(x) = 0.5*x + 0.5*x^3 => S_0(0.5) = 0.3125
      const spline = cubicSpline([u('0 s'), u('1 s'), u('2 s')], [u('0 m'), u('1 m'), u('4 m')]);
      expectUnitValue(spline(u('0.5 s')), 0.3125, 'm', 12);
      // Same query in milliseconds yields the exact same physical quantity
      expectUnitValue(spline(u('500 ms')), 0.3125, 'm', 12);
    });

    it('agrees with linearInterp on collinear Unit data (second-method cross-check)', () => {
      const xs = [u('0 s'), u('1 s'), u('2 s'), u('3 s')];
      const ys = [u('1 m'), u('4 m'), u('7 m'), u('10 m')];
      const spline = cubicSpline(xs, ys);
      for (const q of [u('0.25 s'), u('1500 ms'), u('2.75 s')]) {
        const sVal = spline(q);
        const lVal = linearInterp(xs, ys, q);
        expectUnitValue(sVal, lVal.toNumeric('m') as number, 'm', 12);
      }
    });

    it('throws clean errors on invalid Unit queries or mismatched coordinates', () => {
      const spline = cubicSpline([u('0 s'), u('1 s'), u('2 s')], [u('0 m'), u('1 m'), u('4 m')]);
      expect(() => spline(u('0.5 m'))).toThrow(DimensionError);
      expect(() => (spline as (x: unknown) => unknown)(0.5)).toThrow(TypeError);
      expect(() =>
        cubicSpline([u('0 s'), u('1 m'), u('2 s')], [u('0 m'), u('1 m'), u('4 m')])
      ).toThrow(DimensionError);
      expect(() =>
        invokeRuntime(cubicSpline, [u('0 s'), 1, u('2 s')], [u('0 m'), u('1 m'), u('4 m')])
      ).toThrow(TypeError);
      const plainSpline = cubicSpline([0, 1, 2], [0, 1, 4]);
      expect(() => (plainSpline as (x: unknown) => unknown)(u('0.5 s'))).toThrow(TypeError);
    });
  });

  describe('romberg, quad, and nintegrate with Units', () => {
    const accel = (t: UnitInstance): UnitInstance => multiply(u('3 m/s^2'), t) as UnitInstance;
    const constVel = (): UnitInstance => u('3 m/s');

    it('repro: integrates velocity/acceleration over [0 s, 2 s] -> 6 m across romberg, quad, nintegrate', () => {
      // Analytic: ∫_0^2 (3 m/s^2 * t) dt = [1.5 * t^2]_0^2 m = 6 m
      const rAccel = romberg(accel, u('0 s'), u('2 s'));
      const qAccel = quad(accel, u('0 s'), u('2 s'));
      const nAccel = nintegrate(accel, u('0 s'), u('2 s'));

      expectUnitValue(rAccel, 6, 'm', 12);
      expect(qAccel.converged).toBe(true);
      expectUnitValue(qAccel.value, 6, 'm', 10);
      expectUnitValue(qAccel.error, 0, 'm', 9);
      expectUnitValue(nAccel, 6, 'm', 10);

      // Constant velocity: ∫_0^2 (3 m/s) dt = 6 m
      expectUnitValue(romberg(constVel, u('0 s'), u('2 s')), 6, 'm', 12);
      expectUnitValue(quad(constVel, u('0 s'), u('2 s')).value, 6, 'm', 12);
      expectUnitValue(nintegrate(constVel, u('0 s'), u('2 s')), 6, 'm', 12);
    });

    it('integrates identity x => x over [0 s, 2 s] -> 2 s^2 (no silent NaN)', () => {
      const r = romberg((x: UnitInstance) => x, u('0 s'), u('2 s'));
      const q = quad((x: UnitInstance) => x, u('0 s'), u('2 s'));
      const n = nintegrate((x: UnitInstance) => x, u('0 s'), u('2 s'));

      expectUnitValue(r, 2, 's^2', 12);
      expectUnitValue(q.value, 2, 's^2', 10);
      expectUnitValue(n, 2, 's^2', 10);
    });

    it('converts mixed compatible limits (0 s to 1 min) and produces correct SI result', () => {
      // ∫_0^{1 min} (3 m/s) dt = 3 m/s * 60 s = 180 m
      const r = romberg(constVel, u('0 s'), u('1 min'));
      const q = quad(constVel, u('0 s'), u('1 min'));
      const n = nintegrate(constVel, u('0 s'), u('1 min'));

      expectUnitValue(r, 180, 'm', 12);
      expectUnitValue(q.value, 180, 'm', 10);
      expectUnitValue(n, 180, 'm', 10);
    });

    it('returns plain number when integrand-unit * variable-unit is dimensionless', () => {
      // ∫_{1 s}^{e s} (1 / t) dt = ln(e) = 1 (dimensionless)
      const invT = (t: UnitInstance): UnitInstance => divide(1, t) as UnitInstance;
      const r = romberg(invT, u('1 s'), u(`${Math.E} s`));
      const q = quad(invT, u('1 s'), u(`${Math.E} s`));
      const n = nintegrate(invT, u('1 s'), u(`${Math.E} s`));

      expect(typeof r).toBe('number');
      expect(r as number).toBeCloseTo(1, 10);
      expect(typeof q.value).toBe('number');
      expect(q.value as number).toBeCloseTo(1, 9);
      expect(typeof n).toBe('number');
      expect(n as number).toBeCloseTo(1, 9);
    });

    it('integrates force over distance to energy (work = ∫ F dx in J)', () => {
      // Spring F(x) = k * x with k = 100 N/m from 0 cm to 20 cm => 0.5 * 100 * 0.2^2 = 2 J
      const springForce = (x: UnitInstance): UnitInstance =>
        multiply(u('100 N/m'), x) as UnitInstance;
      const r = romberg(springForce, u('0 cm'), u('20 cm'));
      const n = nintegrate(springForce, u('0 cm'), u('20 cm'));
      expectUnitValue(r, 2, 'J', 12);
      expectUnitValue(n, 2, 'J', 10);
    });

    it('throws clean errors (never "infinite limits") for invalid Unit limits or callback returns', () => {
      // Mixed Unit and plain number limits
      expect(() => invokeRuntime(romberg, constVel, 0, u('2 s'))).toThrow(TypeError);
      expect(() => invokeRuntime(quad, constVel, 0, u('2 s'))).toThrow(TypeError);
      expect(() => invokeRuntime(nintegrate, constVel, 0, u('2 s'))).toThrow(TypeError);

      // Incompatible limit dimensions
      expect(() => romberg(constVel, u('0 s'), u('2 m'))).toThrow(DimensionError);
      expect(() => quad(constVel, u('0 s'), u('2 m'))).toThrow(DimensionError);
      expect(() => nintegrate(constVel, u('0 s'), u('2 m'))).toThrow(DimensionError);

      // Verify quad/nintegrate never say "infinite limits" for Unit inputs
      try {
        quad(constVel, u('0 s'), u('2 m'));
      } catch (err) {
        expect((err as Error).message).not.toMatch(/infinite limits/i);
      }

      // Callback switches from Unit to plain number mid-integration
      let count = 0;
      const flaky = (): number | UnitInstance => {
        count++;
        return count === 1 ? u('3 m/s') : 3;
      };
      expect(() => invokeRuntime(romberg, flaky, u('0 s'), u('2 s'))).toThrow(TypeError);
      count = 0;
      expect(() => invokeRuntime(quad, flaky, u('0 s'), u('2 s'))).toThrow(TypeError);

      // Callback switches unit dimensions mid-integration
      let count2 = 0;
      const badDim = (): UnitInstance => {
        count2++;
        return count2 === 1 ? u('3 m/s') : u('3 kg');
      };
      expect(() => nintegrate(badDim, u('0 s'), u('2 s'))).toThrow(DimensionError);
    });
  });

  describe('findRoot with Units', () => {
    it('repro: free-fall root 0.5*g*t^2 - 10 m = 0 on [0 s, 5 s] -> ~1.428 s', () => {
      // With g = 9.8 m/s^2: t = sqrt(20 / 9.8) = 10/7 ≈ 1.4285714285714286 s
      const f98 = (t: UnitInstance): UnitInstance =>
        subtract(multiply(u('4.9 m/s^2'), multiply(t, t)), u('10 m')) as UnitInstance;
      const root98 = findRoot(f98, u('0 s'), u('5 s'));
      expectUnitValue(root98, Math.sqrt(10 / 4.9), 's', 9);
      // Residual round-trip check
      expectUnitValue(f98(root98), 0, 'm', 9);

      // With standard gravity g = 9.81 m/s^2: t = sqrt(20 / 9.81) ≈ 1.427843122927 s (1.428 s)
      const f981 = (t: UnitInstance): UnitInstance =>
        subtract(multiply(u('4.905 m/s^2'), multiply(t, t)), u('10 m')) as UnitInstance;
      const root981 = findRoot(f981, u('0 s'), u('5000 ms'));
      expectUnitValue(root981, Math.sqrt(10 / 4.905), 's', 9);
      expectUnitValue(f981(root981), 0, 'm', 9);
    });

    it('repro: findRoot(x => x, 0 s, 5 s) -> 0 s (not 5 s)', () => {
      const root = findRoot((x: UnitInstance) => x, u('0 s'), u('5 s'));
      expectUnitValue(root, 0, 's', 12);
    });

    it('supports Unit tolerances tol and xtol', () => {
      const f = (t: UnitInstance): UnitInstance =>
        subtract(multiply(u('4.9 m/s^2'), multiply(t, t)), u('10 m')) as UnitInstance;
      const root = findRoot(f, u('0 s'), u('5 s'), {
        tol: u('1e-9 m'),
        xtol: u('1e-9 s'),
      });
      expectUnitValue(root, Math.sqrt(10 / 4.9), 's', 9);
    });

    it('throws clean errors for invalid brackets, dimension mismatches, or bad callback returns', () => {
      expect(() => invokeRuntime(findRoot, (x: UnitInstance) => x, 0, u('5 s'))).toThrow(TypeError);
      expect(() => findRoot((x: UnitInstance) => x, u('0 s'), u('5 m'))).toThrow(DimensionError);
      expect(() => findRoot((x: UnitInstance) => x, u('s'), u('5 s'))).toThrow(TypeError);

      let calls = 0;
      const inconsistent = (t: UnitInstance): number | UnitInstance => {
        calls++;
        return calls === 1 ? (subtract(t, u('1 s')) as UnitInstance) : 5;
      };
      expect(() => findRoot(inconsistent, u('0 s'), u('5 s'))).toThrow(TypeError);

      expect(() =>
        findRoot((x: UnitInstance) => subtract(x, u('1 s')) as UnitInstance, u('0 s'), u('5 s'), {
          tol: u('1e-6 m'),
        })
      ).toThrow(DimensionError);
    });
  });

  describe('curvefit with Unit guess and data', () => {
    it('repro: curvefit((t, p) => p[0] * t, [0,1,2] s, [0,2,4] m, [1 m/s]) -> [2 m/s]', () => {
      const xs = [u('0 s'), u('1 s'), u('2 s')];
      const ys = [u('0 m'), u('2 m'), u('4 m')];
      const fitted = curvefit((t, p) => multiply(p[0], t) as UnitInstance, xs, ys, [u('1 m/s')]);
      expect(fitted).toHaveLength(1);
      expectUnitValue(fitted[0], 2, 'm/s', 9);
    });

    it('fits multi-parameter kinematics with distinct parameter dimensions and mixed input units', () => {
      // Exact model: y(t) = (3 m/s)*t + 0.5*(4 m/s^2)*t^2 + (1 m) = 1 + 3t + 2t^2
      const xs = [u('0 s'), u('500 ms'), u('1 s'), u('2 s'), u('3000 ms')];
      const ys = [u('100 cm'), u('3 m'), u('6 m'), u('15 m'), u('28 m')];
      const model = (t: UnitInstance, p: UnitInstance[]): UnitInstance =>
        add(
          add(multiply(p[0], t), multiply(0.5, multiply(p[1], multiply(t, t)))),
          p[2]
        ) as UnitInstance;
      const fitted = curvefit(model, xs, ys, [u('1 m/s'), u('1 m/s^2'), u('0 m')]);
      expect(fitted).toHaveLength(3);
      expectUnitValue(fitted[0], 3, 'm/s', 8);
      expectUnitValue(fitted[1], 4, 'm/s^2', 8);
      expectUnitValue(fitted[2], 1, 'm', 8);

      // Round-trip prediction check
      for (let i = 0; i < xs.length; i++) {
        expectUnitValue(model(xs[i], fitted), ys[i].toNumeric('m') as number, 'm', 8);
      }
    });

    it('throws clean errors when model predictions mismatch y units or return non-Units', () => {
      const xs = [u('0 s'), u('1 s'), u('2 s')];
      const ys = [u('0 m'), u('2 m'), u('4 m')];

      // Wrong guess unit (m instead of m/s -> p[0]*t has unit m*s != m)
      expect(() =>
        curvefit((t, p) => multiply(p[0], t) as UnitInstance, xs, ys, [u('1 m')])
      ).toThrow(DimensionError);

      // Model returns plain number where y data has Units
      expect(() => invokeRuntime(curvefit, () => 1, xs, ys, [u('1 m/s')])).toThrow(TypeError);

      // Mixed Unit/number in xData
      expect(() =>
        invokeRuntime(
          curvefit,
          (t: UnitInstance, p: UnitInstance[]) => multiply(p[0], t),
          [u('0 s'), 1, u('2 s')],
          ys,
          [u('1 m/s')]
        )
      ).toThrow(TypeError);
    });
  });

  describe('norm, lusolve, sin, and log with Units', () => {
    it('repro: evaluate("norm([3 m, 4 m])") -> 5 m', () => {
      const res = evaluate('norm([3 m, 4 m])');
      expectUnitValue(res, 5, 'm', 12);
    });

    it('norm handles mixed compatible units, p-norms, 2-D matrices, scalar Units, and 0-norm', () => {
      expectUnitValue(norm([u('3 m'), u('400 cm')]), 5, 'm', 12);
      expectUnitValue(norm([u('3 m'), u('-4 m')], 1), 7, 'm', 12);
      expectUnitValue(norm([u('3 m'), u('-4 m')], Infinity), 4, 'm', 12);
      expectUnitValue(norm([u('3 m'), u('-4 m')], -Infinity), 3, 'm', 12);
      expectUnitValue(norm([u('3 m'), u('-4 m')], 'inf'), 4, 'm', 12);
      expectUnitValue(norm([u('3 m'), u('-4 m')], '-inf'), 3, 'm', 12);
      expectUnitValue(
        norm(
          [
            [u('3 m'), u('0 m')],
            [u('0 m'), u('4 m')],
          ],
          'fro'
        ),
        5,
        'm',
        12
      );
      expectUnitValue(norm(u('-5 m')), 5, 'm', 12);
      // 0-norm (count of non-zero entries) is dimensionless
      expect(norm([u('3 m'), u('0 m'), u('4 m')], 0)).toBe(2);
    });

    it('norm rejects incompatible dimensions, mixed Unit/number, and valueless units', () => {
      expect(() => evaluate('norm([3 m, 4 s])')).toThrow(DimensionError);
      expect(() => evaluate('norm([3 m, 4])')).toThrow(TypeError);
      expect(() => norm([u('m'), u('2 m')])).toThrow(TypeError);
      expect(() => norm(u('m'))).toThrow(TypeError);
    });

    it('repro: lusolve([[2,1],[1,3]], [[5 N],[10 N]]) -> [1 N, 3 N]', () => {
      const res = lusolve(
        [
          [2, 1],
          [1, 3],
        ],
        [[u('5 N')], [u('10 N')]]
      ) as UnitInstance[][];
      expectUnitValue(res[0][0], 1, 'N', 12);
      expectUnitValue(res[1][0], 3, 'N', 12);
    });

    it('repro: evaluate("sin(2 m)") throws DimensionError naming sin', () => {
      expect(() => evaluate('sin(2 m)')).toThrow(DimensionError);
      expect(() => evaluate('sin(2 m)')).toThrow(/Unit in function sin is no angle/);
    });

    it('repro: evaluate("log(5 m)") throws DimensionError naming log and dimensionlessness', () => {
      expect(() => evaluate('log(5 m)')).toThrow(DimensionError);
      expect(() => evaluate('log(5 m)')).toThrow(/Unit in function log must be dimensionless/);
      expect(() => log(u('5 m'))).toThrow(DimensionError);
      expect(() => evaluate('log(5 m, 10)')).toThrow(DimensionError);
      expect(() => log10(u('5 m'))).toThrow(DimensionError);
      expect(() => log2(u('5 m'))).toThrow(DimensionError);
      expect(() => log1p(u('5 m'))).toThrow(DimensionError);
    });

    it('log evaluates cleanly on dimensionless Units (e.g. 5 m / m, 100 %)', () => {
      expect(evaluate('log(5 m / m)')).toBeCloseTo(Math.log(5), 12);
      expect(log(u('100 %'))).toBeCloseTo(0, 12);
      expect(log(u('50 %'))).toBeCloseTo(Math.log(0.5), 12);
      expect(log10(u('1000 %'))).toBeCloseTo(1, 12);
    });
  });

  describe('differential sweep against Pint 0.26.2 / SciPy reference (#1603)', () => {
    // Values generated by fixtures/numeric-units-1603-pint-ref.py (versions recorded in the JSON).
    const ref = JSON.parse(
      readFileSync(new URL('./fixtures/numeric-units-1603-pint-ref.json', import.meta.url), 'utf8')
    ) as {
      pint: string;
      cases: { name: string; value: number; unit: string }[];
    };
    const pintUnit: Record<string, string> = {
      meter: 'm',
      second: 's',
      'second ** 2': 's^2',
      joule: 'J',
      'meter / second': 'm/s',
      newton: 'N',
    };
    const accel = (t: UnitInstance): UnitInstance => multiply(u('3 m/s^2'), t) as UnitInstance;

    it('records the Pint version and matches every reference case', () => {
      expect(ref.pint).toBe('0.26.2');
      const spline = cubicSpline([u('0 s'), u('1 s'), u('2 s')], [u('0 m'), u('2 m'), u('2 m')]);
      const freefall = (t: UnitInstance): UnitInstance =>
        subtract(multiply(u('4.905 m/s^2'), multiply(t, t)), u('10 m')) as UnitInstance;
      const slope = curvefit(
        (t, p) => multiply(p[0], t) as UnitInstance,
        [u('0 s'), u('1 s'), u('2 s')],
        [u('0 m'), u('2 m'), u('4 m')],
        [u('1 m/s')]
      );
      const lu = lusolve(
        [
          [2, 1],
          [1, 3],
        ],
        [[u('5 N')], [u('10 N')]]
      ) as UnitInstance[][];
      const actual: Record<string, unknown> = {
        linearInterp: linearInterp([u('0 s'), u('1 s')], [u('0 m'), u('2 m')], u('0.5 s')),
        cubicSpline: spline(u('0.5 s')),
        integrate_accel: romberg(accel, u('0 s'), u('2 s')),
        integrate_identity: nintegrate((x: UnitInstance) => x, u('0 s'), u('2 s')),
        integrate_mixed_limits: quad(() => u('3 m/s'), u('0 s'), u('1 min')).value,
        integrate_spring: romberg(
          (x: UnitInstance) => multiply(u('100 N/m'), x) as UnitInstance,
          u('0 cm'),
          u('20 cm')
        ),
        findRoot_freefall: findRoot(freefall, u('0 s'), u('5 s')),
        curvefit_slope: slope[0],
        norm: norm([u('3 m'), u('4 m')]),
        lusolve_x0: lu[0][0],
        lusolve_x1: lu[1][0],
      };
      expect(ref.cases.length).toBe(Object.keys(actual).length);
      for (const c of ref.cases) {
        const target = pintUnit[c.unit];
        expect(target, c.name).toBeDefined();
        expect(actual[c.name], c.name).toBeDefined();
        expectUnitValue(actual[c.name], c.value, target, 9);
      }
    });
  });
});
