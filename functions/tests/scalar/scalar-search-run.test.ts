import { invokeRuntime } from '../helpers/runtime-call.js';
import { describe, expect, it } from 'vitest';
import {
  createScalarBuilder,
  scalarCanonicalKey,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  compileScalar,
  runScalarSearch,
  searchScalars,
  selectFrontModel,
  type ScalarSearchOptions,
  type ScalarSearchRunOptions,
  type ScalarSearchProblem,
  type ScalarSearchResult,
} from '../../src/index.js';
import { namedScalarLossTerm } from '../../src/scalar/fit-scalar.js';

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

const quadGrammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*', '^'],
  unary: [],
  literals: [1],
  maxSize: 7,
};
const plantedQuad = b.op('+', [b.op('*', [X, X]), X]);
const xs = linspace(20, -1, 1);
const quadProblem: ScalarSearchProblem = {
  variables: ['x'],
  columns: [xs],
  observed: observedOf(plantedQuad, xs),
};
const quadRecordProblem = {
  variables: ['x'],
  columns: { x: xs },
  observed: quadProblem.observed,
};

const pinnedOptions = {
  grammar: quadGrammar,
  seed: 7,
  tournamentP: 0.982,
  populationSize: 8,
  tournamentSize: 4,
  maxEvaluations: 120,
} as const;

async function searchResult(
  problem: ScalarSearchProblem,
  options: ScalarSearchOptions
): Promise<ScalarSearchResult> {
  const gen = searchScalars(problem, options);
  let step = await gen.next();
  while (!step.done) {
    step = await gen.next();
  }
  return step.value;
}

function noisyObserved(clean: Float64Array, noiseSeed: number, amplitude: number): Float64Array {
  const rng = createSeededRng(noiseSeed);
  const out = new Float64Array(clean.length);
  for (let i = 0; i < clean.length; i += 1) {
    out[i] = clean[i] + (rng.next() - 0.5) * amplitude;
  }
  return out;
}

