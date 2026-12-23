/**
 * Issues #1666 (rows 89, 90) and #1667 (rows 1, 14, 31, 49, 50, 56, 60): symbolic nonlinear
 * and input-affine models. References: SymPy (Carleman matrices, decoupling of a two-input
 * arm) and SciPy (simulation), see gen-control-1667-ref.py; the coordinate changes are
 * checked by their defining identities on simulated trajectories.
 */
import { describe, expect, it } from 'vitest';
import {
  type AffineStateSpaceModel,
  affineStateSpaceModel,
  asymptoticOutputTracker,
  carlemanLinearize,
  delayss,
  feedbackLinearize,
  inputOutputResponse,
  nonlinearStateSpaceModel,
  pole,
  ss,
  stateSpaceTransform,
  stateTransformationLinearize,
  systemsModelLinearity,
  systemsModelVectorRelativeOrders,
  tf,
} from '../../../src/index.js';
import { expectMatrix, expectPoints, expectSameSystem, expectVector } from '../model-checks.js';
import ref from './control-1667-ref.json' with { type: 'json' };

const pendulum = nonlinearStateSpaceModel(
  { f: ['w', '-g * sin(q) - 0.5 * w + tau'], g: ['q'] },
  ['q', 'w'],
  ['tau'],
  { parameters: { g: 9.81 }, x0: [0.5, 0] }
);

describe('nonlinearStateSpaceModel and affineStateSpaceModel', () => {
  it('evaluates, simulates and linearizes', () => {
    const p = ref.pendulum;
    const r = inputOutputResponse(pendulum, (t) => Math.cos(3 * t), p.t);
    expectMatrix(r.x, p.x, 1e-8);
    const L = pendulum.linearize([Math.PI, 0]);
    expectMatrix(
      L.A,
      [
        [0, 1],
        [9.81, -0.5],
      ],
      1e-15
    );
    expectMatrix(L.B, [[0], [1]], 0);
    expect(L.C).toEqual([[1, 0]]);
    const back = nonlinearStateSpaceModel(L);
    expectSameSystem(back.linearize(), L, 1e-14);
    expect(nonlinearStateSpaceModel(tf([1], [1, 2])).states).toBe(1);
  });

  it('extracts the affine form', () => {
    const a = affineStateSpaceModel(pendulum);
    expect(a.b).toEqual([['0'], ['1']]);
    expect(a.dynamics([0.3, 0.2], [0.7])).toEqual(pendulum.dynamics([0.3, 0.2], [0.7]));
    expect(a.d).toEqual([['0']]);
    const bad = nonlinearStateSpaceModel({ f: ['x + u^2'], g: ['x'] }, ['x'], ['u']);
    expect(() => affineStateSpaceModel(bad)).toThrow(RangeError);
    const two = affineStateSpaceModel({ a: ['-x'], b: [['1', 'x']], c: ['x'], d: [['0', '2']] }, [
      'x',
    ]);
    expect(two.inputNames).toEqual(['u1', 'u2']);
    expect(two.output([3], [1, 4])).toEqual([11]);
  });

  it('rejects bad models', () => {
    const f = { f: ['x + k'], g: ['x'] };
    expect(() => nonlinearStateSpaceModel(f, ['x'])).toThrow(/unknown symbol 'k'/);
    expect(() => nonlinearStateSpaceModel(f, ['x', 'y'])).toThrow(RangeError);
    expect(() => nonlinearStateSpaceModel(f, ['x', 'x'])).toThrow(RangeError);
    expect(() => nonlinearStateSpaceModel(JSON.parse('{"f": [1], "g": ["x"]}'), ['x'])).toThrow(
      TypeError
    );
    expect(() => affineStateSpaceModel({ a: ['-x'], b: [['u']], c: ['x'] }, ['x'])).toThrow(
      RangeError
    );
    expect(() => affineStateSpaceModel(tf([1, 0], [1]))).toThrow(RangeError);
  });

  it('systemsModelLinearity', () => {
    expect(systemsModelLinearity(ss([[-1]], [[1]], [[1]], [[0]]))).toBe('linear');
    expect(systemsModelLinearity(delayss([[-1]], [[1]], [[1]], null, []))).toBe('linear');
    expect(systemsModelLinearity(pendulum)).toBe('inputAffine');
    const kind = (f: string): string =>
      systemsModelLinearity(nonlinearStateSpaceModel({ f: [f], g: ['x'] }, ['x'], ['u']));
    expect(kind('2*x + u')).toBe('linear');
    // The products cancel: (x + u)^2 - x^2 - 2 x u - u^2 = 0.
    expect(kind('x + (x + u)^2 - x^2 - 2*x*u - u^2')).toBe('linear');
    expect(kind('x + u + 1')).toBe('inputAffine');
    expect(kind('x * u')).toBe('inputAffine');
    expect(kind('x + sin(u)')).toBe('nonlinear');
  });

  it('systemsModelVectorRelativeOrders', () => {
    expect(systemsModelVectorRelativeOrders(pendulum)).toEqual([2]);
    const m = affineStateSpaceModel(
      { a: ['y', '-x'], b: [['0'], ['1']], c: ['y', 'x', '3'], d: [['0'], ['1'], ['0']] },
      ['x', 'y']
    );
    expect(systemsModelVectorRelativeOrders(m)).toEqual([1, 0, Number.POSITIVE_INFINITY]);
  });
});

