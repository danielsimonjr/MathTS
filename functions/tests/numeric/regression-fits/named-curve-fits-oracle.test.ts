/**
 * Differential oracle tests for the Mathcad fits expfit, logfit, lnfit, pwrfit, lgsfit, sinfit,
 * medfit, linfit, genfit, LeastSquaresFit, confidence, multidfit, rationalfit, rationalfitnp and
 * the Wolfram Fit (#1643).
 *
 * Mathcad and Mathematica are not available. Expected values are pinned by
 * ./curve-regression-ref.py: least-squares solutions of SciPy for the documented model formulas,
 * confidence limits from s^2 (J'J)^-1 and Student's t; the median-median line from its definition.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  confidence,
  expfit,
  Fit,
  genfit,
  LeastSquaresFit,
  lgsfit,
  linfit,
  lnfit,
  logfit,
  medfit,
  multidfit,
  pwrfit,
  rationalfit,
  rationalfitnp,
  sinfit,
} from '../../../src/index.js';
import { Unit } from '@danielsimonjr/mathts-core';
import { expectClose } from './closeness.js';

interface Ref {
  named: {
    x: number[];
    cases: Record<string, { y: number[]; coeffs: number[]; limits: number[][] }>;
  };
  general: Record<'x' | 'y' | 'Stdy' | 'coeffs' | 'weighted' | 'bounded', number[]> &
    Record<'cov' | 'limits' | 'weightedLimits', number[][]> & { rmse: number };
  linfit: Record<'x' | 'y' | 'coeffs', number[]>;
  multidfit: { X: number[][]; Y: (number | null)[][]; coeffs: number[] };
  medfit: { x: number[]; y: number[]; line: number[] }[];
  rational: Record<'x' | 'y' | 'Stdy' | 'bounded', number[]> &
    Record<'rows' | 'weighted', number[][]>;
  pole: Record<'x' | 'y' | 'free', number[]> & Record<'freeSse' | 'poleFreeSse', number>;
}
const ref = JSON.parse(
  readFileSync(new URL('./curve-regression-ref.json', import.meta.url), 'utf8')
) as Ref;

describe('named curves', () => {
  const { x, cases } = ref.named;
  const models: Record<string, [(y: number[]) => number[], (t: number, b: number[]) => number]> = {
    expfit: [(y) => expfit(x, y, { offset: true }), (t, [a, b, c]) => a * Math.exp(b * t) + c],
    logfit: [(y) => logfit(x, y, { shift: true }), (t, [a, b, c]) => a * Math.log(t + b) + c],
    lnfit: [(y) => lnfit(x, y), (t, [a, b]) => a * Math.log(t) + b],
    pwrfit: [(y) => pwrfit(x, y), (t, [a, b, c]) => a * t ** b + c],
    lgsfit: [(y) => lgsfit(x, y), (t, [a, b, c]) => a / (1 + b * Math.exp(-c * t))],
    sinfit: [(y) => sinfit(x, y), (t, [a, b, c]) => a * Math.sin(t + b) + c],
  };
  for (const [name, [fit, model]] of Object.entries(models)) {
    it(`${name} finds the least-squares curve and confidence its limits`, () => {
      const { y, coeffs, limits } = cases[name];
      const b = fit(y);
      expectClose(b, coeffs, 1e-9);
      expectClose(confidence(x, y, model, b, 0.9), limits, 1e-8);
    });
  }

  it('accepts guess values', () => {
    const near = (c: number[]): number[] => c.map((v) => 1.2 * v);
    expectClose(expfit(x, cases.expfit.y, near(cases.expfit.coeffs)), cases.expfit.coeffs, 1e-9);
    expectClose(
      logfit(x, cases.logfit.y, { shift: true, guess: near(cases.logfit.coeffs) }),
      cases.logfit.coeffs,
      1e-9
    );
    expectClose(pwrfit(x, cases.pwrfit.y, near(cases.pwrfit.coeffs)), cases.pwrfit.coeffs, 1e-9);
    expectClose(lgsfit(x, cases.lgsfit.y, near(cases.lgsfit.coeffs)), cases.lgsfit.coeffs, 1e-9);
    // The equivalent solution next to the guess: -sin(x + b + pi) = sin(x + b).
    const [a, b, c] = cases.sinfit.coeffs;
    expectClose(sinfit(x, cases.sinfit.y, [-2, b + 9.5, 1]), [-a, b + 3 * Math.PI, c], 1e-9);
  });

  it('keeps the two-parameter forms of expfit and logfit', () => {
    const y = x.map((t) => 2 * Math.exp(0.5 * t));
    expectClose(expfit(x, y), [2, 0.5], 1e-12);
    expect(expfit(x, y, {})).toEqual(expfit(x, y));
    expect(expfit(x, y, { offset: false })).toEqual(expfit(x, y));
    expectClose(
      logfit(
        x,
        x.map((t) => 3 * Math.log(t) - 1)
      ),
      [3, -1],
      1e-12
    );
    expect(() => expfit(x, y, { guess: [1, 1, 1] })).toThrow(RangeError);
    expect(() => expfit(x, y, { offet: true } as never)).toThrow();
  });

  it('checks the input', () => {
    for (const f of [pwrfit, lgsfit, sinfit, lnfit, medfit]) {
      expect(() => f([], [])).toThrow(RangeError);
      expect(() => f([1, 2, 3, 4], [1, 2, 3])).toThrow(RangeError);
      expect(() => f([1, 2, 3, NaN], [1, 2, 3, 4])).toThrow(RangeError);
      expect(() => f([1, 2, 3, 4], ['1', 2, 3, 4] as never)).toThrow(TypeError);
    }
    expect(() => lnfit([0, 1, 2], [1, 2, 3])).toThrow(RangeError);
    expect(() => pwrfit([-1, 1, 2, 3], [1, 2, 3, 4])).toThrow(RangeError);
    expect(() => pwrfit([1, 2, 3, 4], [1, 2, 3, 4], [1, 2])).toThrow(RangeError);
  });
});

describe('medfit', () => {
  it('gives the median-median line for all group sizes', () => {
    for (const { x, y, line } of ref.medfit) expectClose(medfit(x, y), line, 1e-12);
  });
});

describe('general fits', () => {
  const g = ref.general;
  const F = (x: number, b: number[]): number => (b[0] * x) / (b[1] + x) + b[2];

  it('genfit returns parameters or the covariance too', () => {
    expectClose(genfit(g.x, g.y, [1, 1, 1], F), g.coeffs, 1e-9);
    const r = genfit(g.x, g.y, [1, 1, 1], F, { fullOutput: true });
    expectClose(r.params, g.coeffs, 1e-9);
    expectClose(r.covariance, g.cov, 1e-8);
    expectClose(r.rmse, g.rmse, 1e-10);
    expect(r.dof).toBe(9);
    expect(r.converged).toBe(true);
  });

  it('genfit uses partial derivatives from the model', () => {
    let calls = 0;
    const jet = (x: number, b: number[]): number[] => {
      calls++;
      return [F(x, b), x / (b[1] + x), (-b[0] * x) / (b[1] + x) ** 2, 1];
    };
    const r = genfit(g.x, g.y, [1, 1, 1], jet, { fullOutput: true });
    expectClose(r.params, g.coeffs, 1e-9);
    expectClose(r.covariance, g.cov, 1e-9);
    expect(calls).toBeGreaterThan(0);
    expect(() => genfit(g.x, g.y, [1, 1, 1], (x, b) => [F(x, b), 1])).toThrow(RangeError);
  });

  it('genfit carries units', () => {
    const t = [0, 1, 2, 3, 4].map((v) => new Unit(v, 's'));
    const d = [0, 1, 2, 3, 4].map((v) => new Unit(100 * (3 * v + 0.5 * v * v), 'cm'));
    const guess = [new Unit(1, 'm/s'), new Unit(1, 'm/s^2')];
    const model = (time: Unit, u: Unit[]): unknown => {
      const half = u[1].multiply(0.5) as Unit;
      const speed = u[0].add(half.multiply(time) as Unit) as Unit;
      return speed.multiply(time);
    };
    const [v, a] = genfit(t, d, guess, model as never);
    expect((v as Unit).toNumber('m/s')).toBeCloseTo(3, 9);
    expect((a as Unit).toNumber('m/s^2')).toBeCloseTo(1, 9);
  });

  it('genfit converts the units of partial derivatives', () => {
    const t = [0, 1, 2, 3, 4].map((v) => new Unit(v, 's'));
    const d = [0, 1, 2, 3, 4].map((v) => new Unit(100 * (3 * v + 7), 'cm'));
    const guess = [new Unit(1, 'm/s'), new Unit(1, 'm')];
    // The derivatives are a time and a pure number.
    const model = (time: Unit, u: Unit[]): unknown[] => [
      (u[0].multiply(time) as Unit).add(u[1]),
      time,
      1,
    ];
    const [v, b] = genfit(t, d, guess, model as never);
    expect((v as Unit).toNumber('m/s')).toBeCloseTo(3, 9);
    expect((b as Unit).toNumber('m')).toBeCloseTo(7, 9);
  });

  it('LeastSquaresFit applies deviations and bounds', () => {
    const rows = LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 0.95);
    expectClose(
      rows,
      g.coeffs.map((v, k) => [v, ...g.limits[k]]),
      1e-8,
      1
    );
    expectClose(
      LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 0.9, { Stdy: g.Stdy }),
      g.weighted.map((v, k) => [v, ...g.weightedLimits[k]]),
      1e-8,
      1
    );
    const LBUB: [number, number][] = [
      [0, 10],
      [0, 10],
      [0.75, 2],
    ];
    expectClose(
      LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 0.9, { LBUB }).map((r) => r[0]),
      g.bounded,
      1e-9
    );
    expect(() => LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 95)).toThrow(RangeError);
    expect(() => LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 0.9, { LBUB: [[0, 1]] })).toThrow(
      RangeError
    );
    expect(() => LeastSquaresFit(g.x, g.y, F, [1, 1, 1], 0.9, { Stdy: [1] })).toThrow(RangeError);
  });

  it('linfit takes a vector function or a list of functions', () => {
    const { x, y, coeffs } = ref.linfit;
    expectClose(
      linfit(x, y, (t) => [Math.sin(t), Math.cos(t), t]),
      coeffs,
      1e-12
    );
    expectClose(linfit(x, y, [Math.sin, Math.cos, (t) => t]), coeffs, 1e-12);
    expect(() => linfit(x, y, [])).toThrow(TypeError);
    expect(() => linfit(x, y, [Math.sin, Math.sin])).toThrow(RangeError);
  });

  it('multidfit uses all replicates', () => {
    const { X, Y, coeffs } = ref.multidfit;
    const model = ([a, b]: number[], u: number[]): number => u[0] * a ** u[1] * b ** u[2];
    const results = Y.map((r) => r.map((v) => v ?? NaN));
    expectClose(multidfit(X, results, [1, 1, 1], model), coeffs, 1e-9);
    expect(() => multidfit(X, [1, 2], [1, 1, 1], model)).toThrow(RangeError);
  });

  it('Fit combines formulas and functions', () => {
    const { x, y, coeffs } = ref.linfit;
    const f = Fit(
      x.map((t, i) => [t, y[i]]),
      ['sin(x)', Math.cos, 'x']
    );
    expectClose(f.coefficients, coeffs, 1e-12);
    expect(f(2)).toBeCloseTo(coeffs[0] * Math.sin(2) + coeffs[1] * Math.cos(2) + coeffs[2] * 2, 12);
    f.fitResiduals.forEach((r, i) => expect(r).toBeCloseTo(y[i] - f(x[i]), 13));
    // The first examples of the Wolfram documentation of Fit.
    const line = Fit(
      [
        [0, 1],
        [1, 0],
        [3, 2],
        [5, 4],
      ],
      ['1', 'x']
    );
    expectClose(line.coefficients, [0.186441, 0.694915], 1e-5);
    const parabola = Fit(
      [
        [0, 1],
        [1, 0],
        [3, 2],
        [5, 4],
      ],
      ['1', 'x', 'x^2']
    );
    expectClose(parabola.coefficients, [0.678392, -0.266332, 0.190955], 1e-5);
    // A vector of values stands for x = 1, 2, 3, ...
    expectClose(Fit([3, 5, 7], ['1', 'x']).coefficients, [1, 2], 1e-13);
    const plane = Fit(
      [
        [0, 0, 1],
        [1, 0, 3],
        [0, 1, 4],
        [1, 1, 6],
      ],
      ['1', 'x', 'y'],
      ['x', 'y']
    );
    expectClose(plane.coefficients, [1, 2, 3], 1e-13);
    // Dependent terms: the solution of least norm shares the slope.
    expectClose(Fit([2, 4, 6], ['x', 'x']).coefficients, [1, 1], 1e-13);
    expect(() => Fit([], ['x'])).toThrow(RangeError);
    expect(() => Fit([1, 2], [])).toThrow(TypeError);
  });
});

describe('rationalfit and rationalfitnp', () => {
  const r = ref.rational;

  it('gives coefficients with limits', () => {
    expectClose(rationalfit(r.x, r.y, 0.95, 1, 2), r.rows, 1e-7);
    expectClose(rationalfit(r.x, r.y, 0.95, 1, 2, { scale: false }), r.rows, 1e-7);
    expectClose(rationalfit(r.x, r.y, 0.8, 1, 2, { Stdy: r.Stdy }), r.weighted, 1e-7);
    // Without a pole both functions agree.
    expect(rationalfitnp(r.x, r.y, 0.95, 1, 2)).toEqual(rationalfit(r.x, r.y, 0.95, 1, 2));
  });

  it('respects bounds', () => {
    const LBUB: [number, number][] = [
      [-5, 5],
      [0, 1.95],
      [0, 1],
      [0, 1],
    ];
    expectClose(
      rationalfit(r.x, r.y, 0.95, 1, 2, { LBUB }).map((v) => v[0]),
      r.bounded,
      1e-8
    );
  });

  it('chooses the orders', () => {
    // Exact data of order (1, 2): 4 coefficients come back.
    const y = r.x.map((v) => (1 + 2 * v) / (1 + 0.3 * v + 0.05 * v * v));
    expectClose(
      rationalfit(r.x, y).map((v) => v[0]),
      [1, 2, 0.3, 0.05],
      1e-9
    );
    const chosen = rationalfit(r.x, r.y, 0.95, undefined, undefined, { Stdy: r.x.map(() => 0.03) });
    expect(chosen.length).toBeLessThanOrEqual(4);
  });

  it('keeps poles out of the data range', () => {
    const p = ref.pole;
    const free = rationalfit(p.x, p.y, 0.95, 1, 1).map((v) => v[0]);
    expectClose(free, p.free, 1e-7);
    expect(-1 / free[2]).toBeGreaterThan(0);
    expect(-1 / free[2]).toBeLessThan(10);
    const c = rationalfitnp(p.x, p.y, 0.95, 1, 1).map((v) => v[0]);
    const pole = -1 / c[2];
    expect(pole < 0 || pole > 10).toBe(true);
    const sse = p.x.reduce(
      (acc, v, i) => acc + ((c[0] + c[1] * v) / (1 + c[2] * v) - p.y[i]) ** 2,
      0
    );
    // The reference is the minimum of a dense scan over the constrained denominators.
    expect(sse).toBeLessThanOrEqual(p.poleFreeSse * (1 + 1e-6));
    expectClose(sse, p.poleFreeSse, 1e-4);
  });

  it('checks the input', () => {
    expect(() => rationalfit([], [], 0.95, 1, 1)).toThrow(RangeError);
    expect(() => rationalfit(r.x, r.y, 0.95, 1)).toThrow(RangeError);
    expect(() => rationalfit(r.x, r.y, 0.95, -1, 1)).toThrow(RangeError);
    expect(() => rationalfit([1, 2, 3], [1, 2, 3], 0.95, 1, 1)).toThrow(RangeError);
    expect(() => rationalfit(r.x, r.y, 1.5, 1, 1)).toThrow(RangeError);
    expect(() => rationalfit('x' as never, r.y, 0.95, 1, 1)).toThrow(TypeError);
  });
});
