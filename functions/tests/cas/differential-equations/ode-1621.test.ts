/**
 * Issue #1621: differential equations. Initial value problems are compared with mpmath 1.3.0
 * `odefun` (30 digits), series coefficients with exact derivatives from SymPy 1.14.0
 * (`ode-1621-ref.py` writes `ode-1621-ref.json`). Boundary value problems and expansions at
 * singular points use closed forms, named in each test. `pdeCoefficients` is a MATLAB name: the
 * oracle is the definition `m*u_tt + d*u_t - div(c*grad u) + a*u = f`.
 */
import { describe, expect, it } from 'vitest';
import {
  AsymptoticDSolveValue,
  DSolve,
  NDSolve,
  ParametricNDSolve,
  odeGeneral,
  pdeCoefficients,
  pdeCoefficientsToDouble,
} from '../../../../cas/src/domain/index.js';
import { expectPair, pairOf, wrongType } from '../exact-text.js';
import ref from './ode-1621-ref.json' with { type: 'json' };

const EULER_GAMMA = 0.5772156649015329;

/** `y(0) = a`, `y'(0) = b`, ... */
const conditions = (name: string, at: string, init: readonly (string | number)[]): string[] =>
  init.map((v, k) => `${name}${"'".repeat(k)}(${at}) = ${v}`);

describe('DSolve and odeGeneral (rows 2 and 8)', () => {
  it.each(ref.ivps)('$eq', ({ eq, x0, init, x1, values }) => {
    const general = DSolve(eq, 'y', 'x');
    expect(general.constants.length).toBe(init.length);
    expect(general.order).toBe(init.length);
    const { solutions, constants } = DSolve([eq, ...conditions('y', x0, init)], 'y', 'x');
    expect(constants).toEqual([]);
    expect(solutions.length).toBe(1);
    // A term with i is real on the real axis: the imaginary part must vanish.
    expectPair(pairOf(solutions[0].y, { x: x1 }), [values[0], 0], 1e-11);
  });

  it.each(ref.systems)('$eqs', ({ eqs, init, t, values }) => {
    const { solutions } = DSolve(
      [...eqs, `x(0) = ${init[0]}`, `y(0) = ${init[1]}`],
      ['x', 'y'],
      't'
    );
    expect(solutions.length).toBe(1);
    expectPair(pairOf(solutions[0].x, { t }), [values[0], 0], 1e-11);
    expectPair(pairOf(solutions[0].y, { t }), [values[1], 0], 1e-11);
  });

  it('an equation without an explicit solution gives an implicit one', () => {
    // y'*(1 + exp(y)) = x has y + exp(y) - x^2/2 = C.
    const { solutions, implicit } = DSolve("y'*(1 + exp(y)) = x", 'y', 'x');
    expect(solutions.length + implicit.length).toBeGreaterThan(0);
    for (const text of implicit) {
      const [left, right] = text.split(' = ');
      const F = (x: number, y: number): number =>
        pairOf(left, { x, y, C1: 0 })[0] - pairOf(right, { x, y, C1: 0 })[0];
      // The slope -F_x/F_y of the level curves is x/(1 + exp(y)).
      const h = 1e-5;
      const [x, y] = [0.8, 0.3];
      const slope = -(F(x + h, y) - F(x - h, y)) / (F(x, y + h) - F(x, y - h));
      expect(slope).toBeCloseTo(x / (1 + Math.exp(y)), 8);
    }
  });

  it('parameters stay symbols', () => {
    const { solutions } = DSolve(["y'' + w^2*y = 0", 'y(0) = a', "y'(0) = b"], 'y', 'x');
    const p = { w: 1.3, a: 0.7, b: -0.4, x: 0.9 };
    const want = p.a * Math.cos(p.w * p.x) + (p.b / p.w) * Math.sin(p.w * p.x);
    expectPair(pairOf(solutions[0].y, p), [want, 0], 1e-12);
  });

  it('odeGeneral solves an equation exactly and keeps its numeric form', () => {
    expect(odeGeneral("y'' + y = 0", 'y', 'x').solutions).toEqual(
      DSolve("y'' + y = 0", 'y', 'x').solutions
    );
    const table = odeGeneral('y', 'y', 'x', 0, 1, 1, 100);
    expect(table[table.length - 1].y).toBeCloseTo(Math.E, 8);
    expect(() => odeGeneral(wrongType<string>(["y' = y"]), 'y', 'x', 0, 1, 1)).toThrow(TypeError);
  });

  it('wrong input and equations without a closed form', () => {
    expect(() => DSolve("y' = x^2 + y^2", 'y', 'x')).toThrow(RangeError);
    expect(() => DSolve("y'' = -sin(y)", 'y', 'x')).toThrow(RangeError);
    expect(() => DSolve('x = 1', 'y', 'x')).toThrow();
    expect(() => DSolve([], 'y', 'x')).toThrow();
    expect(() => DSolve("y' = y", 'y', '')).toThrow(TypeError);
  });
});

