/**
 * Evolution controls, mutations, plugins and migration of the symbolic regression (#1651).
 *
 * Oracle: SymbolicRegression.jl 2.7.2, the engine of PySR 2.7.3. The weights, the plugin
 * factors, the inverse evaluation, the sparse fit and the merged constants come from
 * `evolution-1651-ref.jl`. A search is random, so the tests of the options check what the
 * option does to the run, seen through a plugin or a recording mutation.
 */
import { describe, it, expect } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import {
  AbstractMutation,
  AbstractPlugin,
  AdaptiveMutationWeightsPlugin,
  AdaptiveParsimonyPlugin,
  BacksolveMutation,
  builtInMutation,
  compileScalar,
  ComposableExpression,
  ConstantMutation,
  DEFAULT_MUTATION_WEIGHTS,
  MutationBurstPlugin,
  OperatorMutation,
  OptimizeMutation,
  runScalarSearch,
  scalar,
  SimplifyMutation,
  SimulatedAnnealingPlugin,
  SymbolicRegressor,
  type MutationEvent,
  type MutationStep,
  type PluginHooks,
  type PluginIslandContext,
  type PluginMember,
  type PluginSearchEvent,
  type ScalarMutationContext,
  type ScalarSearchRunOptions,
} from '../../../src/index.js';
import { greedySelection, invertAtPath } from '../../../src/scalar/evolution/backsolve.js';
import { migrateInto, poissonDraw } from '../../../src/scalar/evolution/island-migration.js';
import { conditionWeights } from '../../../src/scalar/evolution/regularized-evolution.js';
import { mutationSchedule } from '../../../src/scalar/evolution/scalar-mutations.js';
import type { EvaluatedIndividual } from '../../../src/scalar/scalar-search.js';
import ref from './evolution-1651-ref.json' with { type: 'json' };

/** Names of the mutations here and in SymbolicRegression.jl. */
const JULIA_NAMES = {
  mutateConstant: 'ConstantMutation',
  mutateOperator: 'OperatorMutation',
  mutateFeature: 'FeatureMutation',
  swapOperands: 'SwapOperandsMutation',
  rotateTree: 'RotateTreeMutation',
  addNode: 'AddNodeMutation',
  insertNode: 'InsertNodeMutation',
  deleteNode: 'DeleteNodeMutation',
  simplifyConstants: 'SimplifyMutation',
  randomizeTree: 'RandomizeMutation',
  identity: 'DoNothingMutation',
} as const;
type BuiltIn = keyof typeof JULIA_NAMES;
const BUILT_IN = Object.keys(JULIA_NAMES) as BuiltIn[];

const tree = (source: string): ScalarNode => new ComposableExpression(source, ['x1', 'x2']).tree;

const member = (node: ScalarNode, complexity = 1, cost = 1): PluginMember => ({
  node,
  complexity,
  loss: cost,
  cost,
});

const island = (
  mutations: readonly AbstractMutation[] = [],
  maxSize = 20
): PluginIslandContext => ({
  island: 0,
  mutations,
  maxSize,
  search: {},
  rng: createSeededRng(1),
});

const x = Float64Array.from({ length: 25 }, (_, i) => i / 6 - 2);
const x2 = Float64Array.from({ length: 25 }, (_, i) => Math.cos(i * 1.7));
const problem = {
  variables: ['x1', 'x2'],
  columns: [x, x2],
  observed: x.map((v, i) => 2.5 * v * v - 1.25 * x2[i]! + 0.5),
};
const base = {
  grammar: {
    variables: ['x1', 'x2'],
    literals: [1, 2],
    binary: ['+', '*', '-'],
    unary: ['sin'],
    maxSize: 11,
  },
  seed: 7,
  maxEvaluations: 300,
} satisfies ScalarSearchRunOptions;

/** Records every event of a search and changes nothing. */
class Recorder extends AbstractPlugin {
  readonly name = 'recorder';
  readonly drawn: string[] = [];
  readonly events: MutationEvent[] = [];
  readonly generations: PluginSearchEvent[] = [];
  readonly cycles: [number, number][] = [];
  ended = 0;
  override createHooks({ mutations }: PluginIslandContext): PluginHooks {
    return {
      onCycleStart: (cycle, cycles) => void this.cycles.push([cycle, cycles]),
      onMutationEnd: (event) => {
        this.events.push(event);
        this.drawn.push(mutations[event.mutation]!.name);
      },
    };
  }
  override onGenerationEnd(event: PluginSearchEvent): void {
    this.generations.push(event);
  }
  override onSearchEnd(): void {
    this.ended += 1;
  }
}

