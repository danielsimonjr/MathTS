/**
 * Issue #1623: differential-algebraic systems (rows 1 and 3-11). MATLAB is not available, so the
 * oracles are exact: random linear systems with a known Weierstrass form, index and solution
 * (SymPy 1.14.0), and a pendulum and the van der Pol equation from mpmath 1.3.0 `odefun`
 * (`dae-1623-ref.py` writes `dae-1623-ref.json`). A system without a dependency on its form is also
 * integrated by our numeric solvers from its derived text.
 */
import { describe, expect, it } from 'vitest';
import {
  daeFunction,
  daeIncidenceMatrix,
  isLowIndexDAE,
  massMatrixForm,
  odeFunction,
  odeToVectorField,
  reduceDAEIndex,
  reduceDAEToODE,
  reduceDifferentialOrder,
  reduceRedundancies,
} from '../../../../cas/src/domain/index.js';
import { decic, ode15i } from '../../../src/numeric/ode-1634/implicit-dae.js';
import { solveODE } from '../../../src/index.js';
import { pairOf, wrongType } from '../exact-text.js';
import ref from './dae-1623-ref.json' with { type: 'json' };

/** Values and derivatives of the functions at one time. */
type Table = Map<string, readonly number[]>;

const readFunction = (text: string): [string, number] => {
  const plain = /^(\w+)\(t\)$/.exec(text);
  if (plain !== null) return [plain[1], 0];
  const d = /^diff\((\w+)\(t\), t(?:, (\d+))?\)$/.exec(text);
  if (d === null) throw new TypeError(`not a function: ${text}`);
  return [d[1], Number(d[2] ?? 1)];
};

const valueOf = (text: string, table: Table): number => {
  const [name, k] = readFunction(text);
  const v = table.get(name)?.[k];
  if (v === undefined) throw new RangeError(`no value for ${text}`);
  return v;
};

/** The value of a result text with the functions of the table. */
const evaluateAt = (text: string, t: number, table: Table, more = {}): number =>
  pairOf(
    text.replace(/diff\(\w+\(t\), t(?:, \d+)?\)|\b(?:[a-zA-Z]\w*)\(t\)/g, (f) =>
      table.has(readFunction(f)[0]) ? `(${valueOf(f, table)})` : f
    ),
    { t, ...more }
  )[0];

const tableOf = (names: readonly string[], rows: readonly (readonly number[])[]): Table =>
  new Map(names.map((name, i) => [name, rows[i]]));

/** Integrate `M*y' = F` from the text of a system. */
const integrate = (
  equations: readonly string[],
  variables: readonly string[],
  from: number,
  start: readonly number[],
  to: number
): number[] => {
  const { M, F } = massMatrixForm(equations, variables);
  const mass = odeFunction(M, variables);
  const { y } = solveODE(odeFunction(F, variables), [from, to], [...start], {
    method: 'Radau',
    rtol: 1e-10,
    atol: 1e-12,
    massMatrix: (t: number, v: number[]) => mass(t, v),
  }) as { y: number[][] };
  return y[y.length - 1];
};

const expectClose = (got: readonly number[], want: readonly number[], tolerance: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((v, i) =>
    expect(Math.abs(v - want[i]) / Math.max(1, Math.abs(want[i])), `entry ${i}`).toBeLessThan(
      tolerance
    )
  );
};

describe('linear systems of a known index', () => {
  it.each(ref.linear)(
    'index $index: $equations',
    ({ equations, variables, index, incidence, times, derivatives }) => {
      expect(isLowIndexDAE(equations, variables)).toBe(index <= 1);
      expect(daeIncidenceMatrix(equations, variables)).toEqual(incidence);

      const ode = reduceDAEToODE(equations, variables);
      expect(ode.index).toBe(index);
      expect(ode.equations.length).toBe(variables.length);
      times.forEach((t, k) => {
        const table = tableOf(variables, derivatives[k]);
        for (const e of [...ode.equations, ...ode.constraints]) {
          expect(Math.abs(evaluateAt(e, t, table)), e).toBeLessThan(1e-9);
        }
      });
      // The result is an ordinary system: it gives every derivative.
      const [start, end] = derivatives.map((d) => d.map((v) => v[0]));
      expectClose(integrate(ode.equations, variables, times[0], start, times[1]), end, 1e-6);

      const low = reduceDAEIndex(equations, variables);
      expect(low.index).toBe(index);
      expect(low.equations.length).toBe(low.variables.length);
      expect(isLowIndexDAE(low.equations, low.variables)).toBe(true);
      times.forEach((t, k) => {
        const table = tableOf(variables, derivatives[k]);
        for (const { variable, derivative } of low.relations) {
          const [name, order] = readFunction(derivative);
          table.set(readFunction(variable)[0], (table.get(name) ?? []).slice(order));
        }
        for (const e of low.equations) {
          expect(Math.abs(evaluateAt(e, t, table)), e).toBeLessThan(1e-9);
        }
      });
    }
  );
});

