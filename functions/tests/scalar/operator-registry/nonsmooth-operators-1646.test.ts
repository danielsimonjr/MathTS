/**
 * Non-smooth and logical scalar operators (#1646) against Julia 1.13.4 with
 * SymbolicRegression.jl 2.7.2, the engine of PySR 2.7.3.
 *
 * `nonsmooth-operators-1646-ref.json` is written by `nonsmooth-operators-1646-ref.jl`:
 * values from the engine's operator functions, partial derivatives from its automatic
 * differentiation (ForwardDiff.jl), and the units its dimension check accepts.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  SCALAR_NARY_OPERATOR_NAMES,
  ScalarBuildError,
  enumerateScalars,
  forEachScalar,
  scalarCanonicalKey,
  scalarComplexity,
  scalarGrammarAccepts,
  type LoweredScalarFn,
  type ScalarGrammar,
  type ScalarNode,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';
import {
  addNode,
  compileScalar,
  compileScalarGradient,
  compileScalarVariableGradient,
  crossoverSubtrees,
  deleteNode,
  evaluateScalar,
  fitScalarParameters,
  getScalarOperator,
  inferScalarDimension,
  insertNode,
  mutateOperator,
  nodeToScalar,
  parse,
  randomizeTree,
  runScalarSearch,
  scalar,
  ScalarEvalError,
  scalarToEquationString,
  scalarToNode,
  scalarToTex,
  simplifyScalar,
  solveParameterDimensions,
  swapOperands,
  toJaxSource,
  toJsSource,
  toOnnxGraph,
  toSympySource,
  toTensorFlowGraph,
  toTorchSource,
  unitToRationalDimension,
  type MathNode,
  type ScalarMutationContext,
} from '../../../src/index.js';
import { invokeMethod } from '../../helpers/runtime-call.js';

type Num = number | 'NaN' | 'Infinity' | '-Infinity' | '-0';
type ValueRow = readonly [readonly Num[], Num, readonly Num[]];
type DimensionRow = readonly [readonly string[], readonly string[]];

const ORACLE = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), 'nonsmooth-operators-1646-ref.json'),
    'utf8'
  )
) as {
  readonly julia: string;
  readonly SymbolicRegression: string;
  readonly values: Readonly<Record<string, readonly ValueRow[]>>;
  readonly dimensions: Readonly<Record<string, readonly DimensionRow[]>>;
};

const NAMES = [
  ...['ceil', 'floor', 'max', 'min', 'mod', 'relu', 'round', 'sign', 'atanh_clip', 'clamp'],
  ...['cond', 'fma', 'greater', 'greater_equal', 'less', 'less_equal', 'logical_and'],
  ...['logical_or', 'muladd'],
];

const num = (v: Num): number => (v === '-0' ? -0 : Number(v));

/** `name(a0, a1, ...)` over symbols, as an `op` or a `call` node. */
function applied(name: string, args: readonly ScalarNode[]): ScalarNode {
  return args.length === 1
    ? scalar.call(name as 'ceil', args[0]!)
    : scalar.op(name as ScalarOperator, args);
}

const symbols = (count: number): string[] => Array.from({ length: count }, (_, i) => `a${i}`);

function expectClose(actual: number, expected: number, label: string): void {
  if (!Number.isFinite(expected)) {
    expect(actual, label).toBe(expected);
    return;
  }
  expect(Math.abs(actual - expected), label).toBeLessThanOrEqual(1e-12 * Math.abs(expected));
}