describe('mutation weights', () => {
  it('has the default weights of PySR', () => {
    for (const name of BUILT_IN) {
      expect([name, DEFAULT_MUTATION_WEIGHTS[name]]).toEqual([
        name,
        ref.defaultWeights[JULIA_NAMES[name]],
      ]);
      expect(builtInMutation(name).weight).toBe(ref.defaultWeights[JULIA_NAMES[name]]);
    }
  });

  it('gives the default search for explicit default weights', async () => {
    const plain = await runScalarSearch(problem, base);
    const explicit = await runScalarSearch(problem, {
      ...base,
      mutationWeights: { ...DEFAULT_MUTATION_WEIGHTS },
    });
    expect(explicit.front).toEqual(plain.front);
    expect(explicit.checkpoint).toEqual(plain.checkpoint);
  });

  it.each(BUILT_IN)('draws only %s when it alone has a weight', async (name) => {
    const recorder = new Recorder();
    const zero = Object.fromEntries(BUILT_IN.map((key) => [key, 0]));
    await runScalarSearch(problem, {
      ...base,
      maxEvaluations: 120,
      iterations: 3,
      crossoverProbability: 0,
      mutationWeights: { ...zero, [name]: 1 },
      plugins: [recorder],
    });
    expect(recorder.drawn.length).toBeGreaterThan(0);
    expect(new Set(recorder.drawn)).toEqual(new Set([name]));
  });

  it('draws in proportion to the weights', async () => {
    const recorder = new Recorder();
    const zero = Object.fromEntries(BUILT_IN.map((key) => [key, 0]));
    await runScalarSearch(problem, {
      ...base,
      maxEvaluations: 2000,
      crossoverProbability: 0,
      mutationWeights: { ...zero, randomizeTree: 3, rotateTree: 1 },
      defaultPlugins: [recorder],
    });
    const share =
      recorder.drawn.filter((n) => n === 'randomizeTree').length / recorder.drawn.length;
    // Standard error of the share for 2000 draws: 0.01.
    expect(Math.abs(share - 0.75)).toBeLessThan(0.04);
  });

  it('changes the weights for a parent as condition_mutation_weights! does', () => {
    const schedule = mutationSchedule({}, undefined, []);
    for (const [source, expected] of Object.entries(ref.conditioned)) {
      const node = tree(source);
      const size = { x1: 1, '2.5': 1, 'sin(x1)': 2, '1.5 * x1 + 0.5': 5 }[source] ?? 8;
      const weights = schedule.map(() => 1);
      conditionWeights(weights, schedule, member(node, size), 7, 2);
      for (const [i, { name }] of schedule.entries()) {
        // `deleteNode` here replaces an operator of two or more arguments by an argument.
        if (name === 'deleteNode' && source === 'sin(x1)') continue;
        expect([source, name, weights[i]]).toEqual([
          source,
          name,
          expected[JULIA_NAMES[name as BuiltIn]],
        ]);
      }
    }
  });

  it('rejects wrong weights', async () => {
    const run = (mutationWeights: unknown) =>
      runScalarSearch(problem, { ...base, mutationWeights: mutationWeights as never });
    await expect(run({ nope: 1 })).rejects.toThrow(/unknown mutation 'nope'/);
    await expect(run({ addNode: -1 })).rejects.toThrow(RangeError);
    await expect(run({ addNode: Number.NaN })).rejects.toThrow(RangeError);
    await expect(run({ addNode: '1' })).rejects.toThrow(TypeError);
    await expect(run(Object.fromEntries(BUILT_IN.map((name) => [name, 0])))).rejects.toThrow(
      /positive sum/
    );
  });
});

