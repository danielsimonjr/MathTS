/**
 * End-to-end integration tests for symbolic regression losses, custom objectives,
 * lossReduction, soft dimensional penalty, and linear lossScale in `searchScalars` /
 * `runScalarSearch` (#1648, FN-SR-6).
 */
import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  createScalarBuilder,
  scalarCanonicalKey,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  compileScalar,
  dwdMarginLoss,
  epsilonInsLoss,
  expLoss,
  hingeLoss,
  huberLoss,
  l1EpsilonInsLoss,
  l1HingeLoss,
  l2EpsilonInsLoss,
  l2HingeLoss,
  l2MarginLoss,
  logCoshLoss,
  logitDistLoss,
  logitMarginLoss,
  lpDistLoss,
  modifiedHuberLoss,
  perceptronLoss,
  periodicLoss,
  quantileLoss,
  runScalarSearch,
  scoreFront,
  searchScalars,
  sigmoidLoss,
  smoothedL1HingeLoss,
  unitToRationalDimension,
  zeroOneLoss,
  type ScalarLossOption,
  type ScalarSearchProblem,
} from '../../../src/index.js';
import { parsimonyKey, type EvaluatedIndividual } from '../../../src/scalar/scalar-search.js';
import { invokeMethod, invokeRuntime } from '../../helpers/runtime-call.js';

const b = createScalarBuilder();
const X = b.symbol('x');

function linspace(n: number, lo: number, hi: number): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    out[i] = lo + ((hi - lo) * i) / (n - 1);
  }
  return out;
}

const xs = linspace(12, -2, 2);
const quadLaw = b.op('+', [b.op('*', [X, X]), X]);
const quadObserved = compileScalar(quadLaw, { variables: ['x'] }).evaluate([xs]).values;
const quadProblem: ScalarSearchProblem = {
  variables: ['x'],
  columns: [xs],
  observed: quadObserved,
};
const quadGrammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*', '^'],
  unary: [],
  literals: [1],
  maxSize: 7,
};

const clsX = new Float64Array([-3, -2, -1, -0.5, 0.5, 1, 2, 3]);
const clsY = new Float64Array([-1, -1, -1, -1, 1, 1, 1, 1]);
const clsProblem: ScalarSearchProblem = {
  variables: ['x'],
  columns: [clsX],
  observed: clsY,
};
const clsGrammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*'],
  unary: [],
  literals: [1],
  parameters: ['a'],
  maxSize: 5,
};

