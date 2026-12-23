/**
 * Issue #1637: global minimizers of one function and constraint objects.
 *
 * Expected values: global-search-1637-ref.json, written by global-search-1637-ref.py with SciPy
 * 1.18.1. A random search cannot follow SciPy's random numbers, so the reference is the global
 * minimum: a 401 x 401 grid with a local polish, confirmed there by dual_annealing, shgo and
 * differential_evolution. `brute` and the original
 * form of `direct` are compared with SciPy directly.
 */

import { describe, it, expect } from 'vitest';
import {
  Bounds,
  LinearConstraint,
  NonlinearConstraint,
  basinhopping,
  brute,
  differentialEvolution,
  direct,
  dualAnnealing,
  fmincon,
  ga,
  minimizeResult,
  packfcn,
  particleswarm,
  patternsearch,
  shgo,
  simulannealbnd,
  surrogateopt,
} from '../../../src/index.js';
import ref from './global-search-1637-ref.json';

type Fn = (x: number[]) => number;
const FUNCTIONS: Record<keyof typeof ref.functions, Fn> = {
  rastrigin: (x) => x.reduce((s, v) => s + v * v - 10 * Math.cos(2 * Math.PI * v) + 10, 0),
  ackley: (x) => {
    const mean = (g: (v: number) => number): number => x.reduce((s, v) => s + g(v), 0) / x.length;
    return (
      -20 * Math.exp(-0.2 * Math.sqrt(mean((v) => v * v))) -
      Math.exp(mean((v) => Math.cos(2 * Math.PI * v))) +
      20 +
      Math.E
    );
  },
  eggholder: ([a, b]) =>
    -(b + 47) * Math.sin(Math.sqrt(Math.abs(a / 2 + b + 47))) -
    a * Math.sin(Math.sqrt(Math.abs(a - b - 47))),
  branin: ([a, b]) =>
    (b - (5.1 / (4 * Math.PI ** 2)) * a * a + (5 / Math.PI) * a - 6) ** 2 +
    10 * (1 - 1 / (8 * Math.PI)) * Math.cos(a) +
    10,
  camel: ([a, b]) => (4 - 2.1 * a * a + a ** 4 / 3) * a * a + a * b + (-4 + 4 * b * b) * b * b,
  wave: ([a, b]) => Math.cos(14.5 * a - 0.3) + (b + 0.2) * b + (a + 0.2) * a,
};
const NAMES = Object.keys(FUNCTIONS) as (keyof typeof ref.functions)[];
const boxOf = (name: keyof typeof ref.functions): [number, number][] =>
  ref.functions[name].box.map(([lo, hi]) => [lo, hi]);
const rosen: Fn = ([a, b]) => 100 * (b - a * a) ** 2 + (1 - a) ** 2;
const sides = (name: keyof typeof ref.functions): { lb: number[]; ub: number[] } => ({
  lb: boxOf(name).map((b) => b[0]),
  ub: boxOf(name).map((b) => b[1]),
});

describe('global minimizers reach the reference minimum', () => {
  const solvers: Record<string, (f: Fn, name: keyof typeof ref.functions) => { fun: number }> = {
    dualAnnealing: (f, name) => dualAnnealing(f, boxOf(name)),
    differentialEvolution: (f, name) =>
      differentialEvolution(f, boxOf(name), { popSize: 60, polish: true }),
    shgo: (f, name) => shgo(f, boxOf(name), { n: 200, iters: 3, samplingMethod: 'sobol' }),
  };
  it.each(Object.keys(solvers))('%s on all six functions', (key) => {
    for (const name of NAMES) {
      const r = solvers[key](FUNCTIONS[name], name);
      expect(Math.abs(r.fun - ref.functions[name].fun), name).toBeLessThan(1e-6);
    }
  });

  // The population and pattern methods of MATLAB make no global promise on the eggholder.
  const smooth = NAMES.filter((n) => n !== 'eggholder');
  it('ga and particleswarm with a hybrid step', () => {
    for (const name of smooth) {
      const f = FUNCTIONS[name];
      const { fun } = ref.functions[name];
      expect(ga(f, 2, { ...sides(name), hybrid: true }).fun, name).toBeCloseTo(fun, 6);
      const swarm = particleswarm(f, 2, { ...sides(name), swarmSize: 60, hybrid: true });
      expect(swarm.fun, name).toBeCloseTo(fun, 6);
      expect([swarm.exitflag, swarm.success]).toEqual([1, true]);
    }
  });

  it('simulannealbnd with a hybrid step', () => {
    for (const name of ['branin', 'camel'] as const) {
      const r = simulannealbnd(FUNCTIONS[name], [1, 1], { ...sides(name), hybrid: true });
      expect(r.fun, name).toBeCloseTo(ref.functions[name].fun, 6);
    }
  });

  it('surrogateopt within 150 evaluations', () => {
    for (const name of ['branin', 'camel'] as const) {
      const { lb, ub } = sides(name);
      const r = surrogateopt(FUNCTIONS[name], lb, ub, { maxFunctionEvaluations: 150 });
      // Without a polish step the model stops near the minimum.
      expect(r.fun - ref.functions[name].fun, name).toBeLessThan(2e-3);
      expect(r.nfev).toBeLessThanOrEqual(150);
      expect(r.exitflag).toBe(0);
    }
  });
});

