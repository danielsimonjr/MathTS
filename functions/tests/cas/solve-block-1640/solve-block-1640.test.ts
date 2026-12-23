/**
 * Mathcad solve blocks (issue #1640): `find`, `minerr`, `minimize`, `maximize`, `findSymbolic` and
 * `odesolve` over one constraint region.
 *
 * Mathcad cannot run here. The expected numbers come from SciPy 1.18.1, SymPy 1.14.0 and Pint 0.26.2
 * on the same problems (solve-block-ref.py). `pdesolve` and `numol` (row 7) are tested in
 * tests/pde/parity-1668.
 */
import { readFileSync } from 'node:fs';
import { Unit } from '@danielsimonjr/mathts-core';
import { afterEach, describe, expect, it } from 'vitest';
import {
  evaluate,
  find,
  getSolveBlockTolerances,
  minerr,
  setSolveBlockTolerances,
  solveBlock,
  type SolveBlockDefinition,
  type SolveBlockMethod,
  type SolveBlockValues,
} from '../../../src/index.js';

type Extremum = { x: number[]; fun: number };
const ref = JSON.parse(
  readFileSync(new URL('./solve-block-ref.json', import.meta.url), 'utf8')
) as {
  find: { circle: Record<'5' | '10', number[]>; transcendental: number[]; colebrook: number };
  minerr: { free: number[]; freeNorm: number; bounded: number[]; boundedNorm: number };
  extremum: Record<'hs71' | 'lp' | 'rosenDisk', Extremum>;
  ode: {
    at: number[];
    pendulum: number[][];
    mixed: number[][];
    stiff: number[];
    bratuAt: number[];
    bratu: number[][];
    blasiusSlope: number;
    blasiusAt3: number;
  };
  symbolic: Record<'circle' | 'linear' | 'product', number[][]>;
  units: Record<string, number>;
};

/** Compare with a relative tolerance, absolute below 1. */
function close(actual: unknown, expected: number, tol = 1e-9): void {
  expect(typeof actual).toBe('number');
  expect(Math.abs((actual as number) - expected)).toBeLessThanOrEqual(
    tol * Math.max(1, Math.abs(expected))
  );
}
const closeAll = (values: SolveBlockValues, expected: readonly number[], tol = 1e-9): void => {
  const flat = Object.values(values).flat();
  expect(flat.length).toBe(expected.length);
  flat.forEach((v, i) => close(v, expected[i], tol));
};
const inUnit = (value: unknown, unit: string): number => (value as Unit).toNumeric(unit) as number;
/** A definition that breaks its type on purpose. */
const wrong = (definition: unknown) => (): unknown =>
  solveBlock(definition as SolveBlockDefinition).find();

const CIRCLE: SolveBlockDefinition = {
  guesses: { x: 1, y: 1 },
  constraints: ['x^2 + y^2 = r^2', 'y = 2 * x'],
  parameters: ['r'],
};

afterEach(() => {
  setSolveBlockTolerances();
});

