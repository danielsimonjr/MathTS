/**
 * Issue #1619 rows 2, 39, 41, 42: exact solutions, Green functions, changes of variables and
 * holonomic equations.
 *
 * Oracle: mpmath Taylor-series solutions of the initial value problems and mpmath values of the
 * holonomic functions (`../calculus/calculus-1619-ref.py`). A Green function is checked by the
 * problem it solves: `u(x) = ∫ G(x, s) f(s) ds` against a solution written out by hand.
 */
import { describe, expect, it } from 'vitest';
import {
  DifferentialRoot,
  DifferentialRootReduce,
  DSolveChangeVariables,
  DSolveValue,
  GreenFunction,
  integrate,
} from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';
import { near, valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const heaviside = (v: number): number => (v > 0 ? 1 : v < 0 ? 0 : 0.5);

describe('DSolveValue against mpmath', () => {
  it.each([...ref.ode, ...ref.odeAtOne])('$eq', ({ eq, x, y }) => {
    const u = DSolveValue(eq, 'y(x)', 'x');
    // The Airy and error functions of the evaluator keep about 11 digits
    x.forEach((v, i) => near(valueOf(u, { x: v }), y[i], 1e-10));
  });
  it('general solutions have the constants C1, C2', () => {
    const u = DSolveValue("y'' + y = 0", 'y(x)', 'x');
    const at = (x: number): number => valueOf(u, { x, C1: 2, C2: 3 });
    const amplitude = Math.hypot(at(0), at(Math.PI / 2));
    near(amplitude, Math.sqrt(13));
    near(at(0.4) + at(0.4 + Math.PI), 0);
  });
  it('boundary values, other values and parameters', () => {
    const u = DSolveValue("y'' + y = 0, y(0) = 0, y(1) = 2", 'y(x)', 'x');
    near(valueOf(u, { x: 0.5 }), (2 * Math.sin(0.5)) / Math.sin(1));
    near(valueOf(DSolveValue("y' = y, y(0) = 1", 'y(2)', 'x')), Math.exp(2));
    near(
      valueOf(DSolveValue("y'' + w^2*y = 0, y(0) = 1, y'(0) = 0", 'y(x)', 'x'), { w: 3, x: 0.7 }),
      Math.cos(2.1)
    );
  });
  it('refuses an equation without a closed form and wrong input', () => {
    expect(() => DSolveValue("y' = sin(x*y)", 'y(x)', 'x')).toThrow(RangeError);
    expect(() => invokeRuntime(DSolveValue, 3, 'y(x)', 'x')).toThrow(TypeError);
  });
});

describe('GreenFunction', () => {
  /** `∫ G(x, s) f(s) ds` with the kink at `s = x` as a break point. */
  const apply = (G: string, f: (s: number) => number, x: number, a: number, b: number): number => {
    const g = (s: number): number => valueOf(G, { x, s, heaviside }) * f(s);
    return (integrate(g, a, x) as number) + (integrate(g, x, b) as number);
  };
  it('a string under a load', () => {
    const G = GreenFunction(["-u''(x)", 'u(0) = 0', 'u(1) = 0'], 'u(x)', ['x', 0, 1], 's');
    near(
      apply(G, () => 1, 0.3, 0, 1),
      (0.3 * 0.7) / 2
    );
    near(
      apply(G, (s) => s, 0.6, 0, 1),
      (0.6 - 0.6 ** 3) / 6
    );
  });
  it('a clamped beam', () => {
    const op = ['diff(u(x),x,4)', 'u(0)=0', "u'(0)=0", 'u(1)=0', "u'(1)=0"];
    const G = GreenFunction(op, 'u(x)', ['x', 0, 1], 's');
    near(
      apply(G, () => 1, 0.3, 0, 1),
      (0.3 * 0.7) ** 2 / 24
    );
  });
  it('variable coefficients', () => {
    // x*u'' + u' = 1 with u(1) = u(2) = 0: u = x - 1 - log(x)/log(2)
    const G = GreenFunction(["x*u''(x)+u'(x)", 'u(1)=0', 'u(2)=0'], 'u(x)', ['x', 1, 2], 's');
    near(
      apply(G, () => 1, 1.4, 1, 2),
      0.4 - Math.log(1.4) / Math.log(2)
    );
  });
  it('initial values and decay at infinity', () => {
    const w = GreenFunction(
      ["u''(t)+w^2*u(t)", 'u(0)=0', "u'(0)=0"],
      'u(t)',
      ['t', 0, 'Infinity'],
      's'
    );
    near(valueOf(w, { t: 2, s: 0.5, w: 3, heaviside }), Math.sin(4.5) / 3);
    near(valueOf(w, { t: 0.2, s: 0.5, w: 3, heaviside }), 0);
    const G = GreenFunction("-u''(x)+u(x)", 'u(x)', ['x', '-Infinity', 'Infinity'], 's');
    near(valueOf(G, { x: 0.3, s: 1.5, heaviside }), Math.exp(-1.2) / 2);
  });
  it('heat, wave and plane Laplace operators', () => {
    const line = ['x', '-Infinity', 'Infinity'] as const;
    const time = ['t', 0, 'Infinity'] as const;
    const at = { x: 0.3, y: 1, t: 2, s: 0.5, k: 0.7, c: 1.5, heaviside };
    const heat = 'diff(u(x,t),t)-k*diff(u(x,t),x,2)';
    near(
      valueOf(GreenFunction(heat, 'u(x,t)', [line, time], ['y', 's']), at),
      Math.exp(-(0.7 ** 2) / (4 * 0.7 * 1.5)) / Math.sqrt(4 * Math.PI * 0.7 * 1.5)
    );
    const wave = GreenFunction(
      'diff(u(x,t),t,2)-c^2*diff(u(x,t),x,2)',
      'u(x,t)',
      [line, time],
      ['y', 's']
    );
    near(valueOf(wave, at), 1 / 3);
    near(valueOf(wave, { ...at, y: 9 }), 0);
    const plane = GreenFunction(
      '-diff(u(x,y),x,2)-diff(u(x,y),y,2)',
      'u(x,y)',
      [line, ['y', '-Infinity', 'Infinity']],
      ['a', 'b']
    );
    near(
      valueOf(plane, { x: 1, y: 2, a: 0.5, b: -1 }),
      -Math.log(Math.hypot(0.5, 3)) / (2 * Math.PI)
    );
  });
  it('refuses conditions that do not fix the function', () => {
    expect(() => GreenFunction("-u''(x)", 'u(x)', ['x', 0, 1], 's')).toThrow(RangeError);
  });
});

describe('DSolveChangeVariables', () => {
  it('an Euler equation with conditions becomes one with constant coefficients', () => {
    const eq = "x^2*y''(x) + x*y'(x) + y(x) = 0, y(1)=2, y'(1)=3";
    const next = DSolveChangeVariables(eq, 'y(x)', 'u(t)', 't = log(x)');
    expect(next).toBe("diff(u(t), t, 2) + u(t) == 0, u(0) == 2, u'(0) == 3");
    // Both problems have the same solution at x = exp(t)
    const u = DSolveValue(next, 'u(t)', 't');
    const y = DSolveValue(eq, 'y(x)', 'x');
    near(valueOf(u, { t: 0.6 }), valueOf(y, { x: Math.exp(0.6) }));
  });
  it('partial equations: polar Laplacian and characteristic coordinates', () => {
    expect(
      DSolveChangeVariables('diff(u(x,y),x,2)+diff(u(x,y),y,2)=0', 'u(x,y)', 'v(r,p)', [
        'x = r*cos(p)',
        'y = r*sin(p)',
      ])
    ).toBe('diff(v(r, p), r, 2) + diff(v(r, p), r, 1) / r + diff(v(r, p), p, 2) / r^2 == 0');
    expect(
      DSolveChangeVariables('diff(u(x,t),t,2)-c^2*diff(u(x,t),x,2)=0', 'u(x,t)', 'v(p,q)', [
        'p=x-c*t',
        'q=x+c*t',
      ])
    ).toBe('diff(v(p, q), p, 1, q, 1) == 0');
  });
  it('a change of the unknown', () => {
    expect(DSolveChangeVariables("y''(x)+2/x*y'(x)+y(x)=0", 'y(x)', 'u(t)', ['x=t', 'y=u/x'])).toBe(
      'diff(u(t), t, 2) + u(t) == 0'
    );
  });
  it('rejects relations that do not give the old variables', () => {
    expect(() => DSolveChangeVariables("y''(x)=y(x)", 'y(x)', 'u(t)', 'x=x')).toThrow(RangeError);
  });
});

describe('DifferentialRootReduce against mpmath', () => {
  it.each(ref.holonomic)('$f', ({ f, order, x0, initial, x, value }) => {
    const r = DifferentialRootReduce(f, 'x');
    expect(r.order).toBe(order);
    expect(r.spec).not.toBeNull();
    if (r.spec === null) return;
    expect(r.spec.x0).toBe(x0);
    initial.forEach((v, k) => near(r.spec?.initial[k] ?? NaN, v, 1e-10));
    // The equation with these values, solved numerically, gives the function back.
    // DifferentialRoot has about 9 digits.
    near(DifferentialRoot(r.spec, x), value, 1e-8);
  });
  it('gives the equation, also with parameters', () => {
    const r = DifferentialRootReduce('exp(a*x)*sin(b*x)', 'x');
    expect(r.coefficients).toEqual(['a^2 + b^2', '-2 * a', '1']);
    expect(r.initial).toEqual(['y(0) == 0', "y'(0) == b"]);
    expect(r.spec).toBeNull();
    expect(DifferentialRootReduce('sin(x)', 'x').equation).toBe('diff(y(x), x, 2) + y(x) == 0');
  });
  it('refuses functions that are not holonomic', () => {
    for (const f of ['tan(x)', 'gamma(x)', 'abs(x)']) {
      expect(() => DifferentialRootReduce(f, 'x'), f).toThrow(RangeError);
    }
  });
});
