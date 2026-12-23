/**
 * Differential oracle tests for fittype, cfit, sfit, fitCurve, fitSurface, confint, predint and
 * the methods differentiate and integrate (#1643).
 *
 * Expected values are pinned by ./curve-regression-ref.py: SciPy least_squares for the fits,
 * SymPy derivatives and mpmath quadrature for the fit objects.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  cfit,
  confint,
  fitCurve,
  fitSurface,
  fittype,
  predint,
  sfit,
  type CurveFitObject,
} from '../../../src/index.js';
import { expectClose } from './closeness.js';

interface Ref {
  library: {
    x: number[];
    cases: Record<
      string,
      Record<'y' | 'coeffs', number[]> &
        Record<'ci' | 'predObservation' | 'predFunctional', number[][]> &
        Record<'sse' | 'r2' | 'adj' | 'rmse', number>
    >;
  };
  objects: Record<string, Record<'coeffs' | 'x' | 'f' | 'fx' | 'fxx' | 'F', number[]>>;
  surface: Record<'x' | 'y' | 'z' | 'coeffs' | 'pred' | 'grad' | 'second', number[]> & {
    ci: number[][];
    integral: number;
  };
}
const ref = JSON.parse(
  readFileSync(new URL('./curve-regression-ref.json', import.meta.url), 'utf8')
) as Ref;
const transpose = (m: readonly (readonly number[])[]): number[][] =>
  m[0].map((_, j) => m.map((r) => r[j]));

describe('fitCurve with library models', () => {
  const { x, cases } = ref.library;
  for (const [name, c] of Object.entries(cases)) {
    it(`fits ${name} from its own starting point`, () => {
      const f: CurveFitObject = fitCurve(x, c.y, name);
      expectClose(f.coefficients, c.coeffs, 1e-8);
      const s = f.statistics!.gof;
      expectClose([s.sse, s.rsquare, s.adjrsquare, s.rmse], [c.sse, c.r2, c.adj, c.rmse], 1e-9);
      expectClose(confint(f), c.ci, 1e-7);
      expectClose(transpose(predint(f, [0.7, 3.3], { level: 0.9 })), c.predObservation, 1e-8);
      expectClose(
        transpose(predint(f, [0.7, 3.3], { intopt: 'functional' })),
        c.predFunctional,
        1e-8
      );
    });
  }

  it('fits a formula and a list of linear terms', () => {
    const c = cases.power2;
    const f = fitCurve(x, c.y, fittype('a * x^b + c'), { startPoint: [1, 1, 1] });
    expect(f.type.coefficients).toEqual(['a', 'b', 'c']);
    expectClose(f.coefficients, c.coeffs, 1e-8);
    const p = fitCurve(x, cases.poly2.y, fittype(['x^2', 'x', '1']));
    expectClose(p.coefficients, cases.poly2.coeffs, 1e-9);
  });

  it('respects bounds, exclusions and problem parameters', () => {
    const c = cases.exp1;
    const bounded = fitCurve(x, c.y, 'exp1', { lower: [0, -0.5], upper: [10, 0] });
    expect(bounded.coefficients[1]).toBe(-0.5);
    expect(bounded.statistics!.atBound).toEqual([1]);
    const y = [...c.y];
    y[4] = 500;
    const clean = fitCurve(
      x.filter((_, i) => i !== 4),
      c.y.filter((_, i) => i !== 4),
      'exp1'
    );
    expectClose(fitCurve(x, y, 'exp1', { exclude: [4] }).coefficients, clean.coefficients, 1e-9);
    const type = fittype('a * x^2 + k * x + b', { problem: 'k' });
    const g = fitCurve([0, 1, 2, 3], [1, 6, 15, 28], type, { problem: [3], startPoint: [1, 1] });
    expectClose(g.coefficients, [2, 1], 1e-9);
  });
});

describe('cfit objects', () => {
  for (const [name, o] of Object.entries(ref.objects)) {
    it(`evaluates, differentiates and integrates ${name}`, () => {
      const f = cfit(name, o.coeffs);
      expectClose(f.evaluate(o.x), o.f, 1e-13);
      const { fx, fxx } = f.differentiate(o.x);
      // Library models use exact derivatives; a formula uses differences
      // whose largest absolute errors here are 4.4e-12 (fx) and 6.3e-9 (fxx).
      const formula = name.includes('*');
      expectClose(fx, o.fx, formula ? 1e-10 : 1e-12, 1e-2);
      expectClose(fxx, o.fxx, formula ? 1e-8 : 1e-12, 1e-2);
      expectClose(f.integrate(o.x, 1), o.F, 1e-11);
    });
  }

  it('describes library models', () => {
    const t = fittype('gauss2');
    expect(t.coefficients).toEqual(['a1', 'b1', 'c1', 'a2', 'b2', 'c2']);
    expect(t.category).toBe('library');
    expect(cfit('poly1', [2, 3]).coeffs()).toEqual({ p1: 2, p2: 3 });
  });

  it('checks the input', () => {
    expect(() => cfit('poly1', [1])).toThrow(RangeError);
    expect(() => cfit('poly1', ['a', 1] as never)).toThrow(TypeError);
    expect(() => cfit('poly11', [1, 2, 3])).toThrow(RangeError);
    expect(() => sfit('poly1', [1, 2])).toThrow(RangeError);
    expect(() => fitCurve([], [], 'poly1')).toThrow(RangeError);
    expect(() => fitCurve([1, 2, NaN], [1, 2, 3], 'poly1')).toThrow(RangeError);
    expect(() => confint(cfit('poly1', [1, 2]))).toThrow();
    expect(() => predint(fitCurve([1, 2, 3], [1, 2, 4], 'poly1'), [1], { level: 95 })).toThrow(
      RangeError
    );
    expect(cfit('poly1', [1, 2]).evaluate(NaN)).toBeNaN();
  });
});

describe('sfit objects', () => {
  const s = ref.surface;
  const f = fitSurface(s.x, s.y, s.z, 'poly21');

  it('fits a polynomial surface', () => {
    expect(f.type.coefficients).toEqual(['p00', 'p10', 'p01', 'p20', 'p11']);
    expectClose(f.coefficients, s.coeffs, 1e-10);
    expectClose(confint(f), s.ci, 1e-9);
    expectClose(predint(f, [[0.5, 0.25]])[0], s.pred, 1e-9);
  });

  it('differentiates and integrates', () => {
    const g = f.differentiate([0.5], [0.25]);
    expectClose([g.fx[0], g.fy[0]], s.grad, 1e-10);
    expectClose([g.fxx[0], g.fxy[0], g.fyy[0]], s.second, 1e-10, 1e-3);
    expectClose(f.integrate([0, 1], [0, 2]), s.integral, 1e-9);
    const given = sfit(fittype('a * sin(x) * y^2', { independent: ['x', 'y'] }), [2]);
    expectClose(given.evaluate([1, 2], [3, 4]), [18 * Math.sin(1), 32 * Math.sin(2)], 1e-14);
    const d = given.differentiate([1], [3]);
    expectClose([d.fx[0], d.fxy[0]], [18 * Math.cos(1), 12 * Math.cos(1)], 1e-8);
    expectClose(given.integrate([0, Math.PI], [0, 1]), 4 / 3, 1e-9);
  });
});