describe('find over a region (rows 1, 2, 6)', () => {
  it('solves nonlinear systems', () => {
    const sol = solveBlock({
      guesses: { x: 0.1, y: 0.9, z: 0.7 },
      constraints: ['exp(-x) = y', 'sin(x) + z = y^2', 'x*y*z = 0.05'],
    }).find();
    closeAll(sol.values, ref.find.transcendental);
    expect(sol.converged).toBe(true);
    expect(sol.residualNorm).toBeLessThan(1e-8);
    const colebrook = solveBlock({
      guesses: { f: 0.02 },
      constraints: ['1/sqrt(f) = -2*log10(rough/3.7 + 2.51/(Re*sqrt(f)))'],
      constants: { rough: 1e-4, Re: 1e5 },
    });
    closeAll(colebrook.find().values, [ref.find.colebrook]);
  });

  it('is a function of its parameters', () => {
    const block = solveBlock(CIRCLE);
    const f = block.toFunction('find');
    closeAll(f(5).values, ref.find.circle['5']);
    closeAll(f(10).values, ref.find.circle['10']);
    closeAll(block.find({ r: 5 }).values, ref.find.circle['5']);
    const area = block.toFunction('maximize', 'x*y');
    expect(() => area()).toThrow(TypeError);
    expect(() => block.find()).toThrow(/parameter "r" is missing/);
    expect(() => block.find({ r: 1, s: 2 })).toThrow(/unknown parameter "s"/);
  });

  it('takes guess values from the parameters', () => {
    const block = solveBlock({
      ...CIRCLE,
      guesses: ({ r }) => ({ x: -(r as number), y: -(r as number) }),
    });
    closeAll(
      block.find({ r: 5 }).values,
      ref.find.circle['5'].map((v) => -v)
    );
  });

  it('lets inequalities select the root', () => {
    const roots = (condition: string, guess: number) =>
      solveBlock({
        guesses: { x: guess },
        constraints: ['x^3 - 2*x^2 - 5*x + 6 = 0', condition],
      }).find().values.x;
    // The roots are -2, 1 and 3; the guess need not lie next to the one in the region.
    for (const guess of [-3, 0.1, 2, 5]) {
      close(roots('x > 1.5', guess), 3);
      close(roots('x < 0', guess), -2);
      close(roots('0 <= x < 2', guess), 1);
    }
    expect(() => roots('x >= 4', 1)).toThrow(/no solution within ctol/);
  });

  it('reads vectors, functions and chained relations', () => {
    const sol = solveBlock({
      guesses: { v: [1, 1], s: 0 },
      constraints: ['[2, 1; 1, 3] * v = [3, 5]', 's = v[1] + v[2]'],
    }).find();
    closeAll(sol.values, [0.8, 1.4, 2.2], 1e-9);
    const mixed = solveBlock({
      guesses: { x: 1, y: 1 },
      equalities: [({ x, y }) => (x as number) ** 2 + (y as number) ** 2 - 25, 'y = 2*x'],
      inequalities: [({ x }) => -(x as number)],
    }).find();
    closeAll(mixed.values, ref.find.circle['5']);
    const chain = solveBlock({ guesses: { x: 0, y: 5 }, constraints: ['x + 1 = y - 1 = 3'] });
    closeAll(chain.find().values, [2, 4]);
  });
});

describe('choice of the algorithm (row 9)', () => {
  const nonlinear: SolveBlockMethod[] = [
    'levenberg-marquardt',
    'conjugate-gradient',
    'quasi-newton',
    'sqp',
    'interior-point',
  ];
  it.each(nonlinear)('%s solves equations with an inequality', (method) => {
    const constraints = [...CIRCLE.constraints!, 'x >= 0'];
    const sol = solveBlock({ ...CIRCLE, constraints, method }).find({ r: 5 });
    closeAll(sol.values, ref.find.circle['5']);
    expect(sol.method).toBe(method);
  });

  it('linear solves linear systems, with inequalities, and rejects others', () => {
    const base = { guesses: { x: 1, y: 1 }, method: 'linear' as const };
    closeAll(
      solveBlock({ ...base, constraints: ['x + y = 25', 'y = 2*x'] }).find().values,
      [25 / 3, 50 / 3],
      1e-12
    );
    const inside = solveBlock({ ...base, constraints: ['x + y = 25', 'x <= 3'] }).find().values;
    closeAll(inside, [3, 22], 1e-12);
    const lp = solveBlock({
      ...base,
      constraints: ['x + y <= 4', 'x + 3*y <= 6', '0 <= x <= 3', 'y >= 0'],
    }).maximize('3*x + 2*y');
    closeAll(lp.values, ref.extremum.lp.x, 1e-12);
    close(lp.objective, ref.extremum.lp.fun, 1e-12);
    expect(() => solveBlock({ ...CIRCLE, method: 'linear' }).find({ r: 5 })).toThrow(
      /needs a linear problem/
    );
    expect(() => solveBlock({ ...base, constraints: ['x >= 0'] }).minimize('x - y')).toThrow(
      /unbounded/
    );
  });

  it('refuses a method that does not fit', () => {
    const block = (method: SolveBlockMethod, constraints: string[] = []) =>
      solveBlock({ guesses: { x: 1 }, constraints, method });
    expect(() => block('levenberg-marquardt').minimize('x^2')).toThrow(TypeError);
    expect(() => block('conjugate-gradient', ['x >= 1']).minimize('x^2')).toThrow(TypeError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x = 1'], method: 'simplex' })).toThrow(
      /unknown method/
    );
  });
});

