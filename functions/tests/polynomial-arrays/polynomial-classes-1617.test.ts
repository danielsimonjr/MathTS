/**
 * Series classes `Polynomial`, `Chebyshev`, `Legendre`, `Laguerre`, `Hermite` and `HermiteE`
 * (#1617): every method of every class against NumPy 2.5.5 values pinned in
 * `orthogonal-series-ref.json` (generator: `orthogonal-series-ref.py`).
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  Chebyshev,
  Hermite,
  HermiteE,
  Laguerre,
  Legendre,
  Polynomial,
  PolynomialSeries,
  getdomain,
  mapdomain,
  mapparms,
  matrix,
  type PolynomialSeriesClass,
} from '../../src/index.js';
import { invokeRuntime } from '../helpers/runtime-call.js';
import {
  expectClose,
  expectSameRoots,
  fixture,
  testFunctionsAgainstNumpy,
  type Encoded,
} from '../helpers/orthogonal-series-oracle.js';

const CLASSES: Record<string, PolynomialSeriesClass<PolynomialSeries> & typeof PolynomialSeries> = {
  Polynomial,
  Chebyshev,
  Legendre,
  Laguerre,
  Hermite,
  HermiteE,
};

const state = ({ coef, domain, window }: PolynomialSeries) => ({ coef, domain, window });

describe.each(Object.entries(CLASSES))('%s', (name, Series) => {
  const ref = fixture.classes[name];
  const pair = (key: string) => ref[key] as [number, number];
  const vector = (key: string) => ref[key] as number[];
  const p = new Series(vector('c'), pair('domain'), pair('window'));
  const q = new Series(vector('d'), pair('domain'), pair('window'));
  const check = (actual: PolynomialSeries, key: string, tol = 1e-12) => {
    expect(actual).toBeInstanceOf(Series);
    expect(actual.kind).toBe(name);
    expectClose(state(actual), ref[key], tol, `${name}.${key}`);
  };

  it('construction and copy', () => {
    check(new Series([1, 2]), 'defaults');
    expect(p.copy()).not.toBe(p);
    expect(p.copy().equals(p)).toBe(true);
    expect(p.equals(q)).toBe(false);
  });

  it('evaluation', () => {
    expectClose(p.eval(vector('x')), ref.eval, 1e-12);
    expect(p.eval(vector('x')[1])).toBeCloseTo(vector('eval')[1], 11);
    expectClose((p.eval(matrix(vector('x'))) as { toArray(): unknown }).toArray(), ref.eval, 1e-12);
    const z = p.eval(new Complex(0.5, 1)) as Complex;
    const conjugate = p.eval(new Complex(0.5, -1)) as Complex;
    expect(z.re).toBe(conjugate.re);
    expect(z.im).toBe(-conjugate.im);
  });

  it('arithmetic', () => {
    check(p.add(q), 'add');
    check(p.sub(q), 'sub');
    check(p.mul(q), 'mul');
    check(p.mul(2).add(1), 'scalar');
    check(q.pow(3), 'pow');
    check(p.neg(), 'neg');
    const { quotient, remainder } = p.div(q);
    check(quotient, 'quotient');
    check(remainder, 'remainder');
    expect(p.add(vector('d')).equals(p.add(q))).toBe(true);
  });

  it('basis and identity', () => {
    check(Series.basis(3, pair('domain')), 'basis');
    const x = Series.identity(pair('domain'), pair('window'));
    check(x, 'identity');
    expectClose(x.eval(vector('x')), ref.identityEval, 1e-12);
  });

  it.each(Object.keys(CLASSES))('convert and cast to %s', (target) => {
    const kind = CLASSES[target];
    const plain = ref.convert as Record<string, Encoded>;
    const mapped = ref.convertMapped as Record<string, Encoded>;
    const converted = p.convert(kind);
    expect(converted.kind).toBe(target);
    expectClose(state(converted), plain[target], 1e-12);
    expect(kind.cast(p).equals(converted)).toBe(true);
    expectClose(state(p.convert(kind, [0, 2], [-1, 0.5])), mapped[target], 1e-12);
    expectClose(converted.eval(vector('x')), ref.eval, 1e-11);
  });

  it('convert keeps the class by default', () => {
    expect(p.convert().equals(p.convert(Series))).toBe(true);
  });

  it('degree, cutdeg, truncate and trim', () => {
    expect(new Series([1, 2, 0]).degree()).toBe(ref.degree);
    check(p.cutdeg(2), 'cutdeg');
    check(p.truncate(3), 'truncate');
    check(p.truncate(9), 'truncateLong');
    check(new Series([1, 2, 1e-4, 0]).trim(1e-3), 'trim');
    check(new Series([1, 2, 0]).trim(), 'trimZero');
  });

  it('deriv and integ', () => {
    check(p.deriv(), 'deriv');
    check(p.deriv(2), 'deriv2');
    check(p.integ(), 'integ');
    check(p.integ(2, [1, -2], 0.5), 'integ2');
    expectClose(p.integ(1, 0, 0.5).deriv().coef, p.coef, 1e-12);
    expect(p.integ(1, 7, 0.5).eval(0.5)).toBeCloseTo(7, 11);
  });

  it('mapparms, linspace and roots', () => {
    expectClose(p.mapparms(), ref.mapparms, 1e-15);
    expectClose(p.linspace(6), ref.linspace, 1e-12);
    expectClose(p.linspace(5, [0, 1]), ref.linspaceDomain, 1e-12);
    expect(p.linspace().x).toHaveLength(100);
    expectSameRoots(p.roots(), ref.roots, 1e-9, name);
  });

  it('fromroots', () => {
    const roots = [-1.5, 0.5, 2.5];
    check(Series.fromroots(roots), 'fromroots');
    check(Series.fromroots(roots, pair('domain'), pair('window')), 'fromrootsDomain');
    check(Series.fromroots(roots, null), 'fromrootsData');
    const conjugates = Series.fromroots([new Complex(1, 2), new Complex(1, -2)]);
    expect(conjugates.eval(3)).toBeCloseTo(8, 12);
    expect(() => Series.fromroots([new Complex(1, 2)])).toThrow(TypeError);
  });

  it('fit', () => {
    const [x, y, w] = [vector('fitX'), vector('fitY'), vector('fitW')];
    check(Series.fit(x, y, 4), 'fit', 1e-9);
    check(Series.fit(x, y, 2, { domain: [] }), 'fitDefault', 1e-9);
    check(Series.fit(x, y, [0, 2], { domain: [1, 8] }), 'fitDegrees', 1e-9);
    check(Series.fit([2], [5], 0), 'fitPoint');
    const { series, ...diagnostics } = Series.fit(x, y, 3, { w, full: true, window: [-1, 0.5] });
    const { series: expected, ...rest } = ref.fitFull as Record<string, Encoded>;
    expectClose(state(series), expected, 1e-9);
    expectClose(diagnostics, rest, 1e-9);
  });
});

describe('Chebyshev.interpolate', () => {
  it('interpolates on a domain', () => {
    const p = Chebyshev.interpolate(Math.exp, 8, [0, 2]);
    expectClose(p.coef, fixture.interpolate.domain, 1e-12);
    expect(p.domain).toEqual([0, 2]);
    expect(Chebyshev.interpolate((x, a: number) => a * x, 1, undefined, [3]).eval(0.5)).toBeCloseTo(
      1.5
    );
  });
});

describe('domain maps', () => {
  testFunctionsAgainstNumpy(['mapparms', 'mapdomain', 'getdomain']);

  it('reject bad domains', () => {
    expect(() => mapparms([1, 1], [0, 1])).toThrow(RangeError);
    expect(() => mapparms([1, 2, 3], [0, 1])).toThrow(RangeError);
    expect(() => mapdomain(1, [0, Infinity], [0, 1])).toThrow(RangeError);
    expect(() => getdomain([])).toThrow(RangeError);
    expect(() => getdomain([1, NaN])).toThrow(RangeError);
    expect(() => invokeRuntime(getdomain, ['a'])).toThrow(TypeError);
  });
});

describe('class rules', () => {
  const p = new Chebyshev([1, -2, 3.5]);

  it('refuses to combine series that differ', () => {
    expect(() => p.add(new Legendre([1]))).toThrow(TypeError);
    expect(() => p.add(new Chebyshev([1], [0, 1]))).toThrow(TypeError);
    expect(() => p.add(new Chebyshev([1], undefined, [0, 1]))).toThrow(TypeError);
    expect(() => p.add(new Chebyshev([1], undefined, undefined, 't'))).toThrow(TypeError);
  });

  it('refuses bad arguments', () => {
    expect(() => new Chebyshev([])).toThrow(RangeError);
    expect(() => invokeRuntime(p.add.bind(p), 'x')).toThrow(TypeError);
    expect(() => Reflect.construct(Chebyshev, [['1']])).toThrow(TypeError);
    expect(() => Reflect.construct(Chebyshev, [[new Complex(1, 1)]])).toThrow(TypeError);
    expect(() => new Chebyshev([1], [1, 1, 1])).toThrow(RangeError);
    expect(() => new Chebyshev([1], undefined, undefined, '2x')).toThrow(TypeError);
    expect(() => p.div(0)).toThrow(RangeError);
    expect(() => p.pow(-1)).toThrow(RangeError);
    expect(() => p.pow(101)).toThrow(RangeError);
    expect(() => p.pow(1.5)).toThrow(TypeError);
    expect(() => p.truncate(0)).toThrow(RangeError);
    expect(() => p.cutdeg(-1)).toThrow(RangeError);
    expect(() => p.trim(-1)).toThrow(RangeError);
    expect(() => p.trim(NaN)).toThrow(RangeError);
    expect(() => new Chebyshev([1, NaN]).roots()).toThrow(RangeError);
    expect(() => Chebyshev.basis(0.5)).toThrow(TypeError);
    expect(() => invokeRuntime(p.convert.bind(p), Map)).toThrow(TypeError);
    expect(() => invokeRuntime(Chebyshev.cast.bind(Chebyshev), [1])).toThrow(TypeError);
    expect(() =>
      invokeRuntime(Chebyshev.fit.bind(Chebyshev), [1, 2], [1, 2], 1, { weight: 1 })
    ).toThrow(TypeError);
  });

  it('NaN propagates through the arithmetic', () => {
    expect(p.eval(NaN)).toBeNaN();
    expect(new Chebyshev([1]).eval(NaN)).toBeNaN();
    expect(p.add([NaN]).coef[0]).toBeNaN();
  });

  it('writes the series as text', () => {
    expect(String(p)).toBe('1 - 2·T₁(x) + 3.5·T₂(x)');
    expect(p.toString('ascii')).toBe('1 - 2 T_1(x) + 3.5 T_2(x)');
    expect(new Polynomial([1, 2, 3], [0, 4]).toString()).toBe('1 + 2·(-1 + 0.5x) + 3·(-1 + 0.5x)²');
    expect(new Polynomial([1, 0, -3]).toString('ascii')).toBe('1 + 0 x - 3 x**2');
    expect(new HermiteE([0, 1], undefined, undefined, 't').toString()).toBe('0 + 1·He₁(t)');
  });
});
