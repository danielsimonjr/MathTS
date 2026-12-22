import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  createScalarBuilder,
  scalarCanonicalKey,
  scalarDepth,
  scalarSize,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  compileScalar,
  runScalarSearch,
  searchScalars,
  type ScalarSearchOptions,
  type ScalarSearchProblem,
  type ScalarSearchResult,
  type SearchProgress,
} from '../../../src/index.js';
import {
  ComplexityFrequency,
  hallFrontForTest,
  migrateIslands,
  parsimonyKey,
  tournamentSelect,
  type EvaluatedIndividual,
  type Island,
} from '../../../src/scalar/scalar-search.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const b = createScalarBuilder();
const X = b.symbol('x');

function linspace(n: number, lo: number, hi: number): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    out[i] = lo + ((hi - lo) * i) / (n - 1);
  }
  return out;
}

function observedOf(node: ScalarNode, x: Float64Array): Float64Array {
  return compileScalar(node, { variables: ['x'] }).evaluate([x]).values;
}

function l2Loss(node: ScalarNode, x: Float64Array, observed: Float64Array): number {
  const pred = compileScalar(node, { variables: ['x'] }).evaluate([x]).values;
  let sse = 0;
  for (let i = 0; i < observed.length; i += 1) {
    const d = pred[i]! - observed[i]!;
    sse += d * d;
  }
  return sse;
}

const xs = linspace(20, -1, 1);
const plantedQuad = b.op('+', [b.op('*', [X, X]), X]);
const quadProblem: ScalarSearchProblem = {
  variables: ['x'],
  columns: [xs],
  observed: observedOf(plantedQuad, xs),
};
const quadGrammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*', '^'],
  unary: [],
  literals: [1],
  maxSize: 7,
};

const hardGrammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '-', '*'],
  unary: ['sin', 'cos'],
  literals: [1, 2],
  maxSize: 9,
};
const hardTarget = b.op('+', [b.call('sin', b.op('*', [b.number(2), X])), b.op('*', [X, X])]);
const hardProblem: ScalarSearchProblem = {
  variables: ['x'],
  columns: [xs],
  observed: observedOf(hardTarget, xs),
};

async function collectSearch(
  problem: ScalarSearchProblem,
  options: ScalarSearchOptions
): Promise<{ progress: SearchProgress[]; result: ScalarSearchResult }> {
  const progress: SearchProgress[] = [];
  const gen = searchScalars(problem, options);
  let step = await gen.next();
  while (!step.done) {
    progress.push(step.value);
    step = await gen.next();
  }
  return { progress, result: step.value };
}

function trace(progress: readonly SearchProgress[]): string {
  return progress
    .map(
      (event) =>
        `${event.evaluations}:` +
        event.front
          .map((row) => `${row.complexity}@${row.loss}@${scalarCanonicalKey(row.item)}`)
          .join(',')
    )
    .join('|');
}

function makeIndividual(node: ScalarNode, loss: number, complexity: number): EvaluatedIndividual {
  return {
    node,
    key: scalarCanonicalKey(node),
    loss,
    complexity,
    parameters: new Float64Array(0),
  };
}

interface PinnedRowsFixture {
  readonly rows: readonly {
    readonly complexity: number;
    readonly loss: number;
    readonly key: string;
  }[];
  readonly expectedEvaluations: number;
  readonly expectedSeed: number;
  readonly expectedStopReason: string;
  readonly progressEvaluations: readonly number[];
}

function loadPinnedRows(): PinnedRowsFixture {
  const path = fileURLToPath(
    new URL('../../../../tools/benchmark/scalar-search/pinned-rows.json', import.meta.url)
  );
  return JSON.parse(readFileSync(path, 'utf8')) as PinnedRowsFixture;
}