describe('minerr (row 5)', () => {
  const CIRCLES = [
    'sqrt(x^2 + y^2) = 2',
    'sqrt((x - 3)^2 + y^2) = 1.5',
    'sqrt((x - 1)^2 + (y - 3)^2) = 2.2',
  ];
  it('finds the least-squares compromise', () => {
    const block = solveBlock({ guesses: { x: 1, y: 1 }, constraints: CIRCLES });
    const sol = block.minerr();
    closeAll(sol.values, ref.minerr.free, 1e-8);
    close(sol.residualNorm, ref.minerr.freeNorm);
    expect(sol.converged).toBe(true);
    expect(() => block.find()).toThrow(/no solution within ctol/);
  });

  it('keeps the inequalities', () => {
    const sol = solveBlock({
      guesses: { x: 0.5, y: 1 },
      constraints: [...CIRCLES, 'x <= 1'],
    }).minerr();
    // The objective is flat at its minimum: half the digits of the residual norm.
    closeAll(sol.values, ref.minerr.bounded, 1e-7);
    close(sol.residualNorm, ref.minerr.boundedNorm);
    expect(sol.constraintViolation).toBeLessThanOrEqual(1e-8);
  });
});

describe('minimize and maximize (rows 3, 12)', () => {
  const HS71: SolveBlockDefinition = {
    guesses: { x: [1, 5, 5, 1] },
    constraints: [
      'x[1]*x[2]*x[3]*x[4] >= 25',
      'x[1]^2 + x[2]^2 + x[3]^2 + x[4]^2 = 40',
      '1 <= x',
      'x <= 5',
    ],
  };
  const cost = 'x[1]*x[4]*(x[1] + x[2] + x[3]) + x[3]';
  it.each(['sqp', 'interior-point'] as const)('%s solves Hock-Schittkowski 71', (method) => {
    const sol = solveBlock({ ...HS71, method }).minimize(cost);
    close(sol.objective, ref.extremum.hs71.fun);
    // Differences give the gradient to 1e-8, so the point has fewer digits than the objective.
    closeAll(sol.values, ref.extremum.hs71.x, 1e-6);
    close(solveBlock({ ...HS71, method }).maximize(`-(${cost})`).objective, -ref.extremum.hs71.fun);
  });

  const rosen = ({ x, y }: SolveBlockValues): number =>
    (1 - (x as number)) ** 2 + 100 * ((y as number) - (x as number) ** 2) ** 2;
  let calls = { gradient: 0, hessian: 0 };
  const derivatives = {
    objective: rosen,
    gradient: (v: SolveBlockValues) => {
      calls.gradient++;
      const [x, y] = [v.x as number, v.y as number];
      return [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)];
    },
    hessian: (v: SolveBlockValues) => {
      calls.hessian++;
      const [x, y] = [v.x as number, v.y as number];
      return [
        [2 - 400 * (y - 3 * x * x), -400 * x],
        [-400 * x, 200],
      ];
    },
  };

  it('uses the derivatives of the caller', () => {
    const { x, fun } = ref.extremum.rosenDisk;
    const disk = solveBlock({ guesses: { x: 0.5, y: 0.5 }, constraints: ['x^2 + y^2 <= 1.5'] });
    calls = { gradient: 0, hessian: 0 };
    const sol = disk.minimize(derivatives);
    expect(calls.gradient).toBeGreaterThan(0);
    closeAll(sol.values, x, 1e-7);
    close(sol.objective, fun, 1e-10);
    calls = { gradient: 0, hessian: 0 };
    const free = solveBlock({ guesses: { x: -1.2, y: 1 } });
    closeAll(free.minimize(derivatives).values, [1, 1], 1e-8);
    expect(calls.hessian).toBeGreaterThan(0);
    const { objective, gradient } = derivatives;
    for (const method of ['conjugate-gradient', 'quasi-newton'] as const) {
      const run = solveBlock({ guesses: { x: -1.2, y: 1 }, method, tol: 1e-10, maxIter: 2000 });
      closeAll(run.minimize({ objective, gradient }).values, [1, 1], 1e-8);
    }
    expect(() =>
      solveBlock({ guesses: { x: 1, y: 1 }, method: 'conjugate-gradient' }).minimize(derivatives)
    ).toThrow(/does not use a Hessian/);
  });

  it('uses the Jacobian of the caller in find', () => {
    let count = 0;
    const block = solveBlock({
      ...CIRCLE,
      jacobian: ({ x, y }) => {
        count++;
        return [
          [2 * (x as number), 2 * (y as number)],
          [-2, 1],
        ];
      },
    });
    closeAll(block.find({ r: 5 }).values, ref.find.circle['5']);
    expect(count).toBeGreaterThan(0);
    const bad = solveBlock({ ...CIRCLE, jacobian: () => [[1, 2]] });
    expect(() => bad.find({ r: 5 })).toThrow(/2 x 2 matrix/);
  });

  it('reports an infeasible region', () => {
    const block = solveBlock({ guesses: { x: 0 }, constraints: ['x >= 2', 'x <= 1'] });
    expect(() => block.minimize('x^2')).toThrow(/within ctol/);
  });
});

