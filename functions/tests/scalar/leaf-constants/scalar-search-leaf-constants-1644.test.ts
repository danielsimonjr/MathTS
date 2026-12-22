import { invokeRuntime } from '../../helpers/runtime-call.js';
import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  createScalarBuilder,
  forEachScalar,
  scalarCanonicalKey,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  compileScalar,
  runScalarSearch,
  searchScalars,
  unitToRationalDimension,
  type ScalarSearchProblem,
} from '../../../src/index.js';

const b = createScalarBuilder();

function collectNumbers(node: ScalarNode): number[] {
  const out: number[] = [];
  forEachScalar(node, (n) => {
    if (n.kind === 'number') {
      out.push(n.value);
    }
  });
  return out;
}

function makeCosQuadData(rows: number, noiseStd: number) {
  const rng = createSeededRng(20261221);
  const x0 = new Float64Array(rows);
  const x1 = new Float64Array(rows);
  const x2 = new Float64Array(rows);
  const x3 = new Float64Array(rows);
  const x4 = new Float64Array(rows);
  const clean = new Float64Array(rows);
  const observed = new Float64Array(rows);
  for (let i = 0; i < rows; i += 1) {
    x0[i] = -3 + 6 * rng.next();
    x1[i] = -3 + 6 * rng.next();
    x2[i] = -3 + 6 * rng.next();
    x3[i] = -3 + 6 * rng.next();
    x4[i] = -3 + 6 * rng.next();
    const y = x0[i]! * x0[i]! + 2.5071 * Math.cos(x3[i]!) - 0.3691;
    clean[i] = y;
    observed[i] = noiseStd === 0 ? y : y + noiseStd * rng.normal();
  }
  return {
    variables: ['x0', 'x1', 'x2', 'x3', 'x4'] as const,
    columns: [x0, x1, x2, x3, x4],
    clean,
    observed,
  };
}

