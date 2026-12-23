/**
 * Units through the interpolation, fitting, linear-algebra and rounding routines (#1639).
 *
 * The reference values come from `unit-fitting-interpolation-1639-ref.py`: Pint converts the
 * quantities to SI, NumPy / SciPy compute, and the result is stored in SI. Mathcad itself is not
 * available; its rule (a unit converts, then the routine works) is what the script does.
 *
 * Wrong dimensions throw `DimensionError`, a `RangeError`, as every Unit routine since #1638.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import {
  ceil,
  cross,
  cspline,
  cubicSpline,
  curvefit,
  det,
  divide,
  dot,
  exp,
  fix,
  floor,
  hermiteInterp,
  interp,
  interp1,
  interp1d,
  interpolate,
  inv,
  lagrangeInterp,
  leastSquares,
  levenbergMarquardt,
  linearInterp,
  linregress,
  linsolve,
  linterp,
  lsolve,
  lspline,
  lstsq,
  lusolve,
  mod,
  multiply,
  newtonInterp,
  norm,
  pchip,
  pchipInterp,
  polyFit,
  polyfit,
  pspline,
  round,
  solveODE,
  subtract,
  usolve,
} from '../../src/index.js';

type U = UnitInstance;
const unit = (v: number, u: string): U => new Unit(v, u);
type Quantity = number | U;
type Samples = [number[], string[]];

const ref = JSON.parse(
  readFileSync(new URL('./unit-fitting-interpolation-1639-ref.json', import.meta.url), 'utf8')
);

const make = ([values, units]: Samples): U[] => values.map((v, i) => unit(v, units[i]!));
const xs = make(ref.x);
const ys = make(ref.y);
const qs = make(ref.q);
const x = xs.map((v) => Number(v.toNumeric('s')));
const y = ys.map((v) => Number(v.toNumeric('m')));

/** A result in the SI unit `u`; throws when it has another dimension or is a plain number. */
const inSI = (v: unknown, u: string): number => {
  if (typeof v === 'number') throw new Error(`expected a Unit in ${u}, got the number ${v}`);
  return Number((v as U).toNumeric(u));
};

function close(got: number, want: number, rel = 1e-12): void {
  expect(Math.abs(got - want)).toBeLessThanOrEqual(rel * Math.max(1, Math.abs(want)));
}
function closeAll(got: readonly unknown[], u: string, want: readonly number[], rel?: number): void {
  expect(got).toHaveLength(want.length);
  got.forEach((v, i) => close(inSI(v, u), want[i]!, rel));
}