describe('values and partial derivatives against SymbolicRegression.jl 2.7.2', () => {
  it('covers the 19 operators of the issue', () => {
    expect(ORACLE.SymbolicRegression).toBe('2.7.2');
    expect(ORACLE.julia).toBe('1.13.4');
    expect(Object.keys(ORACLE.values).sort()).toEqual([...NAMES].sort());
  });

  for (const name of NAMES) {
    it(`${name}: registry value equals the engine, for finite, NaN and infinite arguments`, () => {
      const evaluate = getScalarOperator(name)!.evaluate as (...args: readonly number[]) => number;
      for (const [args, value] of ORACLE.values[name]!) {
        const label = `${name}(${args.join(', ')})`;
        // `+ 0` drops the sign of zero: Julia writes `false * -2.0` as -0.0.
        expectClose(evaluate(...args.map(num)) + 0, num(value) + 0, label);
      }
    });

    it(`${name}: the evaluators and the gradient tape agree with the engine`, () => {
      const rows = ORACLE.values[name]!;
      const names = symbols(rows[0]![0].length);
      const node = applied(
        name,
        names.map((n) => scalar.symbol(n))
      );
      const compiled = compileScalar(node, { variables: names });
      const gradient = compileScalarGradient(node, { variables: [], parameters: names });
      const variableGradient = compileScalarVariableGradient(node, { variables: names });
      for (const [rawArgs, rawValue, rawPartials] of rows) {
        const args = rawArgs.map(num);
        const value = num(rawValue);
        const label = `${name}(${args.join(', ')})`;
        const scope = Object.fromEntries(names.map((n, i) => [n, args[i]!]));
        if (!Number.isFinite(value)) {
          expect(() => evaluateScalar(node, scope), label).toThrow(ScalarEvalError);
          expect(gradient.evaluate([], args).valid[0], label).toBe(0);
          continue;
        }
        const direct = evaluateScalar(node, scope);
        expectClose(direct + 0, value + 0, label);
        expect(Object.is(compiled.evaluateRow(args), direct), label).toBe(true);
        const batch = gradient.evaluate([], args);
        expect(Object.is(batch.values[0], direct), label).toBe(true);
        const byVariable = variableGradient.evaluate(args.map((a) => Float64Array.of(a))).grad;
        rawPartials.forEach((rawPartial, i) => {
          const partial = num(rawPartial);
          // ForwardDiff returns NaN on a jump of `mod`; the tape returns the
          // derivative from the right there.
          if (Number.isNaN(partial)) return;
          // At 0, ForwardDiff compares the perturbation too, so it gives the
          // derivative from the right. `relu` uses 0 there, as JAX and PyTorch do,
          // and `cond(0, y)` is 0 for every `y`.
          if ((name === 'relu' || name === 'cond') && args[0] === 0) {
            expect(batch.grad[i], label).toBe(0);
            return;
          }
          expectClose(batch.grad[i]! + 0, partial + 0, `d${i} ${label}`);
          expect(Object.is(byVariable[i], batch.grad[i]), `d${i} ${label}`).toBe(true);
        });
      }
    });
  }

  it('pins the kinks: relu(0), floor(1), a tie of max and of min', () => {
    const at = (node: ScalarNode, params: Record<string, number>): number[] => {
      const names = Object.keys(params);
      const compiled = compileScalarGradient(node, { variables: [], parameters: names });
      return Array.from(compiled.evaluate([], Object.values(params)).grad);
    };
    const [a, b] = [scalar.symbol('a'), scalar.symbol('b')];
    expect(at(scalar.call('relu', a), { a: 0 })).toEqual([0]);
    expect(at(scalar.call('floor', a), { a: 1 })).toEqual([0]);
    expect(at(scalar.op('max', [a, b]), { a: 2, b: 2 })).toEqual([1, 0]);
    expect(at(scalar.op('min', [a, b]), { a: 2, b: 2 })).toEqual([0, 1]);
    expect(at(scalar.op('mod', [a, b]), { a: 6, b: 3 })).toEqual([1, -2]);
  });

  it('chains an n-ary partial through its arguments', () => {
    // d/da clamp(a * x, 0, a) is x inside the range and 1 above it.
    const node = scalar.op('clamp', [
      scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
      scalar.number(0),
      scalar.symbol('a'),
    ]);
    const compiled = compileScalarGradient(node, { variables: ['x'], parameters: ['a'] });
    const { values, grad } = compiled.evaluate([Float64Array.of(0.5, 3, -1)], [2]);
    expect([...values]).toEqual([1, 2, 0]);
    expect([...grad]).toEqual([0.5, 1, 0]);
  });
});

