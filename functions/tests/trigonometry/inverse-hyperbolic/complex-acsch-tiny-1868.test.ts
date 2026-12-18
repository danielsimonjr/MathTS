import { describe, expect, it } from 'vitest';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { acsch, complex, evaluate } from '../../../src/index.js';

// mpmath 1.3.0, 80 digits, asinh(1/z) with each binary64 input converted exactly.
const examples = [
  [2 ** -1001, 0, 694.5334749210652, 0],
  [2 ** -1000, 0, Number('693.8403277405053'), 0],
  [2 ** -999, 0, 693.1471805599454, 0],
  [Number.MIN_VALUE, 0, 745.1332191019412, 0],
  [1e-320, 0, 737.5203880715339, 0],
  [1e-320, 2e-320, 736.7156691153168, -Number('1.1071487177940905')],
  [-1e-320, 2e-320, -736.7156691153168, -Number('1.1071487177940905')],
  [1e-320, -2e-320, 736.7156691153168, Number('1.1071487177940905')],
] as const;

describe('complex acsch at subnormal magnitudes (#1868)', () => {
  it.each(examples)(
    'returns finite principal values for %s + %si',
    (re, im, expectedRe, expectedIm) => {
      const z = complex(re, im);
      for (const result of [acsch(z), evaluate('acsch(z)', { z })]) {
        expect(isComplex(result)).toBe(true);
        expect(result).toBeInstanceOf(Complex);
        const value = result as Complex;
        expect(value.re).toBeCloseTo(expectedRe, 10);
        expect(value.im).toBeCloseTo(expectedIm, 14);
      }
    }
  );
});
