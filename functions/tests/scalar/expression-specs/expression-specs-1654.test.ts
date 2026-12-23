/**
 * Expression specifications, units and element types of the symbolic regression (#1654).
 *
 * Oracle: SymbolicRegression.jl 2.7.2, the engine of PySR 2.7.3. The values come from
 * `expression-specs-1654-ref.jl`. The searches are checked against the function that made
 * the data, and the integer type against modular arithmetic written out in the test.
 */
import { describe, it, expect } from 'vitest';
import { Complex, UnitParseError } from '@danielsimonjr/mathts-core';
import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import {
  AbstractExpressionSpec,
  compileScalar,
  compileScalarTyped,
  ComposableExpression,
  complexScalarType,
  GraphExpressionSpec,
  runScalarSearch,
  scalar,
  scalarDerivative,
  ScalarEvalError,
  ScalarTypeSpec,
  searchTypedScalars,
  StandardExpressionSpec,
  SymbolicRegressor,
  MultitargetSymbolicRegressor,
  TemplateExpression,
  TemplateExpressionSpec,
  templateSpec,
  type ExpressionSpecContext,
  type ScalarGenotype,
  type ScalarSearchRunOptions,
} from '../../../src/index.js';
import ref from './expression-specs-1654-ref.json' with { type: 'json' };

const [c1, c2, c3] = ref.columns.map((column) => Float64Array.from(column)) as [
  Float64Array,
  Float64Array,
  Float64Array,
];
const data = { x1: c1, x2: c2, x3: c3 };

function expectClose(
  actual: ArrayLike<number> | number,
  expected: readonly number[],
  tolerance = 1e-12
): void {
  const values = Array.from(actual as ArrayLike<number>);
  expect(values).toHaveLength(expected.length);
  values.forEach((value, i) => {
    expect(Math.abs(value - expected[i]!)).toBeLessThanOrEqual(
      tolerance * Math.max(1, Math.abs(expected[i]!))
    );
  });
}

const tree = (source: string, variables: readonly string[]): ScalarNode =>
  new ComposableExpression(source, variables).tree;

const f = new ComposableExpression('sin(x1 * 1.5) + x1 * x2', ['x1', 'x2']);
const g = new ComposableExpression('x1 * x1 - 0.25', ['x1']);

describe('ComposableExpression', () => {
  it('evaluates and composes as SymbolicRegression.jl does', () => {
    const composed = f.compose(
      new ComposableExpression('x1^2 - 0.25', ['x1']),
      tree('sin(x2)', ['x2'])
    );
    expect(composed.variables).toEqual(['x1', 'x2']);
    expectClose(composed.evaluate(c1, c2), ref.composed);
    expectClose(f.compose(scalar.symbol('x2'), 2).evaluate(c2), ref.composedNumber);
  });

  it('has the partial derivatives of D(f, i)', () => {
    expectClose(f.derivative(1).evaluate(c1, c2), ref.derivative1);
    expectClose(f.derivative(2).evaluate(c1, c2), ref.derivative2);
    expectClose(
      compileScalar(scalarDerivative(f.tree, 'x1'), { variables: ['x1', 'x2'] }).evaluate([c1, c2])
        .values,
      ref.derivative1
    );
  });

  it('checks its arguments', () => {
    expect(f.evaluate(0, 5)).toBe(0);
    expect(new ComposableExpression('log(x)').evaluate(-1)).toBeNaN();
    expect(Array.from(g.evaluate([]) as Float64Array)).toEqual([]);
    expect(() => new ComposableExpression('x + y', ['x'])).toThrow(RangeError);
    expect(() => f.evaluate([1])).toThrow(RangeError);
    expect(() => f.evaluate([1], [1, 2])).toThrow(RangeError);
    expect(() => f.compose('x1' as never, 1)).toThrow(TypeError);
    expect(() => f.derivative(3)).toThrow(RangeError);
  });
});