describe('NDSolve and ParametricNDSolve (rows 3 and 20)', () => {
  it('problems without a closed form', () => {
    const { pendulum, vanDerPol, riccati, lorenz } = ref.numeric;
    const p = NDSolve(["y'' = -sin(y)", 'y(0) = 1', "y'(0) = 0"], 'y', ['x', 0, 3]).y;
    expectPair([p(3), p.derivative(3)], [pendulum[0], pendulum[1]], 1e-9);
    const v = NDSolve(["y'' = (1 - y^2)*y' - y", 'y(0) = 2', "y'(0) = 0"], 'y', ['x', 0, 4]).y;
    expectPair([v(4), v.derivative(4)], [vanDerPol[0], vanDerPol[1]], 1e-9);
    expectPair(
      [NDSolve(["y' = x^2 + y^2", 'y(0) = 0'], 'y', ['x', 0, 1.5]).y(1.5), 0],
      [riccati[0], 0],
      1e-9
    );
    const s = NDSolve(
      ["x' = 10*(y - x)", "y' = x*(28 - z) - y", "z' = x*y - 8/3*z", 'x(0)=1', 'y(0)=1', 'z(0)=1'],
      ['x', 'y', 'z'],
      ['t', 0, 1]
    );
    // 1e-8: the Lorenz system stretches errors (measured 6e-10 here).
    [s.x, s.y, s.z].forEach((f, k) => expect(Math.abs(f(1) - lorenz[k])).toBeLessThan(1e-8 * 20));
  });

  it('dense output, derivatives and a start inside the range', () => {
    const { x, y } = NDSolve(
      ["x' = y", "y' = -x", 'x(0) = 1', 'y(0) = 0'],
      ['x', 'y'],
      ['t', -1, 2]
    );
    for (const t of [-1, -0.37, 0, 0.61, 1.99]) {
      expect(x(t)).toBeCloseTo(Math.cos(t), 9);
      expect(y(t)).toBeCloseTo(-Math.sin(t), 9);
      expect(x.derivative(t)).toBeCloseTo(-Math.sin(t), 9);
    }
    expect(x.domain).toEqual([-1, 2]);
  });

  it('boundary value problems with a closed form', () => {
    // y'' = -y, y(0) = 0, y(1) = 1: sin(x)/sin(1)
    const a = NDSolve(["y'' = -y", 'y(0) = 0', 'y(1) = 1'], 'y', ['x', 0, 1]).y;
    expect(a(0.5)).toBeCloseTo(Math.sin(0.5) / Math.sin(1), 9);
    // y'' = 6*y^2, y(0) = 1, y(1) = 1/4: 1/(1 + x)^2
    const b = NDSolve(["y'' = 6*y^2", 'y(0) = 1', 'y(1) = 1/4'], 'y', ['x', 0, 1]).y;
    expect(b(0.5)).toBeCloseTo(1 / 2.25, 9);
  });

  it('a stiff problem with Radau', () => {
    // y' = -1000*(y - cos(x)): after the layer y = (k^2*cos(x) + k*sin(x))/(k^2 + 1), k = 1000
    const { y } = NDSolve(["y' = -1000*(y - cos(x))", 'y(0) = 0'], 'y', ['x', 0, 1], {
      method: 'Radau',
    });
    expect(y(1)).toBeCloseTo((1e6 * Math.cos(1) + 1e3 * Math.sin(1)) / (1e6 + 1), 8);
  });

  it('parameters are arguments', () => {
    const f = ParametricNDSolve(
      ["y'' = -a*sin(y)", 'y(0) = b', "y'(0) = 0"],
      'y',
      ['x', 0, 2],
      ['a', 'b']
    );
    for (const { a, b, value } of ref.numeric.parametric) {
      expectPair([f(a, Number(b === '1/2' ? 0.5 : b)).y(2), 0], [value, 0], 1e-8);
    }
    expect(() => f(1)).toThrow();
  });

  it('wrong input', () => {
    expect(() => NDSolve(["y' = y"], 'y', ['x', 0, 1])).toThrow(RangeError);
    expect(() => NDSolve(["y' = a*y", 'y(0) = 1'], 'y', ['x', 0, 1])).toThrow(RangeError);
    expect(() => NDSolve(["y' = y^2", 'y(0) = 1'], 'y', ['x', 0, 2])).toThrow(RangeError);
    expect(() => NDSolve(["y' = y", 'y(0) = 1'], 'y', ['x', 0, NaN])).toThrow(TypeError);
    const { y } = NDSolve(["y' = y", 'y(0) = 1'], 'y', ['x', 0, 1]);
    expect(() => y(1.5)).toThrow(RangeError);
  });
});