describe('mutation objects', () => {
  const context: ScalarMutationContext = {
    grammar: base.grammar,
    perturbationFactor: 0.129,
    temperature: 1,
  };

  class Double extends AbstractMutation {
    readonly name = 'double';
    calls = 0;
    apply(node: ScalarNode): ScalarNode | null {
      this.calls += 1;
      return node.kind === 'symbol' ? scalar.op('+', [node, node]) : null;
    }
  }

  it('runs an AbstractMutation and an OperatorMutation of the caller', async () => {
    const double = new Double(2);
    const seen: (string | undefined)[] = [];
    const spy = new OperatorMutation(
      'spy',
      (_node, _rng, { search }) => {
        seen.push(search?.variables.join());
        return null;
      },
      1
    );
    const { front } = await runScalarSearch(problem, {
      ...base,
      mutations: [double, spy],
      mutationWeights: Object.fromEntries(BUILT_IN.map((name) => [name, 0])),
    });
    expect(front.length).toBeGreaterThan(0);
    expect(double.calls).toBeGreaterThan(0);
    expect(new Set(seen)).toEqual(new Set(['x1,x2']));
  });

  it('replaces the mutation set with defaultMutations', async () => {
    const recorder = new Recorder();
    await runScalarSearch(problem, {
      ...base,
      crossoverProbability: 0,
      defaultMutations: [builtInMutation('rotateTree', 1), new Double()],
      mutations: [builtInMutation('randomizeTree', 1)],
      plugins: [recorder],
    });
    expect([...new Set(recorder.drawn)].sort()).toEqual(['double', 'randomizeTree', 'rotateTree']);
    await expect(
      runScalarSearch(problem, {
        ...base,
        defaultMutations: [new Double()],
        mutationWeights: { addNode: 1 },
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(problem, { ...base, mutations: [{ name: 'x' }] as never })
    ).rejects.toThrow(TypeError);
    expect(() => new Double(-1)).toThrow(RangeError);
    expect(() => new OperatorMutation('', () => null)).toThrow(TypeError);
  });

  it('SimplifyMutation merges constants as combine_operators does', () => {
    const simplify = new SimplifyMutation();
    const [a, b] = [Float64Array.of(0.3, -1.4, 2), Float64Array.of(1, 2, 3)];
    const size = (node: ScalarNode): number =>
      node.kind === 'number' || node.kind === 'symbol'
        ? 1
        : 1 + (node.kind === 'call' ? [node.arg] : node.args).reduce((n, c) => n + size(c), 0);
    for (const [source, merged] of Object.entries(ref.merged)) {
      const node = simplify.apply(tree(source));
      expect([source, size(node)]).toEqual([source, size(tree(merged))]);
      const run = (n: ScalarNode) =>
        compileScalar(n, { variables: ['x1', 'x2'] }).evaluate([a, b]).values;
      const expected = run(tree(merged));
      run(node).forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, 13));
    }
    const nested = tree('(x1 + 1) + 2');
    expect(new SimplifyMutation({ mode: 'constants' }).apply(nested)).toEqual(nested);
    expect(size(new SimplifyMutation({ mode: 'algebraic' }).apply(tree('x1 + x1 - x1')))).toBe(1);
    expect(() => new SimplifyMutation({ mode: 'all' as never })).toThrow(RangeError);
  });

  it('ConstantMutation and mutateConstantNegateProbability change the sign', async () => {
    const node = tree('x1 * 2');
    const constant = (n: ScalarNode | { node: ScalarNode } | null): number => {
      if (n === null || 'node' in n || n.kind !== 'op') throw new Error('no change');
      return (n.args.find(({ kind }) => kind === 'number') as { value: number }).value;
    };
    const signs = (negateProbability: number) =>
      Array.from({ length: 50 }, (_, i) =>
        Math.sign(
          constant(
            new ConstantMutation({ negateProbability }).apply(node, createSeededRng(i), context)
          )
        )
      );
    expect(new Set(signs(0))).toEqual(new Set([1]));
    expect(new Set(signs(1))).toEqual(new Set([-1]));
    expect(() => new ConstantMutation({ negateProbability: 2 })).toThrow(RangeError);

    // Without a sign change every constant stays positive.
    const run = async (mutateConstantNegateProbability: number) => {
      const { checkpoint } = await runScalarSearch(problem, {
        ...base,
        grammar: { ...base.grammar, literals: [2], binary: ['+', '*'] },
        mutationWeights: { ...Object.fromEntries(BUILT_IN.map((n) => [n, 0])), mutateConstant: 1 },
        mutateConstantNegateProbability,
      });
      return JSON.stringify(checkpoint.islands).includes('"value":-');
    };
    expect(await run(0)).toBe(false);
    expect(await run(1)).toBe(true);
    await expect(run(1.5)).rejects.toThrow(RangeError);
  });

  it('OptimizeMutation refits the constants', async () => {
    const recorder = new Recorder();
    const linear = { ...problem, observed: x.map((v) => 3.75 * v - 0.5) };
    const options = {
      ...base,
      grammar: { ...base.grammar, literals: [1], unary: [], maxSize: 5 },
      crossoverProbability: 0,
      optimizeProbability: 0,
      fit: { constants: 'all' },
      seeds: [tree('1 * x1 + 1')],
      maxEvaluations: 200,
    } as const satisfies ScalarSearchRunOptions;
    const weights = Object.fromEntries(BUILT_IN.map((name) => [name, 0]));
    const { front } = await runScalarSearch(linear, {
      ...options,
      mutationWeights: { ...weights, identity: 1, optimize: 1 },
      plugins: [recorder],
    });
    expect(recorder.drawn).toContain('optimize');
    expect(front.at(-1)!.loss).toBeLessThan(1e-20);
    expect(new OptimizeMutation(0.5).weight).toBe(0.5);
    // Without a constant there is nothing to refit.
    const without = await runScalarSearch(linear, {
      ...options,
      mutationWeights: { ...weights, identity: 1 },
    });
    expect(without.front.at(-1)!.loss).toBeGreaterThan(1);
    expect(() => new OptimizeMutation().apply(tree('x1'), createSeededRng(1), context)).toThrow(
      /inside a search/
    );
  });
});