describe('TemplateExpression, TemplateExpressionSpec and templateSpec', () => {
  it('evaluates templates with local values, parameters, categories and derivatives', () => {
    const plain = templateSpec({ expressions: ['f', 'g'] }, 'a = f(x1, x2); a * a + sin(g(x3))');
    expect(plain.variables).toEqual(['x1', 'x2', 'x3']);
    expectClose(new TemplateExpression(plain, { f, g }).evaluate(data), ref.template);

    const fitted = new TemplateExpressionSpec({
      expressions: ['f', 'g'],
      variables: ['x1', 'x2', 'x3'],
      parameters: { p: 3, q: 1 },
      combine: 'p[x3] * g(x1 * x1) + q[1] * f(x1, x2)',
    });
    expect(fitted.parameterNames).toEqual(['p_1', 'p_2', 'p_3', 'q_1']);
    expectClose(
      new TemplateExpression(fitted, { f, g }, { p: [2, -1.5, 0.5], q: [0.75] }).evaluate(data),
      ref.templateParameters
    );

    const slope = templateSpec({ expressions: ['f'] }, 'D(f, 1)(x1, x2) - x3');
    expectClose(new TemplateExpression(slope, { f }).evaluate(data), ref.templateDerivative);
  });

  it('builds the same expression from a callback', () => {
    const text = templateSpec({ expressions: ['f'], parameters: { p: 1 } }, 'p[1] * f(x1, x2)');
    const callback = new TemplateExpressionSpec({
      expressions: ['f'],
      variables: ['x1', 'x2'],
      parameters: { p: 1 },
      combine: ({ f: part }, { x1, x2 }, { p }) => scalar.op('*', [p!.at(1), part!(x1!, x2!)]),
    });
    const values = { p: [3] };
    expectClose(
      new TemplateExpression(callback, { f }, values).evaluate(data),
      Array.from(new TemplateExpression(text, { f }, values).evaluate(data))
    );
  });

  it('recovers the parts and the parameters in a search and in the regressor', async () => {
    const spec = templateSpec(
      { expressions: ['f', 'g'], parameters: { p: 1 } },
      'p[1] * sin(f(x1)) + g(x2)'
    );
    const x1 = Float64Array.from({ length: 30 }, (_, i) => i / 10);
    const x2 = Float64Array.from({ length: 30 }, (_, i) => Math.cos(i * 1.9) * 2);
    const y = x1.map((v, i) => 2.5 * Math.sin(v) + x2[i]! ** 2);
    const model = new SymbolicRegressor({
      variables: ['x1', 'x2'],
      binaryOperators: ['+', '*'],
      unaryOperators: [],
      literals: [1],
      maxSize: 6,
      expressionSpec: spec,
      optimizeProbability: 1,
      maxEvaluations: 80,
      seed: 1,
    });
    await model.fit({ x1, x2 }, y);
    const best = model.getBest();
    expect(best.loss).toBeLessThan(1e-20);
    expect(best.expression).toBeInstanceOf(TemplateExpression);
    expect(best.expression!.parameters.p![0]).toBeCloseTo(2.5, 10);
    expect(best.expression!.components.f).toEqual({ kind: 'symbol', name: '#1' });
    expect(best.expression!.components.g).toEqual(
      scalar.op('*', [
        { kind: 'symbol', name: '#1' },
        { kind: 'symbol', name: '#1' },
      ])
    );
    expect(model.expressionSpec_!.kind).toBe('template');
    expectClose(model.predict({ x1, x2 }), Array.from(y), 1e-9);
    // The whole tree goes through every exporter and through JSON.
    expect(model.toSympySource()).toContain('sin(x1)');
    const restored = SymbolicRegressor.fromJSON(model.serialize());
    expect(restored.expressionSpec_!.kind).toBe('template');
    expect(Array.from(restored.predict({ x1, x2 }))).toEqual(Array.from(model.predict({ x1, x2 })));
  });

  it('starts from a seed and resumes from a checkpoint', async () => {
    const spec = templateSpec({ expressions: ['f'] }, 'f(x1) / x3');
    const observed = c1.map((v, i) => (v + 1) / c3[i]!);
    const problem = { variables: ['x1', 'x3'], columns: [c1, c3], observed };
    const options = {
      grammar: {
        variables: ['x1', 'x3'],
        literals: [1],
        binary: ['+', '*'],
        unary: [],
        maxSize: 5,
      },
      expressionSpec: spec,
      populationSize: 10,
    } as const;
    const seeded = await runScalarSearch(problem, {
      ...options,
      seed: 1,
      maxEvaluations: 1,
      populationSize: 1,
      seeds: [spec.seed({ f: new ComposableExpression('t + 1') })],
    });
    expect(seeded.front[0]!.loss).toBeLessThan(1e-30);
    const whole = await runScalarSearch(problem, { ...options, seed: 2, iterations: 4 });
    const half = await runScalarSearch(problem, { ...options, seed: 2, iterations: 2 });
    const rest = await runScalarSearch(problem, {
      ...options,
      iterations: 4,
      resumeFrom: JSON.parse(JSON.stringify(half.checkpoint)) as typeof half.checkpoint,
    });
    expect(rest.front).toEqual(whole.front);
    expect(rest.expressions!.map(String)).toEqual(whole.expressions!.map(String));
  });

  it('rejects wrong definitions', async () => {
    const make = (combine: string, parameters?: Record<string, number>) => () =>
      new TemplateExpressionSpec({
        expressions: ['f'],
        variables: ['x1', 'x2'],
        parameters,
        combine,
      });
    expect(make('f(x1) + f(x1, x2)')).toThrow(RangeError);
    expect(make('f(x1) + y')).toThrow(RangeError);
    expect(make('x1 + x2')).toThrow(RangeError);
    expect(make('p[3] * f(x1)', { p: 2 })).toThrow(RangeError);
    expect(make('f(x1)', { p: 0 })).toThrow(RangeError);
    expect(() => new TemplateExpressionSpec(null as never)).toThrow(TypeError);
    const spec = templateSpec({ expressions: ['f'], parameters: { p: 2 } }, 'p[x3] * f(x1)');
    expect(() => new TemplateExpression(spec, { f: g })).toThrow(RangeError);
    const problem = { variables: ['x1', 'x3'], columns: [c1, c3], observed: c1 };
    const options: ScalarSearchRunOptions = {
      grammar: { variables: ['x1', 'x3'], binary: ['+'], unary: [], maxSize: 3 },
      seed: 1,
      maxEvaluations: 10,
      expressionSpec: spec,
    };
    // The column holds the category 3 and there are two parameters.
    await expect(runScalarSearch(problem, options)).rejects.toThrow(/integers in \[1, 2\]/);
    await expect(
      runScalarSearch(problem, { ...options, expressionSpec: {} as never })
    ).rejects.toThrow(TypeError);
    expect(() => new SymbolicRegressor({ expressionSpec: { kind: 'template' } })).toThrow(
      RangeError
    );
  });
});