describe('multiple guesses and MultiStart (row 10)', () => {
  it('collects the distinct solutions of all guesses', () => {
    const sol = solveBlock({
      guesses: [{ x: -2 }, { x: 0.1 }, { x: 3 }, { x: 4 }],
      constraints: ['x^3 = x'],
    }).find();
    const roots = sol.solutions.map((s) => s.x as number).sort((a, b) => a - b);
    expect(roots.length).toBe(3);
    [-1, 0, 1].forEach((v, i) => close(roots[i], v));
  });

  it('starts from seeded points', () => {
    const definition = {
      guesses: { x: 0.5 },
      constraints: ['sin(x) = 0', '-7 <= x', 'x <= 7'],
      multiStart: { starts: 40, seed: 7, region: { x: [-7, 7] as const } },
    };
    const run = () => solveBlock(definition).find().solutions;
    const roots = run()
      .map((s) => (s.x as number) / Math.PI)
      .sort((a, b) => a - b);
    expect(roots.map(Math.round)).toEqual([-2, -1, 0, 1, 2]);
    roots.forEach((v) => close(v, Math.round(v)));
    expect(run()).toEqual(run());
  });

  it('finds the global minimum', () => {
    // x^4 - 8 x^2 + x has its global minimum at the root of 4 x^3 - 16 x + 1 near -2.03.
    const block = { guesses: { x: 1.9 } };
    const local = solveBlock(block).minimize('x^4 - 8*x^2 + x').values.x as number;
    const best = solveBlock({ ...block, multiStart: 10 }).minimize('x^4 - 8*x^2 + x');
    expect(local).toBeGreaterThan(0);
    const x = best.values.x as number;
    expect(x).toBeLessThan(-2);
    close(4 * x ** 3 - 16 * x + 1, 0, 1e-5);
    expect(best.solutions.length).toBe(1);
  });

  it('checks its options', () => {
    const bad = (multiStart: unknown) =>
      wrong({ guesses: { x: 1 }, constraints: ['x = 1'], multiStart });
    expect(bad(0)).toThrow(RangeError);
    expect(bad({ count: 3 })).toThrow(TypeError);
    expect(bad({ region: { q: [0, 1] } })).toThrow(TypeError);
    expect(bad({ region: { x: [1, 0] } })).toThrow(RangeError);
  });
});

