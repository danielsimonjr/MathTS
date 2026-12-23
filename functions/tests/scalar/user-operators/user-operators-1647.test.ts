/**
 * User-defined scalar operators (#1647): `defineScalarOperator`, formulas and
 * operators keyed by arity.
 *
 * `user-operators-1647-ref.json` is written by `user-operators-1647-ref.jl`: the same
 * definitions as Julia functions in SymbolicRegression.jl 2.7.2 (the engine of PySR
 * 2.7.3), evaluated as tree nodes, with ForwardDiff.jl partial derivatives.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  scalarCanonicalKey,
  scalarComplexity,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  SymbolicRegressor,
  compileScalar,
  compileScalarGradient,
  defineScalarOperator,
  defineScalarOperatorFromFormula,
  evaluateScalar,
  extendOperators,
  fitScalarParameters,
  getScalarOperator,
  inferScalarDimension,
  isCustomScalarOperator,
  listCustomScalarOperators,
  nodeToScalar,
  removeScalarOperator,
  runScalarSearch,
  scalar,
  scalarOperatorSet,
  scalarToEquationString,
  scalarToNode,
  scalarToTex,
  simplifyScalar,
  toJsSource,
  toSympySource,
  unitToRationalDimension,
  type ScalarOperatorHandle,
} from '../../../src/index.js';
import { evaluateScalarPopulation } from '../../../src/scalar/scalar-batch-parallel.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const ORACLE = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), 'user-operators-1647-ref.json'),
    'utf8'
  )
) as {
  readonly SymbolicRegression: string;
  readonly operators: readonly {
    readonly source: string;
    readonly arity: number;
    readonly rows: readonly (readonly [readonly number[], number, readonly number[]])[];
  }[];
};

afterEach(() => {
  for (const name of listCustomScalarOperators()) removeScalarOperator(name);
});

function applied(handle: ScalarOperatorHandle, args: readonly ScalarNode[]): ScalarNode {
  return handle.arity === 1 ? scalar.call(handle.name, args[0]!) : scalar.op(handle.name, args);
}

function expectClose(actual: number, expected: number, label: string): void {
  expect(Math.abs(actual - expected), label).toBeLessThanOrEqual(
    1e-12 * Math.max(1, Math.abs(expected))
  );
}

const x = scalar.symbol('x');
const y = scalar.symbol('y');

describe('formula operators against SymbolicRegression.jl 2.7.2', () => {
  for (const { source, arity, rows } of ORACLE.operators) {
    it(`${source}: value and exact gradient`, () => {
      const handle = defineScalarOperatorFromFormula(source);
      expect(handle).toMatchObject({ arity, differentiable: true, complexity: 1 });
      const names = Array.from({ length: arity }, (_, i) => `a${i}`);
      const node = applied(
        handle,
        names.map((n) => scalar.symbol(n))
      );
      const value = compileScalar(node, { variables: names });
      const gradient = compileScalarGradient(node, { variables: [], parameters: names });
      for (const [args, expected, partials] of rows) {
        expectClose(value.evaluateRow(args), expected, `${source} at ${args.join()}`);
        const { grad } = gradient.evaluate([], args);
        partials.forEach((p, i) => expectClose(grad[i]!, p, `d${i} ${source} at ${args.join()}`));
      }
    });
  }

  it('gives the same handle for the same text and rejects another definition', () => {
    const first = defineScalarOperatorFromFormula('twice(u) = 2*u');
    expect(defineScalarOperatorFromFormula(' twice(u) = 2*u ')).toBe(first);
    expect(() => defineScalarOperatorFromFormula('twice(u) = u + u')).toThrow(/already defined/);
  });

  it('knows pi, e and tau, unless an argument has that name', () => {
    const area = defineScalarOperatorFromFormula('area(r) = pi * r^2');
    expect(evaluateScalar(scalar.call(area.name, scalar.number(2)))).toBe(4 * Math.PI);
    const shadow = defineScalarOperatorFromFormula('shadow(e) = e + 1');
    expect(evaluateScalar(scalar.call(shadow.name, scalar.number(2)))).toBe(3);
  });

  it('reads n-ary sums and nested custom operators', () => {
    defineScalarOperatorFromFormula('sq(u) = u*u');
    const f = defineScalarOperatorFromFormula('quad(a, b, c) = a + b + c - sq(a) - 1 - b');
    const node = scalar.op(f.name, [scalar.number(2), scalar.number(5), scalar.number(7)]);
    expect(evaluateScalar(node)).toBe(4);
  });

  it('rejects text that is not a usable definition', () => {
    const define = (source: unknown): unknown =>
      invokeRuntime(defineScalarOperatorFromFormula, source);
    expect(() => define(3)).toThrow(TypeError);
    for (const bad of [
      '1 + 2',
      'f(x) = ',
      'f(x) = x + q',
      'f(x) = nosuch(x)',
      'f(x) = [x, 1]',
      'f(x, x) = x',
      'inv(x) = 1/x',
      'max(a, b) = a',
    ]) {
      expect(() => define(bad), bad).toThrow(RangeError);
    }
    expect(listCustomScalarOperators()).toEqual([]);
  });
});

describe('defineScalarOperator', () => {
  const softplus = {
    name: 'softplus',
    arity: 1,
    evaluate: (u: number) => Math.log1p(Math.exp(u)),
    gradient: (u: number) => 1 / (1 + Math.exp(-u)),
  };

  it('registers a unary, a binary and a ternary operator for every consumer', () => {
    const one = defineScalarOperator({ ...softplus, tex: (a) => `\\zeta\\left(${a}\\right)` });
    const two = defineScalarOperator({
      name: 'absdiff',
      arity: 2,
      commutative: true,
      complexity: 3,
      dimension: { kind: 'equal', result: 'first' },
      evaluate: (a, b) => Math.abs(a - b),
      gradient: (a, b) => [Math.sign(a - b), Math.sign(b - a)],
    });
    const three = defineScalarOperator({
      name: 'lerp',
      arity: 3,
      evaluate: (a, b, t) => a + t * (b - a),
      gradient: (a, b, t) => [1 - t, t, b - a],
    });
    expect(listCustomScalarOperators()).toEqual(['softplus', 'absdiff', 'lerp']);
    expect(isCustomScalarOperator('lerp')).toBe(true);
    expect(isCustomScalarOperator('sin')).toBe(false);
    expect(getScalarOperator('lerp')?.arity).toBe(3);

    const node = scalar.op(three.name, [
      scalar.call(one.name, x),
      scalar.op(two.name, [x, y]),
      scalar.number(0.25),
    ]);
    const expected = 0.75 * Math.log1p(Math.exp(1)) + 0.25 * 3;
    expect(evaluateScalar(node, { x: 1, y: -2 })).toBeCloseTo(expected, 14);
    const compiled = compileScalarGradient(node, { variables: [], parameters: ['x', 'y'] });
    const { grad } = compiled.evaluate([], [1, -2]);
    expect(grad[0]).toBeCloseTo(0.75 / (1 + Math.exp(-1)) + 0.25, 14);
    expect(grad[1]).toBeCloseTo(-0.25, 14);

    // lerp 1 + softplus 1 + x + absdiff 3 + x + y + number
    expect(scalarComplexity(node)).toBe(9);
    expect(scalarCanonicalKey(scalar.op(two.name, [x, y]))).toBe(
      scalarCanonicalKey(scalar.op(two.name, [y, x]))
    );
    expect(nodeToScalar(scalarToNode(node))).toEqual(node);
    expect(scalarToTex(scalar.call(one.name, x))).toContain('\\zeta');
    expect(scalarToTex(scalar.op(two.name, [x, y]))).toContain('\\mathrm{absdiff}');
    expect(scalarToEquationString(node)).toBe('lerp(softplus(x), absdiff(x, y), 0.25)');
    expect(evaluateScalar(simplifyScalar(node), { x: 1, y: -2 })).toBeCloseTo(expected, 14);

    const length = unitToRationalDimension('m');
    const sameUnit = inferScalarDimension(scalar.op(two.name, [x, y]), { x: length, y: length });
    expect(sameUnit.ok && sameUnit.dimension.every((e, i) => e.equals(length[i]!))).toBe(true);
    expect(inferScalarDimension(scalar.call(one.name, x), { x: length }).ok).toBe(false);
  });

  it('needs a mapping to export a custom operator as source', () => {
    const { name } = defineScalarOperator(softplus);
    const node = scalar.call(name, x);
    expect(() => toSympySource(node)).toThrow(/unsupported scalar function "softplus"/);
    expect(toJsSource(node, { extraMappings: { softplus: 'mylib.softplus' } })).toBe(
      'mylib.softplus(x)'
    );
    const extended = extendOperators(undefined, [{ name: 'softplus', arity: 1 }]);
    expect(extended.unary).toContain('softplus');
  });

  it('validates the definition', () => {
    const define = (patch: object): unknown =>
      invokeRuntime(defineScalarOperator, { ...softplus, ...patch });
    for (const patch of [
      { name: 1 },
      { arity: '1' },
      { evaluate: 'x' },
      { evaluate: () => 'x' },
      { gradient: 1 },
      { tex: 'x' },
      { complexity: '1' },
      { commutative: 1 },
      { dimension: { kind: 'scale', numerator: 1, denominator: 2 } },
    ]) {
      expect(() => define(patch), JSON.stringify(patch)).toThrow(TypeError);
    }
    for (const patch of [
      { name: '2x' },
      { name: '' },
      { name: 'sin' },
      { name: 'ln' },
      { name: 'clamp' },
      { arity: 0 },
      { arity: 1.5 },
      { complexity: -1 },
      { complexity: Number.NaN },
      { dimension: { kind: 'nope' } },
      { dimension: { kind: 'select', index: 1 } },
      { dimension: { kind: 'product-sum' } },
      { arity: 2, evaluate: () => 1, dimension: { kind: 'preserve' } },
    ]) {
      expect(() => define(patch), JSON.stringify(patch)).toThrow(RangeError);
    }
    expect(() => invokeRuntime(defineScalarOperator, null)).toThrow(TypeError);
    expect(listCustomScalarOperators()).toEqual([]);

    defineScalarOperator(softplus);
    expect(() => defineScalarOperator(softplus)).toThrow(/already defined/);
    expect(removeScalarOperator('softplus')).toBe(true);
    expect(removeScalarOperator('softplus')).toBe(false);
    expect(() => removeScalarOperator('sin')).toThrow(RangeError);
  });

  it('names the operator when a gradient has the wrong length', () => {
    const { name } = defineScalarOperator({
      name: 'badgrad',
      arity: 2,
      evaluate: (a, b) => a + b,
      gradient: () => [1],
    });
    const compiled = compileScalarGradient(scalar.op(name, [x, y]), {
      variables: [],
      parameters: ['x', 'y'],
    });
    expect(() => compiled.evaluate([], [1, 2])).toThrow(
      /'badgrad': gradient must return 2 numbers/
    );
  });

  it('a row where the operator is not finite is invalid', () => {
    const { name } = defineScalarOperator({ name: 'root', arity: 1, evaluate: Math.sqrt });
    const batch = compileScalar(scalar.call(name, x), { variables: ['x'] }).evaluate([
      Float64Array.of(4, -1, Number.NaN),
    ]);
    expect([...batch.valid]).toEqual([1, 0, 0]);
  });
});

describe('an operator without a gradient', () => {
  const xs = Float64Array.from({ length: 25 }, (_, i) => 0.2 * i - 2);

  it('is fitted without derivatives, and a gradient request is a clear error', () => {
    const { name, differentiable } = defineScalarOperator({
      name: 'bump',
      arity: 1,
      evaluate: (u) => Math.exp(-u * u),
    });
    expect(differentiable).toBe(false);
    const node = scalar.call(name, scalar.op('*', [scalar.symbol('a'), x]));
    expect(() => compileScalarGradient(node, { variables: ['x'], parameters: ['a'] })).toThrow(
      /'bump' has no gradient/
    );
    const observed = xs.map((v) => Math.exp(-((0.7 * v) ** 2)));
    const options = { parameters: ['a'], restarts: 0 };
    const fit = fitScalarParameters(node, [xs], observed, ['x'], options);
    // Nelder-Mead stops on its simplex size; the measured error is 2e-9.
    expect(Math.abs(fit.parameters[0]!)).toBeCloseTo(0.7, 7);
    expect(fit.standardErrors).toBeNull();
    expect(() =>
      fitScalarParameters(node, [xs], observed, ['x'], { ...options, algorithm: 'lm' })
    ).toThrow(/'lm' needs a gradient, and operator 'bump' has none/);
    // A parameter outside the operator keeps its exact gradient.
    const linear = scalar.op('*', [scalar.symbol('a'), scalar.call(name, x)]);
    const { grad } = compileScalarGradient(linear, {
      variables: ['x'],
      parameters: ['a'],
    }).evaluate([Float64Array.of(1)], [2]);
    expect(grad[0]).toBe(Math.exp(-1));
  });
});

describe('operators in a search', () => {
  const xs = Float64Array.from({ length: 30 }, (_, i) => 0.25 + 0.2 * i);

  it('finds a target that is one custom node, reproducibly', async () => {
    const hill = defineScalarOperatorFromFormula('hill(u, k) = u^2 / (k^2 + u^2)');
    const problem = {
      variables: ['x'],
      columns: [xs],
      observed: xs.map((v) => (v * v) / (4 + v * v)),
    };
    const options = {
      grammar: {
        variables: ['x'],
        literals: [1, 2],
        maxSize: 5,
        unary: [],
        binary: ['+' as const, hill.name],
      },
      maxEvaluations: 300,
      seed: 5,
    };
    const result = await runScalarSearch(problem, options);
    expect(result.front.at(-1)!.loss).toBeLessThan(1e-25);
    expect(scalarToEquationString(result.front.at(-1)!.item)).toBe('hill(x, 2)');
    const again = await runScalarSearch(problem, options);
    expect(again.front).toEqual(result.front);
    await expect(runScalarSearch(problem, { ...options, parallel: {} })).rejects.toThrow(
      /custom operator 'hill' runs on the caller thread only/
    );
  });

  it('refits a tree whose operator has no gradient, also with an explicit gradient method', async () => {
    const { name } = defineScalarOperator({
      name: 'bump',
      arity: 1,
      evaluate: (u) => Math.exp(-u * u),
    });
    const problem = {
      variables: ['x'],
      columns: [xs],
      observed: xs.map((v) => Math.exp(-((0.5 * v) ** 2))),
    };
    const result = await runScalarSearch(problem, {
      grammar: { variables: ['x'], parameters: ['a'], binary: ['*'], unary: [name], maxSize: 4 },
      maxEvaluations: 60,
      optimizeProbability: 1,
      fit: { algorithm: 'lm', maxIterations: 60, constants: 'all' },
      seed: 2,
    });
    expect(result.front.at(-1)!.loss).toBeLessThan(1e-10);
  });

  it('evaluateScalarPopulation rejects a custom operator with parallel at any row count', async () => {
    const { name } = defineScalarOperator({ name: 'twice', arity: 1, evaluate: (u) => 2 * u });
    const items = [{ index: 0, node: scalar.call(name, x) }];
    const base = { variables: ['x'], columns: [Float64Array.of(1, 2)], items };
    expect([...(await evaluateScalarPopulation(base))[0]!.batch.values]).toEqual([2, 4]);
    await expect(evaluateScalarPopulation({ ...base, parallel: {} })).rejects.toThrow(RangeError);
  });
});

describe('operators keyed by arity', () => {
  it('splits names, handles and formulas into grammar fields', () => {
    const handle = defineScalarOperator({ name: 'cap', arity: 1, evaluate: (u) => Math.min(u, 1) });
    expect(
      scalarOperatorSet({
        1: ['ln', 'log', 'floor', handle, 'floor'],
        2: ['+', 'max', 'hill(x, k) = x / (k + x)'],
        3: ['clamp'],
        4: ['mix(a, b, c, d) = a*b - c*d'],
      })
    ).toEqual({
      unary: ['log', 'log10', 'floor', 'cap'],
      binary: ['+', 'max', 'hill'],
      nary: ['clamp', 'mix'],
    });
    expect(scalarOperatorSet({})).toEqual({ unary: [], binary: [], nary: [] });
  });

  it('rejects a wrong key, arity, name or type', () => {
    const set = (value: unknown): unknown => invokeRuntime(scalarOperatorSet, value);
    for (const bad of [null, ['+'], 'x', { 2: '+' }, { 2: [7] }]) {
      expect(() => set(bad)).toThrow(TypeError);
    }
    for (const bad of [
      { 0: ['sin'] },
      { a: ['sin'] },
      { 1: ['max'] },
      { 2: ['nope'] },
      { 2: ['f(x) = x'] },
    ]) {
      expect(() => set(bad)).toThrow(RangeError);
    }
  });

  it('SymbolicRegressor takes operators, and formulas in the operator lists', async () => {
    const X = Array.from(xs2(), (v) => [v]);
    const target = X.map(([v]) => Math.min(Math.max(v!, 1), 3));
    const byArity = new SymbolicRegressor({
      operators: { 2: ['+'], 3: ['clamp'] },
      literals: [1, 3],
      maxSize: 4,
      maxEvaluations: 200,
      seed: 3,
    });
    await byArity.fit(X, target);
    expect(byArity.score(X, target)).toBe(1);
    expect(byArity.expressionSpec_).toMatchObject({
      unaryOperators: [],
      binaryOperators: ['+'],
      naryOperators: ['clamp'],
    });
    const lists = new SymbolicRegressor({
      unaryOperators: ['half(x) = x / 2'],
      binaryOperators: ['*', 'hyp(a, b) = sqrt(a^2 + b^2)'],
      literals: [1],
      maxSize: 4,
      maxEvaluations: 200,
      seed: 3,
    });
    const y2 = X.map(([v]) => Math.sqrt((v! / 2) ** 2 + 1));
    await lists.fit(X, y2);
    expect(lists.score(X, y2)).toBeCloseTo(1, 12);
    expect(
      () => new SymbolicRegressor({ operators: { 2: ['+'] }, binaryOperators: ['+'] })
    ).toThrow(RangeError);
  });

  function xs2(): Float64Array {
    return Float64Array.from({ length: 20 }, (_, i) => 0.25 * i);
  }
});
