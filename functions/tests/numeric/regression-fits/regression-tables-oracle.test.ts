/**
 * Differential oracle tests for polycoeff, polyfitc, polyfitstat, the regression form of polyfit,
 * Nipals, Nipals2 and their accessors, the object form of loess, and the outlier tests (#1643).
 *
 * Expected values are pinned by ./regression-tables-ref.py: statsmodels OLS and influence measures,
 * NumPy's SVD for the principal components, a NumPy transcription of the definition of local
 * regression, and SciPy's t quantile for the Grubbs critical values.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  Grubbs,
  GrubbsClassic,
  loadings,
  loess,
  LoessModel,
  Nipals,
  Nipals2,
  PCAeigenvals,
  PCAvariance,
  polycoeff,
  polyfit,
  polyfitc,
  polyfitstat,
  scores,
  ThreeSigma,
} from '../../../src/index.js';
import { expectClose } from './closeness.js';

type Column =
  | 'coef'
  | 'se'
  | 'low'
  | 'high'
  | 't'
  | 'p'
  | 'vif'
  | 'leverage'
  | 'studentized'
  | 'rStudent'
  | 'cooks'
  | 'dffits';
interface Pca {
  eigenvalues: number[];
  variance: number[];
  loadings: number[][];
  scores: number[][];
}
interface Ref {
  poly: {
    X: number[][];
    y: number[];
    single: Record<'x' | 'y' | 'coef', number[]>;
    cases: Record<
      string,
      Record<Column, number[]> &
        Record<'r2' | 'adj' | 'pred' | 'press' | 's', number> & {
          labels: string[];
          anova: number[][];
        }
    >;
  };
  pca: { data: number[][]; scaled: Pca; raw: Pca };
  loess: Record<'x' | 'y' | 'at' | 'y2', number[]> &
    Record<'x2' | 'at2', number[][]> & {
      cases: { span: number; degree: 1 | 2; one: number[]; two: number[] }[];
    };
  outliers: { data: number[]; statistic: number[]; critical: Record<string, number> }[];
}
const ref = JSON.parse(
  readFileSync(new URL('./regression-tables-ref.json', import.meta.url), 'utf8')
) as Ref;

describe('polynomial regression', () => {
  const { X, y, cases, single } = ref.poly;
  const terms = (name: string): number | string | number[][] =>
    name === '2'
      ? 2
      : name === 'matrix'
        ? [
            [1, 0],
            [0, 1],
            [2, 1],
          ]
        : name;
  for (const [name, c] of Object.entries(cases)) {
    it(`matches ordinary least squares for the terms ${name}`, () => {
      const table = polyfitc(X, y, terms(name), 0.9);
      expect(table.map((r) => r.term)).toEqual(c.labels);
      const f = polyfit(X, y, terms(name));
      expect(f.terms).toEqual(c.labels);
      expectClose(f.coefficients, c.coef, 1e-11);
      expectClose(
        polycoeff(X, y, terms(name)).map((r) => r[1]),
        c.coef,
        1e-11
      );
      expectClose(
        table.map((r) => r.coefficient),
        c.coef,
        1e-11
      );
      expectClose(
        table.map((r) => r.stdError),
        c.se,
        1e-11
      );
      expectClose(
        table.map((r) => r.ciLow),
        c.low,
        1e-10
      );
      expectClose(
        table.map((r) => r.ciHigh),
        c.high,
        1e-10
      );
      expectClose(
        table.map((r) => r.t),
        c.t,
        1e-10
      );
      expectClose(
        table.map((r) => r.p),
        c.p,
        1e-9
      );
      expectClose(
        table.map((r) => r.vif),
        c.vif,
        1e-10
      );
      const s = polyfitstat(X, y, terms(name), 0.9);
      expect(s.coefficients).toEqual(table);
      expectClose(
        [s.rSquared, s.adjustedRSquared, s.predictedRSquared, s.press, s.stdError],
        [c.r2, c.adj, c.pred, c.press, c.s],
        1e-11
      );
      expect(s.anova.map((r) => r.source)).toEqual(['Regression', 'Residual', 'Total']);
      const [reg, res, tot] = s.anova;
      expectClose([reg.df, reg.ss, reg.ms, reg.f!, reg.p!], c.anova[0], 1e-9);
      expectClose([res.df, res.ss, res.ms], c.anova[1], 1e-11);
      expectClose([tot.df, tot.ss, tot.ms], c.anova[2], 1e-11);
      const d = s.diagnostics;
      expectClose(
        d.map((r) => r.leverage),
        c.leverage,
        1e-11
      );
      expectClose(
        d.map((r) => r.studentized),
        c.studentized,
        1e-10,
        1
      );
      expectClose(
        d.map((r) => r.rStudent),
        c.rStudent,
        1e-10,
        1
      );
      expectClose(
        d.map((r) => r.cooksDistance),
        c.cooks,
        1e-10,
        1
      );
      expectClose(
        d.map((r) => r.dffits),
        c.dffits,
        1e-10,
        1
      );
      d.forEach((r, i) => {
        expect([r.run, r.actual]).toEqual([i, y[i]]);
        expect(r.predicted).toBeCloseTo(f(...X[i]), 12);
        expect(r.residual).toBeCloseTo(y[i] - r.predicted, 13);
      });
    });
  }

  it('handles one variable', () => {
    expectClose(
      polycoeff(single.x, single.y, 2).map((r) => r[1]),
      single.coef,
      1e-11
    );
    const f = polyfit(single.x, single.y, 'A AA');
    expectClose(f.coefficients, single.coef, 1e-11);
    // The numeric degree for a vector keeps the coefficient vector of polyfit.
    expectClose(polyfit(single.x, single.y, 2) as number[], single.coef, 1e-10);
  });

  it('checks the input', () => {
    expect(() => polyfitc(X, y, 'A C')).toThrow(RangeError);
    expect(() => polyfitc(X, y, 'A BA AB')).toThrow(RangeError);
    expect(() => polyfitc(X, y, -1)).toThrow(RangeError);
    expect(() => polyfitc(X, y, [[1, 0.5]])).toThrow(RangeError);
    expect(() => polyfitc(X, y, 1, 0)).toThrow(RangeError);
    expect(() => polyfitc(X, y.slice(1), 1)).toThrow(RangeError);
    expect(() => polyfitc([], [], 1)).toThrow(RangeError);
    expect(() => polyfitc(X.slice(0, 3), y.slice(0, 3), 2)).toThrow(RangeError);
    expect(() => polycoeff([1, 2, NaN], [1, 2, 3], 1)).toThrow(RangeError);
    expect(() => polycoeff([1, 2, 3], ['a', 2, 3] as never, 1)).toThrow(TypeError);
    // Equal columns leave the coefficients undetermined.
    expect(() =>
      polycoeff(
        [
          [1, 1],
          [2, 2],
          [3, 3],
          [4, 4],
        ],
        [1, 2, 3, 5],
        1
      )
    ).toThrow(RangeError);
  });
});

describe('Nipals and Nipals2', () => {
  const { data, scaled, raw } = ref.pca;
  /** The signs of the components are arbitrary: use the sign of the first loading. */
  const signed = (m: number[][], signs: readonly number[]): number[][] =>
    m.map((r) => r.map((v, k) => v * signs[k]));
  for (const [scale, c] of [
    [true, scaled],
    [false, raw],
  ] as const) {
    it(`matches the singular value decomposition with scale ${scale}`, () => {
      const pca = Nipals(data, 4, { scale });
      expectClose(PCAeigenvals(pca), c.eigenvalues.slice(0, 4), 1e-9);
      expectClose(PCAvariance(pca), c.variance.slice(0, 4), 1e-10);
      const signs = loadings(pca)[0].map((v, k) => Math.sign(v) * Math.sign(c.loadings[0][k]));
      // The power iteration stops at a relative change of 1e-12; the largest
      // absolute error of these cases is 6.8e-12.
      expectClose(
        signed(loadings(pca), signs),
        c.loadings.map((r) => r.slice(0, 4)),
        1e-10,
        1
      );
      expectClose(
        signed(scores(pca), signs),
        c.scores.map((r) => r.slice(0, 4)),
        1e-10,
        1
      );
    });
  }

  it('Nipals2 continues an earlier result', () => {
    const first = Nipals(data, 2);
    const more = Nipals2(first, 3);
    expect(PCAeigenvals(first)).toHaveLength(2);
    expect(PCAeigenvals(more).slice(0, 2)).toEqual(PCAeigenvals(first));
    expectClose(PCAeigenvals(more), scaled.eigenvalues, 1e-9);
    expectClose(PCAvariance(more)[4], 1, 1e-12);
  });

  it('checks the input', () => {
    expect(() => Nipals([], 1)).toThrow();
    expect(() => Nipals([[1, 2]], 1)).toThrow(RangeError);
    expect(() =>
      Nipals(
        [
          [1, 2],
          [2, NaN],
          [3, 3],
        ],
        1
      )
    ).toThrow(RangeError);
    expect(() =>
      Nipals(
        [
          [1, 2],
          [1, 3],
          [1, 5],
        ],
        1
      )
    ).toThrow(RangeError);
    expect(() => Nipals(data, 6)).toThrow(RangeError);
    expect(() => Nipals(data, 2, { maxiter: 1 })).toThrow(/did not converge/);
    // Rank one: there is no second component.
    expect(() =>
      Nipals(
        [
          [1, 2],
          [2, 4],
          [3, 6],
          [4, 8],
        ],
        2
      )
    ).toThrow(RangeError);
    expect(() => scores({} as never)).toThrow(TypeError);
    expect(() => Nipals2(null as never, 1)).toThrow(TypeError);
  });
});

