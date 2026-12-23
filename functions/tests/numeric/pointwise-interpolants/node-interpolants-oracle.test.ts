/**
 * Differential oracle tests for #1642: KroghInterpolator, krogh_interpolate,
 * FloaterHormannInterpolator, NearestNDInterpolator, NdBSpline, NdPPoly,
 * rationalint, Thiele and Thielecoeff.
 *
 * Expected values are pinned from SciPy 1.18.1 by ./node-interpolants-ref.py.
 * Mathcad is not available; rationalint and Thiele are compared with the
 * rational interpolant from its linear system in 60-digit arithmetic (mpmath).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  FloaterHormannInterpolator,
  krogh_interpolate,
  KroghInterpolator,
  NdBSpline,
  NdPPoly,
  NearestNDInterpolator,
  rationalint,
  Thiele,
  Thielecoeff,
  type GridNDArray,
} from '../../../src/index.js';

type Nested = GridNDArray;
interface Ref {
  krogh: {
    xi: number[];
    yi: number[];
    q: number[];
    values: number[];
    d2: number[];
    all: number[][];
    yv: number[][];
    vector: number[][];
    vectorAll: number[][][];
    list: number[][];
  };
  floaterHormann: {
    x: number[];
    y: number[];
    q: number[];
    rows: {
      d: number;
      values: number[];
      weights: number[];
      poles: number[][];
      residues: number[][];
      roots: number[][];
    }[];
  };
  nearest: {
    x: number[][];
    y: number[];
    xi: number[][];
    plain: number[];
    rescaled: number[];
    p1: number[];
    bounded: (number | null)[];
  };
  rational: { x: number[]; y: number[]; at: number; bulirschStoer: number; thiele: number }[];
  ndBSpline: {
    t: number[][];
    k: number[];
    c: Nested;
    c2: Nested;
    xi: number[][];
    values: number[];
    nu: number[];
    vector: Nested;
    inside: (number | null)[];
    derivative: number[];
    derivativeT: number[][];
    derivativeC: Nested;
    design: number[][];
  };
  ndPPoly: {
    c: Nested;
    c2: Nested;
    x: number[][];
    xi: number[][];
    values: number[];
    vector: Nested;
    nu: number[];
    inside: (number | null)[];
    derivative: number[];
    derivativeC: Nested;
    zero: Nested;
    anti: number[];
    antiC: Nested;
    integral0: number[];
    integral1: number[];
    box: number;
    vectorBox: Nested;
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./node-interpolants-ref.json', import.meta.url), 'utf8')
) as Ref;

function flat(v: unknown): number[] {
  return Array.isArray(v) ? v.flatMap(flat) : [v === null ? NaN : (v as number)];
}

function close(got: unknown, want: unknown, tol: number): void {
  const a = flat(got);
  const b = flat(want);
  expect(a.length).toBe(b.length);
  const scale = Math.max(1, ...b.filter(Number.isFinite).map(Math.abs));
  a.forEach((v, i) => {
    if (Number.isNaN(b[i])) expect(v).toBeNaN();
    else expect(Math.abs(v - b[i])).toBeLessThanOrEqual(tol * scale);
  });
}

describe('KroghInterpolator and krogh_interpolate', () => {
  const k = ref.krogh;

  it('match SciPy for repeated nodes and vector values', () => {
    const p = new KroghInterpolator(k.xi, k.yi);
    close(p.evaluate(k.q), k.values, 1e-12);
    close(p.evaluate(k.q[2]), k.values[2], 1e-12);
    close(p.derivative(k.q, 2), k.d2, 1e-12);
    close(p.derivatives(k.q), k.all, 1e-12);
    const v = new KroghInterpolator(k.xi, k.yv);
    close(v.evaluate(k.q), k.vector, 1e-12);
    close(v.derivatives(k.q, 3), k.vectorAll, 1e-12);
    close(krogh_interpolate(k.xi, k.yi, k.q, [1, 3]), k.list, 1e-12);
    close(krogh_interpolate(k.xi, k.yi, k.q), k.values, 1e-12);
    close(krogh_interpolate(k.xi, k.yi, k.q, null), k.all, 1e-12);
  });

  it('reject invalid input and pass NaN through', () => {
    expect(() => new KroghInterpolator([], [])).toThrow(RangeError);
    expect(() => new KroghInterpolator([0, 1, 0], [1, 2, 3])).toThrow(/adjacent/);
    expect(() => new KroghInterpolator([0, 1], [1])).toThrow(RangeError);
    expect(() => new KroghInterpolator(['a'] as never, [1])).toThrow(TypeError);
    expect(() => krogh_interpolate([0, 1], [0, 1], 0.5, -1)).toThrow(RangeError);
    expect(new KroghInterpolator([0, 1], [0, 1]).evaluate(NaN)).toBeNaN();
  });
});

describe('FloaterHormannInterpolator', () => {
  const { x, y, q, rows } = ref.floaterHormann;

  it.each(rows)('matches SciPy for d = $d', (row) => {
    const r = new FloaterHormannInterpolator(x, y, { d: row.d });
    r.weights.forEach((w, i) =>
      expect(Math.abs(w / row.weights[i] - 1)).toBeLessThanOrEqual(1e-12)
    );
    close(r.evaluate(q), row.values, 1e-11);
    const sorted = (z: { re: number; im: number }[]): number[][] =>
      z
        .map((v) => [v.re, v.im])
        .filter((v) => Math.hypot(v[0], v[1]) < 1e3)
        .sort((a, b) => (Math.abs(a[0] - b[0]) > 1e-7 ? a[0] - b[0] : a[1] - b[1]));
    const poles = r.poles();
    close(sorted(poles), sorted(row.poles.map(([re, im]) => ({ re, im }))), 1e-8);
    close(sorted(r.roots()), sorted(row.roots.map(([re, im]) => ({ re, im }))), 1e-8);
    const residues = r.residues();
    row.poles.forEach(([re, im], i) => {
      const at = poles.findIndex(
        (p) => Math.hypot(p.re - re, p.im - im) < 1e-6 * (1 + Math.abs(re))
      );
      const want = row.residues[i];
      const size = 1 + Math.hypot(want[0], want[1]);
      expect(Math.abs(residues[at].re - want[0])).toBeLessThan(1e-7 * size);
      expect(Math.abs(residues[at].im - want[1])).toBeLessThan(1e-7 * size);
    });
  });

  it('drops non-finite values, takes vectors, and has a limit at infinity', () => {
    const a = new FloaterHormannInterpolator([0, 1, 2, 3, 4], [0, 1, NaN, 9, 16], { d: 2 });
    expect(a.supportPoints).toEqual([0, 1, 3, 4]);
    close(a.evaluate(2), 4, 1e-13);
    const v = new FloaterHormannInterpolator(
      x,
      y.map((e) => [e, 2 * e])
    );
    const s = new FloaterHormannInterpolator(x, y);
    close(v.evaluate(0.3), [s.evaluate(0.3), 2 * (s.evaluate(0.3) as number)], 1e-13);
    expect(() => v.roots()).toThrow(RangeError);
    const w = s.weights;
    const limit = w.reduce((acc, e, i) => acc + e * y[i], 0) / w.reduce((acc, e) => acc + e, 0);
    close(s.evaluate(Infinity), limit, 1e-12);
    expect(s.evaluate(NaN)).toBeNaN();
    expect(() => new FloaterHormannInterpolator([0, 1], [0, 1])).toThrow(RangeError);
  });
});

describe('rationalint, Thielecoeff and Thiele', () => {
  it.each(ref.rational)('match the exact rational interpolant', (row) => {
    const [value, error] = rationalint(row.x, row.y, row.at);
    close(value, row.bulirschStoer, 1e-12);
    expect(error).toBeGreaterThan(0);
    close(Thiele(row.x, Thielecoeff(row.x, row.y), row.at), row.thiele, 1e-12);
  });

  it('reproduce the nodes and a rational function', () => {
    const x = [0, 1, 2, 3, 4];
    const f = (v: number): number => (v + 3) / (v * v + 2);
    const y = x.map(f);
    const a = Thielecoeff(x, y);
    close(Thiele(x, a, x), y, 1e-13);
    close(Thiele(x, a, 7.5), f(7.5), 1e-12);
    close(rationalint(x, y, 7.5)[0], f(7.5), 1e-12);
    expect(rationalint(x, y, 2)).toEqual([y[2], 0]);
    close(Thielecoeff([0, 1, 2], [1, 1 / 2, 1 / 3]), [1, -2, -1], 1e-14);
    expect(rationalint([0, 1, 2], [0, 0, 0], 0.5)[0]).toBe(0);
  });

  it('report poles, equal values and invalid input', () => {
    // 1 / (x - 1) through three points has a pole at 1.
    expect(() => rationalint([0, 2, 3], [-1, 1, 0.5], 1)).toThrow(/pole/);
    expect(() => Thielecoeff([0, 1, 2], [1, 1, 3])).toThrow(/reorder/);
    expect(Thielecoeff([0, 1, 2], [5, 5, 5])).toEqual([5]);
    expect(() => Thielecoeff([0, 0], [1, 2])).toThrow(RangeError);
    expect(() => rationalint([], [], 1)).toThrow(RangeError);
    expect(() => rationalint([1], [NaN], 1)).toThrow();
    expect(() => rationalint([1], [2], '1' as never)).toThrow(TypeError);
    expect(rationalint([0, 1], [1, 2], NaN)[0]).toBeNaN();
    expect(() => Thiele([0], [1, 2], 0)).toThrow(RangeError);
  });
});

describe('NearestNDInterpolator', () => {
  const n = ref.nearest;

  it('matches SciPy with and without rescaling, norm and distance bound', () => {
    expect(new NearestNDInterpolator(n.x, n.y).evaluate(n.xi)).toEqual(n.plain);
    const f = new NearestNDInterpolator(n.x, n.y, { rescale: true });
    expect(f.evaluate(n.xi)).toEqual(n.rescaled);
    expect(f.evaluate(n.xi, { p: 1 })).toEqual(n.p1);
    close(f.evaluate(n.xi, { distance_upper_bound: 0.2 }), n.bounded, 0);
    expect(f.evaluate(n.xi[0])).toBe(n.rescaled[0]);
    const v = new NearestNDInterpolator(
      n.x,
      n.y.map((e) => [e, -e]),
      { tree_options: { leafsize: 3 } }
    );
    expect(v.evaluate(n.xi)).toEqual(n.plain.map((e) => [e, -e]));
  });

  it('validates its input', () => {
    expect(() => new NearestNDInterpolator([], [])).toThrow(RangeError);
    expect(() => new NearestNDInterpolator([[0, 0]], [1, 2])).toThrow(RangeError);
    expect(() => new NearestNDInterpolator([[0, NaN]], [1])).toThrow();
    expect(() => new NearestNDInterpolator([[0, 0]], [1]).evaluate([1])).toThrow(RangeError);
  });
});

describe('NdBSpline', () => {
  const r = ref.ndBSpline;

  it('matches SciPy', () => {
    const f = new NdBSpline(r.t, r.c, r.k);
    close(f.evaluate(r.xi), r.values, 1e-12);
    close(f.evaluate(r.xi, { nu: [2, 0, 1] }), r.nu, 1e-12);
    close(f.evaluate(r.xi, { extrapolate: false }), r.inside, 1e-12);
    close(new NdBSpline(r.t, r.c2, r.k).evaluate(r.xi), r.vector, 1e-12);
    const d = f.derivative([1, 1, 0]);
    close(d.t, r.derivativeT, 0);
    close(d.c, r.derivativeC, 1e-12);
    close(d.evaluate(r.xi), r.derivative, 1e-12);
    close(NdBSpline.designMatrix(r.xi.slice(0, 7), r.t, r.k), r.design, 1e-13);
    close(f.evaluate(r.xi[1]), r.values[1], 1e-12);
  });

  it('validates its input', () => {
    expect(() => new NdBSpline([[0, 0, 1, 1]], [1, 2, 3], 1)).toThrow(RangeError);
    expect(() => new NdBSpline([[0, 0, 1, 1]], [1, 2], -1)).toThrow(RangeError);
    expect(() => new NdBSpline([[0, 0, 0, 0]], [1, 2], 1)).toThrow(/empty/);
    const f = new NdBSpline([[0, 0, 1, 1]], [1, 2], 1);
    expect(() => f.evaluate([[1, 2]])).toThrow(RangeError);
    expect(() => f.evaluate([[1]], { nu: [-1] })).toThrow(RangeError);
    close(f.evaluate([[NaN], [0.5]]), [NaN, 1.5], 1e-15);
    close(f.derivative([2]).evaluate([[0.5]]), [0], 0);
  });
});

describe('NdPPoly', () => {
  const r = ref.ndPPoly;

  it('matches SciPy', () => {
    const f = new NdPPoly(r.c, r.x);
    const g = new NdPPoly(r.c2, r.x);
    close(f.evaluate(r.xi), r.values, 1e-12);
    close(g.evaluate(r.xi), r.vector, 1e-12);
    close(f.evaluate(r.xi, { nu: [1, 2] }), r.nu, 1e-12);
    close(f.evaluate(r.xi, { extrapolate: false }), r.inside, 1e-12);
    close(f.derivative([2, 1]).c, r.derivativeC, 1e-13);
    close(f.derivative([2, 1]).evaluate(r.xi), r.derivative, 1e-12);
    close(f.derivative([4, 0]).c, r.zero, 0);
    close(f.antiderivative([1, 2]).c, r.antiC, 1e-12);
    close(f.antiderivative([1, 2]).evaluate(r.xi), r.anti, 1e-12);
    const i0 = f.integrate_1d(0.2, 1.9, 0) as NdPPoly;
    const i1 = f.integrate_1d(-0.5, 0.9, -1) as NdPPoly;
    close(i0.evaluate([[0.1], [-0.9]]), r.integral0, 1e-12);
    close(i1.evaluate([[0.1], [1.6]]), r.integral1, 1e-12);
    const box = [
      [0.2, 1.9],
      [-0.5, 0.9],
    ] as const;
    close(f.integrate(box), r.box, 1e-12);
    close(g.integrate(box), r.vectorBox, 1e-12);
  });

  it('gives NaN outside without extrapolation and validates its input', () => {
    const f = new NdPPoly(r.c, r.x, false);
    expect(
      f.integrate([
        [0, 5],
        [0, 1],
      ])
    ).toBeNaN();
    expect(() => new NdPPoly([[1, 2]], [[0, 1]])).toThrow(RangeError);
    expect(() => new NdPPoly([[1]], [[1, 0]])).toThrow(RangeError);
    expect(() => f.integrate([[0, 1]])).toThrow(RangeError);
    expect(() => f.derivative([1])).toThrow(RangeError);
    expect(() => f.integrate_1d(0, 1, 2)).toThrow(RangeError);
  });
});