describe('searchScalars: all LossFunctions.jl distance & margin losses (#1648)', () => {
  it('runs searchScalars with every distance loss (string, spec object, and constructor)', async () => {
    const distanceLosses: ScalarLossOption[] = [
      'l2',
      'l1',
      'huber',
      { name: 'huber', delta: 0.5 },
      huberLoss(1.5),
      'lp',
      { name: 'lp', p: 1.5 },
      lpDistLoss(3),
      'epsilon-ins',
      epsilonInsLoss(0.25),
      'l1-epsilon-ins',
      l1EpsilonInsLoss(0.5),
      'l2-epsilon-ins',
      l2EpsilonInsLoss(0.25),
      'log-cosh',
      logCoshLoss(),
      'logit-dist',
      logitDistLoss(),
      'periodic',
      periodicLoss(2 * Math.PI),
      'quantile',
      { name: 'quantile', tau: 0.3 },
      quantileLoss(0.7),
    ];
    for (const loss of distanceLosses) {
      const res = await runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        loss,
        populationSize: 6,
        tournamentSize: 3,
        maxEvaluations: 12,
      });
      expect(res.front.length).toBeGreaterThan(0);
      expect(Number.isFinite(res.front[0]!.loss)).toBe(true);
    }
  });

  it('quantileLoss is asymmetric: tau=0.9 fits higher constant than tau=0.1', async () => {
    const n = 20;
    const xCol = linspace(n, 0, 1);
    const yCol = Float64Array.from({ length: n }, (_, i) => i + 1);
    const constGrammar: ScalarGrammar = {
      variables: ['x'],
      binary: [],
      unary: [],
      literals: [1],
      parameters: ['a'],
      maxSize: 1,
    };
    const constProblem: ScalarSearchProblem = {
      variables: ['x'],
      columns: [xCol],
      observed: yCol,
      parameters: ['a'],
    };
    const low = await runScalarSearch(constProblem, {
      grammar: constGrammar,
      seed: 3,
      loss: quantileLoss(0.1),
      optimizeProbability: 1,
      fit: { restarts: 0, maxIterations: 60 },
      seeds: [b.symbol('a')],
      maxEvaluations: 1,
    });
    const high = await runScalarSearch(constProblem, {
      grammar: constGrammar,
      seed: 3,
      loss: quantileLoss(0.9),
      optimizeProbability: 1,
      fit: { restarts: 0, maxIterations: 60 },
      seeds: [b.symbol('a')],
      maxEvaluations: 1,
    });
    expect(high.fittedParameters[0]![0]!).toBeGreaterThan(low.fittedParameters[0]![0]! + 10);
  });

  it('runs searchScalars with every margin loss and validates binary targets upfront', async () => {
    const marginLosses: ScalarLossOption[] = [
      'hinge',
      hingeLoss(),
      'l1-hinge',
      l1HingeLoss(),
      'l2-hinge',
      l2HingeLoss(),
      'smoothed-l1-hinge',
      { name: 'smoothed-l1-hinge', gamma: 2 },
      smoothedL1HingeLoss(0.5),
      'modified-huber',
      modifiedHuberLoss(),
      'perceptron',
      perceptronLoss(),
      'exp',
      expLoss(),
      'sigmoid',
      sigmoidLoss(),
      'dwd-margin',
      { name: 'dwd-margin', q: 2 },
      dwdMarginLoss(0.5),
      'l2-margin',
      l2MarginLoss(),
      'logit-margin',
      logitMarginLoss(),
      'zero-one',
      zeroOneLoss(),
    ];
    for (const loss of marginLosses) {
      const res = await runScalarSearch(clsProblem, {
        grammar: clsGrammar,
        seed: 5,
        loss,
        populationSize: 6,
        tournamentSize: 3,
        maxEvaluations: 12,
      });
      expect(res.front.length).toBeGreaterThan(0);
      expect(Number.isFinite(res.front[0]!.loss)).toBe(true);
    }

    // Any target not in {-1, +1} throws RangeError upfront before the first yield.
    const badProblem: ScalarSearchProblem = {
      variables: ['x'],
      columns: [clsX],
      observed: new Float64Array([-1, 0, -1, -1, 1, 1, 1, 1]),
    };
    for (const loss of ['hinge', 'dwd-margin', 'logit-margin', 'zero-one'] as const) {
      await expect(
        runScalarSearch(badProblem, {
          grammar: clsGrammar,
          seed: 5,
          loss,
          maxEvaluations: 5,
        })
      ).rejects.toThrow(RangeError);
    }
  });

  it('ZeroOneLoss forces Nelder-Mead refits in searchScalars and rejects lm/bfgs', async () => {
    const res = await runScalarSearch(clsProblem, {
      grammar: clsGrammar,
      seed: 11,
      loss: zeroOneLoss(),
      optimizeProbability: 1,
      fit: { initial: [-1], restarts: 2, maxIterations: 40 },
      seeds: [b.op('*', [b.symbol('a'), X])],
      maxEvaluations: 1,
    });
    expect(res.front[0]!.loss).toBe(0);
    expect(res.fittedParameters[0]![0]!).toBeGreaterThan(0);

    await expect(
      runScalarSearch(clsProblem, {
        grammar: clsGrammar,
        seed: 11,
        loss: 'zero-one',
        fit: { algorithm: 'bfgs' },
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(clsProblem, {
        grammar: clsGrammar,
        seed: 11,
        loss: 'zero-one',
        fit: { algorithm: 'lm' },
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
  });
});

describe('searchScalars: custom elementwise, lossFunction, and lossFunctionExpression (#1648)', () => {
  it('supports custom elementwise loss (pred, obs, w) => number in ranking and refitting', async () => {
    const customFn = (pred: number, obs: number, w: number) => w * Math.abs(pred - obs) ** 1.5;
    const weights = Float64Array.from({ length: xs.length }, (_, i) => (i === 0 ? 0 : 1 + (i % 3)));
    const expectedLoss = (tree: ScalarNode): number => {
      const vals = compileScalar(tree, { variables: ['x'] }).evaluate([xs]).values;
      let sum = 0;
      for (let i = 0; i < xs.length; i += 1) {
        if (weights[i]! === 0) continue;
        sum += customFn(vals[i]!, quadObserved[i]!, weights[i]!);
      }
      return sum;
    };

    const res = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      loss: customFn,
      rowWeights: weights,
      seeds: [X, quadLaw],
      maxEvaluations: 2,
    });
    const xRow = res.front.find((r) => scalarCanonicalKey(r.item) === scalarCanonicalKey(X))!;
    const lawRow = res.front.find(
      (r) => scalarCanonicalKey(r.item) === scalarCanonicalKey(quadLaw)
    )!;
    expect(Math.abs(xRow.loss - expectedLoss(X))).toBeLessThan(1e-12);
    expect(lawRow.loss).toBe(0);

    // Rejects parallel with a custom elementwise loss closure.
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        loss: customFn,
        parallel: { timeoutMs: 5000 },
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);

    // Non-number return throws TypeError.
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        loss: () => 'bad',
        seeds: [X],
        maxEvaluations: 1,
      })
    ).rejects.toThrow(TypeError);
  });

  it('supports full-objective lossFunction (node, dataset) => number with parameter refits', async () => {
    const seenNodes: ScalarNode[] = [];
    const linX = new Float64Array([1, 2, 3, 4]);
    const linY = new Float64Array([3, 6, 9, 12]);
    const linProblem: ScalarSearchProblem = {
      variables: ['x'],
      columns: [linX],
      observed: linY,
      parameters: ['a'],
    };
    const linGrammar: ScalarGrammar = {
      variables: ['x'],
      binary: ['*'],
      unary: [],
      literals: [1],
      parameters: ['a'],
      maxSize: 3,
    };
    const res = await runScalarSearch(linProblem, {
      grammar: linGrammar,
      seed: 9,
      optimizeProbability: 1,
      fit: { restarts: 0, maxIterations: 40 },
      seeds: [b.op('*', [b.symbol('a'), X])],
      maxEvaluations: 1,
      lossFunction(node, dataset) {
        seenNodes.push(node);
        const batch = dataset.evaluate();
        if (!batch.allValid) return Number.POSITIVE_INFINITY;
        let mse = 0;
        for (let i = 0; i < dataset.observed.length; i += 1) {
          const d = batch.values[i]! - dataset.observed[i]!;
          mse += d * d;
        }
        return mse / dataset.observed.length;
      },
    });
    expect(seenNodes.length).toBeGreaterThan(0);
    expect(res.front[0]!.loss).toBeLessThan(1e-10);
    expect(Math.abs(res.fittedParameters[0]![0]! - 3)).toBeLessThan(1e-5);
  });

  it('supports lossFunctionExpression (expression, dataset) => number with metadata and rejects invalid combos', async () => {
    let sawKey = '';
    let sawComplexity = -1;
    const res = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      seeds: [X, quadLaw],
      maxEvaluations: 2,
      lossFunctionExpression(expr, dataset) {
        if (scalarCanonicalKey(expr.node) === scalarCanonicalKey(quadLaw)) {
          sawKey = expr.canonicalKey;
          sawComplexity = expr.complexity;
        }
        const batch = expr.evaluate();
        if (!batch.allValid) return Number.POSITIVE_INFINITY;
        let sum = 0;
        for (let i = 0; i < dataset.observed.length; i += 1) {
          sum += Math.abs(batch.values[i]! - dataset.observed[i]!);
        }
        // Add a custom structural bonus/penalty based on expr.complexity
        return sum + 0.01 * expr.complexity;
      },
    });
    expect(sawKey).toBe(scalarCanonicalKey(quadLaw));
    expect(sawComplexity).toBe(5);
    const lawRow = res.front.find(
      (r) => scalarCanonicalKey(r.item) === scalarCanonicalKey(quadLaw)
    )!;
    expect(Math.abs(lawRow.loss - 0.05)).toBeLessThan(1e-12);

    // Rejects parallel with lossFunction / lossFunctionExpression.
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossFunction: () => 1,
        parallel: { timeoutMs: 5000 },
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossFunctionExpression: () => 1,
        parallel: { timeoutMs: 5000 },
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);

    // Rejects mutually exclusive loss options.
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossFunction: () => 1,
        lossFunctionExpression: () => 1,
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        loss: 'l1',
        lossFunction: () => 1,
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        loss: 'l2',
        lossFunctionExpression: () => 1,
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);

    // Non-function throws TypeError.
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossFunction: 'not-a-fn',
        maxEvaluations: 5,
      })
    ).rejects.toThrow(TypeError);
    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossFunctionExpression: 123,
        maxEvaluations: 5,
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('searchScalars: lossReduction sum vs mean (#1648)', () => {
  it('divides loss by active weight sum and scales cleanly with scoreFront and adaptiveParsimony', async () => {
    const weights = Float64Array.from({ length: xs.length }, (_, i) => (i === 0 ? 0 : 2));
    const totalWeight = (xs.length - 1) * 2;

    const sumRun = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      rowWeights: weights,
      lossReduction: 'sum',
      populations: 2,
      adaptiveParsimony: true,
      adaptiveParsimonyScaling: 500,
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 40,
    });
    const meanRun = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      rowWeights: weights,
      lossReduction: 'mean',
      populations: 2,
      adaptiveParsimony: true,
      adaptiveParsimonyScaling: 500,
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 40,
    });

    // Under constant parsimony = 0 and log-scale adaptive parsimony, constant scaling 1/W shifts log(loss)
    // identically across candidates, so the discovered front structures match and losses differ by 1/totalWeight.
    expect(meanRun.front.map((r) => scalarCanonicalKey(r.item))).toEqual(
      sumRun.front.map((r) => scalarCanonicalKey(r.item))
    );
    sumRun.front.forEach((row, i) => {
      const meanRow = meanRun.front[i]!;
      expect(Math.abs(meanRow.loss - row.loss / totalWeight)).toBeLessThanOrEqual(
        1e-12 * Math.max(1, row.loss)
      );
      // Log-scale scoreFront scores are scale-invariant!
      if (Number.isFinite(row.score!)) {
        expect(Math.abs(meanRow.score! - row.score!)).toBeLessThanOrEqual(1e-11);
      } else {
        expect(meanRow.score).toBe(row.score);
      }
    });

    // Linear-scale scoreFront scales by 1 / totalWeight!
    const sumLinear = scoreFront(sumRun.front, { lossScale: 'linear' });
    const meanLinear = scoreFront(meanRun.front, { lossScale: 'linear' });
    sumLinear.forEach((row, i) => {
      expect(Math.abs(meanLinear[i]!.score! - row.score! / totalWeight)).toBeLessThanOrEqual(
        1e-12 * Math.max(1, Math.abs(row.score!))
      );
    });

    await expect(
      invokeRuntime(runScalarSearch, quadProblem, {
        grammar: quadGrammar,
        seed: 7,
        lossReduction: 'median',
        maxEvaluations: 5,
      })
    ).rejects.toThrow(RangeError);
  });
});