describe('seed-7 pin reproducibility with omitted or default #1650 options', () => {
  it('omitting every new option (and explicit default parsimony/cycles) reproduces pinned-rows.json bit-identically', async () => {
    const pinned = loadPinnedRows();
    const variants: readonly Partial<ScalarSearchOptions>[] = [
      {},
      { parsimony: 0, cyclesPerGeneration: 1 },
    ];
    for (const extra of variants) {
      const { progress, result } = await collectSearch(quadProblem, {
        grammar: quadGrammar,
        rng: createSeededRng(7),
        tournamentP: 0.982,
        populationSize: 8,
        tournamentSize: 4,
        maxEvaluations: 120,
        ...extra,
      });
      expect(result.evaluations).toBe(pinned.expectedEvaluations);
      expect(result.seed).toBe(pinned.expectedSeed);
      expect(result.stopReason).toBe(pinned.expectedStopReason);
      expect(progress.map((p) => p.evaluations)).toEqual(pinned.progressEvaluations);
      expect(result.front).toHaveLength(pinned.rows.length);
      pinned.rows.forEach((expectedRow, idx) => {
        const actual = result.front[idx]!;
        expect(actual.complexity).toBe(expectedRow.complexity);
        expect(Object.is(actual.loss, expectedRow.loss)).toBe(true);
        expect(scalarCanonicalKey(actual.item)).toBe(expectedRow.key);
      });

      const runRes = await runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        tournamentP: 0.982,
        populationSize: 8,
        tournamentSize: 4,
        maxEvaluations: 120,
        ...extra,
      });
      expect(runRes.stopReason).toBe(pinned.expectedStopReason);
      expect(runRes.evaluations).toBe(pinned.expectedEvaluations);
      pinned.rows.forEach((expectedRow, idx) => {
        expect(Object.is(runRes.front[idx]!.loss, expectedRow.loss)).toBe(true);
        expect(scalarCanonicalKey(runRes.front[idx]!.item)).toBe(expectedRow.key);
      });
    }
  });
});