describe('#1639 interpolation with Units', () => {
  const natural = { linear: ref.linear, pchip: ref.pchip, natural: ref.natural };

  it('interpolates at each query in the unit of y, whatever the prefixes', () => {
    closeAll(
      qs.map((q) => linearInterp(xs, ys, q)),
      'm',
      natural.linear
    );
    closeAll(
      qs.map((q) => pchip(xs, ys, q)),
      'm',
      natural.pchip
    );
    closeAll(
      qs.map((q) => pchipInterp(xs, ys, q)),
      'm',
      natural.pchip
    );
    closeAll(
      qs.map((q) => cubicSpline(xs, ys)(q)),
      'm',
      natural.natural
    );
    closeAll(
      qs.map((q) => cspline(xs, ys)(q)),
      'm',
      natural.natural
    );
    closeAll(
      qs.map((q) => cspline(xs, ys, 'not-a-knot')(q)),
      'm',
      ref.notaknot
    );
    closeAll(
      qs.map((q) => lspline(xs, ys)(q)),
      'm',
      natural.natural
    );
    closeAll(lspline(xs, ys, qs), 'm', natural.natural);
    closeAll(
      qs.map((q) => lagrangeInterp(xs, ys, q)),
      'm',
      ref.lagrange,
      1e-11
    );
    closeAll(
      qs.map((q) => newtonInterp(xs, ys, q)),
      'm',
      ref.lagrange,
      1e-11
    );
    closeAll(
      qs.map((q) => hermiteInterp(xs, ys, make(ref.slopes), q)),
      'm',
      ref.hermite,
      1e-9
    );
  });

  it('interpolate takes every method with Units', () => {
    const cases: [Parameters<typeof interpolate>[2], number[]][] = [
      ['linear', ref.linear],
      ['spline', ref.natural],
      ['pchip', ref.pchip],
      ['makima', ref.makima],
      ['akima', ref.akima],
      ['cubic', ref.notaknot],
      ['nearest', ref.nearest],
      ['lagrange', ref.lagrange],
    ];
    for (const [method, want] of cases) {
      const f = interpolate(xs, ys, method);
      closeAll(
        qs.map((q) => f(q)),
        'm',
        want,
        1e-11
      );
    }
  });

  it('interp1, interp1d, interp and linterp take a vector of queries', () => {
    closeAll(interp1(xs, ys, qs), 'm', ref.linear);
    closeAll(interp1(xs, ys, qs, 'pchip'), 'm', ref.pchip);
    closeAll(interp1(xs, ys, qs, 'spline'), 'm', ref.notaknot);
    closeAll([interp1(xs, ys, qs[0]!, 'makima')], 'm', [ref.makima[0]]);
    closeAll(interp1d(xs, ys)(qs), 'm', ref.linear);
    closeAll(interp1d(xs, ys, 'cubic')(qs), 'm', ref.notaknot);
    closeAll(interp(qs, xs, ys), 'm', ref.linear);
    closeAll(linterp(xs, ys, qs), 'm', ref.linear);
  });

  it('keeps the spline of plain numbers for pspline', () => {
    const f = pspline(x, y);
    closeAll(
      pspline(xs, ys, qs),
      'm',
      qs.map((q) => f(Number(q.toNumeric('s'))))
    );
  });

  it('takes fill values, extrapolation and a period with units', () => {
    const out = [unit(-1, 's'), unit(6000, 'ms')];
    const filled = interp1d(xs, ys, {
      bounds_error: false,
      fill_value: [unit(1, 'cm'), unit(1, 'inch')],
    });
    closeAll(filled(out), 'm', ref.fill);
    closeAll(interp1d(xs, ys, { fill_value: 'extrapolate' })(out), 'm', ref.extrapolate);
    closeAll(interp1(xs, ys, out, 'linear', 'extrap'), 'm', ref.extrapolate);
    closeAll(interp1(xs, ys, out, 'linear', unit(1, 'inch')), 'm', [0.0254, 0.0254]);
    expect(interp1(xs, ys, out)).toEqual([NaN, NaN]);
    closeAll(interp(out, xs, ys, { left: unit(1, 'cm'), right: unit(1, 'inch') }), 'm', ref.fill);
    const wrapped = [unit(5750, 'ms'), unit(-0.25, 's')];
    closeAll(interp(wrapped, xs, ys, { period: unit(0.1, 'min') }), 'm', ref.period);
    expect(() => interp1(xs, ys, out, 'linear', 3)).toThrow(TypeError);
    expect(() => interp1d(xs, ys, { fill_value: unit(1, 's') })).toThrow(DimensionError);
  });

  it('works with a Unit on one axis only', () => {
    closeAll([interpolate(x, ys)(1.2)], 'm', [ref.linear[1]]);
    close(interpolate(xs, y)(unit(1.2, 's')) as number, ref.linear[1]);
    close(pchip(xs, y, unit(1.2, 's')) as number, ref.pchip[1]);
  });

  it('rejects a query of another dimension or kind', () => {
    const calls: ((q: Quantity) => unknown)[] = [
      (q) => interpolate(xs, ys)(q),
      (q) => interp1d(xs, ys)(q),
      (q) => interp1(xs, ys, q),
      (q) => pchip(xs, ys, q),
      (q) => pchipInterp(xs, ys, q),
      (q) => cubicSpline(xs, ys)(q as U),
      (q) => linearInterp(xs, ys, q),
      (q) => lspline(xs, ys)(q),
      (q) => newtonInterp(xs, ys, q),
    ];
    for (const call of calls) {
      expect(() => call(unit(1, 'kg'))).toThrow(DimensionError);
      expect(() => call(1)).toThrow(TypeError);
    }
    expect(() => pchip(x, y, unit(1, 's'))).toThrow(TypeError);
    expect(() => interpolate([unit(0, 's'), unit(1, 'm')], [0, 1])).toThrow(DimensionError);
    expect(() => interp1d([unit(0, 's'), 1], [0, 1])).toThrow(TypeError);
    expect(() => pchip([], [], unit(1, 's'))).toThrow();
  });
});