describe('pendulum of index 3', () => {
  const { g, r, t1, start, end } = ref.pendulum;
  const names = ['x', 'y', 'u', 'v', 'T'];
  const equations = ["x' = u", "y' = v", "u' = T*x/r", "v' = T*y/r - g", 'x^2 + y^2 = r^2'].map(
    (e) => e.replace(/\br\b/g, String(r)).replace(/\bg\b/g, String(g))
  );

  it('reduceDAEToODE, massMatrixForm and odeFunction', () => {
    const { equations: ode, constraints, index } = reduceDAEToODE(equations, names);
    expect(index).toBe(3);
    // x^2 + y^2 = r^2, x*u + y*v = 0 and the balance that gives T.
    expect(constraints.length).toBe(3);
    for (const state of [start, end]) {
      const table = tableOf(
        names,
        state.map((v) => [v])
      );
      for (const c of constraints) expect(Math.abs(evaluateAt(c, 0, table)), c).toBeLessThan(1e-11);
    }
    expectClose(integrate(ode, names, 0, start, t1), end, 1e-6);
  });

  it('reduceDAEIndex, daeFunction, decic and ode15i', () => {
    const low = reduceDAEIndex(equations, names);
    expect(low.index).toBe(3);
    const F = daeFunction(low.equations, low.variables);
    expect(F.states).toEqual(low.variables);
    const guess = low.variables.map((v) => {
      const at = names.indexOf(readFunction(v)[0]);
      return at >= 0 ? start[at] : 0;
    });
    const fixed = low.variables.map((v) => (names.indexOf(readFunction(v)[0]) >= 0 ? 1 : 0));
    const zero = guess.map(() => 0);
    const first = decic(F, 0, guess, fixed, zero, zero);
    expect(first.converged).toBe(true);
    const { y } = ode15i(F, [0, t1], first.y0, first.yp0, { rtol: 1e-8, atol: 1e-10 });
    expectClose((y as number[][])[y.length - 1].slice(0, 5), end, 1e-5);
  });

  it('from the equations of the second order', () => {
    const first = reduceDifferentialOrder(
      ["m*x'' = T*x/r", "m*y'' = T*y/r - m*g", 'x^2 + y^2 = r^2'],
      ['x', 'y', 'T']
    );
    expect(first.variables).toEqual(['x(t)', 'y(t)', 'T(t)', 'Dxt(t)', 'Dyt(t)']);
    expect(first.relations).toEqual([
      { variable: 'Dxt(t)', derivative: 'diff(x(t), t)' },
      { variable: 'Dyt(t)', derivative: 'diff(y(t), t)' },
    ]);
    expect(isLowIndexDAE(first.equations, first.variables)).toBe(false);
    const low = reduceDAEIndex(first.equations, first.variables);
    const small = reduceRedundancies(low.equations, low.variables);
    // The page of MATLAB's reduceRedundancies ends with 7 equations in 7 functions as well.
    expect(small.equations.length).toBe(7);
    expect(small.variables.length).toBe(7);
    expect(isLowIndexDAE(small.equations, small.variables)).toBe(true);
  });
});