describe('Row 1: earlyStop widened with (loss, complexity) predicate (#1650)', () => {
  it('stops when earlyStop.when(loss, complexity) matches a Pareto-front hall row (default generations: 1)', async () => {
    const seen: [number, number][] = [];
    const { progress, result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 200,
      earlyStop: {
        when: (loss, complexity) => {
          seen.push([loss, complexity]);
          return loss <= 1e-10 && complexity <= 5;
        },
      },
    });
    expect(result.stopReason).toBe('early-stop');
    expect(result.evaluations).toBeLessThan(120);
    expect(seen.length).toBeGreaterThan(0);
    expect(result.front.some((row) => row.loss <= 1e-10 && row.complexity <= 5)).toBe(true);
    // Final progress front matches returned result front.
    expect(progress[progress.length - 1]!.evaluations).toBe(result.evaluations);
  });

  it('does not stop early when loss meets threshold only at complexity above earlyStop.when bound', async () => {
    // On x^2 + x, loss <= 1e-10 is only achieved at complexity >= 5, never at complexity <= 3.
    const { result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 120,
      earlyStop: {
        when: (loss, complexity) => loss <= 1e-10 && complexity <= 3,
      },
    });
    expect(result.stopReason).toBe('max-evaluations');
    expect(result.evaluations).toBe(120);
    expect(result.front.some((row) => row.loss === 0 && row.complexity === 7)).toBe(true);
  });

  it('honours generations > 1 with earlyStop.when and defaults generations to 1 with loss alone', async () => {
    const lossOnly = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      maxEvaluations: 200,
      earlyStop: { loss: 1e-10 },
    });
    expect(lossOnly.result.stopReason).toBe('early-stop');
    expect(lossOnly.result.evaluations).toBe(27);

    const whenOne = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      maxEvaluations: 200,
      earlyStop: { when: (loss, complexity) => loss <= 1e-10 && complexity <= 7, generations: 1 },
    });
    const whenTwo = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      maxEvaluations: 200,
      earlyStop: { when: (loss, complexity) => loss <= 1e-10 && complexity <= 7, generations: 2 },
    });
    expect(whenOne.result.stopReason).toBe('early-stop');
    expect(whenTwo.result.stopReason).toBe('early-stop');
    expect(whenOne.result.evaluations).toBe(27);
    expect(whenTwo.result.evaluations).toBe(54);
  });

  it('combines loss and when with AND semantics on the same front row', async () => {
    // At generation 0 (populationSize: 8), complexity 1 has loss ~4.87 (passes complexity <= 5
    // but fails loss <= 1e-10). Both must hold on the same row.
    const { result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 200,
      earlyStop: {
        loss: 1e-10,
        when: (_loss, complexity) => complexity <= 5,
      },
    });
    expect(result.stopReason).toBe('early-stop');
    expect(result.evaluations).toBeGreaterThan(8);
    expect(result.front.some((row) => row.loss <= 1e-10 && row.complexity <= 5)).toBe(true);
  });

  it('requires strict true from when, snapshots earlyStop against caller mutation, and lets signal win', async () => {
    // Truthy non-boolean return does not trigger early stop.
    const truthyRes = await invokeRuntime(runScalarSearch, quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      maxEvaluations: 24,
      earlyStop: { when: () => 1 },
    });
    expect((truthyRes as ScalarSearchResult).stopReason).toBe('max-evaluations');

    // Mutating caller's earlyStop mid-run cannot alter the frozen snapshot.
    const mutableEarlyStop = {
      loss: -1,
      generations: 1,
      when: (_loss: number, _complexity: number) => false,
    };
    const gen = searchScalars(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      maxEvaluations: 24,
      earlyStop: mutableEarlyStop,
    });
    const first = await gen.next();
    expect(first.done).toBe(false);
    mutableEarlyStop.loss = 1e9;
    mutableEarlyStop.when = () => true;
    let step = await gen.next();
    while (!step.done) {
      step = await gen.next();
    }
    expect(step.value.stopReason).toBe('max-evaluations');
    expect(step.value.evaluations).toBe(24);

    // Signal abort wins over early-stop on the same between-generation check.
    const controller = new AbortController();
    const gen2 = searchScalars(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      maxEvaluations: 200,
      signal: controller.signal,
      earlyStop: { when: () => true },
    });
    const step1 = await gen2.next();
    expect(step1.done).toBe(false);
    controller.abort();
    const step2 = await gen2.next();
    expect(step2.done).toBe(true);
    if (step2.done) {
      expect(step2.value.stopReason).toBe('cancelled');
    }
  });

  it('validates earlyStop shape and field types before the first yield', async () => {
    const expectError = async (
      earlyStop: unknown,
      ErrorType: typeof RangeError | typeof TypeError
    ) => {
      await expect(
        invokeRuntime(runScalarSearch, quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          maxEvaluations: 10,
          earlyStop,
        })
      ).rejects.toThrow(ErrorType);
    };
    await expectError({}, RangeError);
    await expectError('now', RangeError);
    await expectError(null, RangeError);
    await expectError({ loss: 1e-6, unknown: 1 }, RangeError);
    await expectError({ loss: Number.NaN }, RangeError);
    await expectError({ loss: Number.POSITIVE_INFINITY }, RangeError);
    await expectError({ loss: '0.1' }, TypeError);
    await expectError({ when: 'loss < 0.1' }, TypeError);
    await expectError({ loss: 0.1, generations: 0 }, RangeError);
    await expectError({ loss: 0.1, generations: 1.5 }, RangeError);
    await expectError({ loss: 0.1, generations: '1' }, TypeError);
  });
});

