import { chirpZTransform } from '../signal.js';
import { signalVectorFunction } from '../../shared/vector-transform.js';

/** The expression evaluator returns the Fourier coefficients as ordinary numeric arrays. */
export const chirpZExpression = /* @__PURE__ */ signalVectorFunction(
  'chirpZTransform',
  [
    'any, number',
    'any, number, number | undefined',
    'any, number, number | undefined, number | undefined',
  ],
  (signal: number[], m: number, phiStart?: number, phiStep?: number) => {
    const { re, im } = chirpZTransform(signal, m, phiStart, phiStep);
    return { re: Array.from(re), im: Array.from(im) };
  }
);
