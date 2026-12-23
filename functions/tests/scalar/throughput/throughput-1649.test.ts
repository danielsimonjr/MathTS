/**
 * Derivative modes and worker options of the symbolic regression (#1649).
 *
 * Oracle of the derivatives: SymPy and mpmath with 40 digits, see
 * `throughput-1649-ref.py`. Reverse mode is also compared with forward mode for every
 * operator of the registry. The worker options are checked here with a pool that runs the
 * worker's own functions on a structured copy; `tests/integration/scalar-search-parallel`
 * runs real threads and processes. Speed is measured by `tools/benchmark/scalar-search`.
 */
import { describe, it, expect } from 'vitest';
import {
  SCALAR_BINARY_OPERATORS,
  SCALAR_NARY_OPERATORS,
  SCALAR_UNARY_OPERATORS,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  compileScalarGradient,
  compileScalarVariableGradient,
  ComposableExpression,
  evalDiffTreeArray,
  fitScalarParameters,
  huberLoss,
  runScalarSearch,
  scalar,
  SymbolicRegressor,
  type ScalarSearchRunOptions,
} from '../../../src/index.js';
import {
  assertParallelOptions,
  evaluateScalarPopulation,
  SCALAR_PARALLEL_MIN_ROWS,
} from '../../../src/scalar/scalar-batch-parallel.js';
import { runScalarBatchTask, type ScalarBatchTask } from '../../../src/scalar/scalar-batch-task.js';
import { runRefitTask, type ScalarRefitTask } from '../../../src/scalar/worker-tasks/refit-task.js';
import ref from './throughput-1649-ref.json' with { type: 'json' };

const close = (actual: number, expected: number, tolerance = 1e-12) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    tolerance * Math.max(1, Math.abs(expected))
  );

const namesOf = <K extends string>(registry: Readonly<Record<K, unknown>>) =>
  Object.keys(registry) as K[];

