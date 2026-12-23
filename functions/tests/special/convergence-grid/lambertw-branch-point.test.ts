/**
 * `lambertW` next to its branch point -1/e, and `wrightOmega` on its two branch cuts, against
 * mpmath at 60 digits (`lambertw-branch-point-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { lambertW, wrightOmega } from '../../../src/index.js';
import ref from './lambertw-branch-point-ref.json';

const realPart = (value: unknown): number =>
  value instanceof Complex ? value.re : (value as number);

const functionsOfX: Record<keyof typeof ref, ((x: number) => unknown)[]> = {
  w0: [(x) => lambertW(x), (x) => lambertW(new Complex(x, 0), 0)],
  wm1: [(x) => lambertW(x, -1), (x) => lambertW(new Complex(x, 0), -1)],
  omega: [(x) => wrightOmega(new Complex(x, Math.PI))],
  omegam: [(x) => wrightOmega(new Complex(x, -Math.PI))],
};

describe('Lambert W at its branch point', () => {
  it.each(Object.keys(ref) as (keyof typeof ref)[])(
    '%s has a relative error below 2e-15',
    (key) => {
      const failures = functionsOfX[key].flatMap((f) =>
        ref[key]
          .filter(([x, expected]) => !(Math.abs(realPart(f(x)) / expected - 1) < 2e-15))
          .map(([x, expected]) => `${x}: got ${realPart(f(x))}, mpmath ${expected}`)
      );
      expect(failures).toEqual([]);
    }
  );

  it('is -1 at the double next to -1/e and NaN below it', () => {
    expect(lambertW(-1 / Math.E)).toBe(-1);
    expect(lambertW(-1 / Math.E, -1)).toBe(-1);
    expect(lambertW(-0.3679)).toBeNaN();
    expect(lambertW(-0.3679, -1)).toBeNaN();
  });
});
