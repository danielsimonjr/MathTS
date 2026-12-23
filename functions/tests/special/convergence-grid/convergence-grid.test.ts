/**
 * Special functions whose series, continued fractions or quadratures stopped at a fixed number of
 * terms and returned a wrong value without a message.
 *
 * mpmath reference: `convergence-grid-ref.py` writes `convergence-grid-ref.json`.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import * as mathts from '../../../src/index.js';

type Argument = number | number[] | number[][] | { re: number; im: number };
type Row = [Argument[], string | string[], string, number];

const { rows }: { rows: Record<string, Row[]> } = JSON.parse(
  readFileSync(new URL('./convergence-grid-ref.json', import.meta.url), 'utf8')
);

const coulomb =
  (part: 'F' | 'Fp' | 'G' | 'Gp') =>
  (l: number, eta: number, rho: number): number =>
    mathts.coulombFG(l, eta, rho)[part];

/** The functions under test; the reference names the parts of `coulombFG` as `coulombF`, .... */
const functions: Record<string, unknown> = {
  ...mathts,
  coulombF: coulomb('F'),
  coulombFp: coulomb('Fp'),
  coulombG: coulomb('G'),
  coulombGp: coulomb('Gp'),
};

/** The relative error that a row may have, before the allowance for the rounding of the arguments. */
const TOLERANCE = 1e-13;

const decode = (x: Argument): unknown =>
  typeof x === 'object' && !Array.isArray(x) ? new Complex(x.re, x.im) : x;

function errorOf(name: string, [args, re, im, sensitivity]: Row): string | null {
  const f = functions[name];
  if (typeof f !== 'function') return `${name} is not exported`;
  const got: unknown = f(...args.map(decode));
  const [x, y] = got instanceof Complex ? [got.re, got.im] : [got as number, 0];
  const size = Math.hypot(Number(re), Number(im));
  const error = Math.hypot(x - Number(re), y - Number(im));
  const allowed = TOLERANCE + 1e-15 * sensitivity;
  if (size === 0 ? error <= 1e-13 : error <= allowed * size) return null;
  return `${name}(${JSON.stringify(args)}) = ${x} + ${y}i, mpmath ${re} + ${im}i, error ${error / size}`;
}

describe('special functions against mpmath', () => {
  it.each(Object.keys(rows).filter((name) => name !== 'besselJZeros'))('%s', (name) => {
    expect(rows[name].map((row) => errorOf(name, row)).filter((e) => e !== null)).toEqual([]);
  });

  it('besselJZeros gives every zero in order', () => {
    for (const [args, zeros] of rows.besselJZeros) {
      const [nu, k] = args as number[];
      const got = mathts.besselJZeros(nu, k);
      expect(got).toHaveLength(k);
      got.forEach((z, i) => expect(Math.abs(z / Number(zeros[i]) - 1)).toBeLessThan(2e-15));
    }
  });
});

describe('edge cases of the rewritten functions', () => {
  it('NaN stays NaN', () => {
    expect(mathts.struveH(0, NaN)).toBeNaN();
    expect(mathts.polygamma(3, NaN)).toBeNaN();
    expect(mathts.jacobiZeta(NaN, 0.5)).toBeNaN();
    expect(mathts.HypergeometricU(1, 2, NaN)).toBeNaN();
    expect(mathts.dirichletEta(NaN)).toBeNaN();
    expect(mathts.lambertW(NaN)).toBeNaN();
  });

  it('InverseWeierstrassP returns the argument of WeierstrassP near the pole', () => {
    for (const [g2, g3] of [
      [1, -1],
      [3, 1.0001],
      [10, 3],
    ]) {
      for (const z of [1e-5, 1e-3, 0.05]) {
        const p = mathts.WeierstrassP(z, g2, g3);
        expect(Math.abs(Number(mathts.InverseWeierstrassP(p, g2, g3)) / z - 1)).toBeLessThan(1e-14);
      }
    }
  });

  it('an entire function far outside the range of the series is NaN, not a wrong number', () => {
    expect(mathts.pFq([0.5], [1.2, 3], -1e8)).toBeNaN();
  });

  it('a Meijer G integral that does not converge is refused', () => {
    // G(1.01 | ; 1 | 0) is a step function: the integrand on the contour decays like 1/t.
    const value = (): number => mathts.meijerG([[], [1]], [[0], []], 1.01);
    let got: number;
    try {
      got = value();
    } catch (error) {
      expect(error).toBeInstanceOf(RangeError);
      return;
    }
    expect(Math.abs(got)).toBeLessThan(1e-15);
  });
});
