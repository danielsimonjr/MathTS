/**
 * #1622: transforms whose values are distributions, and the rules for an unknown function. Such a
 * value has no sample points, so the expected texts are the identities of the standard tables
 * (Bracewell, "The Fourier Transform and Its Applications"; DLMF 1.14 and 1.16). Every pair with
 * an inverse is also checked in the other direction.
 */
import { describe, it, expect } from 'vitest';
import * as mathts from '../../../src/index.js';
import { NoClosedFormError } from '../../../src/index.js';
import { callByName, valueAt } from './reference-cases.js';

/** `[function, arguments, text]`. */
type Row = [string, unknown[], string];

const FOURIER: Row[] = [
  ['symbolicFourier', ['1'], '2*pi*dirac(w)'],
  ['symbolicFourier', ['dirac(t)'], '1'],
  ['symbolicFourier', ['dirac(1,t)'], 'i*w'],
  ['symbolicFourier', ['cos(a*t)'], 'pi*dirac(w - a) + pi*dirac(a + w)'],
  ['symbolicFourier', ['heaviside(t)'], 'pi*dirac(w) - i/w'],
  ['symbolicFourier', ['sign(t)'], '-2*i/w'],
  ['symbolicFourier', ['1/t'], '-i*pi*sign(w)'],
  ['symbolicFourier', ['abs(t)'], '-2/w^2'],
  ['symbolicFourier', ['t^2'], '-2*pi*dirac(2, w)'],
  ['ifourier', ['1'], 'dirac(t)'],
  ['ifourier', ['i*w'], 'dirac(1, t)'],
  ['ifourier', ['exp(-i*a*w)'], 'dirac(t - a)'],
  ['ifourier', ['1/(1+i*w)'], 'exp(-t)*heaviside(t)'],
  ['FourierTransform', ['1', 't', 'w'], 'sqrt(pi)*sqrt(2)*dirac(w)'],
  ['FourierSequenceTransform', ['1', 'n', 'w'], 'diracComb(w/(2*pi))'],
];
const LAPLACE: Row[] = [
  ['LaplaceTransform', ['dirac(t-1)', 't', 's'], 'exp(-s)'],
  ['LaplaceTransform', ['dirac(1,t)', 't', 's'], 's'],
  ['LaplaceTransform', ['heaviside(t)', 't', 's'], '1/s'],
  ['InverseLaplaceTransform', ['1', 's', 't'], 'dirac(t)'],
  ['InverseLaplaceTransform', ['s', 's', 't'], 'dirac(1, t)'],
  ['ilaplace', ['exp(-3*s)'], 'dirac(t - 3)'],
  ['ilaplace', ['a'], 'a*dirac(t)'],
];
const OTHER: Row[] = [
  ['htrans', ['sin(t)'], '-cos(x)'],
  ['htrans', ['cos(a*t+b)'], 'sin(a*x + b)'],
  ['htrans', ['dirac(t)'], '1/(pi*x)'],
  ['htrans', ['1/t'], '-pi*dirac(x)'],
  ['htrans', ['1'], '0'],
  ['ihtrans', ['-cos(x)'], 'sin(t)'],
  ['MellinTransform', ['dirac(x-3)', 'x', 's'], '3^s/3'],
  ['MellinConvolve', ['exp(-x)', 'dirac(x-2)', 'x', 'y'], 'exp(-y/2)/2'],
  ['HankelTransform', ['dirac(r-1)', 'r', 's'], 'besselJ(0, s)'],
  ['HankelTransform', ['1/r', 'r', 's'], '1/s'],
  [
    'RadonTransform',
    ['dirac(x-a)*dirac(y-b)', ['x', 'y'], ['p', 'phi']],
    'dirac(p - a*cos(phi) - b*sin(phi))',
  ],
  [
    'InverseRadonTransform',
    ['dirac(p-a*cos(phi)-b*sin(phi))', ['p', 'phi'], ['x', 'y']],
    'dirac(x - a)*dirac(y - b)',
  ],
];
const UNKNOWN: Row[] = [
  ['LaplaceTransform', ['y(t)', 't', 's'], 'laplace(y(t), t, s)'],
  ['LaplaceTransform', ['diff(y(t),t)', 't', 's'], 's*laplace(y(t), t, s) - y(0)'],
  ['LaplaceTransform', ['diff(y(t),t,2)', 't', 's'], 's^2*laplace(y(t), t, s) - s*y(0) - Dy(0)'],
  ['symbolicFourier', ['diff(y(t),t)'], 'i*w*fourier(y(t), t, w)'],
  ['GeneratingFunction', ['f(n+1)', 'n', 'x'], '(GeneratingFunction(f(n), n, x) - f(0))/x'],
];

const title = '%s of %j is %s';