describe('TOL and CTOL (row 11)', () => {
  it('sets the defaults of every block, find and minerr', () => {
    expect(getSolveBlockTolerances()).toEqual({ TOL: 1e-8, CTOL: 1e-8 });
    const nearly = solveBlock({ guesses: { x: 1 }, constraints: ['x = 1', 'x = 1.001'] });
    const f = (x: number[]) => [x[0] - 1, x[0] - 1.001];
    expect(() => nearly.find()).toThrow(/ctol/);
    expect(() => find(f, [1])).toThrow(/no solution/);
    expect(minerr(f, [1]).converged).toBe(false);
    expect(setSolveBlockTolerances({ CTOL: 0.01 })).toEqual({ TOL: 1e-8, CTOL: 0.01 });
    close(nearly.find().values.x, 1.0005);
    close(find(f, [1])[0], 1.0005);
    setSolveBlockTolerances({ TOL: 0.01 });
    expect(minerr(f, [1]).converged).toBe(true);
    expect(setSolveBlockTolerances()).toEqual({ TOL: 1e-8, CTOL: 1e-8 });
  });

  it('gives way to the tolerance of a block', () => {
    setSolveBlockTolerances({ CTOL: 0.01 });
    const strict = { guesses: { x: 1 }, constraints: ['x = 1', 'x = 1.001'], ctol: 1e-6 };
    expect(() => solveBlock(strict).find()).toThrow(/within ctol 0.000001/);
  });

  it('rejects a bad tolerance', () => {
    expect(() => setSolveBlockTolerances({ TOL: 0 })).toThrow(RangeError);
    expect(() => setSolveBlockTolerances({ TOL: Number.NaN })).toThrow(RangeError);
    expect(() => setSolveBlockTolerances({ tol: 1 } as never)).toThrow(TypeError);
    expect(() => setSolveBlockTolerances({ TOL: '1' } as never)).toThrow(TypeError);
    expect(wrong({ ...CIRCLE, ctol: -1 })).toThrow(RangeError);
  });
});

describe('symbolic find (row 8)', () => {
  const at = (solutions: Record<string, unknown>[], names: string[], scope: object): number[][] =>
    solutions
      .map((s) => names.map((n) => evaluate(String(s[n]), { ...scope }) as number))
      .sort((a, b) => a[0] - b[0]);
  const expectRows = (actual: number[][], expected: number[][]): void => {
    expect(actual.length).toBe(expected.length);
    actual.forEach((row, i) => row.forEach((v, j) => close(v, expected[i][j], 1e-12)));
  };

  it('solves systems with parameters', () => {
    const circle = solveBlock(CIRCLE).findSymbolic();
    expectRows(at(circle, ['x', 'y'], { r: 1.7 }), ref.symbolic.circle);
    const linear = solveBlock({
      unknowns: ['x', 'y'],
      constraints: ['a*x + y = 3', 'x - b*y = 1'],
    });
    expectRows(at(linear.findSymbolic(), ['x', 'y'], { a: 1.3, b: 0.4 }), ref.symbolic.linear);
    const product = solveBlock({ unknowns: ['x', 'y'], constraints: ['x*y = a', 'x + y = b'] });
    expectRows(at(product.findSymbolic(), ['x', 'y'], { a: 2, b: 5 }), ref.symbolic.product);
  });

  it('applies constants and inequalities', () => {
    const block = solveBlock({
      unknowns: ['x', 'y'],
      constraints: ['x^2 + y^2 = s', 'y = 2*x', 'x > 0'],
      constants: { s: 5 },
    });
    expect(block.findSymbolic()).toEqual([{ x: 1, y: 2 }]);
    const open = solveBlock({ unknowns: ['x'], constraints: ['x^2 = a', 'x > 0'] });
    expect(() => open.findSymbolic()).toThrow(/while a symbol has no value/);
    const none = solveBlock({ unknowns: ['x'], constraints: ['x^2 = -1', 'x > 0'] });
    expect(none.findSymbolic()).toEqual([]);
    const code = solveBlock({ unknowns: ['x'], equalities: [() => 0] });
    expect(() => code.findSymbolic()).toThrow(TypeError);
  });
});

describe('Units in a region', () => {
  const cm = (v: number) => new Unit(v, 'cm');
  it('solves in the units of the guess values', () => {
    const { d, v } = solveBlock({
      guesses: { d: cm(1), v: new Unit(1, 'ft/s') },
      constraints: ['pi/4*d^2*v = 2 l/s', 'v = 1.5 m/s', 'd > 0'],
    }).find().values;
    close(inUnit(d, 'cm'), ref.units.diameterCm);
    close(inUnit(v, 'ft/s'), ref.units.speedFtPerS);
    expect((d as Unit).formatUnits()).toBe('cm');
  });

  it('minimizes a quantity', () => {
    const sol = solveBlock({
      guesses: { a: cm(100), h: new Unit(40, 'inch') },
      constraints: ['a^2*h = 2 m^3', 'a >= 1 mm'],
    }).minimize('a^2 + 4*a*h');
    close(inUnit(sol.values.a, 'cm'), ref.units.boxSideCm, 1e-6);
    close(inUnit(sol.values.h, 'inch'), ref.units.boxHeightIn, 1e-6);
    close(inUnit(sol.objective, 'm^2'), ref.units.boxAreaM2);
    const spring = solveBlock({ guesses: { x: cm(1) } }).minimize({
      objective: ({ x }) => (x as Unit).multiply(x as Unit),
      gradient: ({ x }) => [(x as Unit).multiply(2) as Unit],
    });
    close(inUnit(spring.values.x, 'cm'), 0, 1e-7);
  });

  it('rejects a wrong dimension', () => {
    const block = (constraint: string) =>
      solveBlock({ guesses: { d: cm(1) }, constraints: [constraint] });
    expect(() => block('d = 2 s').find()).toThrow(RangeError);
    expect(() => block('d = 2').find()).toThrow(/plain number/);
    close(inUnit(block('d = 0').find().values.d, 'cm'), 0);
  });
});