describe('#1639 fits with Units', () => {
  it('linregress gives the slope in y/x and the intercept in y', () => {
    const r = linregress(xs, ys);
    const want = ref.linregress;
    close(inSI(r.slope, 'm/s'), want.slope);
    close(inSI(r.intercept, 'm'), want.intercept);
    close(inSI(r.stdErr, 'm/s'), want.stdErr);
    close(inSI(r.interceptStdErr, 'm'), want.interceptStdErr);
    close(r.rValue, want.rValue);
    close(r.pValue, want.pValue);
    expect(() => linregress([1, 2, 3], [unit(1, 'm'), unit(1, 's'), unit(2, 'm')])).toThrow(
      DimensionError
    );
  });

  it('polyFit and polyfit give coefficient k in y/x^k', () => {
    const units = ['m', 'm/s', 'm/s^2'];
    const want = [...ref.polyfit.coef].reverse();
    for (const c of [polyFit(xs, ys, 2), polyfit(xs, ys, 2)]) {
      c.forEach((v, k) => close(inSI(v, units[k]!), want[k], 1e-11));
    }
    (polyfit(xs, ys, 2, { order: 'descending' }) as Quantity[]).forEach((v, k) =>
      close(inSI(v, units[2 - k]!), ref.polyfit.coef[k], 1e-11)
    );
    const { cov } = polyfit(xs, ys, 2, { cov: true, order: 'descending' });
    const square = [
      ['m^2/s^4', 'm^2/s^3', 'm^2/s^2'],
      ['m^2/s^3', 'm^2/s^2', 'm^2/s'],
      ['m^2/s^2', 'm^2/s', 'm^2'],
    ];
    cov!.forEach((row, i) =>
      row.forEach((v, j) => close(inSI(v, square[i]![j]!), ref.polyfit.cov[i][j], 1e-11))
    );
  });

  it('polyfit takes weights in 1/y and reports diagnostics with units', () => {
    const want = ref.polyfitWeighted;
    const w = [1, 2, 1, 3, 2, 5].map((s) => unit(1 / s, 'cm^-1'));
    const r = polyfit(xs, ys, 2, { w, cov: 'unscaled', full: true, order: 'descending' });
    ['m/s^2', 'm/s', 'm'].forEach((u, k) => close(inSI(r.coefficients[k], u), want.coef[k], 1e-11));
    close(inSI(r.cov![0]![2], 'm^2/s^2'), want.cov[0][2], 1e-11);
    close(inSI(r.cov![2]![2], 'm^2'), want.cov[2][2], 1e-11);
    close(r.residuals[0] as number, want.rss[0]);
    close(r.S.normr as number, Math.sqrt(want.rss[0]));

    const n = polyfit(xs, ys, 2, { normalize: true, order: 'descending' });
    closeAll(n.coefficients, 'm', ref.polyfitNormalized.coef, 1e-11);
    closeAll(n.mu!, 's', ref.polyfitNormalized.mu);
    expect(
      polyfit(
        xs,
        x.map((v) => 2 * v),
        1
      )[0]
    ).toBeTypeOf('number');
  });

  const t = make(ref.decay.t);
  const d = make(ref.decay.d);
  const model = (ti: Quantity, p: Quantity[]): Quantity =>
    multiply(p[0], exp(-(divide(ti, p[1]) as number))) as Quantity;
  const p0 = [unit(40, 'cm'), unit(200, 'ms')];

  it('curvefit gives each parameter in the unit of its start value', () => {
    const p = curvefit(model, t, d, p0) as U[];
    expect(p.map((v) => v.formatUnits())).toEqual(['cm', 'ms']);
    close(inSI(p[0], 'm'), ref.decay.popt[0], 1e-8);
    close(inSI(p[1], 's'), ref.decay.popt[1], 1e-8);
  });

  it('curvefit honours its options with Units', () => {
    const full = curvefit(model, t, d, p0, { fullOutput: true, tol: 1e-14 });
    close(inSI(full.popt[0], 'm'), ref.decay.popt[0], 1e-8);
    // The covariance comes from a finite-difference Jacobian in both libraries.
    close(inSI(full.pcov[0]![1], 'm*s'), ref.decay.pcov[0][1], 1e-10);
    close(inSI(full.pcov[1]![1], 's^2'), ref.decay.pcov[1][1], 1e-10);
    const sigma = [5, 5, 4, 3, 2, 1].map((s) => unit(s, 'mm'));
    const weighted = curvefit(model, t, d, p0, {
      sigma,
      absoluteSigma: true,
      fullOutput: true,
      tol: 1e-14,
    });
    close(inSI(weighted.popt[0], 'm'), ref.decay.sigmaPopt[0], 1e-8);
    close(inSI(weighted.popt[1], 's'), ref.decay.sigmaPopt[1], 1e-8);
    close(inSI(weighted.pcov[1]![1], 's^2'), ref.decay.sigmaPcov[1][1], 1e-10);
    const variance = sigma.map((si, i) =>
      sigma.map((sj, j) => (i === j ? (multiply(si, sj) as U) : unit(0, 'mm^2')))
    );
    const full2 = curvefit(model, t, d, p0, { sigma: variance, tol: 1e-14 }) as U[];
    close(inSI(full2[1], 's'), ref.decay.sigmaPopt[1], 1e-8);
    const bounded = curvefit(model, t, d, p0, {
      bounds: [
        [unit(0, 'm'), unit(450, 'mm')],
        [unit(0, 's'), unit(1, 's')],
      ],
      tol: 1e-14,
    }) as U[];
    // The bound is active at the solution, which the interior method approaches from inside.
    close(inSI(bounded[0], 'm'), ref.decay.boundedPopt[0], 1e-6);
    close(inSI(bounded[1], 's'), ref.decay.boundedPopt[1], 1e-6);
    const jac = (p: Quantity[]): Quantity[][] =>
      t.map((ti) => {
        const e = exp(-(divide(ti, p[1]) as number)) as number;
        return [e, multiply(multiply(p[0], e), divide(ti, multiply(p[1], p[1]))) as Quantity];
      });
    const withJac = curvefit(model, t, d, p0, { jac, tol: 1e-14 }) as U[];
    close(inSI(withJac[1], 's'), ref.decay.popt[1], 1e-9);
    expect(() => curvefit(model, t, d, p0, { sigma: [1, 1, 1, 1, 1, 1] })).toThrow(TypeError);
    expect(() =>
      curvefit(model, t, d, p0, {
        bounds: [
          [unit(0, 's'), null],
          [null, null],
        ],
      })
    ).toThrow(DimensionError);
  });

  it('curvefit rejects a model that returns another dimension', () => {
    expect(() =>
      curvefit((ti: Quantity, p: Quantity[]) => multiply(p[0], ti) as Quantity, t, d, [
        unit(1, 'm'),
      ])
    ).toThrow(DimensionError);
    expect(() =>
      curvefit((xi, p) => (p[0] as number) * (xi as number), [0, 1, 2], d.slice(0, 3), [1])
    ).toThrow(TypeError);
  });

  it('levenbergMarquardt takes Unit parameters and a Unit residual', () => {
    const residual = (p: Quantity[]): Quantity[] =>
      t.map((ti, i) => subtract(model(ti, p), d[i]) as Quantity);
    const r = levenbergMarquardt(residual, p0, { tol: 1e-14 });
    expect(r.converged).toBe(true);
    close(inSI(r.x[0], 'm'), ref.decay.popt[0], 1e-8);
    close(inSI(r.x[1], 's'), ref.decay.popt[1], 1e-8);
    close(inSI(r.residualNorm, 'm'), ref.decay.residualNorm, 1e-11);
    const bounded = levenbergMarquardt(residual, p0, {
      tol: 1e-14,
      bounds: { lb: [unit(0, 'm'), null], ub: [unit(45, 'cm'), unit(1, 's')] },
    });
    close(inSI(bounded.x[1], 's'), ref.decay.boundedPopt[1], 1e-6);
  });

  it('levenbergMarquardt does not converge on a wrong residual', () => {
    const bare = (p: number[]): number[] => [p[0]! - (unit(1, 'm') as never)];
    // JavaScript makes `number - Unit` NaN before the solver sees it. Plain NaN residuals return
    // without an error (tests/numeric/optimizers/levenberg-marquardt.test.ts), not as converged.
    expect(levenbergMarquardt(bare, [1]).converged).toBe(false);
    const nan = (): number[] => [Number.NaN];
    expect(() => levenbergMarquardt(nan as never, [unit(1, 'm')])).toThrow(RangeError);
    const mixed = (p: U[]): Quantity[] => [p[0]!, unit(1, 's')];
    expect(() => levenbergMarquardt(mixed, [unit(1, 'm')])).toThrow(DimensionError);
    const half = (p: U[]): Quantity[] => [p[0]!, 1];
    expect(() => levenbergMarquardt(half, [unit(1, 'm')])).toThrow(TypeError);
  });
});

