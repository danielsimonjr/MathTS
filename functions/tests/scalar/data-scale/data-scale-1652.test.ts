/**
 * Row batches, denoising and feature selection of the symbolic regression (#1652).
 *
 * Oracle: scikit-learn 1.10.0, which PySR 2.7.3 calls for the last two; see
 * `data-scale-1652-ref.py`. A random forest cannot be equal bit by bit, so one tree on all
 * rows is compared exactly, and the forest by the mean of 20 reference forests and by the
 * selected features. The automatic batch sizes are those of the PySR documentation of
 * `batch_size`. Batches are compared with a search on all rows.
 */
import { describe, it, expect } from 'vitest';
import {
  AbstractPlugin,
  denoiseTarget,
  forestFeatureImportances,
  MultitargetSymbolicRegressor,
  runScalarSearch,
  selectKFeatures,
  SymbolicRegressor,
  type PluginSearchEvent,
  type ScalarSearchRunOptions,
} from '../../../src/index.js';
import { drawBatchRows, resolveBatchSize } from '../../../src/scalar/data-scale/row-batches.js';
import ref from './data-scale-1652-ref.json' with { type: 'json' };

const columnsOf = (values: readonly number[][]) => values.map((c) => Float64Array.from(c));

describe('batching and batch_size', () => {
  it('has the automatic sizes of PySR', () => {
    expect(
      [10, 1000, 1001, 4999, 5000, 49_999, 50_000].map((n) => resolveBatchSize({}, n))
    ).toEqual([10, 1000, 128, 128, 256, 256, 512]);
    expect(resolveBatchSize({ size: 70 }, 50)).toBe(50);
  });

  it('draws distinct rows, repeats them for a seed, and skips weight 0', () => {
    const batch = drawBatchRows(20, undefined, 100, 7, 3);
    expect(new Set(batch).size).toBe(20);
    expect(batch).toEqual(batch.toSorted((a, b) => a - b));
    expect(drawBatchRows(20, undefined, 100, 7, 3)).toEqual(batch);
    expect(drawBatchRows(20, undefined, 100, 7, 4)).not.toEqual(batch);
    const weights = Float64Array.from({ length: 100 }, (_, i) => (i % 4 === 0 ? 1 : 0));
    expect(drawBatchRows(20, weights, 100, 7, 3).every((row) => row % 4 === 0)).toBe(true);
    expect(drawBatchRows(30, weights, 100, 7, 3)).toHaveLength(25);
    // Every row is equally likely: 200 draws of 20 out of 100 give 40 each, sd 5.7.
    const counts = new Array<number>(100).fill(0);
    for (let g = 0; g < 200; g += 1) {
      for (const row of drawBatchRows(20, undefined, 100, 7, g)) counts[row]! += 1;
    }
    expect(Math.min(...counts)).toBeGreaterThan(40 - 5 * 5.7);
    expect(Math.max(...counts)).toBeLessThan(40 + 5 * 5.7);
  });

  const rows = 300;
  const x = Float64Array.from({ length: rows }, (_, i) => i / 50 - 3);
  const problem = {
    variables: ['x'],
    columns: [x],
    observed: x.map((v) => 2 * v * v + v),
  };
  const base = {
    grammar: { variables: ['x'], literals: [1, 2], binary: ['+', '*', '-'], unary: [], maxSize: 7 },
    seed: 7,
    maxEvaluations: 600,
  } satisfies ScalarSearchRunOptions;

  it('is the search without batches when the batch has every row', async () => {
    const plain = await runScalarSearch(problem, base);
    for (const batching of [{ size: rows }, { size: 10 * rows }, {}]) {
      const batched = await runScalarSearch(problem, { ...base, batching });
      expect(batched.front).toEqual(plain.front);
      expect(batched.evaluations).toBe(plain.evaluations);
    }
  });

  it('breeds on a batch and reports losses on all rows', async () => {
    const run = (extra: Partial<ScalarSearchRunOptions>) =>
      runScalarSearch(problem, { ...base, batching: { size: 25 }, ...extra });
    const { front, checkpoint } = await run({});
    for (const { item, loss } of front) {
      // The loss of the same tree in a search that does nothing but score it on all rows.
      const { front: alone } = await runScalarSearch(problem, {
        ...base,
        maxEvaluations: 1,
        populationSize: 1,
        seeds: [item],
      });
      expect(alone.map((entry) => entry.loss)).toEqual([loss]);
    }
    expect(front.at(-1)!.loss).toBeLessThan(1e-20);
    expect((await run({})).checkpoint).toEqual(checkpoint);

    // A resumed search draws the batches of the generations that are left.
    const whole = await run({ maxEvaluations: 1e6, iterations: 6 });
    const half = await run({ maxEvaluations: 1e6, iterations: 3 });
    const rest = await run({ maxEvaluations: 1e6, iterations: 6, resumeFrom: half.checkpoint });
    expect(rest.checkpoint).toEqual(whole.checkpoint);
  });

  it('scores the offspring on the batch only', async () => {
    // One row has an enormous weight in the loss. A child of a batch without it looks good.
    const observed = problem.observed.slice();
    observed[0] = 1e6;
    const seen: number[] = [];
    class Watch extends AbstractPlugin {
      readonly name = 'watch';
      override createHooks() {
        return {
          onMutationEnd: ({ child }: { readonly child?: { readonly loss: number } }) => {
            if (child !== undefined) seen.push(child.loss);
          },
        };
      }
      override onGenerationEnd({ populations }: PluginSearchEvent): void {
        expect(populations.flat().every(({ loss }) => loss > 1e6)).toBe(true);
      }
    }
    await runScalarSearch(
      { ...problem, observed },
      { ...base, batching: { size: 5 }, plugins: [new Watch()] }
    );
    expect(seen.some((loss) => loss < 1e5)).toBe(true);
  });

  it('works with row weights in SymbolicRegressor', async () => {
    const weights = x.map((_, i) => (i % 2 === 0 ? 1 : 0));
    const observed = problem.observed.map((y, i) => (i % 2 === 0 ? y : 1e9));
    const model = new SymbolicRegressor({
      grammar: base.grammar,
      seed: 7,
      maxEvaluations: 600,
      batching: { size: 30 },
    });
    await model.fit({ x }, observed, { rowWeights: weights });
    expect(model.getBest().loss).toBeLessThan(1e-20);
  });

  it('rejects a wrong size', async () => {
    for (const [size, error] of [
      [0, RangeError],
      [2.5, RangeError],
      [Number.NaN, RangeError],
      ['5', TypeError],
    ] as const) {
      await expect(
        runScalarSearch(problem, { ...base, batching: { size: size as number } })
      ).rejects.toThrow(error);
    }
  });
});