describe('runScalarSearch', () => {
  it('with seed 7 and the pin options returns the same front as searchScalars', async () => {
    const reference = await searchResult(quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      tournamentP: 0.982,
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 120,
    });
    const wrapped = await runScalarSearch(quadProblem, pinnedOptions);
    expect(wrapped.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      reference.front.map((row) => scalarCanonicalKey(row.item))
    );
    expect(wrapped.front.map((row) => row.complexity)).toEqual(
      reference.front.map((row) => row.complexity)
    );
    wrapped.front.forEach((row, i) => {
      expect(Object.is(row.loss, reference.front[i]!.loss)).toBe(true);
    });
    expect(wrapped.seed).toBe(7);
    expect(wrapped.stopReason).toBe(reference.stopReason);
    expect(wrapped.evaluations).toBe(reference.evaluations);
  });

  it('rejects seed and rng together and neither', async () => {
    await expect(
      runScalarSearch(quadProblem, {
        ...pinnedOptions,
        rng: createSeededRng(7),
      })
    ).rejects.toThrow(RangeError);
    const { seed: _seed, ...noRng } = pinnedOptions;
    await expect(runScalarSearch(quadProblem, noRng)).rejects.toThrow(RangeError);
  });

  it('two runs with the same seed match event for event', async () => {
    const a = await runScalarSearch(quadProblem, pinnedOptions);
    const c = await runScalarSearch(quadProblem, pinnedOptions);
    expect(a.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      c.front.map((row) => scalarCanonicalKey(row.item))
    );
    a.front.forEach((row, i) => {
      expect(Object.is(row.loss, c.front[i]!.loss)).toBe(true);
    });
  });

  it('accepts columns as a record keyed by variable name', async () => {
    const reference = await runScalarSearch(quadProblem, pinnedOptions);
    const fromRecord = await runScalarSearch(quadRecordProblem, pinnedOptions);
    expect(fromRecord.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      reference.front.map((row) => scalarCanonicalKey(row.item))
    );
    fromRecord.front.forEach((row, i) => {
      expect(Object.is(row.loss, reference.front[i]!.loss)).toBe(true);
    });
  });

  it('reads a columns record in variables order (asymmetric 3u + 2v target)', async () => {
    const U = b.symbol('u');
    const V = b.symbol('v');
    const us = linspace(10, 0, 1);
    const vs = linspace(10, -0.5, 0.5);
    const target = b.op('+', [b.op('*', [b.number(3), U]), b.op('*', [b.number(2), V])]);
    const observed = compileScalar(target, { variables: ['u', 'v'] }).evaluate([us, vs]).values;
    const twoVarGrammar: ScalarGrammar = {
      variables: ['u', 'v'],
      binary: ['+', '*'],
      unary: [],
      literals: [1, 2, 3],
      maxSize: 5,
    };
    const searchOpts = {
      grammar: twoVarGrammar,
      seed: 5,
      maxEvaluations: 80,
      populationSize: 8,
    };
    const fromArray = await runScalarSearch(
      { variables: ['u', 'v'], columns: [us, vs], observed },
      searchOpts
    );
    const fromRecord = await runScalarSearch(
      { variables: ['u', 'v'], columns: { u: us, v: vs }, observed },
      searchOpts
    );
    expect(fromRecord.front.map((row) => row.loss)).toEqual(fromArray.front.map((row) => row.loss));
    const swappedRecord = await runScalarSearch(
      { variables: ['u', 'v'], columns: { u: vs, v: us }, observed },
      searchOpts
    );
    expect(swappedRecord.front.map((row) => row.loss)).not.toEqual(
      fromRecord.front.map((row) => row.loss)
    );
  });

  it('accepts rng without seed and reproduces for the same stream', async () => {
    const { seed: _seed, ...withoutSeed } = pinnedOptions;
    const rngA = createSeededRng(11);
    const a = await runScalarSearch(quadProblem, { ...withoutSeed, rng: rngA });
    const rngB = createSeededRng(11);
    const b = await runScalarSearch(quadProblem, { ...withoutSeed, rng: rngB });
    expect(a.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      b.front.map((row) => scalarCanonicalKey(row.item))
    );
    a.front.forEach((row, i) => {
      expect(Object.is(row.loss, b.front[i]!.loss)).toBe(true);
    });
    expect(a.seed).toBe(11);
    expect(b.seed).toBe(11);
  });

  it('throws when the columns record is missing a variable', async () => {
    await expect(
      runScalarSearch({ ...quadRecordProblem, columns: {} }, pinnedOptions)
    ).rejects.toThrow(/no Float64Array for variable 'x'/);
  });

  it('throws when a record column has the wrong length', async () => {
    await expect(
      runScalarSearch({ ...quadRecordProblem, columns: { x: new Float64Array(3) } }, pinnedOptions)
    ).rejects.toThrow(RangeError);
  });

  it('throws when a record column is not a Float64Array', async () => {
    await expect(
      invokeRuntime(
        runScalarSearch,
        { ...quadRecordProblem, columns: { x: [1, 2, 3] } },
        pinnedOptions
      )
    ).rejects.toThrow(RangeError);
  });

  it('runs with empty variables and an empty record', async () => {
    const observed = new Float64Array([1, 2, 3]);
    const result = await runScalarSearch(
      { variables: [], columns: {}, observed },
      {
        grammar: { variables: [], binary: ['+'], unary: [], literals: [1, 2], maxSize: 3 },
        seed: 3,
        maxEvaluations: 10,
      }
    );
    expect(result.stopReason).toBe('max-evaluations');
    expect(result.evaluations).toBeGreaterThan(0);
  });
});

