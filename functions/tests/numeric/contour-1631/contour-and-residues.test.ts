/**
 * Contour integrals, principal values and residue sums of #1631. The references in contour-ref.json come from
 * sympy (residues) and mpmath (antiderivatives, Ei, li); see contour-ref.py.
 */
import { readFileSync } from 'node:fs';
import { Complex } from '@danielsimonjr/mathts-core';
import { describe, it, expect } from 'vitest';
import { ResidueSum } from '../../../../cas/src/domain/index.js';
import { NContourIntegrate, principalValue } from '../../../src/numeric/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

type Pair = [number, number];

const ref = JSON.parse(readFileSync(new URL('./contour-ref.json', import.meta.url), 'utf8')) as {
  rationalSums: [string, Pair][];
  upperHalfPlane: [string, Pair][];
  listedPoles: [string, Pair[], Pair][];
  circles: Record<string, Pair>;
  segments: Record<string, Pair>;
  principalValues: Record<string, number>;
};

function expectNear(got: Complex, [re, im]: Pair, tol: number): void {
  const size = Math.max(1, Math.hypot(re, im));
  expect(Math.hypot(got.re - re, got.im - im) / size).toBeLessThan(tol);
}

const one = new Complex(1, 0);
const twoPoles = (z: Complex): Complex => {
  const w = z.add(new Complex(2, 0));
  return z.exp().divide(z.subtract(one).multiply(w).multiply(w));
};

describe('ResidueSum', () => {
  it.each(ref.rationalSums)('sums every residue of %s exactly', (f, want) => {
    expectNear(ResidueSum(f), want, 1e-15);
  });

  it.each(ref.upperHalfPlane)('sums the residues of %s in the upper half plane', (f, want) => {
    expectNear(ResidueSum(f, { region: (p) => p.im > 0 }), want, 1e-12);
  });

  it.each(ref.listedPoles)('sums the residues of %s at the listed poles', (f, poles, want) => {
    const list = poles.map(([re, im]) => new Complex(re, im));
    expectNear(ResidueSum(f, { poles: list }), want, 1e-12);
  });

  it('accepts a function and another variable', () => {
    expectNear(
      ResidueSum((z) => one.divide(z), { poles: [0] }),
      [1, 0],
      1e-14
    );
    expectNear(ResidueSum('(3*s+1)/(s^2-1)', { variable: 's' }), [3, 0], 1e-15);
  });

  it('rejects an f without known poles and wrong types', () => {
    expect(() => ResidueSum('exp(z)/z')).toThrow(RangeError);
    expect(() => ResidueSum((z) => z)).toThrow(RangeError);
    expect(() => invokeRuntime(ResidueSum, 3)).toThrow(TypeError);
    expect(() => invokeRuntime(ResidueSum, '1/z', { poles: 0 })).toThrow(TypeError);
    expect(() => invokeRuntime(ResidueSum, '1/z', { poles: ['0'] })).toThrow(TypeError);
  });
});

describe('NContourIntegrate', () => {
  it('integrates around circles', () => {
    const unit = { center: 0, radius: 1 };
    const inverse = NContourIntegrate((z) => one.divide(z), unit);
    expectNear(inverse.value, ref.circles.inverse, 1e-12);
    expect(inverse.converged).toBe(true);
    const cube = (z: Complex): Complex => z.exp().divide(z.multiply(z).multiply(z));
    expectNear(NContourIntegrate(cube, unit).value, ref.circles.expOverCube, 1e-11);
    expectNear(
      NContourIntegrate(twoPoles, { center: 0, radius: 3 }).value,
      ref.circles.twoPoles,
      1e-11
    );
    // conj(z) is not analytic: 2i times the enclosed area.
    const disc = NContourIntegrate((z) => new Complex(z.re, -z.im), { center: one, radius: 2 });
    expectNear(disc.value, ref.circles.conjugate, 1e-12);
  });

  it('integrates along polylines and curves', () => {
    const points = [new Complex(1, 1), 3, new Complex(-2, 0.5)];
    expectNear(NContourIntegrate((z) => z.exp(), points).value, ref.segments.exp, 1e-12);
    expectNear(NContourIntegrate((z) => z.exp(), { points, closed: true }).value, [0, 0], 1e-12);
    const square = [new Complex(1, 1), new Complex(-1, 1), new Complex(-1, -1), new Complex(1, -1)];
    const around = NContourIntegrate((z) => one.divide(z), { points: square, closed: true });
    expectNear(around.value, ref.circles.inverse, 1e-12);
    const spiral = NContourIntegrate((z) => z.sin(), {
      z: (t) => new Complex(t * Math.cos(t), t * Math.sin(t)),
      dz: (t) => new Complex(Math.cos(t) - t * Math.sin(t), Math.sin(t) + t * Math.cos(t)),
      from: 0,
      to: 6,
    });
    expectNear(spiral.value, ref.segments.spiral, 1e-11);
  });

  it('rejects wrong arguments', () => {
    const f = (z: Complex): Complex => z;
    expect(() => invokeRuntime(NContourIntegrate, 'z', [0, 1])).toThrow(TypeError);
    expect(() => invokeRuntime(NContourIntegrate, f, 3)).toThrow(TypeError);
    expect(() => NContourIntegrate(f, { center: 0, radius: -1 })).toThrow(RangeError);
    expect(() => NContourIntegrate(f, [0])).toThrow(RangeError);
    expect(() => invokeRuntime(NContourIntegrate, () => 'x', [0, 1])).toThrow(TypeError);
    expect(() => NContourIntegrate(f, [0, 1], { epsabs: -1 })).toThrow(RangeError);
    expect(() => NContourIntegrate(f, [0, 1], { tol: 1 } as object)).toThrow(TypeError);
  });
});

describe('principalValue', () => {
  const pv = ref.principalValues;
  it.each([
    ['reciprocal', (x: number) => 1 / x, -1, 2, 0],
    ['ei', (x: number) => Math.exp(x) / x, -Infinity, 2, 0],
    ['li', (x: number) => 1 / Math.log(x), 0, 3, 1],
    ['twoPoles', (x: number) => 1 / (x * x - 1), -3, 4, [1, -1]],
    ['cubic', (x: number) => 1 / x ** 3, -1, 3, 0],
    ['hilbert', (x: number) => 1 / ((x * x + 1) * (x - 2)), -Infinity, Infinity, 2],
    ['semiInfinite', (x: number) => Math.exp(-x) / (x - 1), 0, Infinity, 1],
  ] as [string, (x: number) => number, number, number, number | number[]][])(
    'integrates %s',
    (name, f, a, b, poles) => {
      const r = principalValue(f, a, b, poles);
      // The two halves around a pole cancel, so the rounding of f near the pole stays in the sum
      // (measured: 7e-12 for li, and below 6e-14 for the others).
      expect(Math.abs(r.value - pv[name])).toBeLessThan(1e-10);
    }
  );

  it('reports an even pole as not converged and rejects wrong arguments', () => {
    expect(principalValue((x) => 1 / (x * x), -1, 1, 0).converged).toBe(false);
    expect(() => principalValue((x) => 1 / x, -1, 1, 1)).toThrow(RangeError);
    expect(() => principalValue((x) => 1 / x, 1, -1, 0)).toThrow(RangeError);
    expect(() => invokeRuntime(principalValue, (x: number) => 1 / x, -1, 1, '0')).toThrow(
      TypeError
    );
    expect(() => invokeRuntime(principalValue, 1, -1, 1, 0)).toThrow(TypeError);
  });
});