describe("searchScalars fit.constants: 'all' per-leaf constant optimization (#1644)", () => {
  it('optimizes independent numeric literal leaves for x0^2 + 2.5071*cos(x3) - 0.3691', async () => {
    const data = makeCosQuadData(60, 0);
    const x0 = b.symbol('x0');
    const x3 = b.symbol('x3');
    // Two identical literal `1` leaves must be lifted into independent parameters.
    const seed = b.op('+', [
      b.op('+', [b.op('*', [x0, x0]), b.op('*', [b.number(1), b.call('cos', x3)])]),
      b.number(1),
    ]);
    const grammar: ScalarGrammar = {
      variables: data.variables,
      binary: ['+', '-', '*', '/'],
      unary: ['exp', 'cos', 'sqrt'],
      literals: [1],
      maxSize: 20,
    };
    const problem: ScalarSearchProblem = {
      variables: data.variables,
      columns: data.columns,
      observed: data.observed,
    };

    const namedRes = await runScalarSearch(problem, {
      grammar,
      seeds: [seed],
      seed: 7,
      populationSize: 4,
      tournamentSize: 2,
      optimizeProbability: 1,
      maxEvaluations: 4,
    });
    const allRes = await runScalarSearch(problem, {
      grammar,
      seeds: [seed],
      seed: 7,
      populationSize: 4,
      tournamentSize: 2,
      optimizeProbability: 1,
      maxEvaluations: 4,
      fit: { constants: 'all', restarts: 1, maxIterations: 12 },
    });

    const namedBest = namedRes.front.reduce((best, r) => (r.loss < best.loss ? r : best));
    const allBest = allRes.front.reduce((best, r) => (r.loss < best.loss ? r : best));

    // Default ('named') never fits literal leaves when there are no named parameters.
    expect(namedBest.loss).toBeGreaterThan(100);
    // With constants: 'all', both literals fit independently to 2.5071 and -0.3691.
    expect(allBest.loss).toBeLessThan(1e-20);
    const nums = collectNumbers(allBest.item).sort((a, c) => a - c);
    expect(nums).toHaveLength(2);
    expect(Math.abs(nums[0]! - -0.3691)).toBeLessThan(1e-9);
    expect(Math.abs(nums[1]! - 2.5071)).toBeLessThan(1e-9);
    // Recompiling the returned tree reproduces the reported loss with no named params.
    const batch = compileScalar(allBest.item, { variables: data.variables }).evaluate(data.columns);
    let sse = 0;
    for (let i = 0; i < data.observed.length; i += 1) {
      sse += (batch.values[i]! - data.observed[i]!) ** 2;
    }
    expect(sse).toBeLessThan(1e-20);
  });

  it('fits cos and offset literals in x0^2 + 1*cos(x3) - 1 even with ^ and negative x0', async () => {
    const data = makeCosQuadData(60, 0);
    const x0 = b.symbol('x0');
    const x3 = b.symbol('x3');
    const seed = b.op('-', [
      b.op('+', [b.op('^', [x0, b.number(2)]), b.op('*', [b.number(1), b.call('cos', x3)])]),
      b.number(1),
    ]);
    const grammar: ScalarGrammar = {
      variables: data.variables,
      binary: ['+', '-', '*', '^'],
      unary: ['cos'],
      literals: [1, 2],
      maxSize: 15,
    };
    const res = await runScalarSearch(
      { variables: data.variables, columns: data.columns, observed: data.observed },
      {
        grammar,
        seeds: [seed],
        seed: 5,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 0, maxIterations: 10 },
      }
    );
    expect(res.front).toHaveLength(1);
    expect(res.front[0]!.loss).toBeLessThan(1e-20);
    const nums = collectNumbers(res.front[0]!.item).sort((a, c) => a - c);
    expect(nums).toHaveLength(3);
    expect(Math.abs(nums[0]! - 0.3691)).toBeLessThan(1e-9);
    expect(Math.abs(nums[1]! - 2)).toBeLessThan(1e-12);
    expect(Math.abs(nums[2]! - 2.5071)).toBeLessThan(1e-9);
  });

  it('optimizes exponent literal on strictly positive domain (x^1.5 -> x^2)', async () => {
    const xs = new Float64Array([0.5, 1, 1.5, 2, 2.5, 3]);
    const ys = new Float64Array(xs.length);
    for (let i = 0; i < xs.length; i += 1) {
      ys[i] = xs[i]! ** 2;
    }
    const seed = b.op('^', [b.symbol('x'), b.number(1.5)]);
    const res = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ys },
      {
        grammar: { variables: ['x'], binary: ['^'], unary: [], literals: [1], maxSize: 5 },
        seeds: [seed],
        seed: 3,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 0, maxIterations: 20 },
      }
    );
    expect(res.front[0]!.loss).toBeLessThan(1e-20);
    expect(Math.abs(collectNumbers(res.front[0]!.item)[0]! - 2)).toBeLessThan(1e-9);
  });

  it('recovers noisy cos_quad_noisy coefficients accurately under constants: all', async () => {
    const data = makeCosQuadData(100, 0.1);
    const x0 = b.symbol('x0');
    const x3 = b.symbol('x3');
    const seed = b.op('+', [
      b.op('+', [b.op('*', [x0, x0]), b.op('*', [b.number(1), b.call('cos', x3)])]),
      b.number(-1),
    ]);
    const res = await runScalarSearch(
      { variables: data.variables, columns: data.columns, observed: data.observed },
      {
        grammar: {
          variables: data.variables,
          binary: ['+', '-', '*', '/'],
          unary: ['exp', 'cos', 'sqrt'],
          literals: [1],
          maxSize: 20,
        },
        seeds: [seed],
        seed: 7,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 1, maxIterations: 15, maxEvaluations: 40 },
      }
    );
    const mse = res.front[0]!.loss / data.observed.length;
    expect(mse).toBeLessThan(0.02);
    const nums = collectNumbers(res.front[0]!.item).sort((a, c) => a - c);
    expect(Math.abs(nums[0]! - -0.3691)).toBeLessThan(0.08);
    expect(Math.abs(nums[1]! - 2.5071)).toBeLessThan(0.08);
  });

  it('preserves shared named parameters while independently optimizing numeric leaves and avoiding __c0 collisions', async () => {
    const n = 20;
    // Deliberately include variable named __c0 and named param __c1 to test collision avoidance.
    const c0Var = new Float64Array(n);
    const yVar = new Float64Array(n);
    const obs = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      c0Var[i] = -2 + (4 * i) / (n - 1);
      yVar[i] = Math.cos(i * 0.4);
      // Planted: 3.5 * __c0 + 3.5 * y + (-1.25) * y^2 + 4.75
      obs[i] = 3.5 * c0Var[i]! + 3.5 * yVar[i]! + -1.25 * yVar[i]! * yVar[i]! + 4.75;
    }
    const pSym = b.symbol('__c1');
    const v0 = b.symbol('__c0');
    const vy = b.symbol('y');
    // Named parameter __c1 is shared twice; two numeric `1` leaves must fit independently.
    const seed = b.op('+', [
      b.op('+', [b.op('*', [pSym, v0]), b.op('*', [pSym, vy])]),
      b.op('+', [b.op('*', [b.number(1), b.op('*', [vy, vy])]), b.number(1)]),
    ]);
    const res = await runScalarSearch(
      { variables: ['__c0', 'y'], columns: [c0Var, yVar], observed: obs, parameters: ['__c1'] },
      {
        grammar: {
          variables: ['__c0', 'y'],
          parameters: ['__c1'],
          binary: ['+', '*'],
          unary: [],
          literals: [1],
          maxSize: 19,
        },
        seeds: [seed],
        seed: 9,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 0, maxIterations: 12 },
      }
    );

    expect(res.parameterNames).toEqual(['__c1']);
    expect(res.front[0]!.loss).toBeLessThan(1e-20);
    expect(Math.abs(res.fittedParameters[0]![0]! - 3.5)).toBeLessThan(1e-9);
    const nums = collectNumbers(res.front[0]!.item).sort((a, c) => a - c);
    expect(nums).toHaveLength(2);
    expect(Math.abs(nums[0]! - -1.25)).toBeLessThan(1e-9);
    expect(Math.abs(nums[1]! - 4.75)).toBeLessThan(1e-9);
  });

  it('handles trees with 0 numeric leaves (no-op without params, still fits named params)', async () => {
    const xs = new Float64Array([1, 2, 3, 4]);
    const ys = new Float64Array([3, 6, 9, 12]);
    // No named params, no numeric leaves -> clean no-op
    const noParams = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ys },
      {
        grammar: { variables: ['x'], binary: ['+'], unary: [], literals: [], maxSize: 3 },
        seeds: [b.symbol('x')],
        seed: 1,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all' },
      }
    );
    expect(scalarCanonicalKey(noParams.front[0]!.item)).toBe(scalarCanonicalKey(b.symbol('x')));

    // Named param only, 0 numeric leaves -> refits named param
    const withParam = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ys, parameters: ['a'] },
      {
        grammar: {
          variables: ['x'],
          parameters: ['a'],
          binary: ['*'],
          unary: [],
          literals: [],
          maxSize: 3,
        },
        seeds: [b.op('*', [b.symbol('a'), b.symbol('x')])],
        seed: 1,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 0 },
      }
    );
    expect(withParam.front[0]!.loss).toBeLessThan(1e-20);
    expect(Math.abs(withParam.fittedParameters[0]![0]! - 3)).toBeLessThan(1e-9);
  });

  it('enforces fit.bounds on named parameters while fitting numeric leaves freely', async () => {
    const xs = new Float64Array([1, 2, 3, 4, 5]);
    const seed = b.op('+', [b.op('*', [b.symbol('a'), b.symbol('x')]), b.number(1)]);
    const grammar: ScalarGrammar = {
      variables: ['x'],
      parameters: ['a'],
      binary: ['+', '*'],
      unary: [],
      literals: [1],
      maxSize: 5,
    };

    // Named param `a` is bounded to [0, 1] (planted 0.75 inside bound), while the
    // numeric leaf is unbounded and must freely recover 5.25 outside [0, 1].
    const ysInterior = xs.map((x) => 0.75 * x + 5.25);
    const resInterior = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ysInterior, parameters: ['a'] },
      {
        grammar,
        seeds: [seed],
        seed: 4,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', initial: [0.5], bounds: [[0, 1]], restarts: 0, maxIterations: 20 },
      }
    );
    expect(resInterior.front[0]!.loss).toBeLessThan(1e-16);
    expect(Math.abs(resInterior.fittedParameters[0]![0]! - 0.75)).toBeLessThan(1e-8);
    expect(Math.abs(collectNumbers(resInterior.front[0]!.item)[0]! - 5.25)).toBeLessThan(1e-8);

    // Active bound: planted slope 2 exceeds [0, 1], so `a` stays clamped in [0, 1]
    // while the lifted leaf still moves well outside [0, 1] to cut loss.
    const ysActive = xs.map((x) => 2 * x + 5);
    const resActive = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ysActive, parameters: ['a'] },
      {
        grammar,
        seeds: [seed],
        seed: 4,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', bounds: [[0, 1]], restarts: 0, maxIterations: 20 },
      }
    );
    expect(resActive.fittedParameters[0]![0]!).toBeGreaterThanOrEqual(0);
    expect(resActive.fittedParameters[0]![0]!).toBeLessThanOrEqual(1);
    expect(collectNumbers(resActive.front[0]!.item)[0]!).toBeGreaterThan(4);
  });

  it('respects grammar.admit and SI dimensions when writing fitted leaf values back', async () => {
    const xs = new Float64Array([1, 2, 3, 4]);
    const ys = new Float64Array([-3, -6, -9, -12]);
    const seed = b.op('*', [b.number(1), b.symbol('x')]);
    // Admit rejects negative numeric leaves, so refit to -3 must be discarded.
    const admitRes = await runScalarSearch(
      { variables: ['x'], columns: [xs], observed: ys },
      {
        grammar: {
          variables: ['x'],
          binary: ['*'],
          unary: [],
          literals: [1],
          maxSize: 3,
          admit: (node) => collectNumbers(node).every((v) => v >= 0),
        },
        seeds: [seed],
        seed: 2,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        fit: { constants: 'all', restarts: 0 },
      }
    );
    expect(collectNumbers(admitRes.front[0]!.item).every((v) => v >= 0)).toBe(true);

    // Dimensions interaction: 1 * m * v^2 with noisy kinetic energy target keeps v^2 valid
    // and fits the dimensionless leading constant to ~0.5.
    const rng = createSeededRng(99);
    const mCol = new Float64Array(20);
    const vCol = new Float64Array(20);
    const eObs = new Float64Array(20);
    for (let i = 0; i < 20; i += 1) {
      mCol[i] = 1 + 0.5 * i;
      vCol[i] = 1 + 0.3 * i;
      eObs[i] = 0.5 * mCol[i]! * vCol[i]! * vCol[i]! + 0.01 * rng.normal();
    }
    const keSeed = b.op('*', [
      b.number(1),
      b.op('*', [b.symbol('m'), b.op('^', [b.symbol('v'), b.number(2)])]),
    ]);
    const dimRes = await runScalarSearch(
      { variables: ['m', 'v'], columns: [mCol, vCol], observed: eObs },
      {
        grammar: {
          variables: ['m', 'v'],
          binary: ['*', '^'],
          unary: [],
          literals: [1, 2],
          maxSize: 7,
        },
        seeds: [keSeed],
        seed: 6,
        populationSize: 1,
        tournamentSize: 1,
        optimizeProbability: 1,
        maxEvaluations: 1,
        dimensions: {
          symbols: {
            m: unitToRationalDimension('kg'),
            v: unitToRationalDimension('m/s'),
          },
          target: unitToRationalDimension('J'),
        },
        fit: { constants: 'all', restarts: 0, maxIterations: 15 },
      }
    );
    expect(dimRes.front).toHaveLength(1);
    const dimNums = collectNumbers(dimRes.front[0]!.item).sort((a, c) => a - c);
    expect(Math.abs(dimNums[0]! - 0.5)).toBeLessThan(1e-2);
    expect(dimNums[1]!).toBe(2);
  });

  it('forwards fit.maxEvaluations and reproduces bit-identically with constants: all', async () => {
    const data = makeCosQuadData(40, 0);
    const seed = b.op('+', [
      b.op('+', [
        b.op('*', [b.symbol('x0'), b.symbol('x0')]),
        b.op('*', [b.number(1), b.call('cos', b.symbol('x3'))]),
      ]),
      b.number(1),
    ]);
    const grammar: ScalarGrammar = {
      variables: data.variables,
      binary: ['+', '-', '*'],
      unary: ['cos'],
      literals: [1],
      maxSize: 15,
    };
    const problem: ScalarSearchProblem = {
      variables: data.variables,
      columns: data.columns,
      observed: data.observed,
    };

    // With maxEvaluations: 1, refit cannot move off the start (1, 1).
    const cap1 = await runScalarSearch(problem, {
      grammar,
      seeds: [seed],
      seed: 7,
      populationSize: 1,
      tournamentSize: 1,
      optimizeProbability: 1,
      maxEvaluations: 1,
      fit: { constants: 'all', restarts: 2, maxIterations: 20, maxEvaluations: 1 },
    });
    expect(collectNumbers(cap1.front[0]!.item)).toEqual([1, 1]);

    // Deterministic reproducibility across two runs with fit.constants: 'all' and fit.maxEvaluations.
    const opts = {
      grammar,
      seeds: [seed],
      seed: 13,
      populationSize: 6,
      tournamentSize: 3,
      optimizeProbability: 0.5,
      maxEvaluations: 18,
      fit: { constants: 'all' as const, restarts: 1, maxIterations: 8, maxEvaluations: 15 },
    };
    const r1 = await runScalarSearch(problem, opts);
    const r2 = await runScalarSearch(problem, opts);
    expect(r1.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      r2.front.map((row) => scalarCanonicalKey(row.item))
    );
    r1.front.forEach((row, idx) => {
      expect(Object.is(row.loss, r2.front[idx]!.loss)).toBe(true);
    });
  });

  it("default fit.constants ('named') and explicit 'named' leave the seed-7 pin bit-identical", async () => {
    const xs = new Float64Array(20);
    for (let i = 0; i < 20; i += 1) {
      xs[i] = -1 + (2 * i) / 19;
    }
    const X = b.symbol('x');
    const observed = compileScalar(b.op('+', [b.op('*', [X, X]), X]), {
      variables: ['x'],
    }).evaluate([xs]).values;
    const problem: ScalarSearchProblem = { variables: ['x'], columns: [xs], observed };
    const grammar: ScalarGrammar = {
      variables: ['x'],
      binary: ['+', '*', '^'],
      unary: [],
      literals: [1],
      maxSize: 7,
    };
    const baseOpts = {
      grammar,
      seed: 7,
      populationSize: 8,
      tournamentSize: 4,
      tournamentP: 0.982,
      maxEvaluations: 120,
    };
    const omitted = await runScalarSearch(problem, baseOpts);
    const explicitNamed = await runScalarSearch(problem, {
      ...baseOpts,
      fit: { constants: 'named' },
    });
    expect(explicitNamed.front.map((r) => scalarCanonicalKey(r.item))).toEqual(
      omitted.front.map((r) => scalarCanonicalKey(r.item))
    );
    explicitNamed.front.forEach((row, i) => {
      expect(Object.is(row.loss, omitted.front[i]!.loss)).toBe(true);
    });
  });

  it('validates fit.constants and fit.maxEvaluations before the first yield', async () => {
    const xs = new Float64Array([1, 2, 3]);
    const problem: ScalarSearchProblem = { variables: ['x'], columns: [xs], observed: xs };
    const grammar: ScalarGrammar = {
      variables: ['x'],
      binary: ['+'],
      unary: [],
      literals: [1],
      maxSize: 3,
    };
    const base = { grammar, rng: createSeededRng(1), maxEvaluations: 5 };

    for (const badConstants of ['leaves', 'none', '', 123, true, null, {}]) {
      await expect(
        invokeRuntime(
          (p: ScalarSearchProblem, o: unknown) =>
            searchScalars(p, o as Parameters<typeof searchScalars>[1]).next(),
          problem,
          { ...base, fit: { constants: badConstants } }
        )
      ).rejects.toThrow(TypeError);
    }

    for (const badType of ['10', null, {}, true]) {
      await expect(
        invokeRuntime(
          (p: ScalarSearchProblem, o: unknown) =>
            searchScalars(p, o as Parameters<typeof searchScalars>[1]).next(),
          problem,
          { ...base, fit: { maxEvaluations: badType } }
        )
      ).rejects.toThrow(TypeError);
    }

    for (const badNum of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, -Infinity]) {
      await expect(
        searchScalars(problem, { ...base, fit: { maxEvaluations: badNum } }).next()
      ).rejects.toThrow(RangeError);
    }
  });
});