describe('dimension rules', () => {
  const product: unknown = unitToRationalDimension('m').map((e, i) =>
    e.add(unitToRationalDimension('s')[i]!)
  );
  const DIMENSIONS = {
    m: unitToRationalDimension('m'),
    s: unitToRationalDimension('s'),
    '1': unitToRationalDimension('rad'),
    'm*s': product as ReturnType<typeof unitToRationalDimension>,
  };

  /** The output unit MathTS infers, or null for a violation. */
  function inferred(name: string, units: readonly string[]): string | null {
    const names = symbols(units.length);
    const dims = Object.fromEntries(
      names.map((n, i) => [n, DIMENSIONS[units[i] as keyof typeof DIMENSIONS]])
    );
    const result = inferScalarDimension(
      applied(
        name,
        names.map((n) => scalar.symbol(n))
      ),
      dims
    );
    if (!result.ok) return null;
    const match = Object.entries(DIMENSIONS).find(([, dim]) =>
      dim.every((e, i) => e.equals(result.dimension[i]!))
    );
    return match?.[0] ?? 'other';
  }

  /** Every list of `count` units out of m, s and 1. */
  function unitLists(count: number): readonly (readonly string[])[] {
    if (count === 0) return [[]];
    return unitLists(count - 1).flatMap((head) => ['m', 's', '1'].map((u) => [...head, u]));
  }

  // Changing the units multiplies each argument by a factor. `op` has the output
  // unit `out` exactly when its value is then multiplied by the factor of `out`.
  const SCALES: readonly Readonly<Record<string, number>>[] = [
    { m: 8, s: 1, '1': 1, 'm*s': 8 },
    { m: 1, s: 0.25, '1': 1, 'm*s': 0.25 },
  ];
  const SAMPLES = [
    [2.75, 1.5, 3.5],
    [-2.75, 0.375, 1.25],
    [0.75, 5.5, 6.5],
    [1.5, -2.25, 4.5],
    [0.625, 0.5, -1.5],
    [1.25, 2.5, 0.75],
    [-0.375, -5.5, 0.25],
  ];
  function covariantUnit(name: string, units: readonly string[]): string | null {
    const evaluate = getScalarOperator(name)!.evaluate as (...args: readonly number[]) => number;
    const covariant = Object.keys(SCALES[0]!).find((out) =>
      SCALES.every((scale) =>
        SAMPLES.every((sample) => {
          const args = sample.slice(0, units.length);
          const moved = evaluate(...args.map((v, i) => v * scale[units[i]!]!));
          return Math.abs(moved - evaluate(...args) * scale[out]!) < 1e-12;
        })
      )
    );
    return covariant ?? null;
  }

  for (const name of NAMES) {
    it(`${name}: a unit is accepted exactly when the operator is covariant in it`, () => {
      for (const units of unitLists(getScalarOperator(name)!.arity)) {
        const label = `${name}(${units.join(', ')})`;
        expect(inferred(name, units), label).toBe(covariantUnit(name, units));
      }
    });
  }

  it('infers the engine unit wherever the engine accepts a tree', () => {
    // The engine accepts only `muladd` here: it rejects every other operator, `sin`
    // included, on a variable without a unit ("1"). MathTS accepts those.
    let compared = 0;
    for (const [name, rows] of Object.entries(ORACLE.dimensions)) {
      for (const [units, accepted] of rows) {
        if (accepted.length === 0) continue;
        compared += 1;
        expect([inferred(name, units)], `${name}(${units.join(', ')})`).toEqual(accepted);
      }
    }
    expect(compared).toBe(5);
  });

  it('solves a parameter from the equal-dimension rule', () => {
    const length = DIMENSIONS.m;
    const node = scalar.op('max', [scalar.symbol('x'), scalar.symbol('c')]);
    const result = solveParameterDimensions(node, { x: length }, length, ['c']);
    expect('solved' in result && result.solved.c!.every((e, i) => e.equals(length[i]!))).toBe(true);
  });
});

