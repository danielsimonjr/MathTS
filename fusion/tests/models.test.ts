import { describe, it, expect } from 'vitest';
import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import {
  fibonacciCategory,
  isingCategory,
  cyclicCategory,
  su2Category,
  checkHexagon,
  checkPentagon,
  checkModularData,
  centralCharge,
  centralChargePhase,
  verlindeDimension,
} from '../src/index.js';

describe('modular categories', () => {
  const fib = fibonacciCategory();
  const ising = isingCategory();
  it('matches the Fibonacci and Ising data of Rowell, Stong and Wang §5', () => {
    const d = fib.dimensions[1];
    expect(fib.T[1].equals(C.root(5, 2).embed(d.order))).toBe(true);
    expect(fib.R(1, 1, 0).equals(C.root(5, -2).embed(d.order))).toBe(true);
    expect(fib.R(1, 1, 1).equals(C.root(10, 3).embed(d.order))).toBe(true);
    expect(fib.F(1, 1, 1, 1, 0, 0).mul(d).equals(1n)).toBe(true);
    expect(centralCharge(fib)).toEqual({ numerator: 14, denominator: 5 });
    expect(ising.R(1, 1, 0).equals(C.root(16, -1).embed(32))).toBe(true);
    expect(ising.R(1, 1, 2).equals(C.root(16, 3).embed(32))).toBe(true);
    expect(ising.F(1, 1, 1, 1, 0, 0).mul(ising.dimensions[1]).equals(1n)).toBe(true);
    expect(centralCharge(ising)).toEqual({ numerator: 1, denominator: 2 });
    expect(ising.R(1, 1, 1).equals(0n)).toBe(true);
    expect(ising.F(1, 1, 1, 1, 1, 1).equals(0n)).toBe(true);
  });
  for (const [name, m] of [
    ['Fibonacci', fib],
    ['Ising', ising],
    ['SU(2) level 3', su2Category(3)],
    ['Z/2', cyclicCategory(2)],
    ['Z/3', cyclicCategory(3)],
  ] as const) {
    it(
      'satisfies modular, pentagon and hexagon equations for ' + name,
      () => {
        expect(checkModularData(m)).toBe(true);
        expect(checkPentagon(m)).toBe(true);
        expect(checkHexagon(m)).toBe(true);
      },
      30000
    );
  }
  it('matches SU(2) level 2 fusion and the explicit sine matrix', () => {
    const m = su2Category(2);
    expect(m.N).toEqual(ising.N);
    // SageMath 10.6 f_matrix.py:475–489, in channel order [0, 2].
    // Allow independent basis changes on the left and right fusion trees.
    const d = C.root(32, 12).sub(C.root(32, 4)).div(2n);
    const one = C.root(32, 0);
    const sage = [
      [d, d.mul(-1n)],
      [d, d],
    ];
    const actual = [0, 2].map((x) => [0, 2].map((y) => m.F(1, 1, 1, 1, x, y)));
    const row = [one, actual[1][0].div(sage[1][0])];
    const column = [one, actual[0][1].div(sage[0][1])];
    expect(row[1].equals(0n) || column[1].equals(0n)).toBe(false);
    for (const i of [0, 1])
      for (const j of [0, 1])
        expect(sage[i][j].mul(row[i]).mul(column[j]).equals(actual[i][j])).toBe(true);
    // Each scale appears once in both products of the cross ratio.
    expect(actual[0][0].mul(actual[1][1]).div(actual[0][1].mul(actual[1][0])).equals(-1n)).toBe(
      true
    );
    expect(centralChargePhase(m).mul(m.D).equals(C.root(32, 6).mul(2n))).toBe(true);
    expect(m.T[1].equals(C.root(16, 3).embed(32))).toBe(true);
    expect(centralCharge(m)).toEqual({ numerator: 3, denominator: 2 });
    for (const [a, row] of m.S.entries())
      for (const [b, z] of row.entries()) {
        const real = z.coefficients.reduce(
          (s, x, i) =>
            s +
            (Math.cos((2 * Math.PI * i) / z.order) * Number(x.numerator)) / Number(x.denominator),
          0
        );
        expect(real).toBeCloseTo(
          Math.sqrt(1 / 2) * Math.sin(((a + 1) * (b + 1) * Math.PI) / 4),
          13
        );
      }
    expect(cyclicCategory(5).D.mul(cyclicCategory(5).D).equals(5n)).toBe(true);
    expect(cyclicCategory(4).D.equals(2n)).toBe(true);
  });
  it('detects changed twists, dimensions, rules and symbols', () => {
    const z = new C(fib.D.order, []);
    const bad = { ...fib, T: [z, z] };
    expect(checkModularData(bad)).toBe(false);
    expect(checkModularData({ ...fib, T: [fib.T[0], z] })).toBe(false);
    expect(checkHexagon({ ...fib, R: () => z })).toBe(false);
    expect(checkPentagon({ ...fib, F: () => z })).toBe(false);
    expect(() => centralCharge(bad)).toThrow();
    expect(checkModularData({ ...fib, T: [fib.T[0], fib.T[0]] })).toBe(false);
    expect(checkModularData({ ...fib, N: cyclicCategory(2).N })).toBe(false);
    expect(checkHexagon({ ...fib, R: () => fib.T[1] })).toBe(false);
    expect(checkPentagon({ ...fib, F: (...args) => fib.F(...args).mul(-1n) })).toBe(false);
  });
  it('computes exact genus and puncture dimensions', () => {
    expect(verlindeDimension(fib, 0)).toBe(1n);
    expect(verlindeDimension(fib, 1)).toBe(2n);
    expect(verlindeDimension(fib, 2)).toBe(5n);
    expect(verlindeDimension(fib, 0, [1, 1, 1, 1, 1])).toBe(3n);
    expect(verlindeDimension(ising, 2)).toBe(10n);
    expect(verlindeDimension(cyclicCategory(3), 0, [1, 1])).toBe(0n);
    expect(() => verlindeDimension(fib, -1)).toThrow();
    expect(() => verlindeDimension(fib, 0, [4])).toThrow();
    expect(() => verlindeDimension({ ...fib, S: [[fib.T[1]]] }, 0)).toThrow();
  });
  it('rejects unsupported levels and ill-defined or degenerate forms', () => {
    expect(() => su2Category(9)).toThrow();
    expect(() => cyclicCategory(9)).toThrow();
    expect(() => cyclicCategory(4, 0.5)).toThrow();
    expect(() => cyclicCategory(4, 2)).toThrow();
    expect(() => cyclicCategory(3, 1)).toThrow();
  });
});