describe('small systems', () => {
  // The example of the MATLAB pages of reduceDAEIndex and reduceDAEToODE.
  const equations = ["x' = x + z", "y' = f(t)", 'x = y'];
  const names = ['x', 'y', 'z'];

  it('the example of the MATLAB pages', () => {
    expect(isLowIndexDAE(equations, names)).toBe(false);
    expect(isLowIndexDAE(["x' = x + z", 'z = t'], ['x', 'z'])).toBe(true);
    expect(reduceDAEIndex(equations, names)).toEqual({
      equations: [
        'diff(x(t), t) - x(t) - z(t)',
        'Dyt(t) - f(t)',
        'x(t) - y(t)',
        'diff(x(t), t) - Dyt(t)',
      ],
      variables: ['x(t)', 'y(t)', 'z(t)', 'Dyt(t)'],
      relations: [{ variable: 'Dyt(t)', derivative: 'diff(y(t), t)' }],
      index: 2,
    });
    expect(reduceDAEToODE(equations, names)).toEqual({
      equations: [
        'diff(x(t), t) - x(t) - z(t)',
        'diff(y(t), t) - f(t)',
        '-diff(f(t), t) + diff(x(t), t) + diff(z(t), t)',
      ],
      constraints: ['x(t) - y(t)', '-f(t) + x(t) + z(t)'],
      index: 2,
    });
  });

  it('systems that are already ordinary or of index 1 stay', () => {
    const ode = reduceDAEToODE(["x' = y", "y' = -x"], ['x', 'y']);
    expect(ode.index).toBe(0);
    expect(ode.constraints).toEqual([]);
    const low = reduceDAEIndex(["x' = -x + z", 'z = x^2'], ['x', 'z']);
    expect(low.index).toBe(1);
    expect(low.relations).toEqual([]);
    expect(low.variables).toEqual(['x(t)', 'z(t)']);
  });

  it('dependent or contradicting equations have no index', () => {
    for (const f of [reduceDAEIndex, reduceDAEToODE]) {
      expect(() => f(["x' + y' = 1", "x' + y' = 1"], ['x', 'y'])).toThrow(RangeError);
      expect(() => f(["x' + y' = 1", 'x + y = 3'], ['x', 'y'])).toThrow(RangeError);
      expect(() => f(["x' = y"], ['x', 'y'])).toThrow(RangeError);
      expect(() => f(["x'' = y", 'y = 1'], ['x', 'y'])).toThrow(/reduceDifferentialOrder/);
    }
  });

  it('daeIncidenceMatrix counts a derivative as its function', () => {
    expect(daeIncidenceMatrix(["y1' = y2", 'c*y1 + y3 = 0'], ['y1', 'y2', 'y3'])).toEqual([
      [1, 1, 0],
      [1, 0, 1],
    ]);
  });

  it('reduceRedundancies', () => {
    expect(reduceRedundancies(["x' = y + z", 'y = 2*x', 'z = 3'], ['x', 'y', 'z'])).toEqual({
      equations: ['diff(x(t), t) - 2*x(t) - 3'],
      variables: ['x(t)'],
      solvedEquations: ['y(t) - 2*x(t)', 'z(t) - 3'],
      constantVariables: [{ variable: 'z(t)', value: '3' }],
      replacedVariables: [{ variable: 'y(t)', value: '2*x(t)' }],
      otherEquations: [],
    });
    const { equations: rest, otherEquations } = reduceRedundancies(
      ["x' = x", "2*x' = 2*x", 'a = 3*b'],
      ['x']
    );
    expect(rest).toEqual(['diff(x(t), t) - x(t)']);
    expect(otherEquations).toEqual(['a - 3*b']);
    expect(() => reduceRedundancies(['x = 1', 'x = 2'], ['x'])).toThrow(RangeError);
  });

  it('massMatrixForm', () => {
    expect(massMatrixForm(["x*x' + y' = t", "x' = y^2"], ['x', 'y'])).toEqual({
      M: [
        ['x(t)', '1'],
        ['1', '0'],
      ],
      F: ['t', 'y(t)^2'],
    });
    expect(() => massMatrixForm("x'^2 = x", 'x')).toThrow(RangeError);
    expect(() => massMatrixForm("x'' = x", 'x')).toThrow(RangeError);
  });
});