describe('Row 2: iterations budget and max-iterations stopReason (#1650)', () => {
  it('runs (1 + iterations * cyclesPerGeneration) * populations * populationSize evals without maxEvaluations', async () => {
    const populations = 2;
    const populationSize = 6;
    const iterations = 4;
    const cyclesPerGeneration = 2;
    const expectedEvals = (1 + iterations * cyclesPerGeneration) * populations * populationSize;

    const byIterations = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(11),
      populations,
      populationSize,
      tournamentSize: 4,
      iterations,
      cyclesPerGeneration,
    });
    expect(byIterations.result.stopReason).toBe('max-iterations');
    expect(byIterations.result.evaluations).toBe(expectedEvals);
    expect(byIterations.progress).toHaveLength(1 + iterations);

    // Exact bit-identical equivalence with maxEvaluations set to the derived formula.
    const byEvals = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(11),
      populations,
      populationSize,
      tournamentSize: 4,
      maxEvaluations: expectedEvals,
      cyclesPerGeneration,
    });
    expect(byEvals.result.stopReason).toBe('max-evaluations');
    expect(byEvals.result.evaluations).toBe(expectedEvals);
    expect(trace(byIterations.progress)).toBe(trace(byEvals.progress));
  });

  it('resolves precedence cleanly with maxEvaluations and maxCandidates', async () => {
    // iterations binds before maxEvaluations
    const iterFirst = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      iterations: 2,
      maxEvaluations: 200,
    });
    expect(iterFirst.stopReason).toBe('max-iterations');
    expect(iterFirst.evaluations).toBe(24);

    // maxEvaluations binds before iterations
    const evalFirst = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      iterations: 20,
      maxEvaluations: 40,
    });
    expect(evalFirst.stopReason).toBe('max-evaluations');
    expect(evalFirst.evaluations).toBe(40);

    // maxCandidates binds before iterations (no maxEvaluations)
    const candFirst = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      iterations: 20,
      maxCandidates: 40,
    });
    expect(candFirst.stopReason).toBe('max-candidates');
    expect(candFirst.evaluations).toBe(40);

    // iterations binds before slack maxCandidates (no maxEvaluations)
    const iterOverCand = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      iterations: 2,
      maxCandidates: 200,
    });
    expect(iterOverCand.stopReason).toBe('max-iterations');
    expect(iterOverCand.evaluations).toBe(24);
  });

  it('rejects missing budget and invalid iterations or maxEvaluations types/ranges', async () => {
    // Neither maxEvaluations nor iterations
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
      })
    ).rejects.toThrow(RangeError);

    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(
        runScalarSearch(quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          iterations: bad,
        })
      ).rejects.toThrow(RangeError);
    }
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        iterations: '5',
      })
    ).rejects.toThrow(TypeError);
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: '50',
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('Row 3: constant parsimony coefficient (#1650)', () => {
  it('matches PySR cost = loss + parsimony * complexity in parsimonyKey, tournamentSelect, hall, and migration', () => {
    const simple = makeIndividual(X, 0.1, 1);
    const complex = makeIndividual(b.op('+', [X, X]), 0.05, 10);

    // PySR/SymbolicRegression.jl adaptive + constant parsimony formula in log space:
    // log(max(loss + parsimony * complexity, MIN_VALUE)) + scaling * share
    const p = 0.01;
    const share = 0.25;
    const scaling = 12;
    expect(parsimonyKey(simple, share, scaling, p)).toBeCloseTo(
      Math.log(0.1 + p * 1) + scaling * share,
      12
    );
    expect(parsimonyKey(complex, share, scaling, p)).toBeCloseTo(
      Math.log(0.05 + p * 10) + scaling * share,
      12
    );
    // Zero-loss individual with constant parsimony ranks by p * complexity, not MIN_VALUE.
    const zeroSimple = makeIndividual(X, 0, 1);
    const zeroComplex = makeIndividual(b.op('+', [X, X]), 0, 5);
    expect(parsimonyKey(zeroSimple, 0, 10, 0.02)).toBeCloseTo(Math.log(0.02), 12);
    expect(parsimonyKey(zeroComplex, 0, 10, 0.02)).toBeCloseTo(Math.log(0.1), 12);
    expect(parsimonyKey(zeroSimple, 0, 10, 0.02)).toBeLessThan(
      parsimonyKey(zeroComplex, 0, 10, 0.02)
    );
    // Infinite loss remains Infinity under constant parsimony.
    expect(parsimonyKey(makeIndividual(X, Number.POSITIVE_INFINITY, 1), 0, 10, 0.5)).toBe(
      Number.POSITIVE_INFINITY
    );

    // Tournament selection (tournamentP = 1 always picks best contestant):
    // Without parsimony: complex (0.05) beats simple (0.10).
    // With parsimony 0.01: simple (0.11) beats complex (0.15).
    const pop = [simple, complex];
    const winnerZero = tournamentSelect(pop, createSeededRng(3), 50, 1, undefined, 0);
    const winnerPenalized = tournamentSelect(pop, createSeededRng(3), 50, 1, undefined, 0.01);
    expect(winnerZero.key).toBe(complex.key);
    expect(winnerPenalized.key).toBe(simple.key);

    // Combined with adaptive parsimony (equal frequency shares):
    const freq = new ComplexityFrequency();
    freq.record(1);
    freq.record(10);
    const adaptiveWinner = tournamentSelect(
      pop,
      createSeededRng(3),
      50,
      1,
      { frequency: freq, scaling: 10 },
      0.01
    );
    expect(adaptiveWinner.key).toBe(simple.key);

    // HallOfFame same-key survival: `1 * x` (c=3, loss=0.09) vs `x` (c=1, loss=0.10) share canonical key.
    const padded = makeIndividual(b.op('*', [b.number(1), X]), 0.09, 3);
    const compact = makeIndividual(X, 0.1, 1);
    expect(padded.key).toBe(compact.key);

    const hallZero = hallFrontForTest([padded, compact], 0);
    expect(hallZero.front).toHaveLength(1);
    expect(hallZero.front[0]!.complexity).toBe(3);
    expect(hallZero.front[0]!.loss).toBe(0.09);

    // At parsimony = 0.01: compact cost = 0.11 < padded cost = 0.12 -> compact survives,
    // and reported ScoredCandidate.loss stays the exact raw loss (0.1), NOT 0.11!
    const hallPenalized = hallFrontForTest([padded, compact], 0.01);
    expect(hallPenalized.front).toHaveLength(1);
    expect(hallPenalized.front[0]!.complexity).toBe(1);
    expect(hallPenalized.front[0]!.loss).toBe(0.1);

    // Migration truncation respects constant parsimony ordering.
    const a: Island = {
      rng: createSeededRng(1),
      population: [
        makeIndividual(b.op('+', [X, b.number(1)]), 0.5, 3),
        makeIndividual(b.op('*', [X, b.number(2)]), 0.8, 3),
      ],
    };
    const donor: Island = {
      rng: createSeededRng(2),
      population: [simple, complex],
    };
    migrateIslands([a, donor], 1, createSeededRng(5), 0.01);
    // In island a after migration, simple (cost 0.11) ranks ahead of complex (cost 0.15).
    const keys = a.population.map((ind) => ind.key);
    if (keys.includes(simple.key) && keys.includes(complex.key)) {
      expect(keys.indexOf(simple.key)).toBeLessThan(keys.indexOf(complex.key));
    }
  });

  it('biases search evolution without altering reported ScoredCandidate.loss', async () => {
    const baseOpts = {
      grammar: hardGrammar,
      seed: 19,
      populationSize: 10,
      tournamentSize: 4,
      maxEvaluations: 160,
    } as const;

    const unpenalized = await runScalarSearch(hardProblem, { ...baseOpts, parsimony: 0 });
    const penalized = await runScalarSearch(hardProblem, { ...baseOpts, parsimony: 0.5 });
    const repeat = await runScalarSearch(hardProblem, { ...baseOpts, parsimony: 0.5 });

    // Constant parsimony changes the search trajectory and is bit-identically reproducible.
    expect(penalized.front.map((r) => scalarCanonicalKey(r.item))).not.toEqual(
      unpenalized.front.map((r) => scalarCanonicalKey(r.item))
    );
    expect(penalized.front.map((r) => scalarCanonicalKey(r.item))).toEqual(
      repeat.front.map((r) => scalarCanonicalKey(r.item))
    );

    // Every reported front row keeps its exact unpenalized residual loss.
    for (const row of penalized.front) {
      const exactRawLoss = l2Loss(row.item, xs, hardProblem.observed);
      expect(row.loss).toBeCloseTo(exactRawLoss, 12);
    }
  });

  it('validates parsimony before the first yield', async () => {
    for (const bad of [
      -0.001,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      await expect(
        runScalarSearch(quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          maxEvaluations: 20,
          parsimony: bad,
        })
      ).rejects.toThrow(RangeError);
    }
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: 20,
        parsimony: '0.1',
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('Row 4: complexityOf custom complexity function (#1650)', () => {
  it('routes hall, Pareto ordering, parsimony, and earlyStop.when through complexityOf', async () => {
    // Nonlinear depth-based complexity that static ScalarComplexityWeights cannot express.
    const depthScore = (node: ScalarNode): number => scalarDepth(node) * 10 + scalarSize(node);

    const { result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 120,
      complexityOf: depthScore,
    });
    expect(result.front.length).toBeGreaterThan(0);
    const complexities = result.front.map((row) => row.complexity);
    expect(complexities).toEqual([...complexities].sort((a, c) => a - c));
    for (const row of result.front) {
      expect(row.complexity).toBe(depthScore(row.item));
    }

    // Fractional custom complexity works cleanly on the Pareto front and in earlyStop.when.
    const fractional = (node: ScalarNode): number => 1.5 * scalarSize(node);
    const fracRun = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 120,
      complexityOf: fractional,
      earlyStop: {
        when: (loss, complexity) => loss <= 1e-10 && complexity <= 7.5,
      },
    });
    expect(fracRun.stopReason).toBe('early-stop');
    for (const row of fracRun.front) {
      expect(row.complexity).toBe(fractional(row.item));
    }
    expect(fracRun.front.some((row) => row.loss <= 1e-10 && row.complexity <= 7.5)).toBe(true);
  });

  it('affects adaptive parsimony deterministically without advancing options.rng', async () => {
    const rng = createSeededRng(7);
    const custom = (node: ScalarNode): number => scalarDepth(node) * 3;
    const baseOpts = {
      grammar: hardGrammar,
      populationSize: 8,
      tournamentSize: 4,
      populations: 2,
      maxEvaluations: 120,
    } as const;
    const plain = await collectSearch(hardProblem, { ...baseOpts, rng: createSeededRng(7) });
    const a = await collectSearch(hardProblem, { ...baseOpts, rng, complexityOf: custom });
    const c = await collectSearch(hardProblem, { ...baseOpts, rng, complexityOf: custom });

    expect(trace(a.progress)).not.toBe(trace(plain.progress));
    expect(trace(a.progress)).toBe(trace(c.progress));
    expect(rng.next()).toBe(createSeededRng(7).next());
  });

  it('normalizes -0 return value to 0 and rejects invalid complexityOf or conflict with complexityWeights', async () => {
    const negZeroRes = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      maxEvaluations: 8,
      complexityOf: () => -0,
    });
    expect(negZeroRes.front.length).toBeGreaterThan(0);
    expect(Object.is(negZeroRes.front[0]!.complexity, 0)).toBe(true);

    // Mutually exclusive with complexityWeights (even empty {}).
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: 10,
        complexityWeights: {},
        complexityOf: (n) => scalarSize(n),
      })
    ).rejects.toThrow(RangeError);

    // Non-function complexityOf throws TypeError before first yield.
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: 10,
        complexityOf: 42,
      })
    ).rejects.toThrow(TypeError);

    // Invalid return values from complexityOf throw clear errors.
    for (const badReturn of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1]) {
      await expect(
        runScalarSearch(quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          maxEvaluations: 8,
          complexityOf: () => badReturn,
        })
      ).rejects.toThrow(RangeError);
    }
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: 8,
        complexityOf: () => '3',
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('Row 5: cyclesPerGeneration before island migration (#1650)', () => {
  it('runs multiple offspring batches per generation and migrates only once per generation', async () => {
    const populations = 2;
    const populationSize = 6;
    const multiCycle = await collectSearch(hardProblem, {
      grammar: hardGrammar,
      rng: createSeededRng(17),
      populations,
      populationSize,
      tournamentSize: 3,
      fractionReplaced: 1,
      annealing: false,
      adaptiveParsimony: false,
      cyclesPerGeneration: 3,
      iterations: 2,
    });
    // Initial pop: 12. Gen 1 (3 cycles * 12): 48. Gen 2 (3 cycles * 12): 84.
    expect(multiCycle.progress.map((p) => p.evaluations)).toEqual([12, 48, 84]);
    expect(multiCycle.result.stopReason).toBe('max-iterations');
    expect(multiCycle.result.evaluations).toBe(84);

    // Same total evaluations (84) with cyclesPerGeneration: 1 migrates after every cycle
    // (6 migrations instead of 1) and yields 7 progress events instead of 3.
    const singleCycle = await collectSearch(hardProblem, {
      grammar: hardGrammar,
      rng: createSeededRng(17),
      populations,
      populationSize,
      tournamentSize: 3,
      fractionReplaced: 1,
      annealing: false,
      adaptiveParsimony: false,
      cyclesPerGeneration: 1,
      maxEvaluations: 84,
    });
    expect(singleCycle.progress.map((p) => p.evaluations)).toEqual([12, 24, 36, 48, 60, 72, 84]);
    expect(trace(multiCycle.progress)).not.toBe(trace(singleCycle.progress));

    // Deterministic repeat with cyclesPerGeneration: 3.
    const repeat = await collectSearch(hardProblem, {
      grammar: hardGrammar,
      rng: createSeededRng(17),
      populations,
      populationSize,
      tournamentSize: 3,
      fractionReplaced: 1,
      annealing: false,
      adaptiveParsimony: false,
      cyclesPerGeneration: 3,
      iterations: 2,
    });
    expect(trace(multiCycle.progress)).toBe(trace(repeat.progress));
  });

  it('caps evaluations cleanly mid-generation when maxEvaluations binds during a multi-cycle generation', async () => {
    const { progress, result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      cyclesPerGeneration: 4,
      maxEvaluations: 30,
    });
    expect(result.evaluations).toBe(30);
    expect(result.stopReason).toBe('max-evaluations');
    expect(progress.map((p) => p.evaluations)).toEqual([8, 30]);
  });

  it('validates cyclesPerGeneration before the first yield', async () => {
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(
        runScalarSearch(quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          maxEvaluations: 20,
          cyclesPerGeneration: bad,
        })
      ).rejects.toThrow(RangeError);
    }
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        maxEvaluations: 20,
        cyclesPerGeneration: '3',
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('Row 6: warmupMaxSize linear maxSize ramp (#1650)', () => {
  it('ramps effective maxSize linearly from min(3, maxSize) at gen 0 to grammar.maxSize over warmup generations', async () => {
    const warmupGenerations = 4;
    const startSize = 3;
    const targetSize = quadGrammar.maxSize; // 7
    const expectedCap = (g: number) =>
      g >= warmupGenerations
        ? targetSize
        : Math.floor(startSize + ((targetSize - startSize) * g) / warmupGenerations);
    // Expected caps: g=0 -> 3, g=1 -> 4, g=2 -> 5, g=3 -> 6, g>=4 -> 7.
    expect([0, 1, 2, 3, 4, 5].map(expectedCap)).toEqual([3, 4, 5, 6, 7, 7]);

    // Even with the size-7 planted law passed as a seed, generation 0 rejects trees > startSize (3).
    const { progress, result } = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      seeds: [plantedQuad],
      populationSize: 8,
      tournamentSize: 4,
      iterations: 12,
      warmupMaxSize: { generations: warmupGenerations },
    });

    expect(result.stopReason).toBe('max-iterations');
    expect(progress).toHaveLength(13);
    progress.forEach((event, gen) => {
      const cap = expectedCap(gen);
      for (const row of event.front) {
        expect(scalarSize(row.item)).toBeLessThanOrEqual(cap);
      }
    });
    // After warm-up finishes, the search grows trees strictly larger than startSize.
    const maxSeenFinal = Math.max(...result.front.map((row) => scalarSize(row.item)));
    expect(maxSeenFinal).toBeGreaterThan(startSize);
    expect(maxSeenFinal).toBeLessThanOrEqual(targetSize);
  });

  it('supports custom startSize, clamps default startSize when grammar.maxSize < 3, and snapshots against mutation', async () => {
    // Custom startSize: 1 forces generation 0 to contain only leaves (size 1).
    const fromOne = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      iterations: 6,
      warmupMaxSize: { generations: 3, startSize: 1 },
    });
    for (const row of fromOne.progress[0]!.front) {
      expect(scalarSize(row.item)).toBe(1);
    }

    // Custom startSize: 5 admits a size-5 seed at generation 0.
    const size5Seed = b.op('*', [b.op('+', [X, b.number(1)]), X]);
    expect(scalarSize(size5Seed)).toBe(5);
    const fromFive = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      seeds: [size5Seed],
      populationSize: 8,
      tournamentSize: 4,
      iterations: 2,
      warmupMaxSize: { generations: 2, startSize: 5 },
    });
    expect(
      fromFive.progress[0]!.front.some(
        (row) => scalarCanonicalKey(row.item) === scalarCanonicalKey(size5Seed)
      )
    ).toBe(true);

    // Small grammar (maxSize: 2 < 3): default startSize clamps to 2 cleanly.
    const smallGrammar: ScalarGrammar = {
      variables: ['x'],
      binary: [],
      unary: ['sin'],
      literals: [],
      maxSize: 2,
    };
    const smallRes = await runScalarSearch(quadProblem, {
      grammar: smallGrammar,
      seed: 7,
      populationSize: 4,
      iterations: 2,
      warmupMaxSize: { generations: 2 },
    });
    expect(smallRes.stopReason).toBe('max-iterations');
    for (const row of smallRes.front) {
      expect(scalarSize(row.item)).toBeLessThanOrEqual(2);
    }

    // Mutating caller's warmupMaxSize mid-run has no effect on the frozen snapshot.
    const mutableWarmup = { generations: 4, startSize: 3 };
    const gen = searchScalars(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      iterations: 6,
      warmupMaxSize: mutableWarmup,
    });
    const mutatedProgress: SearchProgress[] = [];
    let step = await gen.next();
    while (!step.done) {
      mutatedProgress.push(step.value);
      if (mutatedProgress.length === 1) {
        mutableWarmup.generations = 100;
        mutableWarmup.startSize = 1;
      }
      step = await gen.next();
    }
    const baseline = await collectSearch(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      populationSize: 8,
      tournamentSize: 4,
      iterations: 6,
      warmupMaxSize: { generations: 4, startSize: 3 },
    });
    expect(trace(mutatedProgress)).toBe(trace(baseline.progress));
  });

  it('validates warmupMaxSize shape, types, and bounds before the first yield', async () => {
    const expectErr = async (
      warmupMaxSize: unknown,
      ErrorType: typeof RangeError | typeof TypeError
    ) => {
      await expect(
        invokeRuntime(runScalarSearch, quadProblem, {
          grammar: quadGrammar,
          seed: 7,
          maxEvaluations: 20,
          warmupMaxSize,
        })
      ).rejects.toThrow(ErrorType);
    };
    await expectErr('fast', RangeError);
    await expectErr(null, RangeError);
    await expectErr({ generations: 2, endSize: 7 }, RangeError);
    await expectErr({ generations: 0 }, RangeError);
    await expectErr({ generations: -2 }, RangeError);
    await expectErr({ generations: 1.5 }, RangeError);
    await expectErr({ generations: Number.NaN }, RangeError);
    await expectErr({ generations: Number.POSITIVE_INFINITY }, RangeError);
    await expectErr({ generations: '3' }, TypeError);
    await expectErr({ generations: 2, startSize: 0 }, RangeError);
    await expectErr({ generations: 2, startSize: -1 }, RangeError);
    await expectErr({ generations: 2, startSize: 1.5 }, RangeError);
    await expectErr({ generations: 2, startSize: Number.NaN }, RangeError);
    await expectErr({ generations: 2, startSize: quadGrammar.maxSize + 1 }, RangeError);
    await expectErr({ generations: 2, startSize: '3' }, TypeError);
  });
});