describe('BacksolveMutation', () => {
  it('inverts a tree row by row as eval_inverse_tree_array_masked does', () => {
    // The product x1 * x2 below exp, minus and times.
    const root = tree('exp(2 * (x1 * x2) - x2) / 3 + sin(x1)');
    const columns = [Float64Array.from(ref.columns1), Float64Array.from(ref.columns2)];
    const evaluate = (node: ScalarNode) =>
      compileScalar(node, { variables: ['x1', 'x2'] }).evaluate(columns);
    const result = invertAtPath(root, [0, 0, 0, 0, 1], Float64Array.from(ref.target), evaluate)!;
    ref.inverse.forEach((expected, row) => {
      expect(result.valid[row]).toBe(expected === null ? 0 : 1);
      if (expected !== null) expect(result.values[row]).toBeCloseTo(expected, 12);
    });
    expect(
      invertAtPath(tree('floor(x1)'), [0], Float64Array.from(ref.target), evaluate)
    ).toBeNull();
  });

  it('selects the terms and coefficients of greedy_forward_selection_gram', () => {
    // The matrix of the reference: 1, x1, x2 and x1^2 on five rows.
    const theta = [
      [1, 0.4, 1.5, 0.16],
      [1, 1.2, -0.3, 1.44],
      [1, -0.7, 0.8, 0.49],
      [1, 2.1, 0.25, 4.41],
      [1, 0.9, 2, 0.81],
    ];
    const goal = [1, 2.5, -1, 7.5, 2];
    const sum = (f: (row: number) => number) => goal.reduce((s, _, row) => s + f(row), 0);
    const gram = [0, 1, 2, 3].map((i) =>
      [0, 1, 2, 3].map((j) => sum((row) => theta[row]![i]! * theta[row]![j]!))
    );
    const projections = [0, 1, 2, 3].map((i) => sum((row) => theta[row]![i]! * goal[row]!));
    for (const [budget, maxTerms, minImprovement, expected] of [
      [20, 8, 1e-3, ref.sparse],
      [8, 8, 1e-3, ref.sparseBudget],
      [20, 8, 0.6, ref.sparseSteep],
      [20, 1, 1e-3, ref.sparseOne],
    ] as const) {
      const coefficients = greedySelection(
        gram,
        projections,
        sum((row) => goal[row]! ** 2),
        {
          termCosts: [3, 3, 3, 5],
          joinCost: 1,
          budget,
          maxTerms,
          minImprovement,
        }
      )!;
      coefficients.forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, 11));
    }
  });

  it('solves a problem that needs exact coefficients', async () => {
    const run = (extra: Partial<ScalarSearchRunOptions>) =>
      runScalarSearch(
        { ...problem, observed: x.map((v, i) => 2.71 * v * v - 1.33 * x2[i]!) },
        {
          ...base,
          maxEvaluations: 600,
          optimizeProbability: 0,
          earlyStop: { loss: 1e-18 },
          ...extra,
        }
      );
    // Several seeds: the path of one seed depends on the last bit of Math.cos.
    const losses = async (extra: Partial<ScalarSearchRunOptions>) => {
      const out: number[] = [];
      for (const seed of [1, 2, 3, 4, 5]) {
        out.push((await run({ ...extra, seed })).front.at(-1)!.loss);
      }
      return out;
    };
    const solved = await losses({ mutationWeights: { backsolve: 1 } });
    expect(solved.filter((loss) => loss < 1e-10).length).toBeGreaterThanOrEqual(3);
    expect((await losses({})).every((loss) => loss > 1)).toBe(true);
    const configured = new BacksolveMutation({ weight: 1, maxTerms: 1 });
    expect((await run({ mutations: [configured] })).evaluations).toBeGreaterThan(0);
  });

  it('needs + and *, a plain tree, and valid limits', async () => {
    await expect(
      runScalarSearch(problem, {
        ...base,
        grammar: { ...base.grammar, binary: ['-'] },
        mutationWeights: { backsolve: 1 },
      })
    ).rejects.toThrow(/needs '\+' and '\*'/);
    expect(() => new BacksolveMutation({ maxTerms: 0 })).toThrow(RangeError);
    expect(() => new BacksolveMutation({ minImprovement: -1 })).toThrow(RangeError);
  });
});