describe('denoise and Xresampled', () => {
  it.each(ref.processes.map((process, i) => [i, process] as const))(
    'finds the Gaussian process of scikit-learn (%i)',
    (_, expected) => {
      const columns = columnsOf(expected.X);
      const observed = Float64Array.from(expected.y);
      const smooth = denoiseTarget(columns, observed);
      expect(Math.abs(smooth.logMarginalLikelihood - expected.logLikelihood)).toBeLessThan(1e-9);
      expect(smooth.columns).toBe(columns);
      // The likelihood is flat at its maximum, so its last digits do not fix the
      // hyperparameters: measured differences up to 4e-7 here.
      const near = (actual: number, wanted: number) =>
        expect(Math.abs(actual - wanted)).toBeLessThan(1e-5 * Math.max(1, Math.abs(wanted)));
      smooth.lengthScales.forEach((value, i) => near(value, expected.lengthScales[i]!));
      near(smooth.noise, expected.noise);
      near(smooth.constant, expected.constant);
      smooth.observed.forEach((value, i) => near(value, expected.denoised[i]!));

      const resampled = columnsOf(expected.resampled);
      const at = denoiseTarget(columns, observed, { resampled });
      expect(at.columns).toBe(resampled);
      at.observed.forEach((value, i) => near(value, expected.denoisedResampled[i]!));
    }
  );

  it('rejects wrong data', () => {
    const x = Float64Array.of(1, 2, 3);
    expect(() => denoiseTarget([], x)).toThrow(RangeError);
    expect(() => denoiseTarget([new Float64Array(0)], new Float64Array(0))).toThrow(RangeError);
    expect(() => denoiseTarget([x], Float64Array.of(1, Number.NaN, 2))).toThrow(RangeError);
    expect(() => denoiseTarget([x], Float64Array.of(1, 2))).toThrow(RangeError);
    expect(() => denoiseTarget([[1, 2, 3]] as never, x)).toThrow(TypeError);
    expect(() => denoiseTarget([x], x, { resampled: [x, x] })).toThrow(RangeError);
    expect(() => denoiseTarget([x], x, { restarts: -1 })).toThrow(RangeError);
  });

  it('smooths the target of a SymbolicRegressor', async () => {
    const x = Float64Array.from({ length: 40 }, (_, i) => i / 10 - 2);
    const noise = x.map((_, i) => 0.2 * Math.sin(97 * i));
    const observed = x.map((v, i) => v * v + noise[i]!);
    const model = new SymbolicRegressor({
      grammar: { variables: ['x'], literals: [1], binary: ['+', '*'], unary: [], maxSize: 5 },
      seed: 7,
      maxEvaluations: 200,
      denoise: { restarts: 2 },
    });
    await model.fit({ x }, observed);
    const smooth = denoiseTarget([x], observed, { restarts: 2, seed: 7 });
    const square = model.equations().find(({ complexity }) => complexity === 3)!;
    const squares = (target: Float64Array) =>
      target.reduce((sum, y, i) => sum + (y - x[i]! * x[i]!) ** 2, 0);
    expect(square.loss).toBeCloseTo(squares(smooth.observed), 10);
    expect(squares(smooth.observed)).toBeLessThan(squares(observed) / 3);

    // On other points: the search runs on them.
    const resampled = [Float64Array.of(-1.5, -0.5, 0.5, 1.5)];
    await model.fit({ x }, observed, { resampled: { x: resampled[0]! } });
    const at = denoiseTarget([x], observed, { restarts: 2, seed: 7, resampled });
    const again = model.equations().find(({ complexity }) => complexity === 3)!;
    const expected = at.observed.reduce((sum, y, i) => sum + (y - resampled[0]![i]! ** 2) ** 2, 0);
    expect(again.loss).toBeCloseTo(expected, 10);

    const plain = new SymbolicRegressor({
      grammar: { variables: ['x'], binary: ['+'], unary: [], maxSize: 3 },
    });
    await expect(plain.fit({ x }, observed, { resampled: { x } })).rejects.toThrow(
      /needs the option denoise/
    );
  });
});