describe('basinhopping', () => {
  it('finds the minimum of the wave from (1, 1) and reports the accept test', () => {
    const { fun, x } = ref.functions.wave;
    let accepted = 0;
    const r = basinhopping(FUNCTIONS.wave, [1, 1], {
      niter: 200,
      callback: (_x, _f, ok) => void (accepted += ok ? 1 : 0),
    });
    expect(r.fun).toBeCloseTo(fun, 10);
    r.x.forEach((v, i) => expect(v).toBeCloseTo(x[i], 6));
    expect(accepted).toBeGreaterThan(0);
  });

  it('honours takeStep, acceptTest, a callback stop and the seed', () => {
    const f = FUNCTIONS.wave;
    const options = { niter: 20, seed: 5 };
    expect(basinhopping(f, [1, 1], options).x).toEqual(basinhopping(f, [1, 1], options).x);
    // Every step rejected: only the first local minimum remains.
    const stuck = basinhopping(f, [1, 1], { niter: 20, acceptTest: () => false });
    const local = basinhopping(f, [1, 1], { niter: 0 });
    expect(stuck.fun).toBe(local.fun);
    const steps: number[] = [];
    basinhopping(f, [1, 1], {
      niter: 5,
      takeStep: (x, s) => {
        steps.push(s);
        return x.map((v) => v + s);
      },
    });
    expect(steps).toHaveLength(5);
    const stopped = basinhopping(f, [1, 1], { niter: 50, callback: () => true });
    expect(stopped.nit).toBe(1);
  });

  it('checks its input', () => {
    expect(() => basinhopping(rosen, [])).toThrow();
    expect(() => basinhopping(rosen, [NaN, 1])).toThrow(TypeError);
    expect(() => basinhopping(rosen, [0, 0], { niter: -1 })).toThrow(RangeError);
    expect(() => basinhopping(rosen, [0, 0], { steps: 1 } as object)).toThrow(TypeError);
  });
});