describe('GraphExpressionSpec (shared subexpressions)', () => {
  /** `s * s + cos(s)` with `s = sin(x1 x2 + 1)`, the graph of the reference. */
  const s = tree('sin(x1 * x2 + 1)', ['x1', 'x2']);
  const whole = scalar.op('+', [scalar.op('*', [s, s]), scalar.call('cos', s)]);

  it('counts a shared part once, as count_nodes of a GraphNode', () => {
    const spec = new GraphExpressionSpec();
    const genotype = spec.createGenotype({
      grammar: {
        variables: ['x1', 'x2'],
        literals: [1],
        binary: ['+', '*'],
        unary: ['sin', 'cos'],
        maxSize: 20,
      },
      columns: [c1, c2],
      parameterNames: [],
    });
    const size = (node: ScalarNode): number =>
      node.kind === 'number' || node.kind === 'symbol'
        ? 1
        : 1 + (node.kind === 'call' ? [node.arg] : node.args).reduce((n, a) => n + size(a), 0);
    expect(size(whole)).toBe(ref.treeNodes);
    // Sharing is found by the mutation that forms a connection; build the graph from parts.
    const shared: ScalarNode = { kind: 'symbol', name: '#s1' };
    const graph = spec.seed(
      scalar.op('+', [scalar.op('*', [shared, shared]), scalar.call('cos', shared)]),
      [s]
    );
    expect(genotype.complexity(graph, size)).toBe(ref.graphNodes);
    expect(genotype.expand(graph)).toEqual(whole);
    expect(() => spec.seed(shared, [shared])).toThrow(RangeError);
    expect(() => spec.seed(shared)).toThrow(RangeError);
  });

  it('evaluates a shared part to the reference values', () => {
    for (const shareSubexpressions of [false, true]) {
      const compiled = compileScalar(whole, { variables: ['x1', 'x2'], shareSubexpressions });
      expectClose(compiled.evaluate([c1, c2]).values, ref.graphValues);
    }
  });

  it('finds an equation whose tree is larger than maxSize', async () => {
    const x = Float64Array.from({ length: 20 }, (_, i) => 0.2 + i / 10);
    // x^8 is a tree of 15 nodes, and a graph of 7.
    const observed = x.map((v) => v ** 8);
    const run = (expressionSpec: AbstractExpressionSpec) =>
      runScalarSearch(
        { variables: ['x'], columns: [x], observed },
        {
          grammar: { variables: ['x'], binary: ['*'], unary: [], maxSize: 7 },
          expressionSpec,
          seed: 1,
          populationSize: 40,
          maxEvaluations: 4000,
          earlyStop: { loss: 1e-15 },
        }
      );
    const graph = await run(new GraphExpressionSpec());
    expect(graph.stopReason).toBe('early-stop');
    const best = graph.expressions!.at(-1)!;
    expect(Object.keys(best.components).length).toBeGreaterThan(1);
    const plain = await run(new StandardExpressionSpec());
    expect(plain.stopReason).not.toBe('early-stop');
  });
});