describe('select_k_features', () => {
  const columns = columnsOf(ref.features);
  const target = Float64Array.from(ref.target);

  it('has the tree importances of scikit-learn', () => {
    for (const [depth, expected] of Object.entries(ref.treeImportances)) {
      const actual = forestFeatureImportances(columns, target, {
        bootstrap: false,
        maxDepth: Number(depth),
      });
      actual.forEach((value, i) => expect(Math.abs(value - expected[i]!)).toBeLessThan(1e-12));
    }
  });

  it('has the forest importances of scikit-learn up to the random draws', () => {
    const actual = forestFeatureImportances(columns, target);
    expect(actual.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);
    // The reference forests differ from their mean by 0.02 (one standard deviation).
    actual.forEach((value, i) =>
      expect(Math.abs(value - ref.forestImportances[i]!)).toBeLessThan(0.08)
    );
    expect(forestFeatureImportances(columns, target)).toEqual(actual);
    expect(forestFeatureImportances(columns, target, { seed: 1 })).not.toEqual(actual);
  });

  it('selects the features that PySR selects', () => {
    for (const k of [1, 2, 6] as const) {
      expect(selectKFeatures(columns, target, k)).toEqual(ref.selected[k]);
    }
    expect(selectKFeatures(columns, target, 99)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(forestFeatureImportances(columns, new Float64Array(200))).toEqual(new Float64Array(6));
  });

  it('rejects wrong arguments', () => {
    expect(() => selectKFeatures(columns, target, 0)).toThrow(RangeError);
    expect(() => selectKFeatures(columns, target, 1.5)).toThrow(RangeError);
    expect(() => selectKFeatures([], target, 1)).toThrow(RangeError);
    expect(() => forestFeatureImportances(columns, target, { trees: 0 })).toThrow(RangeError);
    expect(() => forestFeatureImportances(columns, target, { maxDepth: 0 })).toThrow(RangeError);
    expect(() =>
      forestFeatureImportances(columns, target.with(3, Number.POSITIVE_INFINITY))
    ).toThrow(RangeError);
  });

  it('limits a SymbolicRegressor to the selected features', async () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    const data = Object.fromEntries(names.map((name, i) => [name, columns[i]!]));
    const model = new SymbolicRegressor({
      variables: names,
      binaryOperators: ['+', '*'],
      unaryOperators: [],
      maxSize: 7,
      seed: 7,
      maxEvaluations: 200,
      selectKFeatures: 2,
    });
    await model.fit(data, target);
    const used = new Set(
      model.equations().flatMap(({ equation }) => equation.match(/[a-f]\b/g) ?? [])
    );
    expect([...used].every((name) => name === 'b' || name === 'e')).toBe(true);
    // A prediction still takes every feature.
    expect(model.predict(data)).toHaveLength(200);

    // Each target of a model with several targets selects its own.
    const multi = new MultitargetSymbolicRegressor({
      variables: names,
      binaryOperators: ['+', '*'],
      unaryOperators: [],
      maxSize: 3,
      seed: 7,
      maxEvaluations: 60,
      selectKFeatures: 1,
    });
    await multi.fit(
      data,
      Array.from(target, (_, row) => [columns[0]![row]!, columns[3]![row]!])
    );
    expect(multi.getBest().map(({ equation }) => equation)).toEqual(['a', 'd']);
    expect(
      () => new SymbolicRegressor({ variables: names, selectKFeatures: 2, selectionMask: [true] })
    ).toThrow(/cannot be combined/);
  });
});
