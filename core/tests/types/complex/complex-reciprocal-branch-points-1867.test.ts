/**
 * #1867: the inverse functions defined through 1/z — `asec`, `acsc`, `acot`, `asech`, `acsch`,
 * `acoth` — are accurate also near their branch points.
 *
 * Before, each composite computed `g(1/z)` from the ROUNDED 1/z. Near a branch point of `g` (w = ±1
 * for acos, asin, acosh, atanh; w = ±i for asinh, atan) `g` is ill-conditioned in the distance to
 * that point, and rounding 1/z moves the distance by up to an ulp of 1, which can be all of it:
 * `asec(0.9999999999999999 + 1e-20i)` had a real part 30% off. Now each composite takes that
 * distance from z (see `reciprocalUnitGap`, `complexAtanhOfReciprocalParts` in
 * `core/src/types/complex/complex-kernels.ts`).
 *
 * Reference: `g` evaluated in binary arbitrary precision (`helpers/complex-reference.ts`) at the
 * EXACT 1/z (formed at the input's precision plus 64 bits), so the reference is the composite
 * itself, not `g` at a rounded point. Inputs: the 21 magnitudes of `complex-sweep.ts` in both parts,
 * all four quadrants and both signs of zero, and a dense grid within 1e-12 of every branch point
 * (z = ±1 for asec, acsc, asech, acoth; z = ±i for acsch, acot), with offsets down to one ulp and
 * imaginary (real) offsets down to 5e-324.
 *
 * Error bound: 3 ulps in each part (the bound of the kernels). The measured maxima are asserted
 * per function below; the largest is 2.49 ulps, asec(0.9999999999997 − 1e-160i).
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '../../../src/types/complex/complex.js';
import { toNumber, ulpError } from '../../helpers/bigfloat.js';
import {
  fromParts,
  precisionFor,
  refAcos,
  refAcosh,
  refAsin,
  refAsinh,
  refAtan,
  refAtanh,
  refInverse,
  type RefComplex,
} from '../../helpers/complex-reference.js';
import { MAGNITUDES } from '../../helpers/complex-sweep.js';

type Ref = (z: RefComplex, precision: number) => RefComplex;

const BOUND = 3;

/**
 * g(1/z), with 1/z rounded to `precisionFor(z) + 64` bits (far below any distance to a branch
 * point that a double input can produce) and `g` evaluated with enough bits that the exact squares
 * and square roots of the reference formulas stay exact for that many-bit w (so a real part or an
 * imaginary part that is exactly zero, as Im acos(w) for real |w| < 1, comes out zero).
 */
function exactComposite(g: Ref, x: number, y: number): RefComplex {
  const z = fromParts(x, y);
  const pw = precisionFor(z) + 64;
  const w = refInverse(z, pw);
  // On an axis a part of g is exactly zero, and only enough bits to keep the squares and
  // roots of the reference exact show that; elsewhere 64 guard bits suffice (and cost less).
  return g(w, precisionFor(w) + (x === 0 || y === 0 ? pw : 64));
}

interface Case {
  name: string;
  method: (z: Complex) => Complex;
  g: Ref;
  /** Branch points of the composite in z: on the real axis (±1) or on the imaginary axis (±i). */
  axis: 'real' | 'imaginary';
  /** The largest errors measured on the subnormal sweep rows and on the branch-point grid, in ulps. */
  measured: { sweep: number; grid: number };
}

const CASES: Case[] = [
  {
    name: 'asec',
    method: (z) => z.asec(),
    g: refAcos,
    axis: 'real',
    measured: { sweep: 0.97, grid: 2.5 },
  },
  {
    name: 'acsc',
    method: (z) => z.acsc(),
    g: refAsin,
    axis: 'real',
    measured: { sweep: 0.97, grid: 1.63 },
  },
  {
    name: 'asech',
    method: (z) => z.asech(),
    g: refAcosh,
    axis: 'real',
    measured: { sweep: 0.97, grid: 2.5 },
  },
  {
    name: 'acoth',
    method: (z) => z.acoth(),
    g: refAtanh,
    axis: 'real',
    measured: { sweep: 0.88, grid: 1.01 },
  },
  {
    name: 'acsch',
    method: (z) => z.acsch(),
    g: refAsinh,
    axis: 'imaginary',
    measured: { sweep: 0.97, grid: 1.63 },
  },
  {
    name: 'acot',
    method: (z) => z.acot(),
    g: refAtan,
    axis: 'imaginary',
    measured: { sweep: 0.88, grid: 1.01 },
  },
];

