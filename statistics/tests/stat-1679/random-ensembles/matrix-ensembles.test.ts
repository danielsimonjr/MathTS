/**
 * Matrix ensembles of issue #1679. There is no engine with these objects here, so the tests use
 * their defining identities: the symmetry classes of the draws, the moments of the traces under the
 * Haar measures (Diaconis and Evans, 2001), eigenvalue densities that integrate to 1 and that agree
 * with the matrix densities, and the known marginal laws of the draws.
 */
import { describe, it, expect } from 'vitest';
import { Complex, DomainError } from '@danielsimonjr/mathts-core';
import {
  circularOrthogonalMatrixDist,
  circularQuaternionMatrixDist,
  circularRealMatrixDist,
  circularSymplecticMatrixDist,
  circularUnitaryMatrixDist,
  gaussianOrthogonalMatrixDist,
  gaussianSymplecticMatrixDist,
  gaussianUnitaryMatrixDist,
  normalDist,
} from '../../../src/analysis.js';
import {
  expectNear,
  ksBound,
  ksDistance,
  meanOf,
  uniformStream,
  wrongType,
} from '../../stat-1677/oracle-helpers.js';

type Matrix = readonly (readonly Complex[])[];

/** `A^* B`, or `A^T B`. */
function times(a: Matrix, b: Matrix, conjugate: boolean): Complex[][] {
  const sign = conjugate ? -1 : 1;
  return a.map((_, i) =>
    b.map((_unused, j) => {
      let [re, im] = [0, 0];
      a.forEach((row, k) => {
        const [x, y] = [row[i], b[k][j]];
        re += x.re * y.re - sign * x.im * y.im;
        im += x.re * y.im + sign * x.im * y.re;
      });
      return new Complex(re, im);
    })
  );
}

function expectMatrix(actual: Matrix, wanted: (i: number, j: number) => number | Complex): void {
  actual.forEach((row, i) =>
    row.forEach((z, j) => {
      const w = wanted(i, j);
      const [re, im] = typeof w === 'number' ? [w, 0] : [w.re, w.im];
      expect(Math.hypot(z.re - re, z.im - im), `entry ${i}, ${j}`).toBeLessThan(1e-13);
    })
  );
}

const identity = (i: number, j: number): number => (i === j ? 1 : 0);
/** `J = [[0, -I], [I, 0]]` of order `2n`. */
const form = (n: number): Complex[][] =>
  Array.from({ length: 2 * n }, (_, i) =>
    Array.from(
      { length: 2 * n },
      (_unused, j) => new Complex(i + n === j ? -1 : i === j + n ? 1 : 0, 0)
    )
  );
const trace = (m: Matrix): Complex =>
  m.reduce((acc, row, i) => new Complex(acc.re + row[i].re, acc.im + row[i].im), new Complex(0, 0));

/** Integral over `[a, b]^2` of a function that is periodic or tiny at the ends. */
function planeIntegral(f: (x: number, y: number) => number, a: number, b: number, n = 240): number {
  const h = (b - a) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) sum += f(a + (i + 0.5) * h, a + (j + 0.25) * h);
  }
  return sum * h * h;
}