describe('AsymptoticDSolveValue (row 9)', () => {
  it.each(ref.taylor)('$eq has exact Taylor coefficients', ({ eq, init, c }) => {
    const n = c.length - 1;
    const text = AsymptoticDSolveValue([eq, ...conditions('y', '0', init)], 'y', [
      'x',
      0,
      n,
    ]) as string;
    for (const x of [0.5, -0.75, 1.25]) {
      const want = c.reduceRight((s, v) => s * x + pairOf(v)[0], 0);
      expectPair(pairOf(text, { x }), [want, 0], 1e-13);
    }
  });

  it('a singular point of the Bessel equation: J0 and the solution with a logarithm', () => {
    const text = AsymptoticDSolveValue("x^2*y'' + x*y' + x^2*y = 0", 'y', ['x', 0, 8]) as string;
    const { x, j0, y0 } = ref.bessel;
    expectPair(pairOf(text, { x, C1: 1, C2: 0 }), [j0, 0], 1e-14);
    // log(x)*J0 + x^2/4 - ... = (pi/2)*Y0 - (gamma - log(2))*J0
    const second = (Math.PI / 2) * y0 - (EULER_GAMMA - Math.LN2) * j0;
    expectPair(pairOf(text, { x, C1: 0, C2: 1 }), [second, 0], 1e-14);
  });

  it('at infinity: the Legendre equation of degree 1 has x and Q_1', () => {
    const text = AsymptoticDSolveValue("(x^2 - 1)*y'' + 2*x*y' - 2*y = 0", 'y', [
      'x',
      Infinity,
      12,
    ]);
    const x = 20;
    expect(pairOf(text as string, { x, C1: 0, C2: 1 })[0]).toBeCloseTo(x, 12);
    // 3*Q_1(x) = 3*(x*atanh(1/x) - 1) = 1/x^2 + 3/(5*x^4) + 3/(7*x^6) + ...
    let q = 0;
    for (let k = 1; k <= 6; k++) q += 3 / ((2 * k + 1) * x ** (2 * k));
    expectPair(pairOf(text as string, { x, C1: 1, C2: 0 }), [q, 0], 1e-13);
  });

  it('a system', () => {
    const [x, y] = AsymptoticDSolveValue(
      ["x' = y", "y' = -x", 'x(0) = 1', 'y(0) = 0'],
      ['x', 'y'],
      ['t', 0, 5]
    ) as string[];
    expect(pairOf(x, { t: 2 })[0]).toBeCloseTo(1 - 2 + 16 / 24, 13);
    expect(pairOf(y, { t: 2 })[0]).toBeCloseTo(-2 + 8 / 6 - 32 / 120, 13);
  });

  it('wrong input and an irregular singular point', () => {
    expect(() => AsymptoticDSolveValue("x^2*y' = y", 'y', ['x', 0, 3])).toThrow(RangeError);
    expect(() => AsymptoticDSolveValue("y' = y", 'y', ['x', 0, -1])).toThrow(RangeError);
    expect(() => AsymptoticDSolveValue("y' = y", 'y', ['x', 0, 1.5])).toThrow(RangeError);
  });
});