describe('odeToVectorField and odeFunction', () => {
  it('the van der Pol equation', () => {
    const field = odeToVectorField("y'' = (1 - y^2)*y' - y");
    expect(field).toEqual({
      V: ['Y[2]', '-Y[1]^2*Y[2] - Y[1] + Y[2]'],
      S: ['y(t)', 'diff(y(t), t)'],
      variable: 't',
    });
    const options = { method: 'DOP853', rtol: 1e-11, atol: 1e-13 } as const;
    for (const f of [odeFunction(field), odeFunction("y'' = (1 - y^2)*y' - y")]) {
      expect(f.states).toEqual(['y(t)', 'diff(y(t), t)']);
      const { y } = solveODE(f, [0, ref.vanderpol.t1], [2, 0], options) as { y: number[][] };
      expectClose(y[y.length - 1], ref.vanderpol.values, 1e-9);
    }
  });

  it('a system, solved for the highest derivatives', () => {
    // The example of the MATLAB page of odeToVectorField, in the order of the texts.
    expect(odeToVectorField(["g' = g - f(t)", "f'' = g + f"])).toEqual({
      V: ['Y[1] - Y[2]', 'Y[3]', 'Y[1] + Y[2]'],
      S: ['g(t)', 'f(t)', 'diff(f(t), t)'],
      variable: 't',
    });
    // x' + y' = t and x' - y' = x: x' = (t + x)/2, y' = (t - x)/2.
    expect(odeFunction(["x' + y' = t", "x' - y' = x"])(3, [1, 9])).toEqual([2, 1]);
  });

  it('right-hand sides, matrices and parameters', () => {
    expect(odeFunction(['y', '-x'], ['x', 'y'])(0, [1, 2])).toEqual([2, -1]);
    const M = [
      ['x', '1'],
      ['0', 't'],
    ];
    expect(odeFunction(M, ['x', 'y'])(3, [5, 2])).toEqual([
      [5, 1],
      [0, 3],
    ]);
    const f = odeFunction("y' = -a*y + b", 'y', { parameters: ['a', 'b'] });
    expect(f.parameters).toEqual(['a', 'b']);
    expect(f(0, 2, 3, 1)).toEqual([-5]);
    expect(f(0, [Number.NaN], 3, 1)).toEqual([Number.NaN]);
    const G = daeFunction("a*y' = y", 'y', { parameters: 'a' });
    expect(G(0, [2], [5], 3)).toEqual([13]);
  });

  it('text that only the evaluator reads', () => {
    const f = odeFunction("y'' = t > 1 ? y : 0");
    expect(f(2, [5, 7])).toEqual([7, 5]);
    expect(f(0, [5, 7])).toEqual([7, 0]);
  });

  it('refuses unknown symbols and a wrong number of values', () => {
    expect(() => odeFunction("y' = -a*y")).toThrow(/a has no value/);
    expect(() => odeFunction("y' = a > 1 ? y : 0")(0, 1)).toThrow(/a has no value/);
    expect(() => odeFunction("y' = -a*y", 'y', { parameters: 'a' })(0, 1)).toThrow(RangeError);
    expect(() => odeFunction("y'' = -y")(0, [1])).toThrow(RangeError);
    expect(() => odeFunction("y' = y(0)")).toThrow(RangeError);
    expect(() => odeFunction([['x']], wrongType(undefined))).toThrow(TypeError);
    expect(() => odeToVectorField(["x' = y", 'y = x'], ['x', 'y'])).toThrow(RangeError);
  });
});

describe('wrong arguments', () => {
  it.each([
    odeFunction,
    odeToVectorField,
    reduceDifferentialOrder,
    daeFunction,
    massMatrixForm,
    isLowIndexDAE,
    daeIncidenceMatrix,
    reduceDAEIndex,
    reduceDAEToODE,
    reduceRedundancies,
  ] as ReadonlyArray<(e: string, v: string, options?: object) => unknown>)('%o', (f) => {
    for (const bad of [undefined, null, 3, '', [], [3], {}]) {
      expect(() => f(wrongType(bad), 'y'), String(bad)).toThrow(TypeError);
    }
    expect(() => f("y' = y", wrongType(3))).toThrow(TypeError);
    expect(() => f("y' = y", 'y', wrongType('t'))).toThrow(TypeError);
    expect(() => f("y' = y", 'y', { foo: 1 })).toThrow(TypeError);
    expect(() => f("y' = NaN*y", 'y')).toThrow(RangeError);
    expect(() => f("y' = = y", 'y')).toThrow(SyntaxError);
  });
});