describe('stateSpaceTransform', () => {
  it('linear changes and the two-sided form', () => {
    const sys = ss(
      [
        [0, 1],
        [-2, -3],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]]
    );
    const t = stateSpaceTransform(sys, [
      [1, 1],
      [-1, -2],
    ]) as typeof sys;
    expectMatrix(
      t.A,
      [
        [-1, 0],
        [0, -2],
      ],
      1e-15
    );
    expectSameSystem(t, sys, 1e-14);
    const e = stateSpaceTransform(sys, {
      P: [
        [1, 2],
        [0, 1],
      ],
      Q: [
        [2, 0],
        [1, 1],
      ],
    });
    expectSameSystem(e as typeof sys, sys, 1e-13);
    expect(() =>
      stateSpaceTransform(sys, [
        [1, 1],
        [1, 1],
      ])
    ).toThrow(RangeError);
  });

  it('nonlinear change keeps the input-output map', () => {
    // q = z1, w = z2 - z1^3 with the inverse z2 = w + q^3.
    const change = { x: ['z1', 'z2 - z1^3'], z: ['z1', 'z2'] };
    const m = stateSpaceTransform(pendulum, change) as typeof pendulum;
    expectVector([...m.initialState], [0.5, 0.125], 1e-14);
    const t = [0, 0.5, 1, 1.5];
    const u = (s: number): number => Math.sin(s);
    const [y0, y1] = [pendulum, m].map((s) => inputOutputResponse(s, u, t).y.map((v) => v[0]));
    expectVector(y1, y0, 1e-8);
    const aff = stateSpaceTransform(affineStateSpaceModel(pendulum), change);
    expect(systemsModelLinearity(aff as AffineStateSpaceModel)).toBe('inputAffine');
    // Discrete time needs the inverse map: x+ = x/2 with x = z^3.
    const d = nonlinearStateSpaceModel({ f: ['x / 2'], g: ['x'] }, ['x'], [], { dt: 1, x0: [8] });
    expect(() => stateSpaceTransform(d, { x: ['z^3'], z: ['z'] })).toThrow(RangeError);
    const dz = stateSpaceTransform(d, { x: ['z^3'], z: ['z'], inverse: ['x^(1/3)'] }) as typeof d;
    expect(dz.dynamics([2], [])[0]).toBeCloseTo(4 ** (1 / 3), 14);
    expect(() => stateSpaceTransform(d, { x: ['z^3'], z: ['z'], inverse: ['x'] })).toThrow(
      RangeError
    );
  });
});