/** Offsets from the branch point along its axis: within 1e-12, down to single ulps. */
const ALONG: number[] = (() => {
  const out = new Set<number>([0]);
  for (const d of [1e-12, 3e-13, 1e-13, 1e-14, 1e-15, 4e-16]) {
    out.add(d);
    out.add(-d);
  }
  for (let k = 1; k <= 4; k++) {
    out.add(k * 2 ** -52);
    out.add(-k * 2 ** -53);
  }
  return [...out];
})();

/** Offsets across the axis: both signs of zero, and magnitudes from 5e-324 to 1e-12. */
const ACROSS = [0, -0, 5e-324, -5e-324, 1e-300, -1e-160, 1e-40, -1e-20, 1e-16, -1e-14, 1e-12];

interface Measure {
  worst: number;
  worstAt: string;
  nonFinite: string[];
  count: number;
}

function measure(c: Case, points: [number, number][]): Measure {
  const m: Measure = { worst: 0, worstAt: '', nonFinite: [], count: 0 };
  for (const [x, y] of points) {
    if (x === 0 && y === 0) continue;
    // acot keeps real arguments in [0, π] (atan2(1, x)); see the separate test below.
    if (c.name === 'acot' && y === 0) continue;
    const atPole =
      (c.name === 'acoth' && y === 0 && Math.abs(x) === 1) ||
      (c.name === 'acot' && x === 0 && Math.abs(y) === 1);
    if (atPole) {
      // The poles z = ±1 of acoth and z = ±i of acot (the reference formula divides by zero).
      const got = c.method(new Complex(x, y));
      const pole = c.name === 'acoth' ? got.re : got.im;
      if (Number.isFinite(pole)) m.nonFinite.push(`pole (${x}, ${y}) -> ${pole}`);
      continue;
    }
    const ref = exactComposite(c.g, x, y);
    const refRe = toNumber(ref.re);
    const refIm = toNumber(ref.im);
    const got = c.method(new Complex(x, y));
    if (!Number.isFinite(refRe) || !Number.isFinite(refIm)) {
      // A pole (acoth at ±1, acot at ±i): the same infinity.
      if (!Number.isFinite(refRe) && got.re !== refRe)
        m.nonFinite.push(`(${x}, ${y}) re ${got.re}`);
      if (!Number.isFinite(refIm) && got.im !== refIm)
        m.nonFinite.push(`(${x}, ${y}) im ${got.im}`);
      continue;
    }
    m.count++;
    const e = Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im));
    if (e > m.worst) {
      m.worst = e;
      m.worstAt = `${c.name}(${x}, ${y}) -> (${got.re}, ${got.im}), reference (${refRe}, ${refIm})`;
    }
  }
  return m;
}

/**
 * The sweep points with a part of magnitude 5e-324 (where 1/z overflows). The other points of the
 * 21 × 21 magnitude grid are measured against the same exact reference in
 * `complex-reciprocal-inverses-1847.test.ts` (measured maxima there: asec, asech 2.28; acsc,
 * acsch 2.17; acoth, acot 1.26 ulps).
 */
function sweepPoints(): [number, number][] {
  const points: [number, number][] = [];
  for (const mx of MAGNITUDES) {
    for (const my of MAGNITUDES) {
      if (mx !== 5e-324 && my !== 5e-324) continue;
      for (const sx of [1, -1]) {
        for (const sy of [1, -1]) points.push([sx * mx, sy * my]);
      }
    }
  }
  return points;
}