describe('autodiff_backend', () => {
  const variables = ['x', 'y'];
  const columns = [Float64Array.from(ref.x), Float64Array.from(ref.y)];
  const point = ref.point as Readonly<Record<string, number>>;

  it.each(ref.cases.map((entry) => [entry.source, entry] as const))(
    'differentiates %s in both modes',
    (source, { parameters, rows }) => {
      const node = new ComposableExpression(source, [...variables, ...parameters]).tree;
      const values = parameters.map((name) => point[name]!);
      for (const shareSubexpressions of [false, true]) {
        for (const autodiff of ['forward', 'reverse'] as const) {
          const options = { variables, parameters, autodiff, shareSubexpressions };
          const byParameter = compileScalarGradient(node, options).evaluate(columns, values);
          const byVariable = compileScalarVariableGradient(node, options).evaluate(columns, values);
          rows.forEach((row, i) => {
            close(byParameter.values[i]!, row.value);
            row.byParameter.forEach((d, p) =>
              close(byParameter.grad[i * parameters.length + p]!, d)
            );
            row.byVariable.forEach((d, v) => close(byVariable.grad[i * 2 + v]!, d));
          });
        }
      }
      const { grad } = evalDiffTreeArray(node, columns, {
        variables,
        parameters,
        params: values,
        direction: 1,
        autodiff: 'reverse',
      });
      rows.forEach((row, i) => close(grad[i]!, row.byVariable[1]!));
    }
  );

  const both = (node: ScalarNode, data: readonly Float64Array[], values: readonly number[]) => {
    const names = data.map((_, i) => `x${i}`);
    const parameters = values.map((_, i) => `p${i}`);
    const run = (autodiff: 'forward' | 'reverse') =>
      compileScalarGradient(node, { variables: names, parameters, autodiff }).evaluate(
        data,
        values
      );
    return [run('forward'), run('reverse')] as const;
  };
  const p = (i: number) => scalar.symbol(`p${i}`);
  const X = scalar.symbol('x0');

  it('agrees with forward mode for every operator, also where a row is not valid', () => {
    // More rows than one block of the tape has.
    const data = [Float64Array.from({ length: 1100 }, (_, i) => (i - 550) / 100)];
    const inner = (i: number) => scalar.op('+', [scalar.op('*', [p(i), X]), p(i + 1)]);
    const trees = [
      ...namesOf(SCALAR_UNARY_OPERATORS).map((fn) => scalar.call(fn, inner(0))),
      ...namesOf(SCALAR_BINARY_OPERATORS).map((op) => scalar.op(op, [inner(0), inner(1)])),
      ...namesOf(SCALAR_NARY_OPERATORS).map((op) => scalar.op(op, [inner(0), inner(1), inner(2)])),
    ];
    expect(trees.length).toBeGreaterThan(50);
    for (const tree of trees) {
      const [forward, reverse] = both(tree, data, [0.7, 0.4, 1.3, -0.6]);
      expect(reverse.values).toEqual(forward.values);
      expect(reverse.valid).toEqual(forward.valid);
      reverse.grad.forEach((value, i) => {
        const expected = forward.grad[i]!;
        if (Number.isNaN(expected)) expect(value).toBeNaN();
        else close(value, expected, 1e-11);
      });
    }
  });

  it('leaves a point with an infinite partial derivative to forward mode', () => {
    // d sqrt(p0 * x) / d p0 at x = 0 is 0 * infinity: forward mode knows the 0.
    const roots = scalar.op('+', [scalar.call('sqrt', scalar.op('*', [p(0), X])), p(1)]);
    const [forward, reverse] = both(roots, [Float64Array.of(0, 4)], [1, 2]);
    expect([...forward.grad]).toEqual([0, 1, 1, 1]);
    expect(reverse.grad).toEqual(forward.grad);
    // The derivative does not exist: NaN in both.
    const absolute = scalar.call('sqrt', p(0));
    expect(both(absolute, [Float64Array.of(1)], [0]).map(({ grad }) => [...grad])).toEqual([
      [Number.NaN],
      [Number.NaN],
    ]);
    // Nothing to differentiate.
    expect(both(X, [Float64Array.of(3)], [1]).map(({ grad }) => [...grad])).toEqual([[0], [0]]);
  });

  it('fits and searches with either mode', async () => {
    const x = Float64Array.from({ length: 40 }, (_, i) => i / 8 - 2);
    const observed = x.map((v) => 1.5 * Math.sin(0.8 * v + 0.3) - 0.25);
    const node = new ComposableExpression('a * sin(b * x + c) + d', ['x', 'a', 'b', 'c', 'd']).tree;
    for (const loss of ['l2', huberLoss(1)] as const) {
      const fit = fitScalarParameters(node, [x], observed, ['x'], {
        parameters: ['a', 'b', 'c', 'd'],
        initial: [1, 1, 0, 0],
        restarts: 0,
        maxIterations: 200,
        autodiff: 'reverse',
        loss,
      });
      [1.5, 0.8, 0.3, -0.25].forEach((value, i) => close(fit.parameters[i]!, value, 1e-6));
    }
    const options = {
      grammar: { variables: ['x'], literals: [1], binary: ['+', '*'], unary: [], maxSize: 5 },
      seed: 7,
      maxEvaluations: 60,
      optimizeProbability: 1,
    } as const satisfies ScalarSearchRunOptions;
    const problem = { variables: ['x'], columns: [x], observed: x.map((v) => 2.5 * v - 0.75) };
    const { front } = await runScalarSearch(problem, {
      ...options,
      fit: { constants: 'all', autodiff: 'reverse' },
    });
    expect(front.at(-1)!.loss).toBeLessThan(1e-20);
    const model = new SymbolicRegressor({
      ...options,
      fit: { constants: 'all', autodiff: 'reverse' },
    });
    await model.fit({ x }, problem.observed);
    expect(model.getBest().loss).toBeLessThan(1e-20);
  });

  it('rejects an unknown mode', async () => {
    const autodiff = 'Zygote' as never;
    expect(() => compileScalarGradient(X, { variables: ['x0'], autodiff })).toThrow(RangeError);
    const problem = {
      variables: ['x'],
      columns: [Float64Array.of(1)],
      observed: Float64Array.of(1),
    };
    await expect(
      runScalarSearch(problem, {
        grammar: { variables: ['x'], literals: [1], binary: ['+'], unary: [], maxSize: 3 },
        fit: { autodiff },
      })
    ).rejects.toThrow(RangeError);
  });
});