describe('feedbackLinearize', () => {
  it('two-input arm agrees with SymPy', () => {
    const r = ref.arm;
    const arm = affineStateSpaceModel(
      {
        a: ['x2', '-sin(x1) + x3*x4', 'x4', '-x1*x4^2'],
        b: [
          ['0', '0'],
          ['1', 'x1'],
          ['0', '0'],
          ['cos(x1)', '2'],
        ],
        c: ['x1', 'x3'],
      },
      ['x1', 'x2', 'x3', 'x4']
    );
    const f = feedbackLinearize(arm);
    expect(f.relativeOrders).toEqual([2, 2]);
    expect(f.residualOrder).toBe(0);
    expectVector(f.control(r.x, [0, 0]), r.alpha, 1e-13);
    const col = (v: number[]): number[] => f.control(r.x, v).map((q, i) => q - r.alpha[i]);
    expectMatrix(
      [col([1, 0]), col([0, 1])],
      [0, 1].map((j) => r.beta.map((b) => b[j])),
      1e-13
    );
    // Under the law the outputs are double integrators: y1'' = v1, y2'' = v2.
    const u = f.control(r.x, [0.4, -1.3]);
    const dx = arm.dynamics(r.x, u);
    expectVector([dx[1], dx[3]], [0.4, -1.3], 1e-13);
    expectVector(f.toLinear(r.x), r.x, 1e-15);
    expect(f.linearSystem.A).toEqual([
      [0, 1, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 1],
      [0, 0, 0, 0],
    ]);
  });

  it('internal dynamics and singular decoupling', () => {
    // y = x1 has relative order 1; x2 is internal.
    const m = affineStateSpaceModel({ a: ['x2', '-x2 + x1^2'], b: [['1'], ['0']], c: ['x1'] }, [
      'x1',
      'x2',
    ]);
    const f = feedbackLinearize(m);
    expect([f.relativeOrders, f.residualOrder]).toEqual([[1], 1]);
    const same = affineStateSpaceModel(
      {
        a: ['-x1', '-x2'],
        b: [
          ['1', '1'],
          ['1', '1'],
        ],
        c: ['x1', 'x2'],
      },
      ['x1', 'x2']
    );
    expect(() => feedbackLinearize(same)).toThrow(/decoupling matrix is singular/);
    expect(() =>
      feedbackLinearize(affineStateSpaceModel({ a: ['-x'], b: [['1']], c: ['5'] }, ['x']))
    ).toThrow(RangeError);
  });
});

describe('stateTransformationLinearize', () => {
  const check = (m: AffineStateSpaceModel, x0: number[], tol: number): void => {
    // T(x(t)) of the nonlinear system equals the state of the linear one.
    const r = stateTransformationLinearize(m);
    const t = Array.from({ length: 21 }, (_, k) => k * 0.05);
    const inp = (s: number): number => 0.3 * Math.cos(2 * s);
    const nl = inputOutputResponse(m, inp, t, { x0 }).x;
    const lin = inputOutputResponse(r.linearSystem, inp, t, { x0: r.toLinear(x0) }).x;
    expectMatrix(
      nl.map((x) => r.toLinear(x)),
      lin,
      tol
    );
  };

  it('finds closed-form coordinates', () => {
    const m = affineStateSpaceModel(
      { a: ['x2 - 2*x2*x1 + 2*x2^3', '-x1 + x2^2'], b: [['2*x2'], ['1']], c: ['x2'] },
      ['x1', 'x2']
    );
    const r = stateTransformationLinearize(m);
    expect(r.coordinates).toEqual(['x2', '-x1 + x2^2']);
    expect(r.outputLinear).toBe(true);
    expectMatrix(
      r.linearSystem.A,
      [
        [0, 1],
        [-1, 0],
      ],
      1e-15
    );
    check(m, [0.4, -0.3], 1e-8);
  });

  it('exponential coordinates, and an output that stays nonlinear', () => {
    // z = exp(x) - 1 turns x' = -(1 - exp(-x)) + exp(-x) u into z' = -z + u.
    const m = affineStateSpaceModel({ a: ['exp(-x) - 1'], b: [['exp(-x)']], c: ['x'] }, ['x']);
    const r = stateTransformationLinearize(m);
    expectMatrix(r.linearSystem.A, [[-1]], 1e-14);
    expect(r.outputLinear).toBe(false);
    expect(r.toLinear([0.7])[0]).toBeCloseTo(Math.exp(0.7) - 1, 12);
    expect(r.coordinates?.length).toBe(1);
    check(m, [0.4], 1e-8);
    // exp(sin(x)) has no closed-form integral: the coordinate comes from quadrature.
    const field = (b: string): AffineStateSpaceModel =>
      affineStateSpaceModel({ a: ['0'], b: [[b]], c: ['x'] }, ['x']);
    const q = stateTransformationLinearize(field('exp(-sin(x))'));
    expect(q.coordinates).toBeUndefined();
    // Integrals over [0, 0.7] from mpmath with 30 digits.
    expect(q.toLinear([0.7])[0]).toBeCloseTo(0.99671159025424, 13);
    expect(stateTransformationLinearize(field('exp(-x^2)')).toLinear([0.7])[0]).toBeCloseTo(
      0.83330405350697,
      13
    );
  });

  it('rejects systems without such coordinates', () => {
    const p = affineStateSpaceModel({ a: ['x2', '-sin(x1)'], b: [['0'], ['1']], c: ['x1'] }, [
      'x1',
      'x2',
    ]);
    expect(() => stateTransformationLinearize(p)).toThrow(/not linear in any coordinates/);
    expect(() =>
      stateTransformationLinearize(
        affineStateSpaceModel({ a: ['1 - x'], b: [['1']], c: ['x'] }, ['x'])
      )
    ).toThrow(/equilibrium/);
  });
});