function branchPoints(axis: 'real' | 'imaginary'): [number, number][] {
  const points: [number, number][] = [];
  for (const b of [1, -1]) {
    for (const d of ALONG) {
      for (const e of ACROSS) {
        const along = b + d;
        points.push(axis === 'real' ? [along, e] : [e, along]);
      }
    }
  }
  return points;
}

describe('reciprocal composites against the exact g(1/z) (#1867)', () => {
  it.each(CASES)(
    '$name: sweep of all quadrants with a part of 5e-324',
    (c) => {
      const m = measure(c, sweepPoints());
      expect(m.nonFinite).toEqual([]);
      expect(m.count).toBe(c.name === 'acot' ? 160 : 164);
      expect(m.worst, m.worstAt).toBeLessThanOrEqual(c.measured.sweep);
      expect(c.measured.sweep).toBeLessThanOrEqual(BOUND);
    },
    120_000
  );

  it.each(CASES)(
    '$name: dense grid within 1e-12 of the branch points',
    (c) => {
      const m = measure(c, branchPoints(c.axis));
      expect(m.nonFinite).toEqual([]);
      expect(m.count).toBe(c.name === 'acoth' || c.name === 'acot' ? 456 : 462);
      expect(m.worst, m.worstAt).toBeLessThanOrEqual(c.measured.grid);
      expect(c.measured.grid).toBeLessThanOrEqual(BOUND);
    },
    120_000
  );
});

describe('the cases of #1867', () => {
  /** The larger error of the two parts against the exact composite, in ulps. */
  function ulps(c: Case, x: number, y: number): number {
    const got = c.method(new Complex(x, y));
    const ref = exactComposite(c.g, x, y);
    return Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im));
  }
  const byName = (name: string): Case => CASES.find((c) => c.name === name) as Case;

  it('asec(0.9999999999999999 + 1e-20i): the real part is right (before: 30% off)', () => {
    const r = new Complex(0.9999999999999999, 1e-20).asec();
    const ref = exactComposite(refAcos, 0.9999999999999999, 1e-20);
    // Reference: 6.7108863931943…e-13 + 1.4901161208959…e-8 i.
    expect(Math.abs(r.re / toNumber(ref.re) - 1)).toBeLessThan(1e-15);
    expect(ulps(byName('asec'), 0.9999999999999999, 1e-20)).toBeLessThanOrEqual(BOUND);
  });

  it.each([
    ['asec', 0.9999999999999999, 1e-20],
    ['acsc', 0.9999999999999999, -1e-20],
    ['asech', -1.0000000000000002, 1e-30],
    ['acoth', 0.9999999999999999, 1e-20],
    ['acsch', 1e-20, 0.9999999999999999],
    ['acot', -1e-20, 1.0000000000000002],
  ] as const)('%s(%d + %di) is within 3 ulps next to a branch point', (name, x, y) => {
    expect(ulps(byName(name), x, y)).toBeLessThanOrEqual(BOUND);
  });

  it('acot keeps real arguments in [0, π] (compat shares the method with mathjs 15.3.0)', () => {
    // The principal value would be atan(−1/2) = −0.4636…; see the doc comment of `Complex.acot`.
    expect(new Complex(-2, 0).acot().re).toBe(Math.atan2(1, -2));
    expect(new Complex(2, 0).acot().re).toBe(Math.atan2(1, 2));
    // Off the axis it is the principal value atan(1/z), continuous with the axis from above for
    // x > 0 and equal to atan(1/z) (not π + …) for x < 0.
    const above = new Complex(-2, 1e-300).acot();
    expect(above.re).toBeCloseTo(-Math.atan(0.5), 15);
  });

  it('the poles: acoth(±1) and acot(±i) are infinite', () => {
    expect(new Complex(1, 0).acoth().re).toBe(Infinity);
    expect(new Complex(-1, 0).acoth().re).toBe(-Infinity);
    expect(new Complex(0, 1).acot()).toMatchObject({ re: 0, im: -Infinity });
    expect(new Complex(0, -1).acot()).toMatchObject({ re: 0, im: Infinity });
  });
});