describe('deterministic searches equal SciPy', () => {
  it('direct: the original form ends at the same rectangle centre as SciPy', () => {
    // SciPy also divides some rectangles above the lower right hull of (size, value), so it needs
    // more evaluations; Jones' rule in `direct` divides only those on the hull.
    for (const q of ref.direct.filter((c) => !c.biased)) {
      const r = direct(FUNCTIONS[q.name as 'branin'], boxOf(q.name as 'branin'), {
        locallyBiased: q.biased,
        maxfun: 4000,
        maxiter: 2000,
        volTol: 0,
        lenTol: 1e-4,
      });
      expect(r.success).toBe(true);
      expect(r.nfev, q.name).toBeLessThanOrEqual(q.nfev);
      expect(r.fun, q.name).toBeCloseTo(q.fun, 7);
    }
  });

  it('direct: the locally biased form reaches the global minimum', () => {
    for (const name of ['branin', 'camel', 'rastrigin', 'ackley', 'wave'] as const) {
      const r = direct(FUNCTIONS[name], boxOf(name), { maxfun: 4000, volTol: 0, lenTol: 0 });
      expect([r.success, r.status], name).toEqual([false, 1]);
      expect(r.fun - ref.functions[name].fun, name).toBeLessThan(1e-4);
    }
    const target = direct(FUNCTIONS.branin, boxOf('branin'), { fMin: 0.397887 });
    expect([target.success, target.status]).toEqual([true, 3]);
  });

  it('brute: grid values, grid minimum and the polished minimum', () => {
    const ranges = [{ start: -5, stop: 10, step: 0.75 }, [0, 15] as [number, number]] as const;
    const r = brute(FUNCTIONS.branin, [...ranges], { Ns: 12, finish: null });
    expect(r.x).toEqual(ref.brute.x);
    expect(r.fun).toBeCloseTo(ref.brute.fun, 12);
    const flat = ref.brute.values.flat();
    expect(r.values).toHaveLength(flat.length);
    r.values.forEach((v, i) => expect(v).toBeCloseTo(flat[i], 10));
    expect(r.axes.map((a) => a.length)).toEqual([20, 12]);
    const polished = brute(FUNCTIONS.branin, [...ranges], { Ns: 12 });
    expect(polished.fun).toBeCloseTo(ref.functions.branin.fun, 7);
    expect(() => brute(rosen, [])).toThrow();
    expect(() =>
      brute(rosen, [
        [0, NaN],
        [0, 1],
      ])
    ).toThrow();
  });

  it('shgo lists every local minimum of the camel function and accepts constraints', () => {
    const r = shgo(FUNCTIONS.camel, boxOf('camel'), { n: 200, iters: 3 });
    expect(r.xl).toHaveLength(6); // the six-hump camel function
    expect(r.funl).toEqual([...r.funl].sort((a, b) => a - b));
    const c = shgo(
      rosen,
      [
        [0, 2],
        [0, 2],
      ],
      {
        constraints: new NonlinearConstraint(([a, b]) => a + b, -Infinity, 1.9),
        n: 100,
      }
    );
    expect(c.fun).toBeCloseTo(ref.deConstrained.fun, 5);
    expect(c.x[0] + c.x[1]).toBeLessThanOrEqual(1.9 + 1e-8);
  });
});

describe('differentialEvolution options', () => {
  const box: [number, number][] = [
    [0, 2],
    [0, 2],
  ];
  it('all strategies solve Rosenbrock', () => {
    const names = [
      'best1bin',
      'best1exp',
      'rand1bin',
      'rand1exp',
      'best2bin',
      'best2exp',
      'rand2bin',
      'rand2exp',
      'randtobest1bin',
      'randtobest1exp',
      'currenttobest1bin',
      'currenttobest1exp',
    ] as const;
    for (const strategy of names) {
      const r = differentialEvolution(rosen, box, {
        strategy,
        mutation: [0.5, 1],
        recombination: 0.7,
        polish: true,
      });
      expect(r.fun, strategy).toBeLessThan(1e-9);
    }
  });

  it('constraints and integrality equal SciPy', () => {
    const c = differentialEvolution(rosen, box, {
      constraints: new LinearConstraint([[1, 1]], -Infinity, 1.9),
      polish: true,
    });
    // SciPy stops 8e-7 above the exact value 0.00113519 of the active constraint.
    expect(Math.abs(c.fun - ref.deConstrained.fun)).toBeLessThan(2e-6);
    expect(c.x[0] + c.x[1]).toBeLessThanOrEqual(1.9 + 1e-8);
    const i = differentialEvolution(
      ([a, b]) => (a - 2.4) ** 2 + (b - 0.3) ** 2 + a * b,
      [
        [0, 5],
        [0, 5],
      ],
      { integrality: [true, false], polish: true }
    );
    expect(i.x[0]).toBe(2);
    expect(i.fun).toBeCloseTo(ref.deInteger.fun, 8);
  });

  it('rejects unknown strategies and options', () => {
    expect(() => differentialEvolution(rosen, box, { strategy: 'best3bin' as 'best1bin' })).toThrow(
      TypeError
    );
    expect(() => differentialEvolution(rosen, box, { popsize: 3 } as object)).toThrow(TypeError);
  });
});