describe('#1639 linear systems and norms with Units', () => {
  const load = [unit(5, 'N'), unit(10, 'N')];
  const flat = (v: unknown): unknown[] =>
    (Array.isArray(v) ? v : (v as { toArray(): unknown[] }).toArray()).flat();

  it('lsolve, lusolve, usolve, linsolve and lstsq carry the unit of b', () => {
    closeAll(
      flat(
        lusolve(
          [
            [2, 1],
            [1, 3],
          ],
          load
        )
      ),
      'N',
      ref.lusolve
    );
    closeAll(
      flat(
        lsolve(
          [
            [2, 0],
            [1, 3],
          ],
          load
        )
      ),
      'N',
      ref.lsolve
    );
    closeAll(
      flat(
        usolve(
          [
            [2, 1],
            [0, 4],
          ],
          load
        )
      ),
      'N',
      [1.25, 2.5]
    );
    closeAll(
      linsolve(
        [
          [2, 1],
          [1, 3],
        ],
        load
      ),
      'N',
      ref.lusolve
    );
    closeAll(
      lstsq(
        [
          [2, 1],
          [1, 3],
        ],
        load
      ) as Quantity[],
      'N',
      ref.lusolve
    );
  });

  it('linsolve derives the unit of each unknown from a matrix with entries of several units', () => {
    // Beam element: displacement and rotations against a force and two moments.
    const K = [
      [unit(12, 'kN/m'), unit(6, 'kN'), 0],
      [unit(6000, 'N'), unit(8, 'kN m'), unit(2000, 'N m')],
      [0, unit(2, 'kN m'), unit(5, 'kN m')],
    ];
    const F = [unit(1.5, 'kN'), unit(200, 'N m'), unit(3000, 'N cm')];
    const factorOptions = [undefined, {}, { SYM: true }, { POSDEF: true }, { TRANSA: true }];
    for (const opts of factorOptions) {
      const sol = (opts === undefined ? linsolve(K, F) : linsolve(K, F, opts)) as Quantity[];
      close(inSI(sol[0], 'm'), ref.stiffness[0]);
      close(sol[1] as number, ref.stiffness[1]);
      close(sol[2] as number, ref.stiffness[2]);
    }
    // A least-squares fit adds the squares of the equations, so they need one dimension.
    expect(() => lstsq(K, F)).toThrow(DimensionError);
    expect(() => linsolve(K, [F[0]!, F[1]!, unit(1, 's')])).toThrow(DimensionError);
    expect(() =>
      linsolve(
        [
          [1, 1],
          [1, 2],
        ],
        [unit(1, 'N'), 3]
      )
    ).toThrow(TypeError);
  });

  it('leastSquares and lstsq fit an overdetermined system', () => {
    const A = [
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3.5],
    ];
    const b = [unit(0, 'm'), unit(1, 'm'), unit(380, 'cm'), unit(7, 'm')];
    closeAll(lstsq(A, b) as Quantity[], 'm', ref.lstsq);
    closeAll(leastSquares(A, b), 'm', ref.lstsq);
    const full = lstsq(A, b, { fullOutput: true });
    close(inSI(full.residuals[0], 'm^2'), ref.lstsqResidual);
    expect(full.rank).toBe(2);
    const At = A.map((r) => [r[0]!, unit(r[1]!, 's')]);
    const v = leastSquares(At, b);
    close(inSI(v[1], 'm/s'), ref.lstsq[1]);
    expect(() => lstsq(A, [b[0]!, unit(1, 's'), b[2]!, b[3]!])).toThrow(DimensionError);
  });

  it('det, inv, multiply, dot, cross and norm work on Unit matrices', () => {
    const M = [
      [unit(2, 'm'), unit(1, 'm')],
      [unit(1, 'm'), unit(3, 'm')],
    ];
    close(inSI(det(M), 'm^2'), 5);
    closeAll(flat(inv(M)), 'm^-1', [0.6, -0.2, -0.2, 0.4]);
    closeAll(flat(multiply(M, load)), 'N m', [20, 35]);
    close(inSI(dot(load, [unit(1, 'm'), unit(2, 'm')]), 'N m'), 25);
    const c = cross(
      [unit(1, 'm'), unit(0, 'm'), unit(0, 'm')],
      [unit(0, 'N'), unit(1, 'N'), unit(0, 'N')]
    );
    closeAll(flat(c), 'N m', [0, 0, 1]);
    // Frobenius norm of [[2,1],[1,3]] is sqrt(15).
    close(inSI(norm(M, 'fro'), 'm'), Math.sqrt(15));
  });

  it('norm of a Unit vector has the common unit', () => {
    const v = [unit(3, 'm'), unit(400, 'cm'), unit(12, 'ft')];
    close(inSI(norm(v), 'm'), ref.norms['2']);
    for (const [p, key] of [
      [1, '1'],
      [2, '2'],
      [3, '3'],
      [Infinity, 'inf'],
      [-Infinity, '-inf'],
    ] as const) {
      close(inSI(norm(v, p), 'm'), ref.norms[key]);
    }
    expect(() => norm([unit(3, 'm'), unit(4, 's')])).toThrow(DimensionError);
    expect(() => norm([unit(3, 'm'), 4])).toThrow(TypeError);
    expect(norm([])).toBe(0);
  });
});