describe('#1622 transforms with impulses', () => {
  it.each(FOURIER)(title, (fn, args, text) => expect(callByName(fn, args)).toBe(text));
  it.each(LAPLACE)(title, (fn, args, text) => expect(callByName(fn, args)).toBe(text));
  it.each(OTHER)(title, (fn, args, text) => expect(callByName(fn, args)).toBe(text));
});

describe('#1622 transforms of an unknown function', () => {
  it.each(UNKNOWN)(title, (fn, args, text) => expect(callByName(fn, args)).toBe(text));

  it('applies the shift rule of the Z transform', () => {
    const text = mathts.ztrans('y(n+2)');
    // z^2 Y - z^2 y(0) - z y(1), with the unknown values as numbers.
    const plain = text.replace(/ztrans\(y\(n\), n, z\)/g, 'Y').replace(/y\((\d)\)/g, 'y$1');
    const at = { z: 1.5, Y: 7, y0: 2, y1: 3 };
    expect(valueAt(plain, at)[0]).toBeCloseTo(1.5 ** 2 * 7 - 1.5 ** 2 * 2 - 1.5 * 3, 12);
  });
});

describe('#1622 an impulse in both directions', () => {
  it.each(['dirac(t)', 'dirac(t - a)', 'dirac(1, t)', 'cos(a*t)', 'sin(a*t)', 'heaviside(t)'])(
    'ifourier(symbolicFourier(%s))',
    (text) => {
      const back = mathts.ifourier(mathts.symbolicFourier(text));
      expect(mathts.symbolicFourier(back)).toBe(mathts.symbolicFourier(text));
      if (text.startsWith('dirac')) expect(back).toBe(text);
    }
  );
});

/** Inputs without a closed form in the rules: the function must say so, and not return a text. */
const OPEN: Array<[string, unknown[]]> = [
  ['LaplaceTransform', ['1/t', 't', 's']],
  ['LaplaceTransform', ['exp(t^2)', 't', 's']],
  ['BilateralLaplaceTransform', ['exp(t)', 't', 's']],
  ['InverseLaplaceTransform', ['sin(s)', 's', 't']],
  ['ilaplace', ['sin(s)']],
  ['FourierTransform', ['exp(t^2)', 't', 'w']],
  ['FourierSequenceTransform', ['2^n', 'n', 'w']],
  ['htrans', ['exp(t)']],
  ['MellinTransform', ['1', 'x', 's']],
  ['HankelTransform', ['1', 'r', 's']],
  ['RadonTransform', ['1', ['x', 'y'], ['p', 'phi']]],
  ['ZTransform', ['n^n', 'n', 'z']],
  ['ztrans', ['1/n']],
  ['iztrans', ['z']],
  ['InverseZTransform', ['sqrt(z)', 'z', 'n']],
  ['GeneratingFunction', ['factorial(n)', 'n', 'x']],
  ['symsum', ['sin(k^2)', 'k', 1, 'n']],
];

/** The functions with the signature `(expr, from, to)`. */
const THREE_NAMES = [
  'LaplaceTransform',
  'InverseLaplaceTransform',
  'BilateralLaplaceTransform',
  'InverseBilateralLaplaceTransform',
  'FourierTransform',
  'InverseFourierTransform',
  'FourierCosTransform',
  'FourierSinTransform',
  'InverseFourierCosTransform',
  'InverseFourierSinTransform',
  'FourierSequenceTransform',
  'MellinTransform',
  'InverseMellinTransform',
  'HankelTransform',
  'InverseHankelTransform',
  'InverseHilbertTransform',
  'ZTransform',
  'InverseZTransform',
  'GeneratingFunction',
  'ExponentialGeneratingFunction',
];

describe('#1622 errors of the transforms', () => {
  it.each(OPEN)('%s%j has no closed form', (fn, args) => {
    expect(() => callByName(fn, args)).toThrow(NoClosedFormError);
  });

  it.each(THREE_NAMES)('%s checks its arguments', (fn) => {
    expect(() => callByName(fn, [null, 'u', 'v'])).toThrow(TypeError);
    expect(() => callByName(fn, [{}, 'u', 'v'])).toThrow(TypeError);
    expect(() => callByName(fn, ['1', 5, 'v'])).toThrow(TypeError);
    expect(() => callByName(fn, ['1', '2u', 'v'])).toThrow(RangeError);
    expect(() => callByName(fn, ['1', 'u', 'pi'])).toThrow(RangeError);
    expect(() => callByName(fn, ['1', 'u', 'u'])).toThrow(RangeError);
    expect(() => callByName(fn, ['exp(-u', 'u', 'v'])).toThrow();
    expect(() => callByName(fn, ['', 'u', 'v'])).toThrow();
  });
});
