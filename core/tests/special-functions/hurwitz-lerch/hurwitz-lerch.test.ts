/**
 * The complex Hurwitz and Riemann zeta functions, the Lerch transcendent and log-gamma. The sums
 * had a fixed number of terms, which was too small near `|z| = 1`, for a large `|Im s|` and for a
 * negative `Re s`.
 *
 * mpmath reference: `hurwitz-lerch-ref.py` writes `hurwitz-lerch-ref.json`.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  cxHurwitzZeta,
  cxLerchPhi,
  cxLgamma,
  cxZeta,
  type Cx,
} from '../../../src/special-functions/complex-domain/index.js';

type Row = [Array<[number, number]>, string, string];

const { rows }: { rows: Record<string, Row[]> } = JSON.parse(
  readFileSync(new URL('./hurwitz-lerch-ref.json', import.meta.url), 'utf8')
);

const functions: Record<string, (...args: Cx[]) => Cx> = {
  hurwitz: cxHurwitzZeta,
  zeta: cxZeta,
  lerch: cxLerchPhi,
  lgamma: cxLgamma,
};

/** `zeta(s, a)` with a large `|Im s|` rounds the phase `Im(s) log(a)`, up to about 1000. */
const TOLERANCE: Record<string, number> = {
  hurwitz: 1e-12,
  zeta: 1e-13,
  lerch: 1e-12,
  lgamma: 1e-13,
};

function differences(name: string): string[] {
  const found: string[] = [];
  for (const [args, re, im] of rows[name]) {
    const got = functions[name](...args.map(([x, y]) => ({ re: x, im: y })));
    const want = { re: Number(re), im: Number(im) };
    // log Gamma has zeros at 1 and 2, so its error is absolute there.
    const size = Math.hypot(want.re, want.im) + (name === 'lgamma' ? 1 : 0);
    const error = Math.hypot(got.re - want.re, got.im - want.im);
    if (!(error <= TOLERANCE[name] * size)) {
      found.push(`${name}(${JSON.stringify(args)}): ${got.re} ${got.im}, want ${re} ${im}`);
    }
  }
  return found;
}

describe('complex zeta family (mpmath)', () => {
  it.each(Object.keys(functions))('%s', (name) => {
    expect(differences(name)).toEqual([]);
  });

  it('has the poles and the exact values', () => {
    const one: Cx = { re: 1, im: 0 };
    expect(cxZeta(one).re).toBe(Infinity);
    expect(cxZeta({ re: 0, im: 0 }).re).toBeCloseTo(-0.5, 15);
    expect(cxZeta({ re: -4, im: 0 }).re).toBeCloseTo(0, 15);
    expect(cxHurwitzZeta({ re: NaN, im: 0 }, one).re).toBeNaN();
    expect(cxLerchPhi({ re: 0.5, im: 0 }, one, { re: NaN, im: 0 }).re).toBeNaN();
  });
});