describe('bestLossFactor', () => {
  it('forwards to selectFrontModel so factor 1 and 1.5 can pick different rows', async () => {
    const noisyProblem = {
      ...quadProblem,
      observed: noisyObserved(quadProblem.observed, 7, 0.05),
    };
    const searchOpts = {
      ...pinnedOptions,
      modelSelection: 'best' as const,
    };
    const result = await runScalarSearch(noisyProblem, searchOpts);
    const at1 = selectFrontModel(result.front, 'best', { bestLossFactor: 1 });
    const at15 = selectFrontModel(result.front, 'best', { bestLossFactor: 1.5 });
    expect(at1).not.toBe(at15);

    const run1 = await runScalarSearch(noisyProblem, { ...searchOpts, bestLossFactor: 1 });
    const run15 = await runScalarSearch(noisyProblem, { ...searchOpts, bestLossFactor: 1.5 });
    expect(run1.selected).toBe(selectFrontModel(run1.front, 'best', { bestLossFactor: 1 }));
    expect(run15.selected).toBe(selectFrontModel(run15.front, 'best', { bestLossFactor: 1.5 }));
    expect(scalarCanonicalKey(run1.selected!.item)).toBe(scalarCanonicalKey(at1.item));
    expect(scalarCanonicalKey(run15.selected!.item)).toBe(scalarCanonicalKey(at15.item));
    expect(Object.is(run1.selected!.loss, at1.loss)).toBe(true);
    expect(Object.is(run15.selected!.loss, at15.loss)).toBe(true);
  });

  it('omitted bestLossFactor matches selectFrontModel with the default factor 1.5', async () => {
    const result = await runScalarSearch(quadProblem, {
      ...pinnedOptions,
      modelSelection: 'best',
    });
    const expected = selectFrontModel(result.front, 'best');
    expect(scalarCanonicalKey(result.selected!.item)).toBe(scalarCanonicalKey(expected.item));
    expect(Object.is(result.selected!.loss, expected.loss)).toBe(true);
  });

  it('is ignored without modelSelection', async () => {
    const without = await runScalarSearch(quadProblem, pinnedOptions);
    const withFactor = await runScalarSearch(quadProblem, {
      ...pinnedOptions,
      bestLossFactor: 1,
    });
    expect(without.selected).toBeUndefined();
    expect(withFactor.selected).toBeUndefined();
    expect(withFactor.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      without.front.map((row) => scalarCanonicalKey(row.item))
    );
  });

  it('throws on a non-finite factor before the search starts', async () => {
    for (const bestLossFactor of [Number.NaN, Number.POSITIVE_INFINITY, -Infinity]) {
      await expect(
        runScalarSearch(quadProblem, { ...pinnedOptions, bestLossFactor })
      ).rejects.toThrow(RangeError);
      await expect(
        runScalarSearch(quadProblem, {
          ...pinnedOptions,
          modelSelection: 'best',
          bestLossFactor,
        })
      ).rejects.toThrow(RangeError);
    }
    await expect(
      searchScalars(quadProblem, {
        grammar: quadGrammar,
        rng: createSeededRng(7),
        maxEvaluations: 10,
        bestLossFactor: Number.NaN,
      }).next()
    ).rejects.toThrow(RangeError);
  });
});

describe('runScalarSearch time limits and abort (#1600, BUG-42)', () => {
  const bigBudget = { ...pinnedOptions, maxEvaluations: 50_000_000 };

  it('AbortSignal.timeout(100) stops a long search with cancelled in under 2 s', async () => {
    const signal = AbortSignal.timeout(100);
    const started = performance.now();
    const result = await runScalarSearch(quadProblem, { ...bigBudget, signal });
    const elapsed = performance.now() - started;
    expect(result.stopReason).toBe('cancelled');
    expect(signal.aborted).toBe(true);
    expect(result.evaluations).toBeLessThan(50_000_000);
    expect(elapsed).toBeLessThan(2000);
  });

  it('maxWallClockMs stops near its budget with time-limit', async () => {
    const started = performance.now();
    const result = await runScalarSearch(quadProblem, { ...bigBudget, maxWallClockMs: 150 });
    const elapsed = performance.now() - started;
    expect(result.stopReason).toBe('time-limit');
    expect(elapsed).toBeGreaterThanOrEqual(150);
    expect(elapsed).toBeLessThan(2000);
  });

  it('rejects a non-positive or non-finite maxWallClockMs', async () => {
    for (const maxWallClockMs of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(
        runScalarSearch(quadProblem, { ...pinnedOptions, maxWallClockMs })
      ).rejects.toThrow(RangeError);
    }
  });

  it('a generous maxWallClockMs does not change the result', async () => {
    const plain = await runScalarSearch(quadProblem, pinnedOptions);
    const timed = await runScalarSearch(quadProblem, { ...pinnedOptions, maxWallClockMs: 600_000 });
    expect(timed.stopReason).toBe('max-evaluations');
    expect(timed.front.map((row) => row.loss)).toEqual(plain.front.map((row) => row.loss));
  });
});

