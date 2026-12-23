/**
 * Input validation and limiting cases of the smoothing splines of #1642.
 * The expected values follow from the definitions (interpolation, polynomial
 * reproduction, periodicity); no engine is needed.
 */

import { describe, it, expect } from 'vitest';
import {
  generate_knots,
  LSQBivariateSpline,
  LSQSphereBivariateSpline,
  make_lsq_spline,
  make_smoothing_spline,
  make_splprep,
  make_splrep,
  RectSphereBivariateSpline,
  SmoothBivariateSpline,
  SmoothSphereBivariateSpline,
  splprep,
} from '../../../src/index.js';

const x = Array.from({ length: 12 }, (_, i) => i / 2);
const y = x.map((v) => Math.sin(v));

describe('smoothing curves', () => {
  it('interpolate for s = 0 and reproduce polynomials', () => {
    const f = make_splrep(x, y);
    f.evaluate(x).forEach((v, i) => expect(v).toBeCloseTo(y[i], 12));
    const cubic = x.map((v) => v ** 3 - 2 * v);
    expect(generate_knots(x, cubic, { s: 1e-6 }).length).toBe(1);
    expect(
      make_smoothing_spline(
        x,
        x.map((v) => 3 * v - 1),
        undefined,
        10
      ).evaluate(1.3)
    ).toBeCloseTo(2.9, 11);
    const t = [0, 0, 0, 0, 3, 5.5, 5.5, 5.5, 5.5];
    expect(make_lsq_spline(x, cubic, t).evaluate(2.2)).toBeCloseTo(2.2 ** 3 - 4.4, 11);
  });

  it('accept curves in generate_knots and stop at nest', () => {
    const seq = generate_knots(x, [y, x.map((v) => Math.cos(v))], { s: 1e-4 });
    expect(seq.length).toBeGreaterThan(1);
    const short = generate_knots(x, y, { s: 1e-8, nest: 10 });
    expect(short[short.length - 1].length).toBe(10);
  });

  it('reject invalid input', () => {
    expect(() => make_splrep([], [])).toThrow(RangeError);
    expect(() => make_splrep(x, y.slice(1), { s: 1 })).toThrow(RangeError);
    expect(() => make_splrep(x, y, { s: -1 })).toThrow(RangeError);
    expect(() => make_splrep(x, y, { s: 1, w: x.map(() => NaN) })).toThrow(RangeError);
    expect(() =>
      make_splrep(
        x,
        y.map((v, i) => (i === 3 ? NaN : v)),
        { s: 1 }
      )
    ).toThrow();
    expect(() => make_splrep('x' as never, y)).toThrow(TypeError);
    expect(() => make_splrep(x, y, { bc_type: 'natural' as never })).toThrow(RangeError);
    expect(() => make_splrep(x, y, { s: 1, bc_type: 'periodic' })).toThrow(/first and the last/);
    expect(() => splprep([x, y], { task: -1 })).toThrow(TypeError);
    expect(() => splprep([x, y], { task: -1, t: [0, 1] })).toThrow(RangeError);
    expect(() => splprep([x, y], { t: x })).toThrow(RangeError);
    expect(() => splprep([[1, 1, 1, 1, 1]])).toThrow(/coincide/);
    expect(() => make_splprep([])).toThrow(TypeError);
    expect(() => make_lsq_spline(x, y, [0, 0, 0, 0, 0.1, 0.2, 0.3, 5.5, 5.5, 5.5, 5.5])).toThrow(
      RangeError
    );
    expect(() => make_smoothing_spline([1, 2], [1, 2])).toThrow(RangeError);
    expect(() => make_smoothing_spline(x, y, undefined, -1)).toThrow(RangeError);
  });
});

describe('smoothing surfaces', () => {
  const px: number[] = [];
  const py: number[] = [];
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) {
      px.push(i / 6);
      py.push(j / 6);
    }
  }
  const pz = px.map((v, i) => 1 + v * py[i]);

  it('reproduce a bilinear function', () => {
    const f = new SmoothBivariateSpline(px, py, pz, { s: 1e-12, kx: 1, ky: 1 });
    expect(f.ier).toBe(-2);
    expect(f.ev(0.3, 0.7)).toBeCloseTo(1.21, 12);
    const g = new LSQBivariateSpline(px, py, pz, [0.5], [0.5]);
    expect(g.ev(0.3, 0.7)).toBeCloseTo(1.21, 12);
  });

  it('reject invalid input', () => {
    expect(() => new SmoothBivariateSpline([], [], [])).toThrow(RangeError);
    expect(() => new SmoothBivariateSpline(px, py, pz, { kx: 6 })).toThrow(RangeError);
    expect(() => new SmoothBivariateSpline(px, py, pz, { bbox: [0.5, 1, 0, 1] })).toThrow(
      RangeError
    );
    expect(
      () =>
        new SmoothBivariateSpline(
          px,
          py,
          pz.map(() => NaN)
        )
    ).toThrow();
    expect(() => new SmoothBivariateSpline(px, py, pz, { eps: 2 })).toThrow(RangeError);
    expect(() => new LSQBivariateSpline(px, py, pz, [2], [0.5])).toThrow(RangeError);
    expect(() => new LSQBivariateSpline(px, py, pz, [0.5, 0.4], [0.5])).toThrow();
  });
});

describe('splines on the sphere', () => {
  const u = [0.3, 0.9, 1.5, 2.1, 2.8];
  const v = [0, 1, 2, 3, 4, 5];
  const r = u.map((a) => v.map(() => Math.cos(a)));

  it('RectSphereBivariateSpline wraps the longitude and checks the colatitude', () => {
    const f = new RectSphereBivariateSpline(u, v, r, { pole_values: [1, -1] });
    expect(f.ev(0, 2)).toBeCloseTo(1, 12);
    expect(f.ev(0.9, 2)).toBeCloseTo(Math.cos(0.9), 12);
    expect(f.ev(1.1, 7)).toBeCloseTo(f.ev(1.1, 7 - 2 * Math.PI), 12);
    expect(() => f.ev(-0.1, 0)).toThrow(RangeError);
  });

  it('reject invalid input', () => {
    const f = RectSphereBivariateSpline;
    expect(() => new f([0, 1, 2, 3], v, r)).toThrow(RangeError);
    expect(() => new f(u, [0, 1, 2, 7], r)).toThrow(RangeError);
    expect(() => new f(u, v, r.slice(1))).toThrow(RangeError);
    expect(() => new f(u, v, r, { pole_flat: true })).toThrow(/pole_continuity/);
    expect(() => new f(u, v, r, { s: -1 })).toThrow(RangeError);
    const theta = Array.from({ length: 40 }, (_, i) => 0.05 + i * 0.075);
    const phi = theta.map((_, i) => (i * 2.4) % 6.2);
    const values = theta.map((a) => Math.cos(a));
    expect(
      () =>
        new SmoothSphereBivariateSpline(
          theta,
          phi.map((p) => p + 6),
          values
        )
    ).toThrow(RangeError);
    expect(() => new LSQSphereBivariateSpline(theta, phi, values, [4], [1, 2, 3])).toThrow(
      RangeError
    );
    const g = new SmoothSphereBivariateSpline(theta, phi, values, { s: 1 });
    expect(() => g.ev(1, 7)).toThrow(RangeError);
    // cos(theta) is not a cubic in theta, but the zonal cubic is close to it.
    expect(g.ier).toBe(-2);
    expect(Math.abs(g.ev(1, 1) - Math.cos(1))).toBeLessThan(0.02);
  });
});
