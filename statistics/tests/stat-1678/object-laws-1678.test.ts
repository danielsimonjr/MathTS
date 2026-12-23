/**
 * Distribution objects that #1678 asks for (the object API of #1676 on the older families), the
 * composite laws, the noncentral MATLAB functions, the Pearson system and the random number
 * functions, against `object-laws-1678-ref.json` (SciPy 1.18.1; mpmath for the Pearson system).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as api from '../../src/analysis.js';
import { type Distribution } from '../../src/families/types.js';
import { num, relClose } from './compare.js';

type Row = (number | string)[];
interface ObjectRecord {
  name: string;
  args: number[];
  discrete: boolean;
  x: number[];
  p: number[];
  logpdf: Row;
  cdf: Row;
  sf: Row;
  logcdf: Row;
  logsf: Row;
  ppf: Row;
  isf: Row;
  stats: Row;
  interval: Row;
  median: number;
  entropy: number;
}
interface CompositeRecord {
  name: string;
  x: number[];
  pdf: number[];
  cdf: number[];
  mean: number;
  variance: number;
  quantiles: [number, number][];
}
interface NoncentralRecord {
  args: number[];
  x: number[];
  pdf: number[];
  p: number[];
  inv: number[];
  stat: [number, number];
}
const ref = JSON.parse(
  readFileSync(new URL('./reference-values/object-laws-1678-ref.json', import.meta.url), 'utf8')
) as {
  objects: ObjectRecord[];
  composites: CompositeRecord[];
  noncentral: Record<'ncf' | 'nct' | 'ncx2', NoncentralRecord[]>;
  pearson: { skew: number; kurt: number; x: number[]; pdf: number[]; cdf: number[] }[];
};
const octave = JSON.parse(
  readFileSync(new URL('./reference-values/matlab-1678-ref.json', import.meta.url), 'utf8')
) as Record<'ncfstat' | 'nctstat' | 'ncx2stat', [number, number]>;

const exported: Record<string, unknown> = { ...api };
const create = (name: string, args: number[]): Distribution =>
  (exported[name] as (...a: number[]) => Distribution)(...args);

describe('distribution objects against SciPy', () => {
  for (const e of ref.objects) {
    it(`${e.name}(${e.args.join(', ')})`, () => {
      const d = create(e.name, e.args);
      const near = (f: (v: number) => number, at: number[], want: Row, rel: number, what: string) =>
        at.forEach((v, i) => relClose(f(v), want[i], rel, `${what}(${v})`, rel));
      near(e.discrete ? d.logpmf : d.logpdf, e.x, e.logpdf, 1e-11, 'logpdf');
      near(d.cdf, e.x, e.cdf, 1e-11, 'cdf');
      near(d.logcdf, e.x, e.logcdf, 1e-11, 'logcdf');
      near(d.logsf, e.x, e.logsf, 1e-11, 'logsf');
      e.x.forEach((v, i) => relClose(d.sf(v), e.sf[i], 1e-10, `sf(${v})`));
      near(d.quantile, e.p, e.ppf, 1e-10, 'quantile');
      near(d.isf, e.p, e.isf, 1e-10, 'isf');
      const { mean, variance, skewness, kurtosis } = d;
      [mean, variance, skewness, kurtosis].forEach((v, i) =>
        relClose(v, e.stats[i], 1e-10, `moment ${i + 1}`, 1e-10)
      );
      relClose(d.median(), e.median, 1e-11, 'median');
      relClose(d.interval(0.8)[0], e.interval[0], 1e-10, 'interval');
      relClose(d.interval(0.8)[1], e.interval[1], 1e-10, 'interval');
      relClose(d.entropy(), e.entropy, 1e-8, 'entropy');
      const moved = d.withLocScale(3, e.discrete ? 1 : 2);
      relClose(moved.mean, 3 + (e.discrete ? 1 : 2) * num(e.stats[0]), 1e-10, 'moved mean');
      relClose(moved.cdf(3 + (e.discrete ? 1 : 2) * e.x[1]), e.cdf[1], 1e-11, 'moved cdf');
    });
  }
  it('a named fit recovers the maximum likelihood estimates', () => {
    const x = [1.2, 3.4, 2.2, 5.1, 4.4, 2.9];
    const squares = x.reduce((s, v) => s + v * v, 0);
    relClose(api.mle(x, { distribution: 'Rayleigh' }).phat[0], Math.sqrt(squares / 12), 1e-9, 'B');
    const counts = [3, 5, 4, 8];
    relClose(api.mle(counts, { distribution: 'Poisson' }).phat[0], 5, 1e-9, 'lambda');
  });
});

describe('composite laws', () => {
  const normal = api.normalDist;
  const make: Record<string, () => Distribution> = {
    mixture: () =>
      api.mixtureDist([normal(0, 1), normal(6, 2), api.gammaDist(3, { scale: 2 })], [1, 3, 2]),
    'mixture-discrete': () => api.mixtureDist([api.poissonDist(2), api.poissonDist(9)], [0.3, 0.7]),
    'truncated-gamma': () => api.truncate(api.gammaDist(3, { scale: 2 }), 2, 9),
    'truncated-poisson': () => api.truncatedDist(api.poissonDist(6), 3, 10),
    'smooth-kernel': () =>
      api.smoothKernelDistribution([1.1, 1.9, 2.0, 3.4, 5.6], { bandwidth: 0.7 }),
    'exp-normal': () =>
      api.transformedDist(normal(0.3, 0.5), {
        forward: Math.exp,
        inverse: Math.log,
        inverseDerivative: (y) => 1 / y,
        support: [0, Infinity],
      }),
  };
  for (const e of ref.composites) {
    it(e.name, () => {
      const d = make[e.name]();
      const discrete = e.name.includes('discrete') || e.name.includes('poisson');
      e.x.forEach((v, i) => {
        relClose(discrete ? d.pmf(v) : d.pdf(v), e.pdf[i], 1e-11, `pdf(${v})`, 1e-16);
        relClose(d.cdf(v), e.cdf[i], 1e-11, `cdf(${v})`, 1e-15);
      });
      relClose(d.mean, e.mean, 1e-9, 'mean');
      relClose(d.variance, e.variance, 1e-9, 'variance');
      for (const [p, q] of e.quantiles) relClose(d.quantile(p), q, 1e-9, `quantile(${p})`);
    });
  }
});

describe('noncentral MATLAB functions', () => {
  const inverse = { ncf: api.ncfinv, nct: api.nctinv, ncx2: api.ncx2inv };
  const stat = { ncf: api.ncfstat, nct: api.nctstat, ncx2: api.ncx2stat };
  for (const kind of ['ncf', 'nct', 'ncx2'] as const) {
    it(kind, () => {
      for (const e of ref.noncentral[kind]) {
        // SciPy inverts its cdf to about 1e-9 for the noncentral laws.
        (inverse[kind](e.p, ...e.args) as number[]).forEach((v, i) =>
          relClose(v, e.inv[i], 1e-8, `${kind}inv(${e.p[i]})`)
        );
        const { mean, variance } = stat[kind](...e.args);
        relClose(mean as number, e.stat[0], 1e-11, 'mean');
        relClose(variance as number, e.stat[1], 1e-10, 'variance');
        if (kind !== 'ncx2') {
          const density = kind === 'ncf' ? api.ncfpdf : api.nctpdf;
          (density(e.x, ...e.args) as number[]).forEach((v, i) =>
            relClose(v, e.pdf[i], 1e-10, `${kind}pdf(${e.x[i]})`)
          );
        }
      }
    });
  }
  it('ncfstat, nctstat and ncx2stat against Octave', () => {
    const check = (r: { mean: unknown; variance: unknown }, e: [number, number]): void => {
      relClose(r.mean as number, e[0], 1e-12, 'mean');
      relClose(r.variance as number, e[1], 1e-12, 'variance');
    };
    check(api.ncfstat(5, 20, 10), octave.ncfstat);
    check(api.nctstat(10, 1), octave.nctstat);
    check(api.ncx2stat(4, 2), octave.ncx2stat);
  });
  it('gives NaN for a bad parameter, and a TypeError for a bad type', () => {
    expect(api.ncfpdf(1, -1, 2, 3)).toBeNaN();
    expect(api.nctinv([0.5, 2], 5, 1)).toEqual([expect.any(Number), NaN]);
    expect(() => api.ncx2inv('a' as never, 1, 1)).toThrow(TypeError);
  });
});

describe('Pearson system', () => {
  for (const e of ref.pearson) {
    it(`skewness ${e.skew}, kurtosis ${e.kurt}`, () => {
      const at = e.x.map((v) => 5 + 2 * v);
      (api.pearspdf(at, 5, 2, e.skew, e.kurt) as number[]).forEach((v, i) =>
        relClose(v, e.pdf[i] / 2, 1e-9, `pdf(${e.x[i]})`)
      );
      (api.pearscdf(at, 5, 2, e.skew, e.kurt) as number[]).forEach((v, i) =>
        relClose(v, e.cdf[i], 1e-9, `cdf(${e.x[i]})`)
      );
      const upper = api.pearscdf(at, 5, 2, e.skew, e.kurt, 'upper') as number[];
      upper.forEach((v, i) => relClose(v, 1 - e.cdf[i], 1e-9, `sf(${e.x[i]})`, 1e-15));
      const d = api.pearsonDist(5, 2, e.skew, e.kurt);
      [0.001, 0.4, 0.99].forEach((p) => relClose(d.cdf(d.quantile(p)), p, 1e-10, 'round trip'));
      // The kurtosis of the arguments is 3 for the normal law, that of the object is 0.
      relClose(d.kurtosis, e.kurt - 3, 1e-12, 'kurtosis', 1e-12);
      const x = (api.pearsrnd(5, 2, e.skew, e.kurt, 1, 4000) as number[][])[0].slice();
      const distance = x
        .sort((a, b) => a - b)
        .reduce((m, v, i) => {
          const c = d.cdf(v);
          return Math.max(m, c - i / 4000, (i + 1) / 4000 - c);
        }, 0);
      expect(distance).toBeLessThan(2.2 / Math.sqrt(4000));
    });
  }
  it('type V, and moments that no law has', () => {
    const kurt = (174 + Math.sqrt(18000)) / 62;
    const d = api.pearsonDist(0, 1, 1, kurt);
    expect(d.pearsonType).toBe(5);
    relClose(
      d.expect((v) => v * v),
      1,
      1e-7,
      'variance'
    );
    relClose(
      d.expect((v) => v ** 3),
      1,
      1e-6,
      'skewness'
    );
    expect(() => api.pearsonDist(0, 1, 2, 4.9)).toThrow(RangeError);
    expect(api.pearspdf(0, 0, 1, 2, 4.9)).toBeNaN();
  });
});

describe('random number functions', () => {
  const n = 6000;
  const cases: [string, unknown, number[], number, number][] = [
    ['lognrnd', api.lognrnd, [0.5, 0.4], Math.exp(0.58), Math.expm1(0.16) * Math.exp(1.16)],
    ['nbinrnd', api.nbinrnd, [2.5, 0.4], 3.75, 9.375],
    ['ncfrnd', api.ncfrnd, [5, 20, 10], octave.ncfstat[0], octave.ncfstat[1]],
    ['nctrnd', api.nctrnd, [10, 1], octave.nctstat[0], octave.nctstat[1]],
    ['ncx2rnd', api.ncx2rnd, [4, 2], 6, 16],
    ['pearsrnd', api.pearsrnd, [3, 2, 0.5, 3.2], 3, 4],
    ['poissrnd', api.poissrnd, [4.5], 4.5, 4.5],
    ['raylrnd', api.raylrnd, [2], 2 * Math.sqrt(Math.PI / 2), (4 - Math.PI) * 2],
    ['trnd', api.trnd, [8], 0, 8 / 6],
    ['unidrnd', api.unidrnd, [10], 5.5, 99 / 12],
    ['wblrnd', api.wblrnd, [2, 1], 2, 4],
  ];
  for (const [name, fn, params, mean, variance] of cases) {
    it(`${name}: size, seed, mean and variance`, () => {
      const call = fn as (...a: unknown[]) => number[][];
      const m = call(...params, 2, n / 2, { seed: 7 });
      expect([m.length, m[0].length]).toEqual([2, n / 2]);
      expect(call(...params, 2, n / 2, { seed: 7 })).toEqual(m);
      const v = m.flat();
      const average = v.reduce((a, b) => a + b, 0) / n;
      expect(Math.abs(average - mean)).toBeLessThan(4.5 * Math.sqrt(variance / n));
      const spread = v.reduce((a, b) => a + (b - average) ** 2, 0) / n;
      // The heaviest tail here has the kurtosis 9 (exponential) or less than 15 (ncf).
      expect(Math.abs(spread / variance - 1)).toBeLessThan(0.25);
      expect(typeof call(...params)).toBe('number');
      expect(() => call('x', ...params.slice(1))).toThrow(TypeError);
    });
  }
  it('array parameters broadcast to the size of the result', () => {
    const r = api.poissrnd([[1, 100, 10000]], { seed: 1 } as never) as number[][];
    expect(r[0].length).toBe(3);
    expect(r[0][2]).toBeGreaterThan(9000);
  });
});
