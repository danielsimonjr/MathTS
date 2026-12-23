/**
 * Issue #1619 rows 5, 10, 11, 22, 23: eigenproblems of differential operators and numeric
 * solutions.
 *
 * Oracle: SciPy zeros of the characteristic functions, mpmath Taylor-series solutions, SciPy
 * Radau for the stiff problem (`../calculus/calculus-1619-ref.py`) and exact solutions in the
 * tests. An exact eigenfunction is checked by its equation at a point.
 */
import { describe, expect, it } from 'vitest';
import {
  DEigensystem,
  DEigenvalues,
  NDEigensystem,
  NDEigenvalues,
  NDSolveValue,
} from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';
import { derivatives, near, valueOf } from '../calculus/ref-1619.js';

describe('DEigensystem and DEigenvalues', () => {
  // [operator, region, eigenvalues, the operator on (u, u', u'') at x]
  type Row = [
    string | string[],
    [string, string | number, string | number],
    number[],
    (x: number, u: number[]) => number,
  ];
  const PI2 = Math.PI ** 2;
  it.each<Row>([
    [["-u''(x)", 'u = 0'], ['x', 0, 1], [PI2, 4 * PI2, 9 * PI2], (_, u) => -u[2]],
    [["-u''(x)"], ['x', 0, 'pi'], [0, 1, 4], (_, u) => -u[2]],
    [["-u''(x)", 'u(0)=0'], ['x', 0, 1], [PI2 / 4, (9 * PI2) / 4, (25 * PI2) / 4], (_, u) => -u[2]],
    [
      "-u''(x)+x^2*u(x)",
      ['x', '-Infinity', 'Infinity'],
      [1, 3, 5, 7],
      (x, u) => x * x * u[0] - u[2],
    ],
    [
      "-(1-x^2)*u''(x)+2*x*u'(x)",
      ['x', -1, 1],
      [0, 2, 6, 12],
      (x, u) => 2 * x * u[1] - (1 - x * x) * u[2],
    ],
    [
      "-u''(x)+2*x*u'(x)",
      ['x', '-Infinity', 'Infinity'],
      [0, 2, 4, 6],
      (x, u) => 2 * x * u[1] - u[2],
    ],
    [
      "-x*u''(x)-(1-x)*u'(x)",
      ['x', 0, 'Infinity'],
      [0, 1, 2, 3],
      (x, u) => -x * u[2] - (1 - x) * u[1],
    ],
  ])('%j on %j', (op, region, values, L) => {
    const { eigenvalues, eigenfunctions } = DEigensystem(op, 'u(x)', region, values.length);
    expect(eigenvalues).toEqual(DEigenvalues(op, 'u(x)', region, values.length));
    values.forEach((v, i) => {
      near(valueOf(eigenvalues[i]), v);
      const u = derivatives((x) => valueOf(eigenfunctions[i], { x }), 0.37, 2);
      // Central differences: relative error about 1e-8
      near(L(0.37, u), v * u[0], 1e-6);
    });
  });
  it('parameters, periodic conditions and a rectangle', () => {
    expect(DEigenvalues(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 'L'], 2)).toEqual([
      'pi^2 / L^2',
      '4 * pi^2 / L^2',
    ]);
    const ring = ["-u''(x)", 'u(0)=u(2*pi)', "u'(0)=u'(2*pi)"];
    expect(DEigenvalues(ring, 'u(x)', ['x', 0, '2*pi'], 5)).toEqual(['0', '1', '1', '4', '4']);
    const box = ['-diff(u(x,y),x,2)-diff(u(x,y),y,2)', 'u=0'];
    const region = [
      ['x', 0, 'pi'],
      ['y', 0, 'pi'],
    ] as const;
    expect(DEigenvalues(box, 'u(x,y)', region, 5)).toEqual(['2', '5', '5', '8', '10']);
  });
  it('normalize gives unit norm', () => {
    const { eigenfunctions } = DEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 'L'], 1, {
      normalize: true,
    });
    near(valueOf(eigenfunctions[0], { x: 1, L: 2 }), 1);
  });
  it('refuses what has no closed spectrum', () => {
    const region = ['x', 0, 1] as const;
    const dep = ["-u''(x)", "u'(0)+u(0)=0", 'u(1)=0'];
    expect(() => DEigensystem(dep, 'u(x)', region, 3)).toThrow(RangeError);
    expect(() => DEigensystem(["-u''(x)", 'u=1'], 'u(x)', region, 3)).toThrow(RangeError);
    expect(() => DEigensystem(["-u(x)*u''(x)", 'u=0'], 'u(x)', region, 3)).toThrow(RangeError);
    expect(() => DEigensystem("-u''(x)", 'u(x)', region, 0)).toThrow(RangeError);
  });
});