describe('plugins', () => {
  it('AdaptiveMutationWeightsPlugin has the factors of the reference', () => {
    const mutations = ref.mutationOrder.map((julia) => {
      const name = BUILT_IN.find((key) => JULIA_NAMES[key] === julia) ?? julia;
      return new OperatorMutation(name, () => null);
    });
    for (const [plugin, expected] of [
      [new AdaptiveMutationWeightsPlugin(), ref.adaptive],
      [
        new AdaptiveMutationWeightsPlugin({
          smoothing: 0.3,
          floor: 0.4,
          adaptationStrength: 1,
          reward: 'loss',
        }),
        ref.adaptiveStrong,
      ],
    ] as const) {
      const hooks = plugin.createHooks(island(mutations));
      for (const [index, accepted, before, after] of ref.events as [
        number,
        boolean,
        number,
        number,
      ][]) {
        hooks.onMutationEnd!({
          mutation: index - 1,
          accepted,
          parent: member(tree('x1'), 1, before),
          child: member(tree('x1'), 1, after),
        });
      }
      const weights = mutations.map(() => 1);
      hooks.conditionMutationWeights!(weights, member(tree('x1')));
      Object.values(expected).forEach((value, i) => expect(weights[i]).toBeCloseTo(value, 13));

      // The state goes through a checkpoint.
      const copy = plugin.createHooks(island(mutations));
      copy.restore!(JSON.parse(JSON.stringify(hooks.serialize!())));
      const again = mutations.map(() => 1);
      copy.conditionMutationWeights!(again, member(tree('x1')));
      expect(again).toEqual(weights);
    }
    const hooks = new AdaptiveMutationWeightsPlugin().createHooks(island(mutations));
    expect(() => hooks.restore!({ attempts: [1] })).toThrow(RangeError);
    expect(() => new AdaptiveMutationWeightsPlugin({ floor: 0 })).toThrow(RangeError);
    expect(() => new AdaptiveMutationWeightsPlugin({ reward: 'x' as never })).toThrow(RangeError);
  });

  it('SimulatedAnnealingPlugin has the acceptance factors of the reference', () => {
    const hooks = new SimulatedAnnealingPlugin({ alpha: 0.2 }).createHooks();
    const factors: number[] = [];
    for (let cycle = 0; cycle < 5; cycle += 1) {
      hooks.onCycleStart!(cycle, 5);
      expect(hooks.constantScale!()).toBeCloseTo(1 - cycle / 4, 15);
      for (const after of [1.1, 0.7]) {
        factors.push(
          hooks.acceptanceMultiplier!(member(tree('x1'), 1, 1), member(tree('x1'), 1, after))
        );
      }
    }
    factors.forEach((factor, i) => {
      const expected = Number(ref.annealing[i]);
      if (Number.isFinite(expected))
        expect(Math.abs(factor - expected)).toBeLessThan(1e-12 * Math.max(1, expected));
      else expect(factor).toBe(expected);
    });
    expect(() => new SimulatedAnnealingPlugin({ alpha: 0 })).toThrow(RangeError);
  });

  it('AdaptiveParsimonyPlugin has the factors and the window of the reference', () => {
    const plugin = new AdaptiveParsimonyPlugin();
    const context = island();
    const hooks = plugin.createHooks(context);
    const event = (sizes: readonly number[]): PluginSearchEvent => ({
      search: context.search,
      generation: 1,
      evaluations: 1,
      populations: [sizes.map((size) => member(tree('x1'), size))],
      hallOfFame: [],
    });
    plugin.onGenerationEnd(event(ref.sizes.slice(0, 8)));
    plugin.onGenerationEnd(event(ref.sizes.slice(8)));
    ref.parsimonyTournament.forEach((expected, i) => {
      const factor = hooks.tournamentCostMultiplier!(member(tree('x1'), i + 1));
      expect(Math.abs(factor / expected - 1)).toBeLessThan(1e-12);
    });
    [
      [3, 1],
      [1, 3],
      [7, 4],
      [2, 2],
    ].forEach(([a, b], i) => {
      const factor = hooks.acceptanceMultiplier!(member(tree('x1'), a), member(tree('x1'), b));
      expect(factor).toBeCloseTo(ref.parsimonyAcceptance[i]!, 13);
    });

    // The window of the reference is 30; here it is 100000, so the counts are scaled.
    // The excess is taken from the counts above 1 in equal steps, down to 1.
    const wide = plugin.createHooks({ ...island([], 5), search: {} });
    wide.restore!({ counts: [140_000, 2, 1, 30_000, 5] });
    const own = {};
    const shrinking = new AdaptiveParsimonyPlugin();
    const shrunk = shrinking.createHooks({ ...island([], 5), search: own });
    shrunk.restore!({ counts: [140_000, 2, 1, 30_000, 5] });
    shrinking.onGenerationEnd({ ...event([]), search: own });
    // 70008 too many: 1 step to remove the 2, 3 more for the 5, 29995 for the 30000, and
    // the rest from the first.
    const { counts } = shrunk.serialize!() as { counts: number[] };
    expect(counts).toEqual([99_996, 1, 1, 1, 1]);
    expect(ref.window.slice(0, 5)).toEqual([11, 1, 1, 1, 1]);

    expect(() => hooks.restore!({ counts: [1] })).toThrow(RangeError);
    const off = new AdaptiveParsimonyPlugin({ tournament: false }).createHooks(island());
    expect(off.tournamentCostMultiplier).toBeUndefined();
  });

  it('MutationBurstPlugin repeats a rejected step and continues an accepted one', async () => {
    const parent = member(tree('x1'));
    const run = async (
      options: ConstructorParameters<typeof MutationBurstPlugin>[0],
      outcomes: readonly boolean[]
    ) => {
      const from: PluginMember[] = [];
      const step: MutationStep = async (start) => {
        const accepted = outcomes[from.length] ?? false;
        from.push(start);
        return { member: accepted ? member(tree('x2'), from.length + 1) : start, accepted };
      };
      const hooks = new MutationBurstPlugin(options).createHooks(island());
      const result = await hooks.wrapMutationStep!(step)(parent);
      return { result, from };
    };
    const retried = await run({ compoundProbability: 0 }, [false, false, true]);
    expect(retried.from).toEqual([parent, parent, parent]);
    expect(retried.result.accepted).toBe(true);
    expect((await run({ retryAttempts: 2 }, [])).from).toHaveLength(2);
    const chained = await run({ compoundProbability: 1, compoundMaxSteps: 3 }, [true, true, true]);
    expect(chained.from.map(({ complexity }) => complexity)).toEqual([1, 2, 3]);
    expect(chained.result.member.complexity).toBe(4);
    const kept = await run({ compoundProbability: 1, compoundMaxSteps: 3 }, [true, false]);
    expect([kept.result.accepted, kept.result.member.complexity]).toEqual([true, 2]);
    expect(() => new MutationBurstPlugin({ retryAttempts: 0 })).toThrow(RangeError);
    const search = await runScalarSearch(problem, {
      ...base,
      plugins: [new MutationBurstPlugin()],
    });
    expect(search.evaluations).toBeLessThanOrEqual(base.maxEvaluations);
  });

  it('calls an AbstractPlugin through the whole search', async () => {
    const recorder = new Recorder();
    const { evaluations } = await runScalarSearch(problem, {
      ...base,
      populations: 2,
      populationSize: 15,
      iterations: 2,
      maxEvaluations: 100_000,
      cyclesPerGeneration: 4,
      plugins: [recorder],
    });
    expect(recorder.generations.map(({ generation }) => generation)).toEqual([1, 2]);
    expect(recorder.generations.at(-1)!.evaluations).toBe(evaluations);
    expect(recorder.generations[0]!.populations.map((p) => p.length)).toEqual([15, 15]);
    expect(recorder.generations[0]!.hallOfFame.length).toBeGreaterThan(0);
    expect(recorder.cycles.filter(([cycle]) => cycle === 0)).toHaveLength(4);
    expect(recorder.cycles.every(([, cycles]) => cycles === 4)).toBe(true);
    expect(recorder.ended).toBe(1);
  });

  it('defaultPlugins replaces the default plugins and plugins adds to them', async () => {
    // A plugin that refuses everything, so only `alwaysAccepted` mutations get in.
    class Refuse extends AbstractPlugin {
      readonly name = 'refuse';
      override createHooks(): PluginHooks {
        return { acceptanceMultiplier: () => 0 };
      }
    }
    const recorder = new Recorder();
    await runScalarSearch(problem, { ...base, defaultPlugins: [new Refuse(), recorder] });
    const accepted = new Set(recorder.drawn.filter((_, i) => recorder.events[i]!.accepted));
    expect([...accepted].every((n) => n === 'identity' || n === 'simplifyConstants')).toBe(true);
    expect(recorder.drawn.length).toBeGreaterThan(accepted.size);
    const run = (extra: Partial<ScalarSearchRunOptions>) =>
      runScalarSearch(problem, { ...base, ...extra });
    await expect(run({ plugins: [recorder], evolution: 'truncation' })).rejects.toThrow(RangeError);
    await expect(run({ defaultPlugins: [], initialTemperature: 1 })).rejects.toThrow(RangeError);
    await expect(run({ plugins: [{}] as never })).rejects.toThrow(TypeError);
    // Without plugins every finite child is accepted.
    const all = new Recorder();
    await run({ defaultPlugins: [all] });
    expect(all.events.filter(({ child }) => child !== undefined).every((e) => e.accepted)).toBe(
      true
    );
  });

  it('adds the mutations of a plugin', async () => {
    class WithMutation extends Recorder {
      override readonly mutations = [new OperatorMutation('plugged', () => tree('x2'), 5)];
    }
    const plugin = new WithMutation();
    await runScalarSearch(problem, { ...base, plugins: [plugin] });
    expect(plugin.drawn).toContain('plugged');
  });
});

