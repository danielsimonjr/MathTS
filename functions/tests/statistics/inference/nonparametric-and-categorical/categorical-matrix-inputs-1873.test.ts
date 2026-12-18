import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../../dist/index.js';

const row = (x: number[]) => math.sparse([x]);
const column = (x: number[]) => DenseMatrix.fromArray(x.map((v) => [v]));

for (const [name, expected] of [
  ['gTest', 2 * (12 * Math.log(1.2) + 8 * Math.log(0.8))],
  ['powerDivergence', 0.8],
] as const) {
  it(name + ' computes divergence with mixed vector representations', () => {
    const x = row([12, 8]),
      y = column([10, 10]);
    for (const result of [math[name](x, y), math.evaluate(name + '(x,y)', { x, y })]) {
      expect(result).toMatchObject({ statistic: expect.closeTo(expected, 13) });
    }
  });
}

it('returns the pooled two-sample z statistic with row and column matrices', () => {
  const x = row([6, 14]),
    y = column([10, 20]);
  const z = (0.6 - 0.7) / Math.sqrt((2 / 3) * (1 / 3) * (1 / 10 + 1 / 20));
  for (const out of [math.proportionZTest(x, y), math.evaluate('proportionZTest(x,y)', { x, y })]) {
    expect(out).toMatchObject({
      statistic: expect.closeTo(z, 12),
      pValue: expect.closeTo(0.5838824208, 9),
    });
  }
});

it('counts runs and signs in numeric and boolean sequences', () => {
  const x = column([1, 2, 4, 3, 5, 9, 8, 6, 7, 10]);
  for (const result of [math.runsTest(x), math.evaluate('runsTest(x)', { x })]) {
    expect(result).toMatchObject({ runs: 2, z: expect.closeTo(-2.683281573, 9) });
  }
  const flags = math.matrix([[true, false, true, true]]);
  expect(math.runsTest(flags)).toEqual(math.runsTest([true, false, true, true]));
  const signs = row([-2, -1, 0, 1, 2, 3]);
  for (const result of [math.signTest(signs), math.evaluate('signTest(x)', { x: signs })]) {
    expect(result).toEqual({ statistic: 3, nPos: 3, nNeg: 2, pValue: 1 });
  }
});

it('uses rows as groups in boxed and native sparse median tests', () => {
  const rows = [
    [1, 3, 5, 7],
    [2, 4, 6, 9],
    [3, 6, 7, 8],
  ];
  for (const x of [math.sparse(rows), SparseMatrix.fromDense(DenseMatrix.fromArray(rows))]) {
    for (const result of [math.moodMedianTest(x), math.evaluate('moodMedianTest(x)', { x })]) {
      expect(result).toEqual({
        statistic: 2,
        pValue: expect.closeTo(Math.exp(-1), 13),
        grandMedian: 5.5,
      });
    }
  }
});

it('uses one matrix as a contingency table and two vectors as goodness-of-fit counts', async () => {
  const x = row([12, 8]),
    y = column([10, 10]);
  const result = await math.chiSquareTest(x, y);
  expect(result).toMatchObject({
    statistic: 0.8,
    degreesOfFreedom: 1,
    pValue: expect.closeTo(0.3710933695, 9),
  });
  const table = math.sparse([
    [6, 2],
    [2, 6],
  ]);
  expect(await math.chiSquareTest(table)).toMatchObject({ statistic: 4, degreesOfFreedom: 1 });
  for (const scope of [
    { x: [12, 8], y: [10, 10] },
    { x, y },
  ]) {
    expect(() => math.evaluate('chiSquareTest(x,y)', scope)).toThrow(/cannot return a host object/);
    expect(await math.evaluate('chiSquareTest(x,y)', scope, { unsafe: true })).toEqual(result);
  }
  const options = { bootstrap: 10, bootstrapSeed: 27 };
  expect(await math.chiSquareTest(x, y, options)).toEqual(
    await math.chiSquareTest([12, 8], [10, 10], options)
  );
});