describe('structure, grammar and mutations', () => {
  const [x, y, z] = [scalar.symbol('x'), scalar.symbol('y'), scalar.symbol('z')];

  it('checks the number of arguments with a clear error', () => {
    expect(() => scalar.op('max', [x])).toThrow("'max' needs exactly 2 args, got 1");
    expect(() => scalar.op('clamp', [x, y])).toThrow("'clamp' needs exactly 3 args, got 2");
    expect(() => scalar.op('fma', [])).toThrow(ScalarBuildError);
    expect(() => scalar.from({ kind: 'op', op: 'floor', args: [x] })).toThrow(ScalarBuildError);
    expect(() => scalar.from({ kind: 'call', fn: 'max', arg: x })).toThrow(ScalarBuildError);
    const short: ScalarNode = { kind: 'op', op: 'clamp', args: [x, y] };
    expect(() => compileScalar(short, { variables: ['x', 'y'] })).toThrow(/exactly 3 args, got 2/);
  });

  it('counts one node per operator: fma is 4 nodes and x*y+z is 5', () => {
    expect(scalarComplexity(scalar.op('fma', [x, y, z]))).toBe(4);
    expect(scalarComplexity(scalar.op('+', [scalar.op('*', [x, y]), z]))).toBe(5);
    expect(SCALAR_NARY_OPERATOR_NAMES).toEqual(['clamp', 'fma', 'muladd']);
  });

  it('sorts the commuting arguments in the canonical key, and only those', () => {
    const key = (op: ScalarOperator, args: readonly ScalarNode[]): string =>
      scalarCanonicalKey(scalar.op(op, args));
    for (const op of ['max', 'min', 'logical_and', 'logical_or'] as const) {
      expect(key(op, [x, y])).toBe(key(op, [y, x]));
    }
    for (const op of ['mod', 'greater', 'less_equal', 'cond'] as const) {
      expect(key(op, [x, y])).not.toBe(key(op, [y, x]));
    }
    expect(key('fma', [x, y, z])).toBe(key('fma', [y, x, z]));
    expect(key('fma', [x, y, z])).not.toBe(key('fma', [x, z, y]));
    expect(key('fma', [x, y, z])).not.toBe(key('muladd', [x, y, z]));
  });

  const grammar: ScalarGrammar = {
    variables: ['x', 'y'],
    literals: [2],
    binary: ['+', 'max', 'greater'],
    unary: ['floor'],
    nary: ['clamp', 'fma'],
    maxSize: 9,
  };

  it('enumerates every tree of the grammar once, n-ary operators included', () => {
    const small: ScalarGrammar = {
      variables: ['x'],
      literals: [2],
      binary: [],
      unary: ['floor'],
      nary: ['clamp'],
      maxSize: 5,
    };
    const trees = [...enumerateScalars(small, { maxCandidates: 1000 })];
    // Sizes 1..5 over {x, 2}. With L(n) trees of size n and clamp(a, b, c):
    // L1 = 2, L2 = 2, L3 = 2, L4 = 2 + 2^3 = 10, L5 = 10 + 3 * 2^3 = 34.
    const bySize = [1, 2, 3, 4, 5].map(
      (size) => trees.filter((t) => scalarComplexity(t) === size).length
    );
    expect(bySize).toEqual([2, 2, 2, 10, 34]);
    expect(new Set(trees.map(scalarCanonicalKey)).size).toBe(trees.length);
  });

  it('rejects an operator in the field of another arity', () => {
    const misplaced = [
      { ...grammar, binary: ['clamp' as const] },
      { ...grammar, nary: ['max' as 'clamp'] },
      { ...grammar, unary: ['max' as LoweredScalarFn] },
    ];
    for (const bad of misplaced) {
      expect(() => enumerateScalars(bad, { maxCandidates: 1 }).next()).toThrow(RangeError);
    }
  });

  it('keeps arity and grammar in every mutation', () => {
    const rng = createSeededRng(1646);
    const ctx: ScalarMutationContext = { grammar, perturbationFactor: 0.1, temperature: 1 };
    const start = scalar.op('clamp', [scalar.op('max', [x, y]), scalar.number(2), y]);
    const seen = new Set<string>();
    const operators = {
      addNode,
      deleteNode,
      insertNode,
      mutateOperator,
      randomizeTree,
      swapOperands,
      crossover: (node: ScalarNode, r: typeof rng, c: ScalarMutationContext) =>
        crossoverSubtrees(node, start, r, c),
    };
    for (const [name, mutate] of Object.entries(operators)) {
      let produced = 0;
      for (let i = 0; i < 300; i += 1) {
        const next = mutate(start, rng, ctx);
        if (next === null) continue;
        produced += 1;
        expect(scalarGrammarAccepts(grammar, next)).toBe(true);
        expect(scalar.from(next)).toEqual(next);
        forEachScalar(next, (n) => {
          if (n.kind === 'op') seen.add(n.op);
        });
      }
      expect(produced, name).toBeGreaterThan(0);
    }
    expect([...seen].sort()).toEqual(['+', 'clamp', 'fma', 'greater', 'max']);
  });

  it('mutateOperator only swaps within one arity', () => {
    const rng = createSeededRng(3);
    const ctx: ScalarMutationContext = { grammar, perturbationFactor: 0.1, temperature: 1 };
    const node = scalar.op('clamp', [x, y, x]);
    for (let i = 0; i < 20; i += 1) {
      expect(mutateOperator(node, rng, ctx)).toEqual(scalar.op('fma', [x, y, x]));
    }
  });
});