describe('circular ensembles', () => {
  const draws = 4000;

  it('CUE: unitary with the moments of the Haar measure', () => {
    const d = circularUnitaryMatrixDist(4);
    expect(d.shape).toEqual([4, 4]);
    const uniform = uniformStream(1);
    const u = d.sampleWith(uniform);
    expectMatrix(times(u, u, true), identity);
    const traces = d.sampleWith(uniform, draws).map(trace);
    // E|tr U|^2 = 1, E|tr U|^4 = 2 and E(tr U)^2 = 0.
    const squares = traces.map((t) => t.re ** 2 + t.im ** 2);
    expect(Math.abs(meanOf(squares) - 1)).toBeLessThan(5 / Math.sqrt(draws));
    expect(Math.abs(meanOf(squares.map((s) => s * s)) - 2)).toBeLessThan(25 / Math.sqrt(draws));
    expect(Math.abs(meanOf(traces.map((t) => t.re ** 2 - t.im ** 2)))).toBeLessThan(
      5 / Math.sqrt(draws)
    );
  });

  it('COE: symmetric and unitary', () => {
    const d = circularOrthogonalMatrixDist(5);
    const s = d.sampleWith(uniformStream(2));
    expectMatrix(times(s, s, true), identity);
    expectMatrix(s, (i, j) => s[j][i]);
    // E|S_11|^2 = 2 / (n + 1) and E|tr S|^2 = 2n / (n + 1).
    const sample = d.sampleWith(uniformStream(3), draws);
    const corner = meanOf(sample.map((m) => m[0][0].re ** 2 + m[0][0].im ** 2));
    expect(Math.abs(corner - 2 / 6)).toBeLessThan(5 * (0.3 / Math.sqrt(draws)));
    const power = meanOf(sample.map((m) => trace(m).re ** 2 + trace(m).im ** 2));
    expect(Math.abs(power - 10 / 6)).toBeLessThan(12 / Math.sqrt(draws));
  });

  it('CSE: unitary and self-dual, so that eigenvalues are double', () => {
    const n = 3;
    const d = circularSymplecticMatrixDist(n);
    expect(d.shape).toEqual([6, 6]);
    const s = d.sampleWith(uniformStream(4));
    expectMatrix(times(s, s, true), identity);
    // S^R = J^T S^T J = S, that is S^T J = J S.
    const left = times(s, form(n), false);
    const right = times(
      form(n).map((r) => r.map((z) => new Complex(-z.re, 0))),
      s,
      false
    );
    expectMatrix(left, (i, j) => right[i][j]);
    // E|tr S|^2 = 4n / (2n - 1) for the trace over the double eigenvalues.
    const power = meanOf(
      d.sampleWith(uniformStream(5), draws).map((m) => trace(m).re ** 2 + trace(m).im ** 2)
    );
    expect(Math.abs(power - 12 / 5)).toBeLessThan(15 / Math.sqrt(draws));
  });

  it('CRE: orthogonal with both signs of the determinant', () => {
    const d = circularRealMatrixDist(3);
    const sample = d.sampleWith(uniformStream(6), draws);
    const q = sample[0];
    q.forEach((_, i) =>
      q.forEach((_unused, j) =>
        expectNear(
          q.reduce((acc, row) => acc + row[i] * row[j], 0),
          identity(i, j),
          0,
          '',
          1e-14
        )
      )
    );
    const det = (m: number[][]): number =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    expect(Math.abs(meanOf(sample.map(det)))).toBeLessThan(5 / Math.sqrt(draws));
    // A coordinate of a uniform point of the sphere in three dimensions is uniform (Archimedes).
    expect(
      ksDistance(
        sample.map((m) => m[1][2]),
        (x) => (x + 1) / 2
      )
    ).toBeLessThan(ksBound(draws));
  });

  it('CQE: symplectic and unitary', () => {
    const n = 2;
    const d = circularQuaternionMatrixDist(n);
    const u = d.sampleWith(uniformStream(7));
    expectMatrix(times(u, u, true), identity);
    expectMatrix(times(u, times(transposed(form(n)), u, false), false), (i, j) => form(n)[i][j]);
    // The trace is real, E tr = 0, E tr^2 = 1 and E tr^4 = 3 for n >= 2.
    const traces = d.sampleWith(uniformStream(8), draws).map(trace);
    expect(Math.max(...traces.map((t) => Math.abs(t.im)))).toBeLessThan(1e-13);
    const squares = traces.map((t) => t.re ** 2);
    expect(Math.abs(meanOf(squares) - 1)).toBeLessThan(8 / Math.sqrt(draws));
    expect(Math.abs(meanOf(squares.map((s) => s * s)) - 3)).toBeLessThan(50 / Math.sqrt(draws));
  });

  it('has eigenvalue densities with the integral 1 and the right trace moments', () => {
    const ring = [
      { d: circularOrthogonalMatrixDist(2), power: 4 / 3 },
      { d: circularUnitaryMatrixDist(2), power: 1 },
      { d: circularSymplecticMatrixDist(2), power: 2 / 3 },
    ];
    for (const { d, power } of ring) {
      const density = (x: number, y: number): number => Math.exp(d.eigenangleLogDensity([x, y]));
      // The orthogonal density has a kink, hence the tolerance.
      expectNear(planeIntegral(density, 0, 2 * Math.PI), 1, 1e-4);
      const square = (x: number, y: number): number => 2 + 2 * Math.cos(x - y);
      expectNear(
        planeIntegral((x, y) => density(x, y) * square(x, y), 0, 2 * Math.PI),
        power,
        1e-4
      );
    }
    const q = circularQuaternionMatrixDist(2);
    const density = (x: number, y: number): number => Math.exp(q.eigenangleLogDensity([x, y]));
    expectNear(planeIntegral(density, 0, Math.PI), 1, 1e-12);
    const real = (x: number, y: number): number => (2 * Math.cos(x) + 2 * Math.cos(y)) ** 2;
    expectNear(
      planeIntegral((x, y) => density(x, y) * real(x, y), 0, Math.PI),
      1,
      1e-12
    );
    expect(q.eigenangleLogDensity([4, 1])).toBe(-Infinity);
    expect(ring[0].d.eigenangleLogDensity([-1, 1])).toBe(-Infinity);
    expect(() => q.eigenangleLogDensity([1])).toThrow(RangeError);
  });
});

function transposed(m: Matrix): Complex[][] {
  return m.map((_, i) => m.map((row) => row[i]));
}