describe('annealing', () => {
  const temperatures = async (extra: Partial<ScalarSearchRunOptions>) => {
    const result = await runScalarSearch(problem, {
      ...base,
      maxEvaluations: 100_000,
      iterations: 4,
      populationSize: 10,
      ...extra,
    });
    return result.checkpoint.temperature;
  };

  it('annealingDecay sets the decay per generation', async () => {
    const annealing = { annealing: true, initialTemperature: 3 } as const;
    expect(await temperatures({ ...annealing, annealingDecay: 0.5 })).toBeCloseTo(3 * 0.5 ** 4, 14);
    expect(await temperatures(annealing)).toBeCloseTo(3 * 0.995 ** 4, 13);
    await expect(temperatures({ ...annealing, annealingDecay: 0 })).rejects.toThrow(RangeError);
    await expect(temperatures({ evolution: 'regularized', annealingDecay: 0.9 })).rejects.toThrow(
      RangeError
    );
  });

  it('initialTemperature is alpha of the acceptance in regularized evolution', async () => {
    const accepted = async (initialTemperature: number) => {
      const recorder = new Recorder();
      await runScalarSearch(problem, {
        ...base,
        maxEvaluations: 1500,
        crossoverProbability: 0,
        evolution: 'regularized',
        adaptiveParsimony: false,
        initialTemperature,
        plugins: [recorder],
      });
      const worse = recorder.events.filter(
        (e) => e.child !== undefined && e.child.cost > e.parent.cost
      );
      return worse.filter((e) => e.accepted).length / worse.length;
    };
    const [cold, warm] = [await accepted(1e-6), await accepted(1e6)];
    expect(cold).toBeLessThan(0.05);
    expect(warm).toBeGreaterThan(0.8);
  });
});