describe('bridge, LaTeX and source export', () => {
  const [x, y, z] = [scalar.symbol('x'), scalar.symbol('y'), scalar.symbol('z')];
  const nodeOf = (name: string): ScalarNode =>
    applied(name, [x, y, z].slice(0, getScalarOperator(name)!.arity));

  for (const name of NAMES) {
    it(`${name}: round-trips through expression nodes and has its own LaTeX`, () => {
      const node = nodeOf(name);
      expect(nodeToScalar(scalarToNode(node))).toEqual(node);
      const tex = scalarToTex(node);
      for (const s of node.kind === 'op' ? ['x', 'y'] : ['x']) expect(tex).toContain(s);
      expect(tex).not.toContain('undefined');
      expect(scalarToTex(node, { handler: () => undefined } as never)).toBe(tex);
    });

    it(`${name}: exported JavaScript computes the registry value`, () => {
      const node = nodeOf(name);
      const names = ['x', 'y', 'z'].slice(0, getScalarOperator(name)!.arity);
      const source = toJsSource(node, { variables: names });
      const run = new Function(...names, `return ${source};`) as (...args: number[]) => number;
      const evaluate = getScalarOperator(name)!.evaluate as (...args: readonly number[]) => number;
      for (const args of [
        [2.5, -1.5, 0.5],
        [-3.5, 2, 4],
        [0.25, 0.75, 0.5],
        [-0.4, 3, -2],
      ]) {
        const picked = args.slice(0, names.length);
        expect(run(...picked) + 0, `${source} at ${picked.join()}`).toBeCloseTo(
          evaluate(...picked) + 0,
          13
        );
      }
      for (const text of [toSympySource(node), toJaxSource(node), toTorchSource(node)]) {
        expect(text).toContain('x');
      }
      expect(scalarToEquationString(node)).toBe(`${name}(${names.join(', ')})`);
    });
  }

  it('reads comparison and remainder operators of the expression language', () => {
    const read = (text: string): ScalarNode => nodeToScalar(parse(text) as MathNode);
    expect(read('x > y')).toEqual(scalar.op('greater', [x, y]));
    expect(read('x <= y')).toEqual(scalar.op('less_equal', [x, y]));
    expect(read('max(x, y)')).toEqual(scalar.op('max', [x, y]));
    expect(read('floor(x)')).toEqual(scalar.call('floor', x));
    // The expression-language `round` rounds ties away from zero, so it is not the scalar one.
    expect(() => read('round(x)')).toThrow(ScalarBuildError);
  });

  it('writes pow_abs as a call, not as an infix word', () => {
    const node = scalar.op('pow_abs', [x, y]);
    expect(scalarToEquationString(node)).toBe('pow_abs(x, y)');
    expect(toJsSource(node)).toBe('Math.pow(Math.abs(x), y)');
    expect(toSympySource(node)).toBe('(Abs(x) ** y)');
  });

  it('writes graph descriptors for the operators TF and ONNX have, and rejects the rest', () => {
    const max = scalar.op('max', [scalar.call('floor', x), y]);
    expect(toTensorFlowGraph(max).nodes.map((n) => n.op)).toEqual([
      'Placeholder',
      'Placeholder',
      'Floor',
      'Maximum',
    ]);
    expect(toOnnxGraph(max).nodes.map((n) => n.opType)).toEqual(['Floor', 'Max']);
    expect(() => toOnnxGraph(scalar.op('greater', [x, y]))).toThrow(RangeError);
  });

  it('simplifies around the new operators without changing the value', () => {
    const one = scalar.number(1);
    for (const name of NAMES) {
      const node = scalar.op('+', [scalar.op('*', [one, nodeOf(name)]), one, one]);
      const simplified = simplifyScalar(node);
      const scope = { x: 2.5, y: -1.25, z: 0.5 };
      expect(evaluateScalar(simplified, scope), name).toBeCloseTo(evaluateScalar(node, scope), 12);
    }
  });

  it('folds constants with the scalar meaning of round, greater and cond', () => {
    const n = (v: number): ScalarNode => scalar.number(v);
    for (const node of [
      scalar.call('round', n(2.5)),
      scalar.op('greater', [n(3), n(2)]),
      scalar.op('logical_and', [n(-1), n(2)]),
      scalar.op('cond', [n(1), n(7)]),
      scalar.op('clamp', [n(5), n(0), n(3)]),
      scalar.call('sign', n(-4)),
    ]) {
      expect(evaluateScalar(simplifyScalar(node))).toBe(evaluateScalar(node));
    }
  });
});

