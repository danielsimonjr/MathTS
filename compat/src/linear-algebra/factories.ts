/**
 * The factories that the mathjs linear-algebra scope uses instead of the ports of the
 * functions package: the mathjs 15.3.0 factories ported in this directory. A later entry
 * with the same name wins, as in a mathjs factory bundle.
 */
import { createDet, createInv } from './det-inv.js';
import { createDivide, createPow } from './divide-pow.js';
import { createEigs } from './eigs.js';
import type { LinalgFactory } from './types.js';
import { createLup } from './lup.js';
import { createExpm, createNorm, createPinv, createSqrtm } from './matrix-functions.js';
import { createMultiply } from './multiply.js';
import { createDot, createKron, createSlu } from './products.js';
import { createQr } from './qr.js';
import { createLyap, createSchur, createSylvester } from './schur-sylvester.js';
import {
  createAbs,
  createAddScalar,
  createConj,
  createCos,
  createDivideScalar,
  createMultiplyScalar,
  createSign,
  createSin,
  createSqrt,
  createSubtractScalar,
  createUnaryMinus,
} from './scalar.js';
import {
  createLsolve,
  createLsolveAll,
  createLusolve,
  createUsolve,
  createUsolveAll,
} from './solve.js';
import {
  createDenseMatrixClass,
  createIdentity,
  createImmutableDenseMatrixClass,
  createMatrix,
  createSparseMatrixClass,
} from './structure.js';
import { createTyped } from './typed.js';

export const linalgFactories: readonly LinalgFactory[] = [
  createDenseMatrixClass,
  createSparseMatrixClass,
  createImmutableDenseMatrixClass,
  createTyped,
  createAddScalar,
  createSubtractScalar,
  createMultiplyScalar,
  createDivideScalar,
  createAbs,
  createSqrt,
  createSign,
  createUnaryMinus,
  createConj,
  createCos,
  createSin,
  createMatrix,
  createIdentity,
  createDot,
  createKron,
  createMultiply,
  createDivide,
  createPow,
  createSlu,
  createSchur,
  createSylvester,
  createLyap,
  createLup,
  createQr,
  createDet,
  createInv,
  createLsolve,
  createUsolve,
  createLsolveAll,
  createUsolveAll,
  createLusolve,
  createExpm,
  createSqrtm,
  createPinv,
  createNorm,
  createEigs,
];