describe('AbstractExpressionSpec', () => {
  /** Even functions only: the search evolves `h` and scores `h(x) + h(-x)`. */
  class EvenSpec extends AbstractExpressionSpec {
    readonly kind = 'even';
    createGenotype(context: ExpressionSpecContext): ScalarGenotype {
      const plain = new StandardExpressionSpec().createGenotype(context);
      const name = context.grammar.variables[0]!;
      const expand = (node: ScalarNode): ScalarNode =>
        scalar.op('+', [
          node,
          new ComposableExpression(node, [name]).compose(
            scalar.op('*', [scalar.number(-1), scalar.symbol(name)])
          ).tree,
        ]);
      return {
        ...plain,
        expand,
        view: (node, parameters) => ({
          ...plain.view(node, parameters),
          components: { h: node },
          tree: expand(node),
        }),
      };
    }
    override createExports(...args: Parameters<AbstractExpressionSpec['createExports']>) {
      const exports = super.createExports(...args);
      return { ...exports, js: `/* even */ ${exports.js}` };
    }
  }

  it('can be subclassed for the search and the regressor', async () => {
    const x = Float64Array.from({ length: 15 }, (_, i) => i / 5 - 1);
    const model = new SymbolicRegressor({
      variables: ['x'],
      binaryOperators: ['+', '*'],
      unaryOperators: ['exp'],
      literals: [1],
      maxSize: 4,
      maxEvaluations: 40,
      expressionSpec: new EvenSpec(),
    });
    // exp(x) + exp(-x), so h is exp.
    await model.fit(
      { x },
      x.map((v) => 2 * Math.cosh(v))
    );
    const best = model.getBest({ outputJsFormat: true });
    expect(best.loss).toBeLessThan(1e-25);
    expect(best.expression!.components.h).toEqual(scalar.call('exp', scalar.symbol('x')));
    expect(best.complexity).toBe(2);
    expect(best.jsFormat).toMatch(/^\/\* even \*\/ /);
    expect(model.toJsSource()).toBe(best.jsFormat);
    expect(model.expressionSpec_!.kind).toBe('even');
  });

  it('gives the default search for StandardExpressionSpec', async () => {
    const problem = { variables: ['x'], columns: [c1], observed: c2 };
    const options: ScalarSearchRunOptions = {
      grammar: {
        variables: ['x'],
        literals: [1, 2],
        binary: ['+', '*'],
        unary: ['sin'],
        maxSize: 7,
      },
      seed: 5,
      maxEvaluations: 150,
    };
    const plain = await runScalarSearch(problem, options);
    const spec = await runScalarSearch(problem, {
      ...options,
      expressionSpec: new StandardExpressionSpec(),
    });
    expect(spec.front).toEqual(plain.front);
  });
});

