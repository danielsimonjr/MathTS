/**
 * Integration and differential tests in `@danielsimonjr/mathts-functions` for #1606 (TRIG-1):
 * - Re-export wiring from `@danielsimonjr/mathts-trigonometry` + `evaluate()` expressions
 * - Existing `haversine` (geodesic) and `sinc` (normalized) preserved unchanged
 * - Row 4 (`ArcCsch`) Complex regression pin against mpmath 1.3.0
 * - Row 24 (`unwrapPhase`) `{ discont, axis, period }` options pinned against NumPy 2.5.5
 * - Row 36 (`functionSingularities`) CAS symbolic singularity finder
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as F from '../../src/index.js';

interface UnwrapCase {
  input: number[] | number[][];
  options: { discont?: number; axis?: number; period?: number };
  expected: number[] | number[][];
}

interface FixtureSubset {
  acsch_complex: Array<{ re: number; im: number; val: { re: number; im: number } }>;
  unwrap: Record<string, UnwrapCase>;
}

const FIXTURE: FixtureSubset = JSON.parse(
  readFileSync(
    new URL('../../../trigonometry/tests/fixtures/trig-1606-ref.json', import.meta.url),
    'utf8'
  )
) as FixtureSubset;

function expectRelClose(actual: number, expected: number, relTol = 1e-12, absTol = 1e-14): void {
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(bound);
}

describe('#1606 functions barrel wiring and expression evaluation', () => {
  it('re-exports every new trig symbol and evaluates them in expressions', () => {
    expect(F.sind(30)).toBe(0.5);
    expect(F.cosd(60)).toBe(0.5);
    expect(F.tand(45)).toBe(1);
    expect(F.cotd(90)).toBe(0);
    expect(F.secd(60)).toBe(2);
    expect(F.cscd(30)).toBe(2);
    expect(F.asind(0.5)).toBe(30);
    expect(F.acosd(0.5)).toBe(60);
    expect(F.atand(1)).toBe(45);
    expect(F.acotd(1)).toBe(45);
    expect(F.asecd(2)).toBe(60);
    expect(F.acscd(2)).toBe(30);
    expect(F.atan2d(1, 1)).toBe(45);
    expect(F.sinpi(0.5)).toBe(1);
    expect(F.cospi(0.5)).toBe(0);
    expect(F.toRadians([0, 90, 180])).toEqual([0, Math.PI / 2, Math.PI]);
    expect(F.toDegrees([0, Math.PI / 2, Math.PI])).toEqual([0, 90, 180]);
    expect(F.cart2pol(3, 4)).toEqual({ theta: Math.atan2(4, 3), rho: 5 });
    expect(F.pol2cart(0, 5)).toEqual({ x: 5, y: 0 });
    expect(F.cart2sph(0, 0, 3)).toEqual({ azimuth: 0, elevation: Math.PI / 2, r: 3 });
    expect(F.sph2cart(0, 0, 3)).toEqual({ x: 3, y: 0, z: 0 });
    expect(F.gudermannian(0)).toBe(0);
    expect(F.inverseGudermannian(0)).toBe(0);
    expect(F.haversineFn(Math.PI)).toBe(1);
    expect(F.inverseHaversine(1)).toBe(Math.PI);
    expect(F.dmsList(45.5)).toEqual([45, 30, 0]);
    expect(F.fromDMS([45, 30, 0])).toBe(45.5);
    expect(F.sincUnnormalized(0)).toBe(1);

    // Expression evaluation via evaluate()
    expect(F.evaluate('sind(30)')).toBe(0.5);
    expect(F.evaluate('cosd(90)')).toBe(0);
    expect(F.evaluate('sinpi(1.5)')).toBe(-1);
    expect(F.evaluate('atan2d(1, 1)')).toBe(45);
    expect(F.evaluate('haversineFn(0)')).toBe(0);
    expect(F.evaluate('sincUnnormalized(0)')).toBe(1);
  });

  it('leaves existing geodesic haversine and normalized sinc untouched', () => {
    // Geodesic haversine distance (km) between identical points is 0, NYC-London ~5570 km
    expect(F.haversine(0, 0, 0, 0)).toBe(0);
    expect(F.haversine(40.7128, -74.006, 51.5074, -0.1278)).toBeGreaterThan(5500);
    // Normalized sinc(0.5) = sin(pi/2)/(pi/2) = 2/pi
    expectRelClose(F.sinc(0.5), 2 / Math.PI);
    // Unnormalized sincUnnormalized(pi/2) = 2/pi
    expectRelClose(F.sincUnnormalized(Math.PI / 2), 2 / Math.PI);
  });
});

describe('#1606 Row 4 regression pin: acsch on Complex', () => {
  it('matches mpmath 50-dps asinh(1/z) for Complex inputs', () => {
    for (const row of FIXTURE.acsch_complex) {
      const result = F.acsch(new Complex(row.re, row.im));
      expect(result).toBeInstanceOf(Complex);
      const c = result as Complex;
      expectRelClose(c.re, row.val.re);
      expectRelClose(c.im, row.val.im);
    }
    expectRelClose(F.acsch(2) as number, Math.asinh(0.5));
  });
});

describe('#1606 Row 24: unwrapPhase options ({ discont, axis, period }) vs NumPy 2.5.5', () => {
  for (const [name, testCase] of Object.entries(FIXTURE.unwrap)) {
    it(`matches numpy.unwrap for ${name}`, () => {
      const actual = Array.isArray(testCase.input[0])
        ? F.unwrapPhase(testCase.input as number[][], testCase.options)
        : F.unwrapPhase(testCase.input as number[], testCase.options);
      if (Array.isArray(testCase.expected[0])) {
        const expectedRows = testCase.expected as number[][];
        const actualRows = actual as number[][];
        expect(actualRows.length).toBe(expectedRows.length);
        for (let r = 0; r < expectedRows.length; r++) {
          expect(actualRows[r].length).toBe(expectedRows[r].length);
          for (let c = 0; c < expectedRows[r].length; c++) {
            expectRelClose(actualRows[r][c], expectedRows[r][c]);
          }
        }
      } else {
        const expectedVec = testCase.expected as number[];
        const actualVec = actual as number[];
        expect(actualVec.length).toBe(expectedVec.length);
        for (let i = 0; i < expectedVec.length; i++) {
          expectRelClose(actualVec[i], expectedVec[i]);
        }
      }
    });
  }

  it('supports 2-D DenseMatrix, SparseMatrix, and boxed Matrix with axis option', () => {
    const data = [
      [0, 4, 8],
      [1, 5, 9],
    ];
    const expectedAxis1 = F.unwrapPhase(data, { axis: 1 });
    const expectedAxis0 = F.unwrapPhase(data, { axis: 0 });

    const dm = DenseMatrix.fromArray(data);
    const dm1 = F.unwrapPhase(dm, { axis: 1 });
    expect(dm1).toBeInstanceOf(DenseMatrix);
    expect(dm1.toArray()).toEqual(expectedAxis1);

    const dm0 = F.unwrapPhase(dm, { axis: 0 });
    expect(dm0).toBeInstanceOf(DenseMatrix);
    expect(dm0.toArray()).toEqual(expectedAxis0);

    const sm = SparseMatrix.fromDense(dm);
    const sm1 = F.unwrapPhase(sm, { axis: 1 });
    expect(sm1).toBeInstanceOf(SparseMatrix);
    expect(sm1.toArray()).toEqual(expectedAxis1);

    const boxed = F.matrix(data);
    const boxed1 = F.unwrapPhase(boxed, { axis: 1 });
    expect(boxed1.toArray()).toEqual(expectedAxis1);
  });

  it('preserves 1-arg behavior and validates options cleanly', () => {
    expect(F.unwrapPhase([])).toEqual([]);
    expect(F.unwrapPhase([], { period: 360 })).toEqual([]);
    expect(F.unwrapPhase([[]], { axis: 1 })).toEqual([[]]);

    const callRaw = (...args: unknown[]): unknown => Reflect.apply(F.unwrapPhase, undefined, args);
    expect(() => callRaw([0, 4], { period: 0 })).toThrow(RangeError);
    expect(() => callRaw([0, 4], { period: -360 })).toThrow(RangeError);
    expect(() => callRaw([0, 4], { period: Infinity })).toThrow(RangeError);
    expect(() => callRaw([0, 4], { period: '360' })).toThrow(TypeError);
    expect(() => callRaw([0, 4], { discont: NaN })).toThrow(RangeError);
    expect(() => callRaw([0, 4], { discont: 'pi' })).toThrow(TypeError);
    expect(() => callRaw([0, 4], { axis: 1 })).toThrow(RangeError);
    expect(() => callRaw([0, 4], { axis: 0.5 })).toThrow(RangeError);
    expect(() =>
      callRaw(
        [
          [0, 4],
          [1, 5],
        ],
        { axis: 2 }
      )
    ).toThrow(RangeError);
    expect(() => callRaw([[0, 4], [1]], { axis: 1 })).toThrow(RangeError);
    expect(() => callRaw([0, 4], 123)).toThrow(TypeError);
  });
});

describe('#1606 Row 36: functionSingularities (CAS)', () => {
  it('finds poles of rational functions and negative powers', () => {
    const r1 = F.functionSingularities('1 / (x - 2)', 'x');
    expect(r1.points).toEqual([2]);
    expect(r1.conditions).toContain('x - 2 == 0');

    const r2 = F.functionSingularities('1 / (x^2 - 1)', 'x');
    expect(r2.points).toEqual([-1, 1]);

    const r3 = F.functionSingularities('(x - 3)^(-2)', 'x');
    expect(r3.points).toEqual([3]);
  });

  it('finds periodic poles of radian and degree trig functions', () => {
    const tanRes = F.functionSingularities('tan(x)', 'x', { domain: [-Math.PI, Math.PI] });
    expect(tanRes.conditions).toContain('cos(x) == 0');
    expect(tanRes.points.length).toBe(2);
    expectRelClose(tanRes.points[0], -Math.PI / 2);
    expectRelClose(tanRes.points[1], Math.PI / 2);
    expect(tanRes.singularities[0].periodic).toBeDefined();

    const cotRes = F.functionSingularities('cot(x)', 'x', { domain: [-Math.PI, Math.PI] });
    expect(cotRes.points.length).toBe(3);
    expectRelClose(cotRes.points[0], -Math.PI);
    expect(cotRes.points[1]).toBe(0);
    expectRelClose(cotRes.points[2], Math.PI);

    const tandRes = F.functionSingularities('tand(x)', 'x', { domain: [0, 360] });
    expect(tandRes.points).toEqual([90, 270]);
    expect(tandRes.conditions).toContain('cosd(x) == 0');

    const cscdRes = F.functionSingularities('cscd(x)', 'x', { domain: [0, 360] });
    expect(cscdRes.points).toEqual([0, 180, 360]);
  });

  it('finds logarithmic, branch, gamma, and returns empty for entire functions', () => {
    const logRes = F.functionSingularities('log(x - 3)', 'x');
    expect(logRes.points).toEqual([3]);
    expect(logRes.singularities[0].kind).toBe('logarithmic');

    const sqrtRes = F.functionSingularities('sqrt(x + 1)', 'x');
    expect(sqrtRes.points).toEqual([-1]);
    expect(sqrtRes.singularities[0].kind).toBe('branch');

    const gammaRes = F.functionSingularities('gamma(x)', 'x', { domain: [-3, 3] });
    expect(gammaRes.points).toEqual([-3, -2, -1, 0]);

    const entire = F.functionSingularities('sin(x) + x^2 + 1', 'x');
    expect(entire.points).toEqual([]);
    expect(entire.conditions).toEqual([]);
  });

  it('rejects invalid inputs with TypeError or RangeError', () => {
    const callRaw = (...args: unknown[]): unknown =>
      Reflect.apply(F.functionSingularities, undefined, args);
    expect(() => callRaw(123, 'x')).toThrow(TypeError);
    expect(() => callRaw('1/x', 42)).toThrow(TypeError);
    expect(() => callRaw('1/x', 'x', { domain: [5, 1] })).toThrow(RangeError);
    expect(() => callRaw('', 'x')).toThrow(RangeError);
  });
});