describe('MATLAB direct searches with constraints', () => {
  // Brute force over 0..10³ gives the optimum of this integer program: -13 at (2, 0, 1).
  const A = [
    [2, 3, 1],
    [4, 1, 2],
    [3, 4, 2],
  ];
  const b = [5, 11, 8];
  const value: Fn = (x) => -(5 * x[0] + 4 * x[1] + 3 * x[2]);

  it('ga solves an integer program', () => {
    let best = 0;
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 10; j++)
        for (let k = 0; k <= 10; k++)
          if (A.every((r, q) => r[0] * i + r[1] * j + r[2] * k <= b[q]))
            best = Math.min(best, value([i, j, k]));
    const r = ga(value, 3, { A, b, lb: 0, ub: 10, intcon: [0, 1, 2] });
    expect(r.fun).toBe(best);
    expect(r.x.every(Number.isInteger)).toBe(true);
    expect(r.population).toHaveLength(r.scores.length);
  });

  it('ga and patternsearch meet a nonlinear constraint', () => {
    // min x + y on the disk of radius √2 is -2 at (-1, -1).
    const nonlcon = (x: number[]) => ({ c: [x[0] ** 2 + x[1] ** 2 - 2] });
    const g = ga((x) => x[0] + x[1], 2, { lb: -5, ub: 5, nonlcon, hybrid: true });
    expect(g.fun).toBeCloseTo(-2, 5);
    const p = patternsearch((x) => x[0] + x[1], [1, 0], { nonlcon });
    expect(p.fun).toBeCloseTo(-2, 5);
    expect(p.maxcv).toBeLessThanOrEqual(1e-6);
  });

  it.each(['GPSPositiveBasis2N', 'GPSPositiveBasisNp1', 'MADSPositiveBasis2N'] as const)(
    'patternsearch %s solves the linearly constrained quadratic',
    (pollMethod) => {
      // MATLAB documentation example: x = (2/3, 4/3), f = -8 2/9.
      const r = patternsearch(
        (x) => 0.5 * x[0] ** 2 + x[1] ** 2 - x[0] * x[1] - 2 * x[0] - 6 * x[1],
        [0, 0],
        {
          A: [
            [1, 1],
            [-1, 2],
            [2, 1],
          ],
          b: [2, 2, 3],
          lb: [0, 0],
          pollMethod,
        }
      );
      expect(r.fun).toBeCloseTo(-74 / 9, 5);
      expect(r.x[0]).toBeCloseTo(2 / 3, 4);
      expect(r.exitflag).toBe(1);
    }
  );

  it('surrogateopt accepts packfcn, integers and an objective limit', () => {
    const f = packfcn(rosen, (x) => ({ c: [x[0] ** 2 + x[1] ** 2 - 1] }));
    expect(f([1, 1])).toEqual({ Fval: 0, Ineq: [1] });
    const r = surrogateopt(f, [-2, -2], [2, 2], { hybrid: true, maxFunctionEvaluations: 100 });
    expect(r.fun).toBeCloseTo(ref.constrained.disk.fun, 7);
    const i = surrogateopt(value, [0, 0, 0], [10, 10, 10], {
      A,
      b,
      intcon: [0, 1, 2],
      maxFunctionEvaluations: 120,
    });
    expect(i.fun).toBe(-13);
    expect(surrogateopt(rosen, [-2, -2], [2, 2], { objectiveLimit: 1 }).exitflag).toBe(10);
    expect(() => packfcn(rosen, () => ({ ceq: [0] }))([0, 0])).toThrow(RangeError);
    expect(() => surrogateopt(rosen, [-Infinity, 0], [1, 1])).toThrow(RangeError);
  });

  it('simulannealbnd honours custom temperature, annealing and acceptance functions', () => {
    const temperatures: number[] = [];
    const base = { lb: -5, ub: 5, maxIterations: 30, reannealInterval: 1000 };
    simulannealbnd(rosen, [4, 4], {
      ...base,
      temperatureFcn: (state) => {
        const t = state.initialTemperature.map((v) => v / state.k[0]);
        temperatures.push(t[0]);
        return t;
      },
    });
    expect(temperatures.length).toBeGreaterThan(5);
    const still = simulannealbnd(rosen, [4, 4], {
      ...base,
      annealingFcn: (state) => state.x.slice(),
    });
    expect(still.x).toEqual([4, 4]);
    const greedy = simulannealbnd(rosen, [4, 4], { ...base, acceptanceFcn: () => false });
    expect(greedy.fun).toBeLessThanOrEqual(rosen([4, 4]));
    expect(() => simulannealbnd(rosen, [0, 0], { temperature: 1 } as object)).toThrow(TypeError);
  });

  it('are reproducible and reject unknown options', () => {
    const o = { lb: -5, ub: 5, seed: 7 };
    expect(ga(rosen, 2, o).x).toEqual(ga(rosen, 2, o).x);
    expect(particleswarm(rosen, 2, o).x).toEqual(particleswarm(rosen, 2, o).x);
    const bad = { population: 5 } as object;
    expect(() => ga(rosen, 2, bad)).toThrow(TypeError);
    expect(() => particleswarm(rosen, 2, bad)).toThrow(TypeError);
    expect(() => patternsearch(rosen, [0, 0], bad)).toThrow(TypeError);
    expect(() => dualAnnealing(rosen, [[0, Infinity]])).toThrow(RangeError);
    expect(() => ga(rosen, 0)).toThrow(RangeError);
  });
});

