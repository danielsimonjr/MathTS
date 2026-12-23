/**
 * Prolate spheroidal wave functions. The matrix had 48 rows for every `c`, and its symmetric form
 * was used without the scaling of the coefficients, so the functions did not satisfy the equation.
 *
 * 70-digit reference: `spheroidal-modes-ref.py` writes `spheroidal-modes-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import reference from './spheroidal-modes-ref.json';
import {
  proRad1,
  spheroidalAngular,
  spheroidalLambda,
  spheroidalRadial,
  spheroidalRadialPrime,
} from '../../../src/special/wave-and-other/spheroidal.js';

/** A list of the values that differ by more than `tolerance * scale`. */
class Differences {
  readonly found: string[] = [];
  check(label: string, got: number, want: string, scale = Math.abs(Number(want))): void {
    // About 100 rounding errors for the integration of up to 2000 radians.
    if (!(Math.abs(got - Number(want)) <= 3e-12 * scale)) {
      this.found.push(`${label}: got ${got}, want ${want}`);
    }
  }
}

describe('spheroidal functions (mpmath)', () => {
  it.each(reference.cases)('m = $m, n = $n, c = $c', ({ m, n, c, lambda, angular, radial }) => {
    const differences = new Differences();
    differences.check('lambda', spheroidalLambda(m, n, c), lambda);
    for (const [eta, value] of angular as Array<[number, string]>) {
      differences.check(`angular at ${eta}`, spheroidalAngular(m, n, c, eta), value);
    }
    for (const [xi, r, rp, s, sp] of radial as Array<[number, string, string, string, string]>) {
      // A value near a zero is compared with the amplitude of the oscillation.
      const size = Math.hypot(Number(r), Number(rp) / c);
      const [value, slope] = proRad1(m, n, c, xi);
      differences.check(`R1 at ${xi}`, value, r, size);
      differences.check(`R1' at ${xi}`, slope, rp, size * c);
      const full = Math.hypot(Number(s), Number(sp) / c);
      differences.check(`S at ${xi}`, spheroidalRadial(m, n, c, xi), s, full);
      differences.check(`S' at ${xi}`, spheroidalRadialPrime(m, n, c, xi), sp, full * c);
    }
    expect(differences.found).toEqual([]);
  });

  it('is continuous at c = 0 and gives NaN for NaN', () => {
    expect(spheroidalRadial(1, 3, 1e-7, 2)).toBeCloseTo(spheroidalRadial(1, 3, 0, 2), 9);
    expect(spheroidalAngular(1, 3, 1e-7, 0.4)).toBeCloseTo(spheroidalAngular(1, 3, 0, 0.4), 12);
    expect(spheroidalLambda(0, 1, NaN)).toBeNaN();
    expect(spheroidalAngular(0, 1, NaN, 0.5)).toBeNaN();
    expect(spheroidalRadial(0, 1, NaN, 2)).toBeNaN();
  });
});