describe('carlemanLinearize', () => {
  it('agrees with SymPy to order 3', () => {
    const m = affineStateSpaceModel(
      {
        a: ['-x1 + x1*x2', 'sin(x1) - 2*x2'],
        b: [['1 + x2'], ['x1^2']],
        c: ['exp(x1) + x2^2 - 1'],
      },
      ['x1', 'x2']
    );
    const r = carlemanLinearize(m, 3);
    expect(r.exponents).toEqual(ref.carleman.exponents);
    expectMatrix(r.A, ref.carleman.A, 1e-14);
    expectMatrix(r.N[0], ref.carleman.N, 1e-14);
    expectMatrix(r.B, ref.carleman.B, 1e-14);
    expectMatrix(r.C, [ref.carleman.C], 1e-14);
    expect(r.monomials.slice(0, 5)).toEqual(['x1', 'x2', 'x1^2', 'x1 * x2', 'x2^2']);
  });

  it('approximates the trajectory with an error that falls with the order', () => {
    const m = affineStateSpaceModel({ a: ['-x + x^2'], b: [['1']], c: ['x'] }, ['x']);
    const t = [0, 0.5, 1];
    const exact = inputOutputResponse(m, () => 0.05, t, { x0: [0.2] }).y.map((y) => y[0]);
    const err = [2, 4, 6].map((k) => {
      const r = carlemanLinearize(m, k);
      const x0 = r.exponents.map(([p]) => 0.2 ** p);
      const y = inputOutputResponse(r.model, () => 0.05, t, { x0 }).y.map((v) => v[0]);
      return Math.max(...y.map((v, i) => Math.abs(v - exact[i])));
    });
    expect(err[1]).toBeLessThan(err[0] / 10);
    expect(err[2]).toBeLessThan(err[1] / 10);
    expect(() => carlemanLinearize(m, 0)).toThrow(RangeError);
    // Around the other equilibrium x = 1 the linear part is +1.
    const at1 = affineStateSpaceModel({ a: ['-x + x^2'], b: [['1']], c: ['x'] }, ['x'], {
      x0: [1],
    });
    const r = carlemanLinearize(at1, 2);
    expect(r.A).toEqual([
      [1, 1],
      [0, 2],
    ]);
    expect(r.model.output([0, 0], [0])).toEqual([1]);
  });
});

describe('asymptoticOutputTracker', () => {
  it('drives the error along the chosen poles', () => {
    const r = asymptoticOutputTracker(pendulum, ['sin(t)'], [-2, -3]);
    expect(r.relativeOrders).toEqual([2]);
    const t = [0, 0.5, 1, 2, 4];
    const sim = inputOutputResponse(r.closedLoop, () => [], t, { x0: [1, 0] });
    // e(0) = 1, e'(0) = -1: e = 2 exp(-2t) - exp(-3t)
    expectVector(
      sim.y.map((y, k) => y[0] - Math.sin(t[k])),
      t.map((s) => 2 * Math.exp(-2 * s) - Math.exp(-3 * s)),
      1e-7
    );
    const u = r.evaluate([1, 0], 0)[0];
    // u = 9.81 sin(1) + r'' + 5 (r' - w) + 6 (r - q) = 9.81 sin(1) + 5 - 6
    expect(u).toBeCloseTo(9.81 * Math.sin(1) - 1, 12);
  });

  it('two outputs, complex poles and linear plants', () => {
    const sys = ss(
      [
        [0, 1],
        [0, 0],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [0, 0],
      ]
    );
    const r = asymptoticOutputTracker(sys, ['1', 't'], [[-1], [-4]]);
    const e = r.evaluate([0, 0], 2);
    // u1 = -(0 - 1) - x2 = 1, u2 = 1 + 4 * 2
    expectVector(e, [1, 9], 1e-14);
    const osc = asymptoticOutputTracker(
      pendulum,
      ['0'],
      [
        { re: -1, im: 2 },
        { re: -1, im: -2 },
      ]
    );
    expectPoints(pole(osc.closedLoop.linearize([0, 0])), [
      { re: -1, im: 2 },
      { re: -1, im: -2 },
    ]);
    expect(() => asymptoticOutputTracker(pendulum, ['0'], [1, -2])).toThrow(RangeError);
    expect(() => asymptoticOutputTracker(pendulum, ['0'], [-1])).toThrow(RangeError);
    expect(() => asymptoticOutputTracker(pendulum, JSON.parse('[0]'), [-1, -2])).toThrow(TypeError);
  });
});