describe('Bounds, LinearConstraint and NonlinearConstraint', () => {
  const quad: Fn = ([a, b, c]) => (a - 2) ** 2 + (b - 1) ** 2 + c * c * (1 + a * a);
  const cases = {
    disk: {
      f: rosen,
      x0: [0.1, 0.1],
      bounds: undefined,
      constraints: [new NonlinearConstraint(([a, b]) => a * a + b * b, -Infinity, 1)],
    },
    band: {
      f: rosen,
      x0: [0, 0],
      bounds: new Bounds([0, -0.5], [1, 2]),
      constraints: [
        new LinearConstraint(
          [
            [1, 2],
            [2, 1],
          ],
          [-Infinity, 1],
          [1, 1]
        ),
        new NonlinearConstraint(([a, b]) => [a * a + b, a * a - b], -Infinity, 1),
      ],
    },
    range: {
      f: quad,
      x0: [1, 1, 1],
      bounds: new Bounds(0, 1.5),
      constraints: [
        new LinearConstraint([[1, 1, 1]], 1, 2),
        new NonlinearConstraint(([a, b]) => a * b, 0.25, 0.5),
      ],
    },
  };

  it('minimize equals SciPy SLSQP', () => {
    for (const [name, c] of Object.entries(cases)) {
      const r = minimizeResult(c.f, c.x0, {
        method: 'SLSQP',
        bounds: c.bounds,
        constraints: c.constraints,
      });
      const expected = ref.constrained[name as keyof typeof cases];
      expect(r.fun, name).toBeCloseTo(expected.fun, 8);
      r.x.forEach((v, i) => expect(v, name).toBeCloseTo(expected.x[i], 5));
    }
  });

  it('COBYLA and trust-constr accept the same objects', () => {
    // COBYLA is a linear-model method without derivatives; it stops about 1e-6 from the optimum.
    for (const [method, digits] of [
      ['COBYLA', 4],
      ['trust-constr', 5],
    ] as const) {
      for (const [name, c] of Object.entries(cases)) {
        const r = minimizeResult(c.f, c.x0, {
          method,
          bounds: c.bounds,
          constraints: c.constraints,
          maxiter: 5000,
        });
        expect(r.fun, `${method} ${name}`).toBeCloseTo(
          ref.constrained[name as keyof typeof cases].fun,
          digits
        );
      }
    }
  });

  it('fmincon uses an exact Hessian and constraint derivatives', () => {
    let calls = 0;
    const disk = new NonlinearConstraint(([a, b]) => a * a + b * b, -Infinity, 1, {
      jac: ([a, b]) => [[2 * a, 2 * b]],
      hess: (_x, v) => [
        [2 * v[0], 0],
        [0, 2 * v[0]],
      ],
    });
    const r = fmincon(rosen, [0.1, 0.1], {
      constraints: disk,
      grad: ([a, b]) => [-400 * a * (b - a * a) - 2 * (1 - a), 200 * (b - a * a)],
      hess: ([a, b]) => {
        calls++;
        return [
          [1200 * a * a - 400 * b + 2, -400 * a],
          [-400 * a, 200],
        ];
      },
    });
    // The final point may violate the constraint by the tolerance 1e-8, which moves f by 1e-9.
    expect(r.fun).toBeCloseTo(ref.constrained.disk.fun, 8);
    expect(calls).toBeGreaterThan(0);
  });

  it('check their input', () => {
    expect(() => new Bounds([0, NaN], [1, 1])).toThrow(RangeError);
    expect(() => new LinearConstraint([[1, 2], [3]], 0, 1)).toThrow(RangeError);
    expect(() => new NonlinearConstraint(3 as never, 0, 1)).toThrow(TypeError);
    expect(new Bounds(0, [1, 2]).ub).toEqual([1, 2]);
  });
});
