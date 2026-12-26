/**
 * Spline filters and chirp z-transform objects of #1701 and #1702 against SciPy
 * (`fixtures/signal-filters-1701/signal-filters-1701-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import {
  ChirpZTransform,
  cspline1d,
  cspline1dEval,
  cspline2d,
  czt,
  cztPoints,
  gaussSpline,
  qspline1d,
  qspline1dEval,
  qspline2d,
  smoothingSplineFilter,
  zoomFft,
  ZoomFFT,
} from '../../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  pairs,
  reference,
  type Cx,
} from '../oracle-1701.js';

describe('spline filters', () => {
  const ref = reference<Record<string, number[]>>('filters', 'spline');
  const images = reference<Record<string, number[][]>>('filters', 'spline');

  it('one dimension', () => {
    expectClose(cspline1d(ref.x), ref.cspline);
    expectClose(qspline1d(ref.x), ref.qspline);
    expectClose(cspline1dEval(ref.cspline, ref.newx), ref.ceval);
    expectClose(qspline1dEval(ref.qspline, ref.newx), ref.qeval);
    const step = ref.newx.map((v) => v * 0.5 + 2);
    expectClose(cspline1dEval(ref.cspline, step, 0.5, 2), ref.cevalStep);
    const smooth = reference<{ csplineSmooth: { lamb: number; c: number[] }[] }>(
      'filters',
      'spline'
    ).csplineSmooth;
    for (const { lamb, c } of smooth) expectClose(cspline1d(ref.x, lamb), c);
  });

  it('two dimensions', () => {
    // The default precision ends the sum for the start value at 1e-6, as in SciPy.
    expectClose(cspline2d(images.img), images.cspline2d, 1e-6);
    expectClose(cspline2d(images.img, 0, 1e-15), images.cspline2d);
    expectClose(qspline2d(images.img, 0, 1e-15), images.qspline2d);
    expectClose(cspline2d(images.big, 2, 1e-15), images.cspline2dSmooth);
  });

  it('smoothingSplineFilter', () => {
    expectClose(smoothingSplineFilter(images.big), images.splineFilter);
    expectClose(smoothingSplineFilter(images.big, 0.5), images.splineFilter1);
  });

  it('gaussSpline', () => {
    const cases = reference<{ gauss: { n: number; y: number[] }[] }>('filters', 'spline').gauss;
    for (const { n, y } of cases) expectClose(gaussSpline(ref.newx, n), y);
    expectClose(gaussSpline(0, 3), Math.sqrt(3 / (2 * Math.PI)));
    expect(gaussSpline(Number.NaN, 3)).toBeNaN();
  });

  it('rejects wrong arguments', () => {
    expectRangeError(cspline1d, []);
    expectRangeError(cspline1d, [1, Number.NaN]);
    expectRangeError(cspline1d, [1, 2, 3], -1);
    expectRangeError(qspline1d, [1, 2, 3], 1);
    expectTypeError(cspline2d, 5);
    expectRangeError(gaussSpline, 0, -1);
  });
});

describe('chirp z-transforms', () => {
  type Pair = [number, number];
  const ref = reference<Record<string, Pair[]>>('filters', 'czt');
  const one = reference<{ w: Pair; a: Pair; axis0: Pair[][] }>('filters', 'czt');
  const cx = ([re, im]: Pair): Cx => ({ re, im });
  const x = ref.x.map(cx);
  const [w, a] = [cx(one.w), cx(one.a)];

  it('czt and ChirpZTransform', () => {
    expectClose(pairs(czt(x)), ref.default, 1e-13);
    expectClose(pairs(czt(x, { m: 23, w, a })), ref.general, 1e-11);
    const transform = new ChirpZTransform(17, { m: 23, w, a });
    expectClose(pairs(transform.transform(x) as Cx[]), ref.general, 1e-11);
    expectClose(pairs(transform.points().slice(0, 9)), ref.points);
    const x2 = reference<{ x2: number[][] }>('filters', 'upfirdn').x2;
    const rows = czt(x2, { m: 5 }, 0) as Cx[][];
    expectClose(rows.map(pairs), one.axis0);
  });

  it('cztPoints', () => {
    expectClose(pairs(cztPoints(9, w, a)), ref.points);
    expectClose(pairs(cztPoints(6)), ref.pointsDefault);
  });

  it('zoomFft and ZoomFFT', () => {
    expectClose(pairs(zoomFft(x, [0.2, 0.7], { m: 31 })), ref.zoom);
    expectClose(pairs(zoomFft(x, [10, 35], { m: 12, fs: 100, endpoint: true })), ref.zoomEnd);
    expectClose(pairs(zoomFft(x, 0.4)), ref.zoomOne);
    const zoom = new ZoomFFT(17, [0.2, 0.7], { m: 31 });
    expectClose(pairs(zoom.transform(x) as Cx[]), ref.zoom);
    expectClose(pairs(new ZoomFFT(17, [0.2, 0.7], { m: 8 }).points()), ref.zoomPoints);
  });

  it('rejects wrong arguments', () => {
    expect(() => new ChirpZTransform(0)).toThrow(RangeError);
    expect(() => new ChirpZTransform(4, { m: 2.5 })).toThrow(RangeError);
    expect(() => new ChirpZTransform(4).transform([1, 2])).toThrow(RangeError);
    expect(() => new ZoomFFT(4, [0.2, Infinity])).toThrow(RangeError);
    expectRangeError(cztPoints, 0);
    expectRangeError(czt, []);
    expectTypeError(czt, 'abc');
  });
});
