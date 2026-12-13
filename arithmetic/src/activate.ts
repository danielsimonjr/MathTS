/** Activate the factories used by typed arithmetic in dependency order. */
import type { BigNumber } from '@danielsimonjr/mathts-core';
import { factoryScope } from './scope.js';
import { add, multiply } from './arithmetic.js';
import { registerCollectionBinary } from './collection-binary.js';
import { registerDivideInverse } from './divide-inverse.js';
import { registerExactReductions } from './exact-reductions.js';
import { acceleratedInv } from './collection-factories/native-inverse.js';
import { buildEigs } from './collection-factories/eigs.js';
import { createVarianceDdof } from './reduction-factories/variance.js';
import { createAddScalar } from './arith-factories/addScalar.js';
import { createMultiplyScalar } from './arith-factories/multiplyScalar.js';
import { createSubtractScalar } from './arith-factories/subtractScalar.js';
import { createConj } from './collection-factories/conj.js';
import { createIm } from './collection-factories/im.js';
import { createRe } from './collection-factories/re.js';
import { createFlatten } from './collection-factories/flatten.js';
import { createSize } from './collection-factories/size.js';
import { createEqualScalar } from './comparison-factories/equalScalar.js';
import {
  createIsNaN,
  createIsNegative,
  createIsZero,
  createNumeric,
  createParseNumberWithConfig,
  createTypeOf,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { createAbs } from './arith-factories/abs.js';
import { createCube } from './arith-factories/cube.js';
import { createExpm1 } from './arith-factories/expm1.js';
import { createSign } from './arith-factories/sign.js';
import { createSqrt } from './arith-factories/sqrt.js';
import { createSquare } from './arith-factories/square.js';
import { createDivideScalar } from './arith-factories/divideScalar.js';
import { createUnaryMinus } from './arith-factories/unaryMinus.js';
import { createUnaryPlus } from './arith-factories/unaryPlus.js';
import { createDot } from './collection-factories/dot.js';
import { createTranspose } from './collection-factories/transpose.js';
import { createCtranspose } from './collection-factories/ctranspose.js';
import { createIdentity } from './collection-factories/identity.js';
import { createZeros } from './collection-factories/zeros.js';
import { createDiag } from './collection-factories/diag.js';
import { createDet } from './collection-factories/det.js';
import { createReshape } from './collection-factories/reshape.js';
import { createEqual } from './comparison-factories/equal.js';
import { createMapSlices } from './collection-factories/mapSlices.js';
import { createInv } from './collection-factories/inv.js';
import { createCbrt } from './arith-factories/cbrt.js';
import { createRound } from './arith-factories/round.js';
import { createLog } from './arith-factories/log.js';
import { createSum } from './reduction-factories/sum.js';
import { createUsolve } from './collection-factories/usolve.js';
import { buildGcd } from './arith-factories/gcd.js';
import { createLcm } from './arith-factories/lcm.js';
import { createCompare } from './comparison-factories/compare.js';
import { createLarger } from './comparison-factories/larger.js';
import { createLargerEq } from './comparison-factories/largerEq.js';
import { createSmaller } from './comparison-factories/smaller.js';
import { createSmallerEq } from './comparison-factories/smallerEq.js';
import { createNthRoot } from './arith-factories/nthRoot.js';
import { createCeil } from './arith-factories/ceil.js';
import { createFloor } from './arith-factories/floor.js';
import { createFix } from './arith-factories/fix.js';
import { createQr } from './collection-factories/qr.js';
import { createMax } from './reduction-factories/max.js';
import { createMin } from './reduction-factories/min.js';
import { createPow } from './arith-factories/pow.js';
import { createSubtract } from './arith-factories/subtract.js';
import { createSelectedDivide } from './arith-factories/divide.js';
import { createMean } from './reduction-factories/mean.js';
import { createVariance } from './reduction-factories/variance.js';
import { createNorm } from './arith-factories/norm.js';

// Keep the scalar bindings captured by det, inv and sum before upgrading to
// collection arithmetic. The host reuses these instances in its larger graph.
function bind<D, T>(create: ((deps: D) => T) & { fn: string }): T {
  const value = create(factoryScope as D);
  factoryScope[create.fn] = value;
  return value;
}

const addScalar = bind(createAddScalar);
const multiplyScalar = bind(createMultiplyScalar);
const subtractScalar = bind(createSubtractScalar);
const conj = bind(createConj);
const im = bind(createIm);
const re = bind(createRe);
const flatten = bind(createFlatten);
const size = bind(createSize);
const equalScalar = bind(createEqualScalar);
const isNaN = bind(createIsNaN);
const isNegative = bind(createIsNegative);
const numeric = bind(createNumeric);
const typeOf = bind(createTypeOf);
const abs = bind(createAbs);
const cube = bind(createCube);
const expm1 = bind(createExpm1);
const sign = bind(createSign);
const sqrt = bind(createSqrt);
const square = bind(createSquare);
const parseNumberWithConfig = bind(createParseNumberWithConfig);
const divideScalar = bind(createDivideScalar);
const unaryMinus = bind(createUnaryMinus);
const unaryPlus = bind(createUnaryPlus);
const isZero = bind(createIsZero);
const dot = bind(createDot);
const transpose = bind(createTranspose);
const ctranspose = bind(createCtranspose);
const identity = bind(createIdentity);
const zeros = bind(createZeros);
const diag = bind(createDiag);
factoryScope.add = addScalar;
factoryScope.multiply = multiplyScalar;
factoryScope.isInteger = (x: unknown) => typeof x === 'number' && Number.isInteger(x);
const det = bind(createDet);
const reshape = bind(createReshape);
const equal = bind(createEqual);
const mapSlices = bind(createMapSlices);
const inv = bind(createInv);
const cbrt = bind(createCbrt);
const round = bind(createRound);
const log = bind(createLog);
const sum = bind(createSum);
const usolve = bind(createUsolve);
const compare = bind(createCompare);
const larger = bind(createLarger);
const largerEq = bind(createLargerEq);
const smaller = bind(createSmaller);
const smallerEq = bind(createSmallerEq);
const gcd = buildGcd(factoryScope as Parameters<typeof buildGcd>[0]);
factoryScope.gcd = gcd;
const lcm = bind(createLcm);
const nthRoot = bind(createNthRoot);
const ceil = bind(createCeil);
const floor = bind(createFloor);
const fix = bind(createFix);
const qr = bind(createQr);
const max = bind(createMax);
const min = bind(createMin);
factoryScope.add = add;
factoryScope.multiply = multiply;
const pow = bind(createPow);
const subtract = bind(createSubtract);
bind(createSelectedDivide);
const mean = bind(createMean);
const variance = bind(createVariance);
// Only the BigNumber branch of the symmetric solver needs transcendental
// operations. The core decimal methods preserve precision without a trig edge.
const eigs = buildEigs({
  ...factoryScope,
  atan: (x: BigNumber) => x.atan(),
  cos: (x: BigNumber) => x.cos(),
  sin: (x: BigNumber) => x.sin(),
} as unknown as Parameters<typeof buildEigs>[0]);
factoryScope.eigs = eigs;
const norm = bind(createNorm);

registerCollectionBinary(factoryScope);
const inverse = (m: unknown) => acceleratedInv(m, inv as unknown as (x: unknown) => unknown);
registerDivideInverse(inverse);
registerExactReductions({
  sum,
  mean,
  min,
  max,
  variance,
  sqrt,
  dot,
  isNaN,
  transpose,
  varianceDdof: createVarianceDdof(factoryScope as Parameters<typeof createVarianceDdof>[0]),
});

/** Default factory instances shared with the functions host. */
export const arithmeticFactories = {
  addScalar,
  multiplyScalar,
  subtractScalar,
  conj,
  im,
  re,
  flatten,
  size,
  equalScalar,
  isNaN,
  isNegative,
  numeric,
  typeOf,
  abs,
  cube,
  expm1,
  sign,
  sqrt,
  square,
  parseNumberWithConfig,
  divideScalar,
  unaryMinus,
  unaryPlus,
  isZero,
  dot,
  transpose,
  ctranspose,
  identity,
  zeros,
  diag,
  det,
  reshape,
  equal,
  mapSlices,
  inverse,
  eigs,
  cbrt,
  round,
  log,
  sum,
  usolve,
  compare,
  larger,
  largerEq,
  smaller,
  smallerEq,
  gcd,
  lcm,
  nthRoot,
  ceil,
  floor,
  fix,
  qr,
  max,
  min,
  pow,
  subtract,
  mean,
  variance,
  norm,
};
