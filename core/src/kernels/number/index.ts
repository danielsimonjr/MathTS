import * as arithmetic from './arithmetic.js';
import * as bitwise from './bitwise.js';
import * as logical from './logical.js';
import * as probability from './probability.js';
import * as relational from './relational.js';
import * as trigonometry from './trigonometry.js';
import * as utils from './number-predicates.js';

export { logNumber, nthRootNumber, roundNumber } from './arithmetic.js';
export * from './constants.js';
export { gammaG, gammaP, lnSqrt2PI, lgammaG, lgammaN, lgammaSeries } from './probability.js';
export { sinPiScalar } from './trigonometry.js';
export { product } from './product.js';

// Only the factory-facing exports need signature metadata. Keep each assignment
// local to its export so bundlers can drop unused kernels from expression-only imports.
function unary<T extends (x: number) => number | boolean>(fn: T) {
  return Object.assign(fn, { signature: 'number' });
}

function binary<T extends (x: number, y: number) => number | boolean>(fn: T) {
  return Object.assign(fn, { signature: 'number, number' });
}

const abs = /* @__PURE__ */ unary(arithmetic.absNumber);
const add = /* @__PURE__ */ binary(arithmetic.addNumber);
const subtract = /* @__PURE__ */ binary(arithmetic.subtractNumber);
const multiply = /* @__PURE__ */ binary(arithmetic.multiplyNumber);
const divide = /* @__PURE__ */ binary(arithmetic.divideNumber);
const unaryMinus = /* @__PURE__ */ unary(arithmetic.unaryMinusNumber);
const unaryPlus = /* @__PURE__ */ unary(arithmetic.unaryPlusNumber);
const cbrt = /* @__PURE__ */ unary(arithmetic.cbrtNumber);
const cube = /* @__PURE__ */ unary(arithmetic.cubeNumber);
const exp = /* @__PURE__ */ unary(arithmetic.expNumber);
const expm1 = /* @__PURE__ */ unary(arithmetic.expm1Number);
const gcd = /* @__PURE__ */ binary(arithmetic.gcdNumber);
const lcm = /* @__PURE__ */ binary(arithmetic.lcmNumber);
const log10 = /* @__PURE__ */ unary(arithmetic.log10Number);
const log2 = /* @__PURE__ */ unary(arithmetic.log2Number);
const log1p = /* @__PURE__ */ unary(arithmetic.log1pNumber);
const mod = /* @__PURE__ */ binary(arithmetic.modNumber);
const sign = /* @__PURE__ */ unary(arithmetic.signNumber);
const sqrt = /* @__PURE__ */ unary(arithmetic.sqrtNumber);
const square = /* @__PURE__ */ unary(arithmetic.squareNumber);
const pow = /* @__PURE__ */ binary(arithmetic.powNumber);
const norm = /* @__PURE__ */ unary(arithmetic.normNumber);
export {
  abs as absNumber,
  add as addNumber,
  subtract as subtractNumber,
  multiply as multiplyNumber,
  divide as divideNumber,
  unaryMinus as unaryMinusNumber,
  unaryPlus as unaryPlusNumber,
  cbrt as cbrtNumber,
  cube as cubeNumber,
  exp as expNumber,
  expm1 as expm1Number,
  gcd as gcdNumber,
  lcm as lcmNumber,
  log10 as log10Number,
  log2 as log2Number,
  log1p as log1pNumber,
  mod as modNumber,
  sign as signNumber,
  sqrt as sqrtNumber,
  square as squareNumber,
  pow as powNumber,
  norm as normNumber,
};

const bitAnd = /* @__PURE__ */ binary(bitwise.bitAndNumber);
const bitNot = /* @__PURE__ */ unary(bitwise.bitNotNumber);
const bitOr = /* @__PURE__ */ binary(bitwise.bitOrNumber);
const bitXor = /* @__PURE__ */ binary(bitwise.bitXorNumber);
const leftShift = /* @__PURE__ */ binary(bitwise.leftShiftNumber);
const rightArithShift = /* @__PURE__ */ binary(bitwise.rightArithShiftNumber);
const rightLogShift = /* @__PURE__ */ binary(bitwise.rightLogShiftNumber);
export {
  bitAnd as bitAndNumber,
  bitNot as bitNotNumber,
  bitOr as bitOrNumber,
  bitXor as bitXorNumber,
  leftShift as leftShiftNumber,
  rightArithShift as rightArithShiftNumber,
  rightLogShift as rightLogShiftNumber,
};

