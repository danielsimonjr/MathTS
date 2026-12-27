/**
 * Issue #1625, rows 50 and 81 (Wolfram options `Cubics` and `Quartics`), and the convention of the
 * Fourier transforms (row 32, `sympref`). The roots of x^3 - x - 1 and x^4 - x - 1 come from SymPy
 * 1.14.0 (`Poly.nroots(n=20)`); the transform of exp(-abs(t)) is 2*c/(1 + (s*w)^2) for the factor `c`
 * and the exponent `i*s*w*t`.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Roots, ToRadicals, symbolicFourier, sympref } from '../../../../cas/src/domain/index.js';
import { Root } from '../../../src/special/wave-and-other/holonomic-roots.js';
import { pairOf, wrongType } from '../exact-text.js';

const branches = (text: string): string[] =>
  text.split(' || ').map((b) => b.slice(b.indexOf('=') + 2));

describe('cubics and quartics', () => {
  it('Roots writes the roots of a cubic by radicals or as Root objects', () => {
    const radical = Roots('x^3 - x - 1 = 0', 'x');
    expect(radical).not.toContain('Root(');
    const real = branches(radical).map((t) => pairOf(t));
    expect(
      Math.min(...real.map(([re, im]) => Math.hypot(re - 1.324717957244746, im)))
    ).toBeLessThan(1e-13);
    const kept = Roots('x^3 - x - 1 = 0', 'x', { cubics: false });
    expect(kept.match(/Root\(\[-1, -1, 0, 1\], [123]\)/g)).toHaveLength(3);
  });

  it('quartics: false keeps the roots of a quartic, but not those of a quadratic in x^2', () => {
    expect(Roots('x^4 - x - 1 = 0', 'x')).not.toContain('Root(');
    expect(Roots('x^4 - x - 1 = 0', 'x', { quartics: false }).match(/Root\(/g)).toHaveLength(4);
    expect(Roots('x^4 - 3*x^2 + 2 = 0', 'x', { quartics: false })).not.toContain('Root(');
  });

  it('ToRadicals follows the options', () => {
    expect(ToRadicals(Root([-1, -1, 0, 1], 1))).not.toContain('Root(');
    expect(ToRadicals(Root([-1, -1, 0, 1], 1), { cubics: false })).toContain('Root(');
    expect(() => Roots('x^3 = 2', 'x', { cubics: wrongType<boolean>('no') })).toThrow(TypeError);
  });
});

describe('sympref FourierParameters', () => {
  afterEach(() => void sympref('default'));

  it('sets the factor and the sign of the exponent', () => {
    const at = (w: number): number => pairOf(symbolicFourier('exp(-abs(t))', 't', 'w'), { w })[0];
    expect(at(2)).toBeCloseTo(2 / 5, 14);
    sympref('FourierParameters', [0.25, 3]);
    expect(at(2)).toBeCloseTo(0.5 / 37, 14);
  });
});