describe('precision 32 and 16', () => {
  // Same operations in the same order as `real_tree` of the reference.
  const formula = scalar.op('-', [
    scalar.op('*', [
      scalar.op('+', [
        scalar.op('*', [scalar.symbol('a'), scalar.number(1.1)]),
        scalar.op('/', [scalar.symbol('b'), scalar.number(3)]),
      ]),
      scalar.symbol('a'),
    ]),
    scalar.op('*', [
      scalar.call(
        'sqrt',
        scalar.op('+', [
          scalar.op('*', [scalar.symbol('b'), scalar.symbol('b')]),
          scalar.number(0.7),
        ])
      ),
      scalar.call('sin', scalar.symbol('a')),
    ]),
  ]);

  it('gives the bits of Float32 and Float16 arithmetic', () => {
    for (const [precision, expected] of [
      [32, ref.valuesFloat32],
      [16, ref.valuesFloat16],
    ] as const) {
      const compiled = compileScalar(formula, { variables: ['a', 'b'], precision });
      expect(Array.from(compiled.evaluate([c1, c2]).values)).toEqual(expected);
      expect(compiled.evaluateRow(Float64Array.of(c1[1]!, c2[1]!))).toBe(expected[1]);
    }
  });

  it('gives the bits of Float32Array arithmetic for long columns', () => {
    const a = Float64Array.from({ length: 500 }, (_, i) => Math.sin(i) * 100);
    const expected = a.map((v) => {
      const x = Math.fround(v);
      return Math.fround(Math.fround(x * x) + Math.fround(0.1));
    });
    const square = scalar.op('+', [
      scalar.op('*', [scalar.symbol('a'), scalar.symbol('a')]),
      scalar.number(0.1),
    ]);
    const { values } = compileScalar(square, { variables: ['a'], precision: 32 }).evaluate([a]);
    expect(values).toEqual(expected);
  });

  it('overflows to an invalid row and has no gradient', () => {
    const big = compileScalar(tree('x * x', ['x']), { variables: ['x'], precision: 16 });
    expect(Array.from(big.evaluate([Float64Array.of(300)]).valid)).toEqual([0]);
    expect(() => big.evaluateRow(Float64Array.of(300))).toThrow(ScalarEvalError);
    expect(big.evaluateRow(Float64Array.of(200))).toBe(40000);
    expect(() =>
      compileScalar(tree('x', ['x']), { variables: ['x'], precision: 8 as never })
    ).toThrow(RangeError);
  });

  it('is an option of the search and of the regressor', async () => {
    const y = c1.map((v) => Math.fround(Math.fround(v) * Math.fround(v)));
    const model = new SymbolicRegressor({
      variables: ['x'],
      binaryOperators: ['*'],
      unaryOperators: [],
      literals: [],
      maxSize: 3,
      maxEvaluations: 5,
      precision: 32,
    });
    await model.fit({ x: c1 }, y);
    expect(model.getBest().loss).toBe(0);
    expect(model.predict({ x: c1 })).toEqual(y);
    expect(SymbolicRegressor.fromJSON(model.serialize()).predict({ x: c1 })).toEqual(y);
    // The search in double precision sees the rounding error of the data.
    const double = await runScalarSearch(
      { variables: ['x'], columns: [c1], observed: y },
      {
        grammar: { variables: ['x'], binary: ['*'], unary: [], maxSize: 3 },
        seed: 0,
        maxEvaluations: 5,
      }
    );
    expect(double.front.at(-1)!.loss).toBeGreaterThan(0);
  });
});