describe('#1639 rounding and modulo of Units', () => {
  it('rounds the number that the unit is written with', () => {
    for (const [v, up, down, toZero] of ref.rounding) {
      for (const u of ['m', 'cm']) {
        expect((ceil(unit(v, u)) as U).toString()).toBe(unit(up, u).toString());
        expect((floor(unit(v, u)) as U).toString()).toBe(unit(down, u).toString());
        expect((fix(unit(v, u)) as U).toString()).toBe(unit(toZero, u).toString());
      }
    }
    // MATLAB and Mathcad round half away from zero.
    expect((round(unit(5.5, 'm')) as U).toString()).toBe('6 m');
    expect((round(unit(-2.5, 'm')) as U).toString()).toBe('-3 m');
    expect((round(unit(570.4, 'cm')) as U).toNumeric('cm')).toBe(570);
    expect(() => floor(new Unit(null, 'm'))).toThrow(TypeError);
  });

  it('gives the floored modulo in the unit of the dividend', () => {
    for (const [a, b, m] of ref.mod) {
      close(inSI(mod(unit(a, 'm'), unit(b, 'm')), 'm'), m);
    }
    const r: unknown = mod(unit(5, 'm'), unit(300, 'cm'));
    expect((r as U).formatUnits()).toBe('m');
    close(inSI(r, 'm'), 2);
    expect(() => mod(unit(5, 'm'), unit(3, 's'))).toThrow(DimensionError);
    expect(() => mod(unit(5, 'm'), 3 as never)).toThrow(TypeError);
  });
});

describe('#1639 solveODE with a Unit time span', () => {
  it('stiff methods give the same trajectory as numbers', () => {
    const k = unit(-0.01, 's^-1');
    const room = unit(293.15, 'K');
    for (const method of ['BDF', 'Radau', 'Rosenbrock', 'LSODA', 'RK45'] as const) {
      const sol = solveODE(
        (_t: Quantity, T: Quantity) => multiply(k, subtract(T, room)) as U,
        [unit(0, 's'), unit(2, 'min')],
        unit(353.15, 'K'),
        { method, tol: 1e-9 }
      ) as { t: U[]; y: U[] };
      const T = sol.y[sol.y.length - 1];
      // tol 1e-9 is the local error per step; the global error stays near 1e-6 relative.
      close(inSI(T, 'K'), ref.cooling, 1e-6);
      close(inSI(sol.t[sol.t.length - 1], 's'), 120);
    }
  });
});
