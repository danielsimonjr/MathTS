import { Complex } from '@danielsimonjr/mathts-core';
import { complexJsAcsch, complexJsAsinh } from './complex-js-inverse-hyperbolic.js';

/** Direct complex.js 2.4.2 product formulas, including zero times infinity. */
export const complexJsDirectTrig = {
  sin: (z: Complex) =>
    new Complex(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im)),
  cos: (z: Complex) =>
    new Complex(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im)),
  sinh: (z: Complex) =>
    new Complex(Math.sinh(z.re) * Math.cos(z.im), Math.cosh(z.re) * Math.sin(z.im)),
  cosh: (z: Complex) =>
    new Complex(Math.cosh(z.re) * Math.cos(z.im), Math.sinh(z.re) * Math.sin(z.im)),
};

const complexFormulas = { ...complexJsDirectTrig, asinh: complexJsAsinh, acsch: complexJsAcsch };

type TrigName = keyof typeof complexJsDirectTrig | 'asinh' | 'acsch' | 'acosh' | 'asech';
type Signatures = Record<string, (...args: never[]) => unknown>;
type TypedTrig = { signatures: Signatures; (...args: unknown[]): unknown };

/** Keep mathjs's Complex and promoted-real formulas on named and selected-factory entry points. */
export function compatTrigSignatures(
  name: TrigName,
  base: TypedTrig,
  ComplexClass: new (re: number, im: number) => Complex
): Signatures {
  if (name === 'acosh' || name === 'asech') {
    const real = base.signatures.number as (x: number) => unknown;
    return {
      ...base.signatures,
      number: (x: number) => {
        const result = real(x);
        if (typeof result === 'number') return result;
        if (name === 'acosh' ? x <= -1 : x >= -1 && (x < 0 || Object.is(x, -0))) {
          const a = name === 'acosh' ? x : 1 / x;
          return new ComplexClass(Math.log(Math.sqrt(a * a - 1) - a), Math.PI);
        }
        return result;
      },
    };
  }
  const formula = complexFormulas[name];
  return {
    ...base.signatures,
    Complex: (z: Complex) => {
      const value = formula(z);
      return new ComplexClass(value.re, value.im);
    },
  };
}