describe('units of X and y', () => {
  const problem = { variables: ['x1', 'x2', 'x3'], columns: [c1, c2, c3], observed: c1 };
  const grammar = {
    variables: ['x1', 'x2', 'x3'],
    binary: ['+', '-', '*', '/'],
    unary: [],
    maxSize: 9,
  } as const;
  const symbols = { x1: 'm', x2: 's', x3: 'km/h' };

  it('accepts the equations that SymbolicRegression.jl accepts', async () => {
    for (const [source, accepted] of Object.entries(ref.units)) {
      const { front } = await runScalarSearch(problem, {
        grammar,
        dimensions: { symbols, target: 'm/s^2' },
        seeds: [tree(source, ['x1', 'x2', 'x3'])],
        seed: 1,
        populationSize: 1,
        maxEvaluations: 1,
      });
      expect([source, front.length === 1]).toEqual([source, accepted]);
    }
  });

  it('gives the front of the same dimension filter through the regressor', async () => {
    const options = {
      grammar: { ...grammar, maxSize: 7 },
      seed: 3,
      populationSize: 60,
      maxEvaluations: 180,
    } as const;
    const y = c3.map((v, i) => v / c2[i]!);
    const byUnits = new SymbolicRegressor(options);
    await byUnits.fit(data, y, { xUnits: symbols, yUnits: 'm/s^2' });
    const byList = new SymbolicRegressor(options);
    await byList.fit(data, y, { xUnits: ['m', 's', 'km/h'], yUnits: 'm/s^2' });
    const byFilter = new SymbolicRegressor({
      ...options,
      dimensions: { symbols, target: 'm/s^2' },
    });
    await byFilter.fit(data, y);
    expect(byUnits.equations().map(({ key }) => key)).toEqual(
      byFilter.equations().map(({ key }) => key)
    );
    expect(byList.serialize()).toBe(byUnits.serialize());
    expect(byUnits.getBest().equation).toMatch(/x3.*x2/);
  });

  it('adds a penalty instead when one is set', async () => {
    const options = { grammar: { ...grammar, maxSize: 1 }, seed: 1, maxEvaluations: 3 } as const;
    const model = new SymbolicRegressor({ ...options, dimensionalConstraintPenalty: 1000 });
    await model.fit(data, c1, { xUnits: symbols, yUnits: 's' });
    // x1 fits exactly and has the wrong unit.
    expect(model.equations().map(({ equation }) => equation)).toContain('x2');
    expect(model.equations().every(({ equation, loss }) => equation === 'x2' || loss >= 1000)).toBe(
      true
    );
    await expect(
      new SymbolicRegressor({ ...options, dimensionalConstraintPenalty: 1 }).fit(data, c1)
    ).rejects.toThrow(RangeError);
  });

  it('takes one target unit per output', async () => {
    const model = new MultitargetSymbolicRegressor({
      grammar: { ...grammar, maxSize: 1 },
      seed: 1,
      maxEvaluations: 3,
    });
    const Y = Array.from(c1, (v, i) => [v, c2[i]!]);
    await model.fit(data, Y, { xUnits: symbols, yUnits: ['m', 's'] });
    expect(model.getBest().map(({ equation }) => equation)).toEqual(['x1', 'x2']);
    await expect(model.fit(data, Y, { yUnits: ['m'] })).rejects.toThrow(RangeError);
  });

  it('rejects wrong units', async () => {
    const model = new SymbolicRegressor({ grammar, maxEvaluations: 5 });
    await expect(model.fit(data, c1, { yUnits: 'no-such-unit' })).rejects.toThrow(UnitParseError);
    await expect(model.fit(data, c1, { xUnits: ['m'] })).rejects.toThrow(RangeError);
    await expect(model.fit(data, c1, { xUnits: { other: 'm' } })).rejects.toThrow(RangeError);
    await expect(model.fit(data, c1, { xUnits: { x1: 3 as never } })).rejects.toThrow(TypeError);
  });
});