describe('Combined integration of all 6 #1650 options via runScalarSearch', () => {
  it('composes iterations, cyclesPerGeneration, parsimony, complexityOf, warmupMaxSize, and earlyStop.when deterministically', async () => {
    const complexityOf = (node: ScalarNode): number => scalarDepth(node) + scalarSize(node);
    const opts = {
      grammar: quadGrammar,
      seed: 13,
      populations: 2,
      populationSize: 6,
      tournamentSize: 3,
      iterations: 6,
      cyclesPerGeneration: 2,
      parsimony: 0.01,
      complexityOf,
      warmupMaxSize: { generations: 3, startSize: 3 },
      earlyStop: {
        when: (loss: number, complexity: number) => loss <= 1e-12 && complexity <= 9,
        generations: 1,
      },
    } as const;

    const a = await runScalarSearch(quadProblem, opts);
    const c = await runScalarSearch(quadProblem, opts);

    expect(['early-stop', 'max-iterations']).toContain(a.stopReason);
    expect(a.stopReason).toBe(c.stopReason);
    expect(a.evaluations).toBe(c.evaluations);
    expect(a.front.map((r) => scalarCanonicalKey(r.item))).toEqual(
      c.front.map((r) => scalarCanonicalKey(r.item))
    );
    a.front.forEach((row, idx) => {
      expect(row.complexity).toBe(complexityOf(row.item));
      expect(Object.is(row.loss, c.front[idx]!.loss)).toBe(true);
      expect(row.loss).toBeCloseTo(l2Loss(row.item, xs, quadProblem.observed), 12);
    });
  });
});