describe('Gaussian ensembles', () => {
  const sigma = 1.3;

  it('GOE: symmetric with the documented variances', () => {
    const d = gaussianOrthogonalMatrixDist(3, sigma);
    const sample = d.sampleWith(uniformStream(9), 3000);
    expect(sample.every((h) => h[0][1] === h[1][0] && h[1][2] === h[2][1])).toBe(true);
    expect(
      ksDistance(
        sample.map((h) => h[0][2]),
        normalDist(0, sigma).cdf
      )
    ).toBeLessThan(ksBound(3000));
    expect(
      ksDistance(
        sample.map((h) => h[1][1]),
        normalDist(0, Math.SQRT2 * sigma).cdf
      )
    ).toBeLessThan(ksBound(3000));
    // exp(-tr(H^2) / (4 sigma^2)), normalized.
    const h = [
      [0.5, -1, 0.2],
      [-1, 0.3, 0.7],
      [0.2, 0.7, -2],
    ];
    const square = 0.25 + 0.09 + 4 + 2 * (1 + 0.04 + 0.49);
    const zero = [0, 1, 2].map(() => [0, 0, 0]);
    expectNear(d.logpdf(h) - d.logpdf(zero), -square / (4 * sigma ** 2), 1e-13);
    expectNear(
      d.logpdf(zero),
      -3 * Math.log(2 * Math.PI) - 6 * Math.log(sigma) - 1.5 * Math.LN2,
      1e-14
    );
    expectNear(d.pdf(h), Math.exp(d.logpdf(h)), 1e-15);
    expect(
      d.logpdf([
        [0, 1, 0],
        [2, 0, 0],
        [0, 0, 0],
      ])
    ).toBe(-Infinity);
    expect(() => d.logpdf([[1]])).toThrow(RangeError);
  });

  it('GUE and GSE: self-adjoint with the documented densities', () => {
    const unitary = gaussianUnitaryMatrixDist(2, sigma);
    const symplectic = gaussianSymplecticMatrixDist(2, sigma);
    for (const d of [unitary, symplectic]) {
      const [h, k] = d.sampleWith(uniformStream(10), 2);
      expectMatrix(h, (i, j) => h[j][i].conjugate());
      const square = (m: Matrix): number => trace(times(m, m, true)).re;
      expectNear(d.logpdf(h) - d.logpdf(k), (square(k) - square(h)) / (2 * sigma ** 2), 1e-12);
      const broken = h.map((row) => [...row]);
      broken[0][1] = new Complex(9, 9);
      expect(d.pdf(broken)).toBe(0);
    }
    const n = 2;
    const h = symplectic.sampleWith(uniformStream(11));
    // H J = J H^T = J conj(H).
    const left = times(transposed(h), form(n), false);
    const right = times(transposed(form(n)), transposed(h), false);
    expectMatrix(left, (i, j) => right[i][j]);
    const entries = (d: typeof unitary, i: number, j: number): number[] =>
      d.sampleWith(uniformStream(12), 3000).map((m) => m[i][j].re);
    const bound = ksBound(3000);
    const check = (d: typeof unitary, i: number, j: number, deviation: number): void => {
      expect(ksDistance(entries(d, i, j), normalDist(0, deviation).cdf)).toBeLessThan(bound);
    };
    check(unitary, 0, 0, sigma);
    check(unitary, 0, 1, sigma / Math.SQRT2);
    check(symplectic, 1, 1, sigma / Math.SQRT2);
    check(symplectic, 0, 3, sigma / 2);
  });

  it('has eigenvalue densities that agree with the traces of the draws', () => {
    // E tr H^2 of the matrix, over the distinct eigenvalues: 6, 4 and 3 times sigma^2.
    const cases = [
      { d: gaussianOrthogonalMatrixDist(2, sigma), square: 6 },
      { d: gaussianUnitaryMatrixDist(2, sigma), square: 4 },
      { d: gaussianSymplecticMatrixDist(2, sigma), square: 3 },
    ];
    for (const { d, square } of cases) {
      const density = (x: number, y: number): number => Math.exp(d.eigenvalueLogDensity([x, y]));
      // The orthogonal density has a kink, hence the tolerance.
      expectNear(planeIntegral(density, -14, 14, 600), 1, 1e-3);
      expectNear(
        planeIntegral((x, y) => density(x, y) * (x * x + y * y), -14, 14, 600),
        square * sigma ** 2,
        1e-3
      );
    }
    expect(cases.map(({ d }) => d.beta)).toEqual([1, 2, 4]);
    // For the order 1 the eigenvalue is the entry.
    expectNear(
      gaussianSymplecticMatrixDist(1, sigma).eigenvalueLogDensity([0.4]),
      normalDist(0, sigma / Math.SQRT2).logpdf(0.4),
      1e-14
    );
  });

  it('checks its arguments', () => {
    expect(() => gaussianOrthogonalMatrixDist(0)).toThrow(RangeError);
    expect(() => gaussianUnitaryMatrixDist(2, -1)).toThrow(DomainError);
    expect(() => gaussianSymplecticMatrixDist(wrongType({}))).toThrow(TypeError);
    expect(() => circularUnitaryMatrixDist(1.5)).toThrow(RangeError);
    expect(() => circularRealMatrixDist(2).sampleWith(uniformStream(1), -1)).toThrow(RangeError);
    expect(circularRealMatrixDist(2).sampleWith(uniformStream(1), 0)).toEqual([]);
  });
});
