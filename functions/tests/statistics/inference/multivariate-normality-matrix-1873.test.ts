import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  andersonDarlingTest,
  shapiroWilkTest,
  mahalanobis,
  hotellingT2,
  evaluate,
  matrix,
  sparse,
} from '../../../dist/index.js';

const samples = [1, 2, 4, 3, 5, 9, 8, 6, 7, 10];
for (const [storage, make] of Object.entries({
  boxed: (rows: number[][]) => matrix(rows),
  sparse: (rows: number[][]) => sparse(rows),
  dense: (rows: number[][]) => DenseMatrix.fromArray(rows),
  nativeSparse: (rows: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(rows)),
})) {
  it(`computes normality tests on ${storage} row and column vectors`, async () => {
    for (const sample of [make([samples]), make(samples.map((x) => [x]))]) {
      const ad = andersonDarlingTest(sample);
      expect(ad.statistic).toBeCloseTo(0.14110924785979506, 12);
      expect(evaluate('andersonDarlingTest(sample)', { sample })).toEqual(ad);
      const options = { bootstrap: 8, bootstrapSeed: 19 };
      const pending = shapiroWilkTest(sample, options);
      expect(pending).toBeInstanceOf(Promise);
      expect(await pending).toEqual(await shapiroWilkTest(samples, options));
      const sw = await shapiroWilkTest(sample);
      expect(sw.statistic).toBeCloseTo(0.9701646113026628, 12);
      expect(await evaluate('shapiroWilkTest(sample)', { sample }, { unsafe: true })).toEqual(sw);
      expect(() => evaluate('shapiroWilkTest(sample)', { sample })).toThrow(/asynchronous/);
    }
  });
  it(`uses ${storage} vectors and square matrices in multivariate statistics`, () => {
    const u = make([[1, 2]]),
      v = make([[3], [4]]),
      cov = make([
        [1, 0],
        [0, 1],
      ]);
    expect(mahalanobis(u, v, cov)).toBeCloseTo(Math.sqrt(8), 14);
    expect(evaluate('mahalanobis(u,v,cov)', { u, v, cov })).toEqual(mahalanobis(u, v, cov));
    const obs = make([
        [1, 2],
        [3, 4],
        [5, 3],
        [4, 2],
      ]),
      mu = make([[0], [0]]);
    const h = hotellingT2(obs, mu);
    expect(h.statistic).toBeCloseTo(583 / 15, 12);
    expect(h.degreesOfFreedom).toEqual([2, 2]);
    expect(evaluate('hotellingT2(obs,mu)', { obs, mu })).toEqual(h);
  });
}