describe('failed mutations', () => {
  it('mutationAttempts and skipMutationFailures', async () => {
    let calls = 0;
    const never = new OperatorMutation('never', () => {
      calls += 1;
      return null;
    });
    const run = async (extra: Partial<ScalarSearchRunOptions>) => {
      calls = 0;
      const { evaluations, stopReason } = await runScalarSearch(problem, {
        ...base,
        populationSize: 10,
        maxEvaluations: 1000,
        iterations: 2,
        cyclesPerGeneration: 1,
        crossoverProbability: 0,
        defaultMutations: [never],
        ...extra,
      });
      return [calls, evaluations, stopReason];
    };
    // A failed offspring is a copy of the parent and is evaluated.
    expect(await run({})).toEqual([200, 30, 'max-iterations']);
    expect(await run({ mutationAttempts: 3 })).toEqual([60, 30, 'max-iterations']);
    expect(await run({ mutationAttempts: 3, skipMutationFailures: true })).toEqual([
      60,
      10,
      'max-iterations',
    ]);
    // A search in which nothing changes any more ends.
    expect((await run({ skipMutationFailures: true, iterations: undefined }))[2]).toBe('stalled');
    await expect(run({ mutationAttempts: 0 })).rejects.toThrow(RangeError);
    await expect(run({ skipMutationFailures: 1 as never })).rejects.toThrow(TypeError);
  });
});

describe('migration', () => {
  const individual = (key: string, loss: number): EvaluatedIndividual => ({
    node: tree('x1'),
    key,
    loss,
    complexity: 1,
    parameters: new Float64Array(0),
  });

  it('draws a Poisson number of replacements', () => {
    const rng = createSeededRng(11);
    const draws = Array.from({ length: 20_000 }, () => poissonDraw(1.6, rng));
    const mean = draws.reduce((a, b) => a + b, 0) / draws.length;
    const variance = draws.reduce((s, d) => s + (d - mean) ** 2, 0) / draws.length;
    // Mean and variance of a Poisson distribution are equal; standard errors 0.009, 0.018.
    expect(Math.abs(mean - 1.6)).toBeLessThan(0.04);
    expect(Math.abs(variance - 1.6)).toBeLessThan(0.08);
    expect(poissonDraw(0, rng)).toBe(0);
  });

  it('keeps the size and adds no tree twice', () => {
    const population = Array.from({ length: 10 }, (_, i) => individual(`p${i}`, i));
    const donors = [individual('d1', 0), individual('p3', 3)];
    let added = 0;
    for (let seed = 0; seed < 20; seed += 1) {
      const next = migrateInto(population, donors, 1, createSeededRng(seed)).map(({ key }) => key);
      expect(next).toHaveLength(10);
      expect(new Set(next).size).toBe(10);
      // A new tree is the youngest: the last one.
      if (next.includes('d1')) {
        expect(next.at(-1)).toBe('d1');
        added += 1;
      }
    }
    expect(added).toBeGreaterThan(5);
    expect(migrateInto(population, donors, 0, createSeededRng(2))).toEqual(population);
  });

  /** A search in which no mutation changes a tree: only migration can move trees. */
  const still = {
    ...base,
    populationSize: 12,
    populations: 2,
    iterations: 6,
    maxEvaluations: 100_000,
    crossoverProbability: 0,
    defaultMutations: [builtInMutation('identity', 1)],
  } satisfies ScalarSearchRunOptions;
  const keys = async (extra: Partial<ScalarSearchRunOptions>) => {
    const { checkpoint, front } = await runScalarSearch(problem, { ...still, ...extra });
    return {
      islands: checkpoint.islands.map(({ population }) => population.map(({ key }) => key)),
      best: scalarKeys(front.map(({ item }) => item)),
    };
  };
  const scalarKeys = (nodes: readonly ScalarNode[]) => nodes.map((node) => JSON.stringify(node));

  it('hofMigration and fractionReplacedHof bring the front into every island', async () => {
    const run = async (extra: Partial<ScalarSearchRunOptions>) => {
      const { checkpoint, front } = await runScalarSearch(problem, {
        ...still,
        fractionReplaced: 0,
        ...extra,
      });
      const best = JSON.stringify(front.at(-1)!.item);
      return checkpoint.islands.map(({ population }) =>
        population.some(({ node }) => JSON.stringify(node) === best)
      );
    };
    // The best initial tree is in one of the islands only.
    expect((await run({})).filter(Boolean)).toHaveLength(1);
    expect(await run({ hofMigration: true, fractionReplacedHof: 0.5 })).toEqual([true, true]);
    expect(await run({ fractionReplacedHof: 0.5 })).toEqual([true, true]);
    expect(
      (await run({ hofMigration: true, fractionReplacedHof: 0 })).filter(Boolean)
    ).toHaveLength(1);
    await expect(run({ hofMigration: false, fractionReplacedHof: 0.5 })).rejects.toThrow(
      RangeError
    );
    await expect(run({ fractionReplacedHof: 2 })).rejects.toThrow(RangeError);
  });

  it('topn limits the donors of an island', async () => {
    const start = await keys({ iterations: 1, fractionReplaced: 0 });
    const moved = async (topn: number) => {
      const { islands } = await keys({ topn, fractionReplaced: 0.5 });
      return islands[0]!.filter(
        (key) => start.islands[1]!.includes(key) && !start.islands[0]!.includes(key)
      );
    };
    expect(await moved(1)).toHaveLength(1);
    expect((await moved(12)).length).toBeGreaterThan(1);
    await expect(moved(0)).rejects.toThrow(RangeError);
  });

  it('fractionReplacedGuesses puts the seeds back', async () => {
    // Rows without a good loss leave the population of a truncating search, so watch the
    // regularized one, where age removes a tree.
    const guess = tree('sin(sin(sin(x2)))');
    const present = async (fractionReplacedGuesses: number) => {
      const { checkpoint } = await runScalarSearch(problem, {
        ...base,
        populationSize: 12,
        iterations: 15,
        maxEvaluations: 100_000,
        evolution: 'regularized',
        hofMigration: false,
        seeds: [guess],
        fractionReplacedGuesses,
      });
      const [first] = checkpoint.islands;
      return first!.population.some(({ node }) => JSON.stringify(node) === JSON.stringify(guess));
    };
    expect(await present(1)).toBe(true);
    expect(await present(0)).toBe(false);
    await expect(
      runScalarSearch(problem, { ...base, fractionReplacedGuesses: 0.1 })
    ).rejects.toThrow(/needs seeds/);
  });
});