describe('searchScalars: soft dimensional_constraint_penalty (#1648, row 5)', () => {
  const meter = unitToRationalDimension('m');
  const second = unitToRationalDimension('s');
  const speed = unitToRationalDimension('m/s');

  const dCol = linspace(8, 1, 8);
  const tCol = linspace(8, 1, 4);
  const vObs = Float64Array.from(dCol, (d, i) => d / tCol[i]!);
  const dimProblem: ScalarSearchProblem = {
    variables: ['d', 't'],
    columns: [dCol, tCol],
    observed: vObs,
  };
  const dimGrammar: ScalarGrammar = {
    variables: ['d', 't'],
    binary: ['+', '/'],
    unary: [],
    literals: [],
    maxSize: 3,
  };
  const validTree = b.op('/', [b.symbol('d'), b.symbol('t')]); // [m/s] -> matches target
  const violatingTree = b.symbol('d'); // [m] -> violates target [m/s]

  it('hard filter rejects violating tree, while dimensions.penalty keeps it with loss + penalty', async () => {
    const hardRes = await runScalarSearch(dimProblem, {
      grammar: dimGrammar,
      seed: 1,
      dimensions: {
        symbols: { d: meter, t: second },
        target: speed,
      },
      seeds: [violatingTree, validTree],
      maxEvaluations: 2,
    });
    expect(hardRes.front.map((r) => scalarCanonicalKey(r.item))).toEqual([
      scalarCanonicalKey(validTree),
    ]);

    const penalty = 1000;
    const softRes = await runScalarSearch(dimProblem, {
      grammar: dimGrammar,
      seed: 1,
      dimensions: {
        symbols: { d: meter, t: second },
        target: speed,
        penalty,
      },
      seeds: [violatingTree, validTree],
      maxEvaluations: 2,
    });
    // Both violatingTree (complexity 1) and validTree (complexity 3) enter the Pareto front!
    expect(softRes.front.map((r) => scalarCanonicalKey(r.item))).toEqual([
      scalarCanonicalKey(violatingTree),
      scalarCanonicalKey(validTree),
    ]);
    let rawViolatingLoss = 0;
    for (let i = 0; i < dCol.length; i += 1) {
      const diff = dCol[i]! - vObs[i]!;
      rawViolatingLoss += diff * diff;
    }
    expect(Math.abs(softRes.front[0]!.loss - (rawViolatingLoss + penalty))).toBeLessThan(1e-11);
    expect(softRes.front[1]!.loss).toBe(0);

    // Validation of dimensions.penalty
    await expect(
      runScalarSearch(dimProblem, {
        grammar: dimGrammar,
        seed: 1,
        dimensions: { symbols: { d: meter, t: second }, target: speed, penalty: -5 },
        maxEvaluations: 2,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      runScalarSearch(dimProblem, {
        grammar: dimGrammar,
        seed: 1,
        dimensions: { symbols: { d: meter, t: second }, target: speed, penalty: Number.NaN },
        maxEvaluations: 2,
      })
    ).rejects.toThrow(RangeError);
    await expect(
      invokeRuntime(runScalarSearch, dimProblem, {
        grammar: dimGrammar,
        seed: 1,
        dimensions: { symbols: { d: meter, t: second }, target: speed, penalty: '1000' },
        maxEvaluations: 2,
      })
    ).rejects.toThrow(TypeError);
  });
});

describe('searchScalars: lossScale log vs linear (#1648, row 20)', () => {
  it('exposes lossScale on searchScalars and computes PySR linear -dLoss/dComplexity scores', async () => {
    const linRes = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      maxEvaluations: 60,
      lossScale: 'linear',
      modelSelection: 'score',
    });
    expect(linRes.front.length).toBeGreaterThanOrEqual(2);
    expect(linRes.front[0]!.score).toBe(0);
    for (let i = 1; i < linRes.front.length; i += 1) {
      const prev = linRes.front[i - 1]!;
      const cur = linRes.front[i]!;
      const expected = (prev.loss - cur.loss) / (cur.complexity - prev.complexity);
      expect(cur.score).toBe(expected);
      expect(Number.isFinite(cur.score!)).toBe(true);
    }
    expect(linRes.selected).toBeDefined();

    // Negative losses (e.g., negative log-likelihood) work cleanly under lossScale: 'linear'
    // including with adaptiveParsimony enabled.
    const nllRes = await runScalarSearch(quadProblem, {
      grammar: quadGrammar,
      seed: 7,
      lossScale: 'linear',
      modelSelection: 'score',
      populations: 2,
      adaptiveParsimony: true,
      populationSize: 6,
      tournamentSize: 3,
      seeds: [X, quadLaw],
      maxEvaluations: 12,
      lossFunction(_node, dataset) {
        const batch = dataset.evaluate();
        if (!batch.allValid) return Number.POSITIVE_INFINITY;
        let sse = 0;
        for (let i = 0; i < dataset.observed.length; i += 1) {
          const d = batch.values[i]! - dataset.observed[i]!;
          sse += d * d;
        }
        // Negative log-likelihood offset into negative numbers
        return sse - 10;
      },
    });
    expect(nllRes.front.length).toBeGreaterThanOrEqual(2);
    expect(nllRes.front[nllRes.front.length - 1]!.loss).toBe(-10);
    expect(nllRes.front[0]!.score).toBe(0);
    expect(nllRes.front[1]!.score!).toBeGreaterThan(0);
    expect(Number.isFinite(nllRes.front[1]!.score!)).toBe(true);

    // parsimonyKey on linear scale preserves ordering of negative losses.
    const betterNeg: EvaluatedIndividual = {
      node: quadLaw,
      key: scalarCanonicalKey(quadLaw),
      loss: -10,
      complexity: 5,
      parameters: new Float64Array(0),
    };
    const worseNeg: EvaluatedIndividual = {
      node: X,
      key: scalarCanonicalKey(X),
      loss: -5,
      complexity: 1,
      parameters: new Float64Array(0),
    };
    expect(parsimonyKey(betterNeg, 0.1, 2, 0, 'linear')).toBeLessThan(
      parsimonyKey(worseNeg, 0.1, 2, 0, 'linear')
    );

    // Generator API also validates lossScale before first yield.
    const badGen = invokeRuntime(searchScalars, quadProblem, {
      grammar: quadGrammar,
      rng: createSeededRng(7),
      maxEvaluations: 5,
      lossScale: 'quadratic',
    });
    await expect(invokeMethod(badGen, 'next')).rejects.toThrow(RangeError);
  });
});