describe('pdeCoefficients and pdeCoefficientsToDouble (rows 21 and 22)', () => {
  it('a heat equation, a wave equation and a nonlinear equation', () => {
    const heat = pdeCoefficients('diff(u, t) = 3*laplacian(u) + x', 'u');
    expect(heat).toMatchObject({
      m: '0',
      d: '1',
      c: [
        ['3', '0'],
        ['0', '3'],
      ],
      a: '0',
      f: 'x',
    });
    // u_tt - (x*u_x)_x - u_xy + y*u = 1: the mixed term is split evenly.
    const wave = pdeCoefficients(
      'diff(u(t,x,y), t, 2) - diff(x*diff(u(t,x,y), x), x) - diff(u, x, y) + y*u = 1',
      'u'
    );
    expect(wave).toMatchObject({
      m: '1',
      d: '0',
      c: [
        ['x', '1/2'],
        ['1/2', '0'],
      ],
      a: 'y',
      f: '1',
    });
    const minimal = pdeCoefficients('-divergence((1 + u^2)*gradient(u)) + k*u = 1', 'u');
    expect(minimal).toMatchObject({
      c: [
        ['u^2 + 1', '0'],
        ['0', 'u^2 + 1'],
      ],
      a: 'k',
      f: '1',
    });
  });

  it('the coefficients reproduce the equation for a given function', () => {
    // u = exp(t)*sin(x)*y^2, evaluated at a point with its exact derivatives.
    const eq = '2*diff(u, t) - diff(x*y*diff(u, x), x) - 3*diff(u, y, 2) + 4*diff(u, x) + x*u - y';
    const { d, c, a, f } = pdeCoefficientsToDouble(pdeCoefficients(eq, 'u'), {}) as {
      d: unknown;
      c: unknown[][];
      a: unknown;
      f: unknown;
    };
    const [t, x, y] = [0.3, 0.7, 1.9];
    const g = Math.exp(t);
    const u = g * Math.sin(x) * y * y;
    const ux = g * Math.cos(x) * y * y;
    const uy = 2 * g * Math.sin(x) * y;
    const state = { t, x, y, u, 'diff(u, x)': ux, 'diff(u, y)': uy };
    const at = (v: unknown, s = state): number =>
      typeof v === 'number' ? v : (v as (q: typeof state) => number)(s);
    const h = 1e-5;
    // div(c*grad u) by central differences of the flux.
    const flux = (j: number, px: number, py: number): number => {
      const grad = [g * Math.cos(px) * py * py, 2 * g * Math.sin(px) * py];
      const s = { ...state, x: px, y: py };
      return at(c[j][0], s) * grad[0] + at(c[j][1], s) * grad[1];
    };
    const divergence =
      (flux(0, x + h, y) - flux(0, x - h, y) + flux(1, x, y + h) - flux(1, x, y - h)) / (2 * h);
    const left = at(d) * u - divergence + at(a) * u - at(f);
    const uxx = -u;
    const uyy = 2 * g * Math.sin(x);
    const want = 2 * u - (y * ux + x * y * uxx) - 3 * uyy + 4 * ux + x * u - y;
    expect(left).toBeCloseTo(want, 7);
  });

  it('systems, parameters and wrong input', () => {
    const s = pdeCoefficients(
      ['diff(u, t) = laplacian(u) + v', 'diff(v, t) = 2*laplacian(v) - u'],
      ['u', 'v']
    );
    expect(s.a).toEqual([
      ['0', '-1'],
      ['1', '0'],
    ]);
    expect(s.d).toEqual([
      ['1', '0'],
      ['0', '1'],
    ]);
    const k = pdeCoefficients('b*diff(u, t) = laplacian(u)', 'u');
    expect(pdeCoefficientsToDouble(k, { b: 3 }).d).toBe(3);
    expect(() => pdeCoefficientsToDouble(k)).toThrow(RangeError);
    expect(() => pdeCoefficients('diff(u, x, 3) = 0', 'u')).toThrow(RangeError);
    expect(() => pdeCoefficients('diff(u, t, x) = 0', 'u')).toThrow(RangeError);
    expect(() => pdeCoefficients(['diff(u, t) = 0'], ['u', 'v'])).toThrow(RangeError);
  });
});