/** Runs the worker's functions on a copy of the message, as a real worker does. */
function recordingPool() {
  const sent: ('scores' | 'refit')[] = [];
  let running = 0;
  const state = { sent, mostRefits: 0 };
  const pool = {
    async execute<T, R>(data: T): Promise<R> {
      const task = structuredClone(data) as ScalarBatchTask | ScalarRefitTask;
      if ('items' in task) {
        sent.push('scores');
        return structuredClone(runScalarBatchTask(task)) as R;
      }
      sent.push('refit');
      running += 1;
      state.mostRefits = Math.max(state.mostRefits, running);
      // Later tasks finish first.
      await new Promise((resolve) => setTimeout(resolve, 5 / sent.length));
      running -= 1;
      return structuredClone(runRefitTask(task)) as R;
    },
  };
  return { pool, state };
}

describe('parallelism and procs', () => {
  const rows = SCALAR_PARALLEL_MIN_ROWS;
  const x = Float64Array.from({ length: rows }, (_, i) => (2 * i) / rows - 1);
  const problem = { variables: ['x'], columns: [x], observed: x.map((v) => 1.7 * v * v - 0.4) };
  const base = {
    grammar: { variables: ['x'], literals: [1], binary: ['+', '*'], unary: [], maxSize: 7 },
    seed: 7,
    populationSize: 10,
    populations: 2,
    maxEvaluations: 30,
    optimizeProbability: 0.6,
    fit: { constants: 'all', restarts: 0, maxIterations: 2 },
  } as const satisfies ScalarSearchRunOptions;

  it('procs is the number of parts of a population', async () => {
    const items = Array.from({ length: 6 }, (_, index) => ({ index, node: scalar.symbol('x') }));
    for (const [procs, parts] of [
      [1, 1],
      [4, 4],
      [50, 6],
    ] as const) {
      const { pool, state } = recordingPool();
      const results = await evaluateScalarPopulation({
        variables: ['x'],
        columns: [x],
        items,
        parallel: { pool, procs },
      });
      expect(state.sent).toHaveLength(parts);
      expect(results.map(({ index }) => index)).toEqual([0, 1, 2, 3, 4, 5]);
    }
  });

  it('sends only the scores without the option refits', async () => {
    const { pool, state } = recordingPool();
    const parallel = await runScalarSearch(problem, { ...base, parallel: { pool } });
    expect(parallel.checkpoint).toEqual((await runScalarSearch(problem, base)).checkpoint);
    expect(new Set(state.sent)).toEqual(new Set(['scores']));
  });

  it('sends refits to the workers and gives the serial run', async () => {
    const run = (extra: Partial<ScalarSearchRunOptions>) =>
      runScalarSearch(problem, { ...base, ...extra });
    for (const extra of [{}, { loss: huberLoss(0.5) }, { evolution: 'regularized' }] as const) {
      const serial = await run(extra);
      const refits = recordingPool();
      const parallel = await run({
        ...extra,
        parallel: { pool: refits.pool, refits: true, procs: 3 },
      });
      expect(parallel.checkpoint).toEqual(serial.checkpoint);
      expect(parallel.front).toEqual(serial.front);
      expect(refits.state.sent).toContain('refit');
      expect(refits.state.mostRefits).toBeLessThanOrEqual(3);
      if (!('evolution' in extra)) {
        expect(refits.state.mostRefits).toBeGreaterThan(1);
      }
    }
  });

  it('keeps everything on the caller thread below the row threshold', async () => {
    const few = {
      ...problem,
      columns: [x.slice(0, 50)],
      observed: problem.observed.slice(0, 50),
    };
    const { pool, state } = recordingPool();
    await runScalarSearch(few, { ...base, parallel: { pool, refits: true } });
    expect(state.sent).toEqual([]);
  });

  it('is an option of SymbolicRegressor', async () => {
    const { pool, state } = recordingPool();
    const model = new SymbolicRegressor({ ...base, parallel: { pool, refits: true, procs: 2 } });
    await model.fit({ x }, problem.observed);
    expect(new Set(state.sent)).toEqual(new Set(['scores', 'refit']));
  });

  it('rejects wrong options', () => {
    const { pool } = recordingPool();
    expect(() => assertParallelOptions({ procs: 0 })).toThrow(RangeError);
    expect(() => assertParallelOptions({ procs: 1.5 })).toThrow(RangeError);
    expect(() => assertParallelOptions({ procs: '2' as never })).toThrow(TypeError);
    expect(() => assertParallelOptions({ parallelism: 'serial' as never })).toThrow(
      /omit 'parallel'/
    );
    expect(() => assertParallelOptions({ parallelism: 'multiprocessing', pool })).toThrow(
      RangeError
    );
    expect(() => assertParallelOptions({ refits: 1 as never })).toThrow(TypeError);
  });
});