describe('regularized evolution as a whole', () => {
  const options = {
    ...base,
    grammar: { ...base.grammar, parameters: ['a'] },
    populations: 2,
    populationSize: 20,
    evolution: 'regularized',
    mutationWeights: { optimize: 0.1, backsolve: 0.05 },
  } as const satisfies ScalarSearchRunOptions;

  it('repeats a run and resumes it from a checkpoint', async () => {
    const run = (extra: Partial<ScalarSearchRunOptions>) =>
      runScalarSearch(problem, { ...options, maxEvaluations: 100_000, ...extra });
    const whole = await run({ iterations: 6 });
    expect((await run({ iterations: 6 })).checkpoint).toEqual(whole.checkpoint);
    const half = await run({ iterations: 3 });
    const resumeFrom = JSON.parse(JSON.stringify(half.checkpoint)) as typeof half.checkpoint;
    expect(Object.keys(resumeFrom.islands[0]!.plugins!).sort()).toEqual([
      'adaptive-mutation-weights',
      'adaptive-parsimony',
    ]);
    const rest = await run({ iterations: 6, resumeFrom, seed: undefined });
    expect(rest.checkpoint).toEqual(whole.checkpoint);
    await expect(run({ iterations: 6, resumeFrom, evolution: 'truncation' })).rejects.toThrow(
      /regularized/
    );
  });

  it('is available in SymbolicRegressor', async () => {
    const recorder = new Recorder();
    const model = new SymbolicRegressor({
      grammar: options.grammar,
      seed: 7,
      maxEvaluations: 300,
      evolution: 'regularized',
      mutationWeights: { backsolve: 1 },
      mutations: [new ConstantMutation({ weight: 1 })],
      plugins: [recorder],
      topn: 5,
      mutationAttempts: 4,
    });
    await model.fit({ x1: x, x2 }, problem.observed);
    const drawn = new Set(recorder.drawn);
    expect([drawn.has('backsolve'), drawn.has('mutateConstant')]).toEqual([true, true]);
    expect(recorder.ended).toBe(1);
    expect(model.getBest().loss).toBeGreaterThanOrEqual(0);
    await expect(
      new SymbolicRegressor({
        grammar: options.grammar,
        maxEvaluations: 100,
        evolution: 'x' as never,
      }).fit({ x1: x, x2 }, problem.observed)
    ).rejects.toThrow(RangeError);
  });
});