describe('odesolve (row 4)', () => {
  const tight = { tol: 1e-12 };
  const ode = (constraints: string[], constants = {}) => solveBlock({ constraints, constants });

  it('solves an initial value problem of higher order', () => {
    const y = ode(["y''(t) + 0.3*y'(t) + sin(y(t)) = cos(2*t)", 'y(0) = 1', "y'(0) = 0"]).odesolve(
      'y',
      { to: 5, ...tight }
    );
    ref.ode.at.forEach((t, i) => {
      const [value, slope] = ref.ode.pendulum[i];
      close(y(t), value);
      close(y.derivative(t), slope);
      const second = Math.cos(2 * t) - 0.3 * slope - Math.sin(value);
      close(y.derivative(t, 2), second);
    });
    expect(y.interval).toEqual([0, 5]);
    expect(() => y(5.1)).toThrow(RangeError);
    expect(() => y.derivative(1, 3)).toThrow(RangeError);
  });

  it('solves systems of different orders, with parameters', () => {
    const block = solveBlock({
      constraints: [
        "x''(t) + k*x(t) = y(t)",
        "y'(t) = x(t) - y(t)",
        'x(0) = 1',
        "x'(0) = 0",
        'y(0) = -1',
      ],
      parameters: ['k'],
    });
    const [x, y] = block.odesolve(['x', 'y'], { to: 5, ...tight }, { k: 2 });
    ref.ode.at.forEach((t, i) => {
      close(x(t), ref.ode.mixed[i][0]);
      close(x.derivative(t), ref.ode.mixed[i][1]);
      close(y(t), ref.ode.mixed[i][2]);
    });
  });

  it('solves a stiff equation, and integrates backwards', () => {
    const y = ode(["y''(t) = 200*(1 - y(t)^2)*y'(t) - y(t)", 'y(0) = 2', "y'(0) = 0"]).odesolve(
      'y',
      { to: 50, method: 'Radau', tol: 1e-9 }
    );
    close(y(50), ref.ode.stiff[0], 1e-8);
    const back = ode(["y'(t) = y(t)", 'y(1) = e']).odesolve('y', { to: 1, from: -1, ...tight });
    close(back(-1), Math.exp(-1));
    expect(back.interval).toEqual([-1, 1]);
  });

  it('solves boundary value problems', () => {
    const y = ode(["y''(x) + exp(y(x)) = 0", 'y(0) = 0', 'y(1) = 0']).odesolve('y', {
      to: 1,
      tol: 1e-10,
    });
    ref.ode.bratuAt.forEach((x, i) => {
      close(y(x), ref.ode.bratu[i][0]);
      close(y.derivative(x), ref.ode.bratu[i][1]);
    });
    const f = ode(["f'''(x) = -f(x)*f''(x)/2", 'f(0) = 0', "f'(0) = 0", "f'(6) = 1"]).odesolve(
      'f',
      { to: 6, tol: 1e-9, guess: { f: (x) => (x as number) ** 2 / 12 } }
    );
    close(f.derivative(0, 2), ref.ode.blasiusSlope, 1e-8);
    close(f(3), ref.ode.blasiusAt3, 1e-8);
  });

  it('carries Units', () => {
    const x = ode(["M*x''(t) = -K*x(t)", 'x(0 s) = 10 cm', "x'(0 s) = 0"], {
      M: new Unit(2, 'kg'),
      K: new Unit(8, 'N/m'),
    }).odesolve('x', { to: new Unit(2, 's'), tol: 1e-11 });
    close(inUnit(x(new Unit(1000, 'ms')), 'cm'), ref.units.springCm);
    close(inUnit(x.derivative(new Unit(1, 's')), 'cm/s'), ref.units.springCmPerS);
    expect(() => x(1)).toThrow(TypeError);
    const v = ode(["v'(t) = 9.81 m/s^2", 'v(0) = 0']).odesolve('v', {
      to: new Unit(3, 's'),
      units: { v: 'm/s' },
    });
    close(inUnit(v(new Unit(2, 's')), 'm/s'), 19.62);
  });

  it('rejects blocks that it cannot solve', () => {
    const run =
      (constraints: string[], options: object = {}) =>
      () =>
        ode(constraints).odesolve('y', { to: 1, ...options });
    const eq = "y''(t) = -y(t)";
    expect(run([eq, 'y(0) = 1'])).toThrow(/need 2 condition/);
    expect(run([eq, 'y(0) = 1', 'y(0.5) = 0'])).toThrow(/must be the end/);
    expect(run([eq, 'y(1) = 1', "y'(1) = 0"])).toThrow(/other end "from"/);
    expect(run([eq, 'y(0) = 1', "y''(0) = 0"])).toThrow(/not below the order/);
    expect(run([eq, 'y(0) = 1', 'y(0) = 1'])).toThrow();
    expect(run(["y'(t)^2 = y(t) + 1", 'y(0) = 1'])).toThrow(/must be linear/);
    expect(run(["y'(t) = y(t - 1)", 'y(0) = 1'])).toThrow(/mixes/);
    expect(run(["y'(t) = -y", 'y(0) = 1'])).toThrow(SyntaxError);
    expect(run(["y'(t) = z", 'y(0) = 1'])).toThrow();
    expect(run(['y(t) = t', 'y(0) = 0'])).toThrow(/no equation has a derivative/);
    expect(run(["y'(t) = 1", 'y(0) = 0'], { method: 'Euler' })).toThrow();
    expect(run(["y'(t) = 1", 'y(0) = 0'], { step: 1 })).toThrow(TypeError);
    expect(run(["y'(t) = 1", 'y(0) = 0'], { to: Number.NaN })).toThrow(RangeError);
    expect(run(["y'(t) = 1", 'y(0) = 0'], { to: 's' })).toThrow(TypeError);
    // A pole inside the interval.
    expect(run(["y'(t) = y(t)^2", 'y(0) = 2'])).toThrow();
  });
});