describe('fit and search', () => {
  const xs = Float64Array.from({ length: 40 }, (_, i) => i / 10);

  it('refits a parameter under a step with the derivative-free default', () => {
    // Exact target: greater(x, 1.55) * 3; every threshold in [1.5, 1.6) is exact.
    const node = scalar.op('*', [
      scalar.symbol('b'),
      scalar.op('greater', [scalar.symbol('x'), scalar.symbol('a')]),
    ]);
    const observed = xs.map((v) => (v > 1.55 ? 3 : 0));
    const base = { parameters: ['a', 'b'], initial: [1, 1], restarts: 0 };
    const fit = fitScalarParameters(node, [xs], observed, ['x'], base);
    expect(fit.loss).toBeLessThan(1e-12);
    expect(fit.parameters[0]).toBeGreaterThanOrEqual(1.5 - 1e-9);
    expect(fit.parameters[0]).toBeLessThan(1.6);
    // The gradient fit cannot move `a`: its derivative is 0 everywhere.
    const lm = fitScalarParameters(node, [xs], observed, ['x'], { ...base, algorithm: 'lm' });
    expect(lm.parameters[0]).toBe(1);
  });

  it('keeps the gradient fit when a step operator holds no parameter', () => {
    const node = scalar.op('+', [
      scalar.op('*', [scalar.symbol('a'), scalar.call('floor', scalar.symbol('x'))]),
      scalar.symbol('b'),
    ]);
    const observed = xs.map((v) => 2 * Math.floor(v) - 1);
    const fit = fitScalarParameters(node, [xs], observed, ['x'], {
      parameters: ['a', 'b'],
      restarts: 0,
    });
    expect(fit.parameters[0]).toBeCloseTo(2, 10);
    expect(fit.parameters[1]).toBeCloseTo(-1, 10);
    expect(fit.standardErrors).not.toBeNull();
  });

  it('finds relu(x - 2) and a clamp target, with the same result for the same seed', async () => {
    const cases = [
      {
        target: (v: number) => (v > 2 ? v - 2 : 0),
        grammar: { unary: ['relu'], binary: ['-', '*'], literals: [2] },
      },
      {
        target: (v: number) => Math.min(Math.max(v, 1), 3),
        grammar: { unary: [], binary: ['+'], nary: ['clamp', 'fma'], literals: [1, 3] },
      },
    ] as const;
    for (const { target, grammar } of cases) {
      const problem = { variables: ['x'], columns: [xs], observed: xs.map(target) };
      const options = {
        grammar: { variables: ['x'], maxSize: 6, ...grammar },
        maxEvaluations: 3000,
        populationSize: 50,
        seed: 1,
      };
      const first = await runScalarSearch(problem, options);
      expect(first.front.at(-1)!.loss).toBe(0);
      const again = await runScalarSearch(problem, options);
      expect(again.front.map((r) => scalarCanonicalKey(r.item))).toEqual(
        first.front.map((r) => scalarCanonicalKey(r.item))
      );
    }
  });

  it('rejects an unknown or misplaced operator before the search starts', async () => {
    const problem = {
      variables: ['x'],
      columns: [Float64Array.of(1, 2)],
      observed: Float64Array.of(1, 2),
    };
    for (const fields of [
      { binary: ['clamp'], unary: [] },
      { binary: ['+'], unary: ['nope'] },
      { binary: ['+'], unary: [], nary: ['max'] },
    ]) {
      const grammar = { variables: ['x'], maxSize: 5, ...fields };
      const options = { grammar, maxEvaluations: 10, seed: 1 };
      await expect(
        invokeMethod({ runScalarSearch }, 'runScalarSearch', problem, options)
      ).rejects.toThrow(/searchScalars: grammar\.(binary|unary|nary) has/);
    }
  });
});