describe('loess objects', () => {
  const d = ref.loess;
  it('match the definition of local regression', () => {
    for (const { span, degree, one, two } of d.cases) {
      const f = loess(d.x, d.y, { span, degree });
      expect(f).toBeInstanceOf(LoessModel);
      expectClose(f.evaluate(d.at), one, 1e-9);
      expect(f.evaluate(d.at[1])).toBe(f.evaluate(d.at)[1]);
      expectClose(loess(d.x2, d.y2, { span, degree }).evaluate(d.at2), two, 1e-9);
    }
  });

  it('keep the scalar form', () => {
    const value = loess(d.x, d.y, 3.3, 0.5);
    expect(typeof value).toBe('number');
    expect(loess(d.x, d.y, [3.3, 7.77], 0.5)).toEqual([value, loess(d.x, d.y, 7.77, 0.5)]);
  });

  it('reproduce a parabola', () => {
    const x = Array.from({ length: 12 }, (_, i) => i);
    const f = loess(
      x,
      x.map((v) => v * v - 3 * v),
      { span: 0.6 }
    );
    expectClose(f.evaluate([0.5, 5.25, 11]), [-1.25, 11.8125, 88], 1e-12);
  });

  it('check the input', () => {
    expect(() => loess([], [], { span: 0.5 })).toThrow(RangeError);
    expect(() => loess([1, 2, 3, 4], [1, 2, 3, 4], { span: 0 })).toThrow(RangeError);
    expect(() => loess([1, 2, 3, 4], [1, 2, 3, 4], { span: 0.5 })).toThrow(RangeError);
    expect(() => loess(d.x, d.y, { degree: 3 as never })).toThrow(RangeError);
    expect(() => loess(d.x, d.y, { span: 'a' as never })).toThrow(TypeError);
    expect(loess(d.x, d.y, {}).evaluate(NaN)).toBeNaN();
  });
});