describe('NDEigensystem and NDEigenvalues against SciPy', () => {
  const near9 = (a: number[], b: number[]): void => {
    expect(a).toHaveLength(b.length);
    a.forEach((v, i) => near(v, b[i], 1e-9));
  };
  it('Robin condition, Airy and Bessel operators', () => {
    const robin = ["-u''(x)", 'u(0)=0', "u'(1)+3*u(1)=0"];
    near9(NDEigenvalues(robin, 'u(x)', ['x', 0, 1], 4), ref.eigen.robin);
    const airy = ["-u''(x)+x*u(x)", 'u(0)=0', 'u(16)=0'];
    near9(NDEigenvalues(airy, 'u(x)', ['x', 0, 16], 3), ref.eigen.airy);
    const bessel = ["-u''(x)-u'(x)/x", 'u(1)=0'];
    near9(NDEigenvalues(bessel, 'u(x)', ['x', 0, 1], 3), ref.eigen.bessel);
  });
  it('a clamped beam', () => {
    const beam = ['diff(u(x),x,4)', 'u(0)=0', "u'(0)=0", 'u(1)=0', "u'(1)=0"];
    // The differentiation matrix of order 4 loses digits: measured error 3e-8
    NDEigenvalues(beam, 'u(x)', ['x', 0, 1], 3).forEach((v, i) => near(v, ref.eigen.beam[i], 1e-6));
  });
  it('a rectangle', () => {
    const box = ['-diff(u(x,y),x,2)-diff(u(x,y),y,2)', 'u=0'];
    const region = [
      ['x', 0, 'pi'],
      ['y', 0, 'pi'],
    ] as const;
    near9(NDEigenvalues(box, 'u(x,y)', region, 5), [2, 5, 5, 8, 10]);
  });
  it('eigenfunctions are normalized functions', () => {
    const r = NDEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 1], 2);
    near(Math.abs(r.eigenfunctions[1](0.3)), Math.SQRT2 * Math.sin(0.6 * Math.PI), 1e-9);
  });
  it('rejects wrong input', () => {
    expect(() => NDEigenvalues("-u''(x)", 'u(x)', ['x', 0, 1], 1.5)).toThrow(RangeError);
    expect(() => NDEigenvalues(["-a*u''(x)", 'u=0'], 'u(x)', ['x', 0, 1], 2)).toThrow(RangeError);
  });
});

describe('NDSolveValue', () => {
  it('initial value problems against mpmath', () => {
    const y = NDSolveValue("y''+sin(y)=0, y(0)=1, y'(0)=0", 'y', ['x', 0, 10]);
    ref.pendulum.x.forEach((v, i) => near(y(v), ref.pendulum.y[i], 1e-8));
  });
  it('a stiff problem against SciPy Radau', () => {
    const eq = "y''=1000*(1-y^2)*y'-y, y(0)=2, y'(0)=0";
    near(NDSolveValue(eq, 'y', ['x', 0, 500])(500), ref.vanDerPol, 1e-7);
  });
  it('dense output, derivatives, systems and expressions', () => {
    const y = NDSolveValue("y''+y=0, y(0)=1, y'(0)=0", 'y(x)', ['x', -3, 20]);
    near(y(-3), Math.cos(3), 1e-8);
    near(y(13.7), Math.cos(13.7), 1e-8);
    near(y.derivative(2), -Math.sin(2), 1e-8);
    expect(y.domain).toEqual([-3, 20]);
    const [a, b] = NDSolveValue(["x'=y", "y'=-x", 'x(0)=1', 'y(0)=0'], ['x', 'y'], ['t', 0, 10]);
    near(a(10), Math.cos(10), 1e-8);
    near(b(10), -Math.sin(10), 1e-8);
    near(NDSolveValue("y''+y=0, y(0)=1, y'(0)=0", "y^2+y'^2", ['x', 0, 10])(7), 1, 1e-8);
  });
  it('boundary value problems, linear and nonlinear', () => {
    const y = NDSolveValue("y''+y=0, y(0)=0, y(1)=2", 'y', ['x', 0, 1]);
    near(y(0.5), (2 * Math.sin(0.5)) / Math.sin(1), 1e-8);
    // y = 4/(1 + x)^2
    const z = NDSolveValue("y''=1.5*y^2, y(0)=4, y(1)=1", 'y', ['x', 0, 1]);
    near(z(0.5), 4 / 2.25, 1e-7);
  });
  it('partial equations against exact solutions', () => {
    const square = (t: number) =>
      [
        ['x', 0, 1],
        ['t', 0, t],
      ] as [[string, number, number], [string, number, number]];
    const decay = Math.exp(-(Math.PI ** 2) * 0.1);
    const heat = ['u_t=u_xx', 'u(x,0)=sin(pi*x)', 'u(0,t)=0', 'u(1,t)=0'];
    near(
      NDSolveValue(heat, 'u(x,t)', square(0.2))(0.3, 0.1),
      Math.sin(0.3 * Math.PI) * decay,
      1e-7
    );
    const wave = ['u_tt=4*u_xx', 'u(x,0)=sin(pi*x)', 'u_t(x,0)=0', 'u(0,t)=0', 'u(1,t)=0'];
    near(
      NDSolveValue(wave, 'u', square(2))(0.3, 1.3),
      Math.sin(0.3 * Math.PI) * Math.cos(2 * Math.PI * 1.3),
      1e-7
    );
    const flow = ['u_t+u_x=0', 'u(x,0)=exp(-x)', 'u(0,t)=exp(t)'];
    near(NDSolveValue(flow, 'u', square(1))(0.4, 0.7), Math.exp(0.3), 1e-7);
  });
  it('rejects open parameters, missing conditions and blow-up', () => {
    const line = ['x', 0, 1] as const;
    expect(() => NDSolveValue("y'=a*y, y(0)=1", 'y', line)).toThrow(RangeError);
    expect(() => NDSolveValue("y''+y=0, y(0)=1", 'y', line)).toThrow(RangeError);
    expect(() => NDSolveValue("y'=y^2, y(0)=1", 'y', ['x', 0, 2])).toThrow();
    expect(() => NDSolveValue("y'=y, y(0)=1", 'y', ['x', 0, NaN])).toThrow();
  });
});