const not = /* @__PURE__ */ unary(logical.notNumber);
const or = /* @__PURE__ */ binary(logical.orNumber);
const xor = /* @__PURE__ */ binary(logical.xorNumber);
const and = /* @__PURE__ */ binary(logical.andNumber);
export { not as notNumber, or as orNumber, xor as xorNumber, and as andNumber };

const gamma = /* @__PURE__ */ unary(probability.gammaNumber);
const lgamma = /* @__PURE__ */ unary(probability.lgammaNumber);
export { gamma as gammaNumber, lgamma as lgammaNumber };

const equal = /* @__PURE__ */ binary(relational.equalNumber);
const unequal = /* @__PURE__ */ binary(relational.unequalNumber);
const smaller = /* @__PURE__ */ binary(relational.smallerNumber);
const smallerEq = /* @__PURE__ */ binary(relational.smallerEqNumber);
const larger = /* @__PURE__ */ binary(relational.largerNumber);
const largerEq = /* @__PURE__ */ binary(relational.largerEqNumber);
const compare = /* @__PURE__ */ binary(relational.compareNumber);
export {
  equal as equalNumber,
  unequal as unequalNumber,
  smaller as smallerNumber,
  smallerEq as smallerEqNumber,
  larger as largerNumber,
  largerEq as largerEqNumber,
  compare as compareNumber,
};

const acos = /* @__PURE__ */ unary(trigonometry.acosNumber);
const acosh = /* @__PURE__ */ unary(trigonometry.acoshNumber);
const acot = /* @__PURE__ */ unary(trigonometry.acotNumber);
const acoth = /* @__PURE__ */ unary(trigonometry.acothNumber);
const acsc = /* @__PURE__ */ unary(trigonometry.acscNumber);
const acsch = /* @__PURE__ */ unary(trigonometry.acschNumber);
const asec = /* @__PURE__ */ unary(trigonometry.asecNumber);
const asech = /* @__PURE__ */ unary(trigonometry.asechNumber);
const asin = /* @__PURE__ */ unary(trigonometry.asinNumber);
const asinh = /* @__PURE__ */ unary(trigonometry.asinhNumber);
const atan = /* @__PURE__ */ unary(trigonometry.atanNumber);
const atan2 = /* @__PURE__ */ binary(trigonometry.atan2Number);
const atanh = /* @__PURE__ */ unary(trigonometry.atanhNumber);
const cos = /* @__PURE__ */ unary(trigonometry.cosNumber);
const cosh = /* @__PURE__ */ unary(trigonometry.coshNumber);
const cot = /* @__PURE__ */ unary(trigonometry.cotNumber);
const coth = /* @__PURE__ */ unary(trigonometry.cothNumber);
const csc = /* @__PURE__ */ unary(trigonometry.cscNumber);
const csch = /* @__PURE__ */ unary(trigonometry.cschNumber);
const sec = /* @__PURE__ */ unary(trigonometry.secNumber);
const sech = /* @__PURE__ */ unary(trigonometry.sechNumber);
const sin = /* @__PURE__ */ unary(trigonometry.sinNumber);
const sinh = /* @__PURE__ */ unary(trigonometry.sinhNumber);
const tan = /* @__PURE__ */ unary(trigonometry.tanNumber);
const tanh = /* @__PURE__ */ unary(trigonometry.tanhNumber);
export {
  acos as acosNumber,
  acosh as acoshNumber,
  acot as acotNumber,
  acoth as acothNumber,
  acsc as acscNumber,
  acsch as acschNumber,
  asec as asecNumber,
  asech as asechNumber,
  asin as asinNumber,
  asinh as asinhNumber,
  atan as atanNumber,
  atan2 as atan2Number,
  atanh as atanhNumber,
  cos as cosNumber,
  cosh as coshNumber,
  cot as cotNumber,
  coth as cothNumber,
  csc as cscNumber,
  csch as cschNumber,
  sec as secNumber,
  sech as sechNumber,
  sin as sinNumber,
  sinh as sinhNumber,
  tan as tanNumber,
  tanh as tanhNumber,
};

const isInteger = /* @__PURE__ */ unary(utils.isIntegerNumber);
const isNegative = /* @__PURE__ */ unary(utils.isNegativeNumber);
const isPositive = /* @__PURE__ */ unary(utils.isPositiveNumber);
const isZero = /* @__PURE__ */ unary(utils.isZeroNumber);
const isNaN = /* @__PURE__ */ unary(utils.isNaNNumber);
export {
  isInteger as isIntegerNumber,
  isNegative as isNegativeNumber,
  isPositive as isPositiveNumber,
  isZero as isZeroNumber,
  isNaN as isNaNNumber,
};