describe('outlier tests', () => {
  it('Grubbs and GrubbsClassic compare with the two-sided critical value', () => {
    for (const { data, statistic, critical } of ref.outliers) {
      for (const [alpha, limit] of Object.entries(critical)) {
        const expected = statistic
          .map((g, i) => [i, g, g - limit])
          .filter((r) => r[2] > 0)
          .sort((a, b) => b[1] - a[1]);
        const rows = Grubbs(data, Number(alpha));
        expectClose(rows, expected, 1e-10, 1);
        const top = statistic.indexOf(Math.max(...statistic));
        expectClose(
          GrubbsClassic(data, Number(alpha)),
          [top, statistic[top], statistic[top] - limit],
          1e-10,
          1
        );
      }
    }
    // NIST e-Handbook 1.3.5.17.1: G = 2.4687 for the value 245.57.
    expect(GrubbsClassic(ref.outliers[0].data)[1]).toBeCloseTo(2.4687, 3);
  });

  it('ThreeSigma lists the points beyond three deviations or the most distant one', () => {
    const { data, statistic } = ref.outliers[1];
    const beyond = statistic.flatMap((g, i) => (g > 3 ? [[i, g]] : []));
    expect(beyond).toHaveLength(2);
    expectClose(ThreeSigma(data), beyond, 1e-12);
    expectClose(ThreeSigma(ref.outliers[2].data), [[4, ref.outliers[2].statistic[4]]], 1e-12);
  });

  it('check the input', () => {
    for (const f of [Grubbs, GrubbsClassic, ThreeSigma] as ((v: number[]) => unknown)[]) {
      expect(() => f([1, 2])).toThrow(RangeError);
      expect(() => f([1, 2, NaN])).toThrow(RangeError);
      expect(() => f('abc' as never)).toThrow(TypeError);
    }
    expect(() => Grubbs([1, 2, 3], 1)).toThrow(RangeError);
    expect(Grubbs([5, 5, 5, 5])).toEqual([]);
  });
});