describe('invalid blocks', () => {
  it('names the error', () => {
    expect(wrong(null)).toThrow(TypeError);
    expect(wrong({ guess: { x: 1 } })).toThrow(TypeError);
    expect(wrong({ constraints: ['x = 1'] })).toThrow(/guess values/);
    expect(wrong({ guesses: {}, constraints: ['x = 1'] })).toThrow(/no unknown/);
    expect(wrong({ guesses: { x: 1 } })).toThrow(/no equation/);
    expect(wrong({ guesses: { x: 1 }, constraints: [3] })).toThrow(TypeError);
    expect(wrong({ guesses: { x: 1 }, constraints: 'x = 1' })).toThrow(TypeError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x + 1'] })).toThrow(SyntaxError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x != 1'] })).toThrow(SyntaxError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x ='] })).toThrow(SyntaxError);
    expect(wrong({ guesses: { x: 'a' }, constraints: ['x = 1'] })).toThrow(TypeError);
    expect(wrong({ guesses: { x: [] }, constraints: ['x = 1'] })).toThrow(RangeError);
    expect(wrong({ guesses: { x: Number.NaN }, constraints: ['x = 1'] })).toThrow(RangeError);
    expect(wrong({ guesses: { x: 0 }, constraints: ['1/x = 1'] })).toThrow(/not finite/);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x = 2 i'] })).toThrow(TypeError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x = 1'], maxIter: 0 })).toThrow(RangeError);
    expect(wrong({ guesses: { x: 1 }, constraints: ['x = 1'], unknowns: ['x', 'y'] })).toThrow(
      /"y" has no guess/
    );
    expect(wrong({ guesses: { x: 1 }, unknowns: ['x', 'x'] })).toThrow(RangeError);
  });
});