describe('runScalarSearch option validation (#1600, BUG-44)', () => {
  it('throws RangeError naming every unknown key', async () => {
    const run = (extra: Record<string, unknown>) => {
      const options: ScalarSearchRunOptions = { ...pinnedOptions };
      return runScalarSearch(quadProblem, Object.assign(options, extra));
    };
    await expect(run({ timeoutInSeconds: 1 })).rejects.toThrow(
      /runScalarSearch: unknown option "timeoutInSeconds"/
    );
    const both = run({ timeoutInSeconds: 1, denoise: true });
    await expect(both).rejects.toThrow(RangeError);
    await expect(run({ timeoutInSeconds: 1, denoise: true })).rejects.toThrow(
      /"timeoutInSeconds", "denoise"/
    );
  });

  it('still accepts seed, rng and every documented key', async () => {
    await expect(runScalarSearch(quadProblem, pinnedOptions)).resolves.toBeDefined();
    const { seed: _seed, ...noSeed } = pinnedOptions;
    await expect(
      runScalarSearch(quadProblem, { ...noSeed, rng: createSeededRng(7), huberDelta: 2 })
    ).resolves.toBeDefined();
  });
});

describe('runScalarSearch is unchanged without the new options (#1600)', () => {
  it('seed 7 pin front is bit-identical to the pre-fix result', async () => {
    // Recorded from the pre-fix build (functions/dist before this change).
    const result = await runScalarSearch(quadProblem, pinnedOptions);
    expect(result.stopReason).toBe('max-evaluations');
    expect(result.evaluations).toBe(120);
    expect(result.front.map((row) => [row.complexity, row.loss])).toEqual([
      [1, 4.870097681877825],
      [5, 6.317050217590134e-32],
      [7, 0],
    ]);
    expect(result.front.map((row) => scalarCanonicalKey(row.item))).toEqual([
      '{"k":"s","v":"x"}',
      '{"k":"*","a":[{"k":"+","a":[{"k":"n","v":"1"},{"k":"s","v":"x"}]},{"k":"s","v":"x"}]}',
      '{"k":"+","a":[{"k":"^","b":{"k":"s","v":"x"},"e":{"k":"n","v":"2"}},{"k":"s","v":"x"}]}',
    ]);
  });
});

describe("loss 'huber' is the standard Huber loss (#1600, BUG-43)", () => {
  const residuals = [-3, -1, -0.5, 0.4, 2];
  // LossFunctions.jl HuberLoss(1): value(L, 0, a) = a^2/2 for |a| <= 1, |a| - 1/2 above:
  const huber1 = [2.5, 0.5, 0.125, 0.08000000000000002, 1.5];

  it('matches 0.5*a^2 and d*(|a| - d/2) with the default delta 1', () => {
    residuals.forEach((a, i) => {
      expect(namedScalarLossTerm('huber', a, 0, 1)).toBeCloseTo(huber1[i]!, 15);
      const expected = Math.abs(a) <= 1 ? 0.5 * a * a : Math.abs(a) - 0.5;
      expect(namedScalarLossTerm('huber', a, 0, 1)).toBe(expected);
    });
  });

  it('honours a custom huberDelta', () => {
    const d = 2;
    residuals.forEach((a) => {
      const expected = Math.abs(a) <= d ? 0.5 * a * a : d * (Math.abs(a) - d / 2);
      expect(namedScalarLossTerm('huber', a, 0, 1, d)).toBe(expected);
    });
  });

  it('the search reports the standard value, with the default and a custom delta', async () => {
    const lossFor = async (a: number, huberDelta?: number): Promise<number> => {
      const result = await runScalarSearch(
        { variables: ['x'], columns: [Float64Array.of(0)], observed: Float64Array.of(-a) },
        {
          grammar: { variables: ['x'], binary: [], unary: [], literals: [], maxSize: 1 },
          seed: 1,
          loss: 'huber',
          maxEvaluations: 1,
          seeds: [X],
          ...(huberDelta === undefined ? {} : { huberDelta }),
        }
      );
      return result.front[0]!.loss;
    };
    for (let i = 0; i < residuals.length; i += 1) {
      expect(await lossFor(residuals[i]!)).toBeCloseTo(huber1[i]!, 15);
    }
    expect(await lossFor(3, 2)).toBe(2 * (3 - 1));
    expect(await lossFor(0.5, 2)).toBe(0.125);
  });

  it('rejects a non-positive or non-finite huberDelta', async () => {
    for (const huberDelta of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(
        runScalarSearch(quadProblem, { ...pinnedOptions, loss: 'huber', huberDelta })
      ).rejects.toThrow(RangeError);
    }
  });
});