describe('ScalarTypeSpec and complex data', () => {
  const columns = ref.complexColumns.map((column) =>
    column.map(([re, im]) => new Complex(re!, im!))
  );
  const [k] = [new Complex(0.5, -0.25)];
  const formula = tree('exp(a * k) / b + sin(a - b) * sqrt(b) - cos(a * a)', ['a', 'b', 'k']);

  it('evaluates complex128 and complex64 data', () => {
    for (const [precision, expected, tolerance] of [
      [64, ref.complex128, 1e-12],
      // Julia rounds each product inside a complex operation to Float32; the type here
      // rounds the two components of the result. Measured difference: 2.4e-7.
      [32, ref.complex64, 1e-6],
    ] as const) {
      const { values, valid } = compileScalarTyped(formula, {
        type: complexScalarType({ precision }),
        variables: ['a', 'b'],
        constants: { k: k! },
      }).evaluate(columns);
      expect(Array.from(valid)).toEqual([1, 1, 1, 1]);
      expectClose(
        values.flatMap(({ re, im }) => [re, im]),
        expected.flat(),
        tolerance
      );
      if (precision === 32) expect(values.every(({ re }) => Math.fround(re) === re)).toBe(true);
    }
  });

  it('finds a complex constant', async () => {
    const [z] = columns as [Complex[]];
    const factor = new Complex(1, -2);
    const result = await searchTypedScalars(
      { variables: ['z'], columns: [z], observed: z.map((v) => v.multiply(v).multiply(factor)) },
      {
        type: complexScalarType(),
        grammar: { variables: ['z'], binary: ['*'], unary: [], maxSize: 5 },
        seed: 1,
        maxEvaluations: 200,
        optimizeProbability: 1,
        constants: 1,
      }
    );
    const best = result.front.at(-1)!;
    expect(best.loss).toBeLessThan(1e-18);
    const { values } = best.evaluate([[new Complex(0, 1)]]);
    expect(values[0]!.re).toBeCloseTo(-1, 9);
    expect(values[0]!.im).toBeCloseTo(2, 9);
    expect(String(best)).toContain('z');
  });

  /** Integers modulo 7, with constants that only a mutation can change. */
  const mod7 = new ScalarTypeSpec<number>({
    name: 'mod7',
    fromNumber: (x) => ((x % 7) + 7) % 7,
    operators: { '+': (a, b) => (a! + b!) % 7, '*': (a, b) => (a! * b!) % 7 },
    loss: (a, b) => (a === b ? 0 : 1),
    sample: (rng) => rng.nextInt(7),
    mutate: (x, rng) => (x + 1 + rng.nextInt(6)) % 7,
    isValid: (x) => x !== 6,
    format: (x) => `${x} mod 7`,
  });

  it('searches over a type of the caller', async () => {
    const x = [0, 1, 2, 3, 4, 5];
    const result = await searchTypedScalars(
      { variables: ['x'], columns: [x], observed: x.map((v) => (v + 3) % 7).map((v) => v % 6) },
      {
        type: new ScalarTypeSpec({ ...mod7.definition, isValid: undefined }),
        grammar: { variables: ['x'], binary: ['+'], unary: [], maxSize: 3 },
        seed: 1,
        maxEvaluations: 400,
        populationSize: 20,
      }
    );
    // (v + 3) mod 7 is 6 once, where the target was changed to 0.
    const best = result.front.at(-1)!;
    expect(best.loss).toBe(1);
    expect(best.evaluate([x]).values).toEqual([3, 4, 5, 6, 0, 1]);
    expect(String(best)).toMatch(/3 mod 7/);
  });

  it('marks rows with an invalid value', () => {
    const { values, valid } = compileScalarTyped(tree('x + x + 1', ['x']), {
      type: mod7,
      variables: ['x'],
    }).evaluate([[1, 3, 6]]);
    expect(values).toEqual([3, 0, 6]);
    // 3 + 3 is 6 on the way.
    expect(Array.from(valid)).toEqual([1, 0, 0]);
  });

  it('rejects wrong types and options', async () => {
    const base = mod7.definition;
    expect(() => new ScalarTypeSpec({ ...base, mutate: undefined })).toThrow(RangeError);
    expect(() => new ScalarTypeSpec({ ...base, scalarConstants: () => [] })).toThrow(RangeError);
    expect(() => new ScalarTypeSpec({ ...base, operators: { nope: () => 1 } })).toThrow(RangeError);
    expect(() => new ScalarTypeSpec({ ...base, loss: undefined as never })).toThrow(TypeError);
    expect(() =>
      compileScalarTyped(tree('x / x', ['x']), { type: mod7, variables: ['x'] })
    ).toThrow(/no operator '\/'/);
    expect(() => compileScalarTyped(tree('x', ['x']), { type: mod7, variables: [] })).toThrow(
      RangeError
    );
    const problem = { variables: ['x'], columns: [[1, 2]], observed: [1, 2] };
    const options = {
      type: mod7,
      grammar: { variables: ['x'], binary: ['+'], unary: [], maxSize: 3 },
      seed: 1,
      maxEvaluations: 5,
    } as const;
    await expect(
      searchTypedScalars(problem, { ...options, loss: 'l1' } as typeof options)
    ).rejects.toThrow(/'loss' is not an option/);
    await expect(searchTypedScalars({ ...problem, observed: [6, 1] }, options)).rejects.toThrow(
      RangeError
    );
    await expect(searchTypedScalars({ ...problem, observed: [] }, options)).rejects.toThrow(
      RangeError
    );
  });
});
