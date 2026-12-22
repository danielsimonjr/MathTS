/**
 * Differential oracle tests for #1641 (FN-NUM-6-p1):
 * P0 cubic splines, PPoly/BPoly/BernsteinBasis, PCHIP/Akima/Makima,
 * interp/linterp/interp1/interp1d/interpft, and backward compatibility.
 *
 * Expected values are pinned from NumPy 2.5.5, SciPy 1.18.1, and SymPy 1.14.0
 * via ./interpolation-1641-ref.py (no live Python at test time).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  CubicSpline,
  PPoly,
  BPoly,
  BernsteinBasis,
  PchipInterpolator,
  Akima1DInterpolator,
  makima,
  spline,
  csapi,
  csape,
  cspline,
  lspline,
  pspline,
  cubicSpline,
  interpolate,
  linearInterp,
  pchip,
  pchipInterp,
  interp,
  linterp,
  interp1,
  interp1d,
  interpft,
  mkpp,
  ppmak,
  ppval,
  unmkpp,
  unit,
  matrix,
} from '../../../src/index.js';

interface RefFixture {
  versions: { numpy: string; scipy: string; sympy: string };
  cubicSpline: {
    x: number[];
    y: number[];
    xq: number[];
    cases: Record<
      string,
      {
        x?: number[];
        y?: number[];
        xq?: number[];
        vals: number[];
        d1: number[];
        d2?: number[];
        anti?: number[];
        int_0_6?: number;
        int_1_45?: number;
        int_0_2pi?: number;
        int_neg1_7?: number;
        roots?: number[];
      }
    >;
  };
  ppoly: {
    c: number[][];
    x: number[];
    xq: number[];
    vals: number[];
    d1: number[];
    d2: number[];
    anti: number[];
    int_02_37: number;
    roots: number[];
  };
  bpoly: {
    x: number[];
    y: number[][];
    xq: number[];
    vals: number[];
    d1: number[];
    anti: number[];
    int_0_3: number;
    bernstein_3_1_025: number;
    bernstein_5_2_04: number;
  };
  shapePreserving: {
    x: number[];
    y: number[];
    xq: number[];
    pchip: number[];
    pchip_d1: number[];
    pchip_int: number;
    akima: number[];
    makima: number[];
  };
  numpyInterp: {
    x: number[];
    y: number[];
    xq: number[];
    default: number[];
    leftRight: number[];
    periodic: number[];
  };
  interp1d: {
    x: number[];
    y: number[];
    xq: number[];
    linear: number[];
    nearest: number[];
    previous: number[];
    next: number[];
    quadratic: number[];
    cubic: number[];
  };
  interpft: {
    y: number[];
    n16: number[];
    n24: number[];
  };
}

const ref: RefFixture = JSON.parse(
  readFileSync(new URL('./interpolation-1641-ref.json', import.meta.url), 'utf8')
);

function expectRelClose(actual: number, expected: number | null, tol = 1e-11, label = ''): void {
  if (expected === null) {
    expect(Number.isNaN(actual), `${label}: got ${actual}, expected NaN`).toBe(true);
    return;
  }
  const scale = Math.max(1, Math.abs(expected));
  expect(
    Math.abs(actual - expected),
    `${label}: got ${actual}, expected ${expected}`
  ).toBeLessThanOrEqual(tol * scale);
}

function expectArrClose(
  actual: readonly number[],
  expected: readonly (number | null)[],
  tol = 1e-11
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expectRelClose(actual[i], expected[i], tol, `index ${i}`);
  }
}

function dedupRoots(roots: readonly number[], tol = 1e-10): number[] {
  const out: number[] = [];
  for (const r of roots) {
    if (out.length === 0 || Math.abs(r - out[out.length - 1]) > tol) out.push(r);
  }
  return out;
}

describe('#1641 P0 cubic splines, PPoly, BPoly, shape-preserving, and 1-D interpolation', () => {
  it('records the exact reference engine versions', () => {
    expect(ref.versions.numpy).toBe('2.5.5');
    expect(ref.versions.scipy).toBe('1.18.1');
    expect(ref.versions.sympy).toBe('1.14.0');
  });

  describe('pchip endpoint-derivative regression (rows 10 & 54)', () => {
    it('matches SciPy/MATLAB exact Fritsch-Carlson 3-point end rule', () => {
      expect(pchip([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9], 0.5)).toBeCloseTo(1.1458333333333333, 12);
      expect(pchipInterp([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9], 0.5)).toBeCloseTo(
        1.1458333333333333,
        12
      );
      const sp = new PchipInterpolator([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9]);
      expect(sp.evaluate(0.5)).toBeCloseTo(1.1458333333333333, 12);
    });
  });

  describe('CubicSpline, spline, csapi, csape, lspline, pspline, cspline (rows 1-3, 9, 11-12, 20)', () => {
    const { x, y, xq, cases } = ref.cubicSpline;

    it('matches SciPy CubicSpline for not-a-knot, natural, clamped, and mixed bc_type', () => {
      const specs: Array<[string, ConstructorParameters<typeof CubicSpline>[2]]> = [
        ['not-a-knot', { bc_type: 'not-a-knot' }],
        ['natural', { bc_type: 'natural' }],
        ['clamped', { bc_type: 'clamped' }],
        [
          'mixed',
          {
            bc_type: [
              [1, 0.5],
              [2, -1.2],
            ],
          },
        ],
      ];
      for (const [name, opts] of specs) {
        const cs = new CubicSpline(x, y, opts);
        const exp = cases[name];
        expectArrClose(cs.evaluate(xq), exp.vals, 1e-11);
        expectArrClose(cs.evaluate(xq, 1), exp.d1, 1e-11);
        expectArrClose(cs.evaluate(xq, 2), exp.d2!, 1e-11);
        expectArrClose(cs.antiderivative(1).evaluate(xq), exp.anti!, 1e-11);
        expectRelClose(cs.integrate(0, 6), exp.int_0_6!, 1e-11, `${name} int_0_6`);
        expectRelClose(cs.integrate(1, 4.5), exp.int_1_45!, 1e-11, `${name} int_1_45`);
        expectArrClose(cs.roots(true, false), dedupRoots(exp.roots!), 1e-10);
      }
    });

    it('matches SciPy periodic CubicSpline including periodic evaluation and integration', () => {
      const per = cases.periodic;
      const cs = new CubicSpline(per.x!, per.y!, { bc_type: 'periodic' });
      expectArrClose(cs.evaluate(per.xq!), per.vals, 1e-11);
      expectArrClose(cs.evaluate(per.xq!, 1), per.d1, 1e-11);
      expectRelClose(cs.integrate(0, 2 * Math.PI), per.int_0_2pi!, 1e-11);
      expectRelClose(cs.integrate(-1, 7), per.int_neg1_7!, 1e-11);
    });

    it('matches MATLAB spline, csapi (1-D and 2-D), and csape end conditions', () => {
      expectArrClose(spline(x, y, xq), cases['not-a-knot'].vals, 1e-11);
      expectArrClose(csapi(x, y, xq), cases['not-a-knot'].vals, 1e-11);

      // MATLAB spline with y.length === x.length + 2 -> clamped end slopes
      const yWithSlopes = [0.5, ...y, -0.25];
      const csClamped = new CubicSpline(x, y, {
        bc_type: [
          [1, 0.5],
          [1, -0.25],
        ],
      });
      expectArrClose(spline(x, yWithSlopes, xq), csClamped.evaluate(xq), 1e-11);

      // csape end conditions
      expectArrClose(ppval(csape(x, y, 'variational'), xq) as number[], cases.natural.vals, 1e-11);
      expectArrClose(
        ppval(csape(x, y, 'not-a-knot'), xq) as number[],
        cases['not-a-knot'].vals,
        1e-11
      );
      expectArrClose(
        ppval(csape(x, y, 'complete', [0, 0]), xq) as number[],
        cases.clamped.vals,
        1e-11
      );
      expectArrClose(
        ppval(
          csape(cases.periodic.x!, cases.periodic.y!, 'periodic'),
          cases.periodic.xq!
        ) as number[],
        cases.periodic.vals,
        1e-11
      );

      // 2-D csapi exact bilinear/bicubic surface reproduction
      const gx = [0, 1, 2, 3];
      const gy = [0, 1, 2, 3];
      const z = gx.map((xi) => gy.map((yi) => xi * xi + 2 * xi * yi - yi * yi));
      const pp2d = csapi([gx, gy], z);
      expect(pp2d.form).toBe('pp2d');
      expectRelClose(
        csapi([gx, gy], z, [1.5, 2.25]) as number,
        1.5 ** 2 + 2 * 1.5 * 2.25 - 2.25 ** 2,
        1e-11
      );
    });

    it('preserves backward-compatible natural defaults on cubicSpline, cspline, and interpolate', () => {
      const f1 = cubicSpline(x, y);
      const f2 = cspline(x, y);
      const f3 = interpolate(x, y, 'spline');
      for (let i = 0; i < xq.length; i++) {
        expectRelClose(f1(xq[i]), cases.natural.vals[i], 1e-11);
        expectRelClose(f2(xq[i]), cases.natural.vals[i], 1e-11);
        expectRelClose(f3(xq[i]), cases.natural.vals[i], 1e-11);
      }

      // Upgraded optional bcType on cubicSpline & cspline
      const fNak = cubicSpline(x, y, 'not-a-knot');
      const fCspNak = cspline(x, y, 'cubic');
      expectRelClose(fNak(1.75), cases['not-a-knot'].vals[3], 1e-11);
      expectRelClose(fCspNak(1.75), cases['not-a-knot'].vals[3], 1e-11);
    });

    it('supports Mathcad lspline (natural) and pspline (parabolic ends)', () => {
      const lEv = lspline(x, y);
      expectArrClose(
        xq.map((q) => lEv(q)),
        cases.natural.vals,
        1e-11
      );
      expectRelClose(lspline(x, y, 1.75), cases.natural.vals[3], 1e-11);

      const pEv = pspline(x, y);
      // Parabolic end condition: third derivative on first and last intervals is 0
      expect(Math.abs(pEv.ppoly.c[0][0])).toBeLessThan(1e-12);
      expect(Math.abs(pEv.ppoly.c[0][pEv.ppoly.pieces - 1])).toBeLessThan(1e-12);
      for (let i = 0; i < x.length; i++) {
        expectRelClose(pEv(x[i]), y[i], 1e-12);
      }
      expectRelClose(pspline(x, y, 1.75), pEv(1.75), 1e-12);
    });
  });

  describe('PPoly, mkpp, ppmak, ppval, unmkpp (rows 50, 55-57, 76)', () => {
    it('matches SciPy PPoly evaluate, derivative, antiderivative, integrate, roots, and extend', () => {
      const pp = new PPoly(ref.ppoly.c, ref.ppoly.x);
      expectArrClose(pp.evaluate(ref.ppoly.xq), ref.ppoly.vals, 1e-11);
      expectArrClose(pp.derivative(1).evaluate(ref.ppoly.xq), ref.ppoly.d1, 1e-11);
      expectArrClose(pp.derivative(2).evaluate(ref.ppoly.xq), ref.ppoly.d2, 1e-11);
      expectArrClose(pp.antiderivative(1).evaluate(ref.ppoly.xq), ref.ppoly.anti, 1e-11);
      expectRelClose(pp.integrate(0.2, 3.7), ref.ppoly.int_02_37, 1e-11);
      expectArrClose(pp.roots(true, false), ref.ppoly.roots, 1e-10);

      // mkpp / ppmak / unmkpp / ppval round-trip
      const ppForm = pp.toPPForm();
      const rebuilt = mkpp(ppForm.breaks, ppForm.coefs);
      const unpacked = unmkpp(rebuilt);
      expect(unpacked.breaks).toEqual(ref.ppoly.x);
      expect(unpacked.pieces).toBe(3);
      expect(unpacked.order).toBe(4);
      expect(unpacked.dim).toBe(1);
      expectArrClose(ppval(rebuilt, ref.ppoly.xq) as number[], ref.ppoly.vals, 1e-11);

      const pm = ppmak(ppForm.breaks, ppForm.coefs);
      expectArrClose(ppval(pm, ref.ppoly.xq) as number[], ref.ppoly.vals, 1e-11);

      // extend right
      pp.extend([[0], [0], [1], [0]], [5.0]);
      expect(pp.pieces).toBe(4);
      expectRelClose(pp.evaluate(4.5), 0.5, 1e-12);
    });
  });

  describe('BPoly and BernsteinBasis (rows 80, 87)', () => {
    it('matches SciPy BPoly.from_derivatives, derivative, antiderivative, integrate, and BernsteinBasis', () => {
      const bp = BPoly.fromDerivatives(ref.bpoly.x, ref.bpoly.y);
      expectArrClose(bp.evaluate(ref.bpoly.xq), ref.bpoly.vals, 1e-11);
      expectArrClose(bp.derivative(1).evaluate(ref.bpoly.xq), ref.bpoly.d1, 1e-11);
      expectArrClose(bp.antiderivative(1).evaluate(ref.bpoly.xq), ref.bpoly.anti, 1e-11);
      expectRelClose(bp.integrate(0, 3), ref.bpoly.int_0_3, 1e-11);

      // Power-basis round-trip
      const pp = bp.toPowerBasis();
      const bpBack = BPoly.fromPowerBasis(pp);
      expectArrClose(bpBack.evaluate(ref.bpoly.xq), ref.bpoly.vals, 1e-11);

      // BernsteinBasis
      expectRelClose(BernsteinBasis(3, 1, 0.25), ref.bpoly.bernstein_3_1_025, 1e-12);
      expectRelClose(BernsteinBasis(5, 2, 0.4), ref.bpoly.bernstein_5_2_04, 1e-12);
      expect(BernsteinBasis(3, 1, -0.1)).toBe(0);
      expect(BernsteinBasis(3, 1, 1.1)).toBe(0);
      expect(BernsteinBasis(3, 5, 0.5)).toBe(0);
    });
  });

  describe('PchipInterpolator, Akima1DInterpolator, and makima (rows 13, 49, 54)', () => {
    it('matches SciPy PchipInterpolator, Akima1DInterpolator(akima), and Akima1DInterpolator(makima)', () => {
      const { x, y, xq } = ref.shapePreserving;
      const pc = new PchipInterpolator(x, y);
      expectArrClose(pc.evaluate(xq), ref.shapePreserving.pchip, 1e-11);
      expectArrClose(pc.derivative(1).evaluate(xq), ref.shapePreserving.pchip_d1, 1e-11);
      expectRelClose(pc.integrate(0, 7), ref.shapePreserving.pchip_int, 1e-11);

      const ak = new Akima1DInterpolator(x, y, { method: 'akima' });
      expectArrClose(ak.evaluate(xq), ref.shapePreserving.akima, 1e-11);

      const mk = new Akima1DInterpolator(x, y, { method: 'makima' });
      expectArrClose(mk.evaluate(xq), ref.shapePreserving.makima, 1e-11);
      // MATLAB makima extrapolates by default, matching Akima1DInterpolator(method='makima', extrapolate=true)
      const mkExtrap = new Akima1DInterpolator(x, y, { method: 'makima', extrapolate: true });
      expectArrClose(makima(x, y, xq), mkExtrap.evaluate(xq), 1e-12);
      expectArrClose(makima(x, y, xq.slice(1, -1)), ref.shapePreserving.makima.slice(1, -1), 1e-11);
    });
  });

  describe('interp, linterp, interp1, interp1d, interpft (rows 4-6, 8, 43)', () => {
    it('matches NumPy interp clamping, left/right, and period while keeping linearInterp backward-compatible', () => {
      const { x, y, xq } = ref.numpyInterp;
      expectArrClose(interp(xq, x, y), ref.numpyInterp.default, 1e-12);
      expectArrClose(interp(xq, x, y, { left: -99, right: 99 }), ref.numpyInterp.leftRight, 1e-12);
      expectArrClose(
        interp([-1, 0, 1.5, 4.5, 7.5], [0.5, 1.5, 3.0], [1.0, 4.0, 2.0], { period: 4.0 }),
        ref.numpyInterp.periodic,
        1e-12
      );
      // linearInterp keeps extrapolating linearly (backward compatibility)
      expect(linearInterp([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9], -1)).toBe(-2);

      // linterp supports numeric & Unit vectors
      expectRelClose(linterp([0, 1, 2], [0, 2, 6], 1.5), 4, 1e-12);
      const u = (s: string): UnitInstance => unit(s) as UnitInstance;
      const uRes = linterp([u('0 s'), u('2 s')], [u('0 m'), u('10 m')], u('1 s'));
      expect(uRes.toNumeric('m')).toBeCloseTo(5, 12);
    });

    it('matches SciPy interp1d kinds and MATLAB interp1 methods', () => {
      const { x, y, xq } = ref.interp1d;
      expectArrClose(interp1d(x, y, { kind: 'linear' })(xq), ref.interp1d.linear, 1e-12);
      expectArrClose(interp1d(x, y, { kind: 'nearest' })(xq), ref.interp1d.nearest, 1e-12);
      expectArrClose(interp1d(x, y, { kind: 'previous' })(xq), ref.interp1d.previous, 1e-12);
      expectArrClose(interp1d(x, y, { kind: 'next' })(xq), ref.interp1d.next, 1e-12);
      expectArrClose(interp1d(x, y, { kind: 'quadratic' })(xq), ref.interp1d.quadratic, 1e-11);
      expectArrClose(interp1d(x, y, { kind: 'cubic' })(xq), ref.interp1d.cubic, 1e-11);

      // bounds_error & fill_value
      const bounded = interp1d(x, y, { boundsError: true });
      expect(() => bounded(-1)).toThrow(RangeError);
      const filled = interp1d(x, y, { boundsError: false, fillValue: [-5, 5] });
      expect(filled(-1)).toBe(-5);
      expect(filled(10)).toBe(5);

      // MATLAB interp1 methods (MATLAB 'nearest' breaks midpoint ties upward = SciPy 'nearest-up')
      expectArrClose(interp1(x, y, xq, 'linear'), ref.interp1d.linear, 1e-12);
      expectArrClose(
        interp1(x, y, xq, 'nearest'),
        interp1d(x, y, { kind: 'nearest-up' })(xq),
        1e-12
      );
      expectArrClose(interp1(x, y, xq, 'previous'), ref.interp1d.previous, 1e-12);
      expectArrClose(interp1(x, y, xq, 'next'), ref.interp1d.next, 1e-12);
      expectArrClose(interp1(x, y, xq, 'pchip'), new PchipInterpolator(x, y).evaluate(xq), 1e-11);
      expectArrClose(interp1(x, y, xq, 'makima'), makima(x, y, xq), 1e-11);
      expectArrClose(interp1(x, y, xq, 'spline'), spline(x, y, xq), 1e-11);
      expect(Number.isNaN(interp1(x, y, -1, 'linear'))).toBe(true);
      expectRelClose(interp1(x, y, -1, 'linear', 'extrap'), -2, 1e-12);
      expect(interp1(x, y, -1, 'linear', 42)).toBe(42);

      // Matrix inputs
      const mOut = interp1(matrix([0, 1, 2]), matrix([0, 2, 4]), [0.5, 1.5], 'linear');
      expectArrClose(mOut, [1, 3], 1e-12);
    });

    it('matches Fourier resampling in interpft', () => {
      expectArrClose(interpft(ref.interpft.y, 16), ref.interpft.n16, 1e-11);
      expectArrClose(interpft(ref.interpft.y, 24), ref.interpft.n24, 1e-11);
    });
  });

  describe('Edge cases and error handling', () => {
    it('throws clear errors on empty, NaN, non-monotonic, and wrong-type inputs', () => {
      expect(() => new CubicSpline([], [])).toThrow(RangeError);
      expect(() => new CubicSpline([0, 0, 1], [0, 1, 2])).toThrow(RangeError);
      expect(() => new CubicSpline([0, NaN, 2], [0, 1, 2])).toThrow(RangeError);
      expect(() => new PPoly([], [0, 1])).toThrow(RangeError);
      expect(() => mkpp([1, 1], [[1]])).toThrow(RangeError);
      expect(() => BernsteinBasis(-1, 0, 0.5)).toThrow(RangeError);
      expect(Number.isNaN(new CubicSpline([0, 1, 2], [0, 1, 4]).evaluate(NaN))).toBe(true);
      expect(Number.isNaN(interp(NaN, [0, 1], [0, 1]))).toBe(true);
    });
  });
});
