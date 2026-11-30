/**
 * The named exports of the mathjs 15.3.0 linear-algebra functions (#1791, #1843): the same
 * functions as the entries of a `create(all)` instance, under the default config.
 *
 * Each export keeps the declared type that the name had before it moved to the mathjs
 * linear-algebra scope, so the typings of the package do not change with the implementation.
 */
import type * as mathFunctions from '@danielsimonjr/mathts-functions';
import type * as shims from '../shims.js';
import { compatLinalg } from './index.js';
import type { Fn } from './types.js';

/** The result of `eigs`: the eigenvalues and, unless switched off, the eigenvectors. */
type EigsFn = (...args: unknown[]) => {
  values: unknown;
  eigenvectors?: { value: unknown; vector: unknown }[];
};

export const cross = compatLinalg.cross as unknown as typeof mathFunctions.cross;
export const ctranspose = compatLinalg.ctranspose as unknown as typeof mathFunctions.ctranspose;
export const det = compatLinalg.det as unknown as typeof shims.det;
export const divide = compatLinalg.divide as unknown as typeof shims.divide;
export const dot = compatLinalg.dot as unknown as typeof mathFunctions.dot;
export const eigs = compatLinalg.eigs as EigsFn;
export const expm: Fn = compatLinalg.expm;
export const inv = compatLinalg.inv as unknown as typeof mathFunctions.inv;
export const kron = compatLinalg.kron as unknown as typeof mathFunctions.kron;
export const lsolve = compatLinalg.lsolve as unknown as typeof mathFunctions.lsolve;
export const lsolveAll = compatLinalg.lsolveAll as unknown as typeof mathFunctions.lsolveAll;
export const lup = compatLinalg.lup as unknown as typeof mathFunctions.lup;
export const lusolve = compatLinalg.lusolve as unknown as typeof mathFunctions.lusolve;
export const lyap: Fn = compatLinalg.lyap;
export const multiply = compatLinalg.multiply as unknown as typeof shims.multiply;
export const norm = compatLinalg.norm as unknown as typeof mathFunctions.norm;
export const pinv = compatLinalg.pinv as unknown as typeof mathFunctions.pinv;
export const pow = compatLinalg.pow as unknown as typeof shims.pow;
export const qr = compatLinalg.qr as unknown as typeof mathFunctions.qr;
export const rotate = compatLinalg.rotate as unknown as typeof mathFunctions.rotate;
export const rotationMatrix =
  compatLinalg.rotationMatrix as unknown as typeof mathFunctions.rotationMatrix;
export const schur: Fn = compatLinalg.schur;
export const slu = compatLinalg.slu as unknown as typeof mathFunctions.slu;
export const sqrtm = compatLinalg.sqrtm as unknown as typeof mathFunctions.sqrtm;
export const sylvester: Fn = compatLinalg.sylvester;
export const trace = compatLinalg.trace as unknown as typeof mathFunctions.trace;
export const transpose = compatLinalg.transpose as unknown as typeof shims.transpose;
export const usolve = compatLinalg.usolve as unknown as typeof mathFunctions.usolve;
export const usolveAll = compatLinalg.usolveAll as unknown as typeof mathFunctions.usolveAll;
