/** Activate the factories used by typed arithmetic in dependency order. */
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import {
  complexRows,
  mixedOrderRows,
  scalarEquality,
  unitComparisonRow,
  comparisonRows,
  factoryMatrix,
  BridgeDenseMatrix,
  BridgeSparseMatrix,
  registerCollectionBinary,
  acceleratedInv,
  buildEigs,
  createFlatten,
  createSize,
  createDot,
  createTranspose,
  createCtranspose,
  createIdentity,
  createZeros,
  createDiag,
  createDet,
  createReshape,
  createMapSlices,
  createInv,
  createUsolve,
  createQr,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryScope } from './scope.js';
import {
  add,
  multiply,
  compare,
  larger,
  smaller,
  largerEq,
  smallerEq,
  standaloneReductions,
} from '../arith-dispatch/arithmetic.js';
import { registerDivideInverse } from '../arith-dispatch/divide-inverse.js';
import { registerExactReductions } from '../arith-dispatch/exact-reductions.js';
import { createAddScalar } from '../arith-factories/basic-ops/addScalar.js';
import { createMultiplyScalar } from '../arith-factories/basic-ops/multiplyScalar.js';
import { createSubtractScalar } from '../arith-factories/basic-ops/subtractScalar.js';
import {
  type TypedFunction,
  configView,
  createIsNaN,
  createIsNegative,
  createIsZero,
  createNumeric,
  createParseNumberWithConfig,
  createTypeOf,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { createAbs } from '../arith-factories/basic-ops/abs.js';
import { createCube } from '../arith-factories/powers-roots/cube.js';
import { createExpm1 } from '../arith-factories/powers-roots/expm1.js';
import { createSign } from '../arith-factories/basic-ops/sign.js';
import { createSqrt } from '../arith-factories/powers-roots/sqrt.js';
import { createSquare } from '../arith-factories/powers-roots/square.js';
import { createDivideScalar } from '../arith-factories/basic-ops/divideScalar.js';
import { createUnaryMinus } from '../arith-factories/basic-ops/unaryMinus.js';
import { createUnaryPlus } from '../arith-factories/basic-ops/unaryPlus.js';
import { createCbrt } from '../arith-factories/powers-roots/cbrt.js';
import { createRound } from '../arith-factories/rounding/round.js';
import { createLog } from '../arith-factories/logarithms/log.js';
import { buildGcd } from '../arith-factories/integer/gcd.js';
import { createLcm } from '../arith-factories/integer/lcm.js';
import { createNthRoot } from '../arith-factories/powers-roots/nthRoot.js';
import { createCeil } from '../arith-factories/rounding/ceil.js';
import { createFloor } from '../arith-factories/rounding/floor.js';
import { createFix } from '../arith-factories/rounding/fix.js';
import { createPow } from '../arith-factories/powers-roots/pow.js';
import { createSubtract } from '../arith-factories/basic-ops/subtract.js';
import { createSelectedDivide } from '../arith-factories/basic-ops/divide.js';
import { createNorm } from '../arith-factories/basic-ops/norm.js';

// Keep the scalar bindings captured by det and inv before upgrading to
// collection arithmetic. The host reuses these instances in its larger graph.
function resolve<D, T>(create: (deps: D) => T, scope: Record<string, unknown>): T {
  return create(scope as D);
}

function bind<D, T>(create: ((deps: D) => T) & { fn: string }): T {
  const value = resolve(create, factoryScope);
  factoryScope[create.fn] = value;
  return value;
}

const addScalar = bind(createAddScalar);
const multiplyScalar = bind(createMultiplyScalar);
const subtractScalar = bind(createSubtractScalar);
// Standalone solvers need only these projections and scalar ordering. The host
// supplies its complete complex and relational dispatch tables on activation.
const typed = factoryScope.typed as TypedFunction;
const equalScalar = scalarEquality(typed, configView);
Object.assign(factoryScope, {
  conj: complexRows(typed, 'conj'),
  re: complexRows(typed, 're'),
  im: complexRows(typed, 'im'),
  equalScalar,
  equal: typed(
    'equal',
    comparisonRows(typed, factoryMatrix, BridgeDenseMatrix, BridgeSparseMatrix, equalScalar)
  ),
});
for (const [name, scalar] of Object.entries({ compare, smaller, larger, smallerEq, largerEq })) {
  // Matrix comparisons preserve the scalar type of the sign, regardless of the configured default.
  const order = name === 'compare';
  factoryScope[name] = typed(
    name,
    {
      'number, number': scalar.signatures['number,number'],
      'boolean, boolean': (a: boolean, b: boolean) => scalar(+a, +b),
      'BigNumber, BigNumber': (a: BigNumber, b: BigNumber) =>
        order ? new BigNumber(Number(compare(a, b))) : scalar(a, b),
      'Fraction, Fraction': (a: Fraction, b: Fraction) =>
        order ? new Fraction(a.compare(b)) : scalar(a, b),
      'bigint, bigint': (a: bigint, b: bigint) =>
        order ? BigInt(Number(compare(a, b))) : scalar(a, b),
      ...(scalar === smaller || scalar === larger
        ? mixedOrderRows((x: Fraction) => BigNumber.fromFraction(x), scalar)
        : {}),
      'Complex, Complex': () => {
        throw new TypeError('No ordering relation is defined for complex numbers');
      },
    },
    unitComparisonRow(typed),
    comparisonRows(typed, factoryMatrix, BridgeDenseMatrix, order ? undefined : BridgeSparseMatrix)
  );
}
const flatten = bind(createFlatten);
const size = bind(createSize);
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
const mapSlices = bind(createMapSlices);
const inv = bind(createInv);
const cbrt = bind(createCbrt);
const round = bind(createRound);
const log = bind(createLog);
const usolve = bind(createUsolve);
const gcd = buildGcd(factoryScope as Parameters<typeof buildGcd>[0]);
factoryScope.gcd = gcd;
const lcm = bind(createLcm);
const nthRoot = bind(createNthRoot);
const ceil = bind(createCeil);
const floor = bind(createFloor);
const fix = bind(createFix);
const qr = bind(createQr);
factoryScope.add = add;
factoryScope.multiply = multiply;
const pow = bind(createPow);
const subtract = bind(createSubtract);
const divide = bind(createSelectedDivide);
// Only the BigNumber branch of the symmetric solver needs transcendental
// operations. The core decimal methods preserve precision without a trig edge.
const eigs = resolve(buildEigs, {
  ...factoryScope,
  atan: (x: BigNumber) => x.atan(),
  cos: (x: BigNumber) => x.cos(),
  sin: (x: BigNumber) => x.sin(),
});

factoryScope.eigs = eigs;
const norm = bind(createNorm);

registerCollectionBinary(factoryScope);
const inverse = (m: unknown) => acceleratedInv(m, inv);
registerDivideInverse(inverse);
registerExactReductions({
  sqrt,
  dot,
  isNaN,
  transpose,
  ...standaloneReductions({ addScalar, divide, subtract, mapSlices, parseNumberWithConfig, isNaN }),
});

/** Default factory instances shared with the functions host. */
export const arithmeticFactories = {
  addScalar,
  multiplyScalar,
  subtractScalar,
  flatten,
  size,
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
  mapSlices,
  inverse,
  eigs,
  cbrt,
  round,
  log,
  usolve,
  gcd,
  lcm,
  nthRoot,
  ceil,
  floor,
  fix,
  qr,
  pow,
  subtract,
  norm,
};
