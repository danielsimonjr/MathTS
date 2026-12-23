/**
 * Distribution names, `pearsinv`, the Mathcad functions, and rows of #1680 and #1681 that an earlier
 * law covers, against `oracle-values/named-and-learned-ref.json` (SciPy). Also the corrections of
 * the older laws that these rows needed.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as api from '../../../src/analysis.js';
import { LATER_FAMILIES } from '../../../src/named-distributions/family-names-1680.js';
import { buildLaw, relClose, scaledDistance, uniformStream } from '../compare.js';

const ref = JSON.parse(
  readFileSync(new URL('../oracle-values/named-and-learned-ref.json', import.meta.url), 'utf8')
) as {
  named: [string, number[], number, number, number][];
  pearsinv: [number, number, number, number, number, number][];
  covered: [string, number[], number, number, number][];
};

const { gammaDist, poissonDist, weibullDist } = api;
/** SciPy values of quadratures and difference quotients; the oracle files have the exact ones. */
const SCIPY_TOLERANCES: Record<string, number> = {
  studentized_range: 1e-9,
  kstwobign: 1e-9,
  landau: 1e-8,
};

describe('distributionByName', () => {
  it.each(ref.named)('%s(%j) agrees with SciPy', (name, params, x, density, F) => {
    const law = api.distributionByName(name, ...params);
    const tol = SCIPY_TOLERANCES[name] ?? 1e-11;
    relClose(law.pdf(x), density, tol, 'density');
    relClose(law.cdf(x), F, tol, 'cdf');
  });

  it('knows every family by its name and builds it with its defaults', () => {
    for (const family of Object.values(LATER_FAMILIES)) {
      const spec: { name: string; parameters: readonly object[] } = family;
      const needed = spec.parameters.filter((p) => !('default' in p) || p.default === undefined);
      if (needed.length === 0) expect(api.distributionByName(spec.name).std).toBeGreaterThan(0);
      else expect(() => api.distributionByName(spec.name)).toThrow();
    }
  });
});

describe('rows that an existing law covers', () => {
  it.each(ref.covered)('%s(%j)', (name, args, x, density, F) => {
    const law = buildLaw(name, args);
    relClose(law.pdf(x), density, 1e-12, 'density');
    relClose(law.cdf(x), F, 1e-12, 'cdf');
  });
});

describe('pearsinv', () => {
  it('agrees with the SciPy laws of the Pearson system', () => {
    for (const [p, mu, sigma, skew, kurt, x] of ref.pearsinv) {
      // The four moments are rounded, which moves the quantile by some 1e-13 of the scale.
      relClose(api.pearsinv(p, mu, sigma, skew, kurt) as number, x, 1e-9, `p ${p}`, 1e-10 * sigma);
    }
  });

  it('broadcasts and gives NaN outside the parameters', () => {
    const [low, high] = api.pearsinv([0.1, 0.9], 1, 2, 0, 3) as number[];
    relClose(low + high, 2, 1e-14, 'symmetry');
    expect(api.pearsinv(0.5, 0, 1, 2, 4)).toBeNaN();
    expect(api.pearsinv(1.5, 0, 1, 0, 3)).toBeNaN();
    expect(api.pearsinv(NaN, 0, 1, 0, 3)).toBeNaN();
  });
});

describe('Mathcad functions', () => {
  it('pgeom and qgeom count the failures before a success', () => {
    for (const p of [0.05, 0.5, 0.9, 1]) {
      for (const k of [0, 1, 7]) {
        const F = 1 - (1 - p) ** (k + 1);
        relClose(api.pgeom(k, p) as number, F, 1e-13, `pgeom(${k}, ${p})`);
        if (p < 1 && F < 1 - 1e-6) expect(api.qgeom(F * (1 - 1e-9), p)).toBe(k);
      }
    }
    expect(api.pgeom(-1, 0.5)).toBe(0);
    expect(api.pgeom(1, 1.5)).toBeNaN();
    expect(api.pgeom(NaN, 0.5)).toBeNaN();
    expect(api.qgeom(NaN, 0.5)).toBeNaN();
  });

  it.each([
    ['rgeom', () => api.rgeom(4000, 0.3, { seed: 4 }), api.geometricDist(0.3, { failures: true })],
    ['rcauchy', () => api.rcauchy(4000, 2, 3, { seed: 4 }), api.cauchyDist(2, 3)],
    [
      'rlogis',
      () => api.rlogis(4000, 2, 3, { seed: 4 }),
      api.rvContinuous({ cdf: (x) => 1 / (1 + Math.exp((2 - x) / 3)) }),
    ],
  ] as const)('%s draws the law', (_name, draw, law) => {
    const sample = draw();
    expect(sample).toHaveLength(4000);
    expect(draw()).toEqual(sample);
    expect(scaledDistance(sample, law, 500)).toBeLessThan(2);
  });

  it('check their arguments', () => {
    expect(api.rgeom(0, 0.5)).toEqual([]);
    expect(api.rgeom(2, 1, { seed: 1 })).toEqual([0, 0]);
    expect(() => api.rgeom(2, 0)).toThrow(RangeError);
    expect(() => api.rcauchy(-1, 0, 1)).toThrow(RangeError);
    expect(() => api.rcauchy(1, 0, 0)).toThrow(RangeError);
    expect(() => api.rlogis(1, 0, -1)).toThrow(RangeError);
    expect(() => Reflect.apply(api.rlogis, undefined, ['1', 0, 1])).toThrow(TypeError);
  });
});

describe('corrections of the older laws', () => {
  it('has a density of 0 and full tails at infinity', () => {
    for (const law of [gammaDist(2.5, 1.5), weibullDist(1.5, 2)]) {
      expect([law.pdf(Infinity), law.logpdf(Infinity)]).toEqual([0, -Infinity]);
      expect([law.cdf(Infinity), law.sf(Infinity)]).toEqual([1, 0]);
    }
  });

  it('draws from a Poisson law with a mean above 745', () => {
    // exp(-1500) underflows; the product method then stopped at about 745.
    const law = poissonDist(1500);
    const sample = law.sampleWith?.(uniformStream(8), 2000) ?? [];
    expect(scaledDistance(sample, law, 400)).toBeLessThan(2);
  });

  it('has accurate gamma tails for a large shape', () => {
    // The rounding of the exponent x - a ln(x) + ln(gamma(a)), about 1e4, gives 2.5e-12.
    // mpmath 1.3: gammainc(1500, 0, 1480, regularized=True). The series stopped too soon before.
    const law = gammaDist(1500, 1);
    relClose(law.logcdf(1480), Math.log(0.3049926190158563), 1e-11, 'logcdf');
    relClose(law.logsf(1480), Math.log1p(-0.3049926190158563), 1e-11, 'logsf');
  });
});
