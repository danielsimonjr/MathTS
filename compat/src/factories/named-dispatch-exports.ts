/**
 * The named arithmetic, bitwise and relational exports of the compat root (#1787, #1788,
 * #1848).
 *
 * In mathjs 15.3.0 a named export such as `import { mod } from 'mathjs'` is the function
 * of the default instance. The compat instance builds these 45 functions from the mathjs
 * factories (`dispatch-bundle.ts`), so every operand combination takes the mathjs
 * signature. The named exports used to be the native functions or the earlier compat
 * shims, which dispatch differently (`mod(8, fraction(3))` threw, `mod(true,
 * bignumber(3))` returned a number). Each export here forwards its call and its typed
 * surface (`signatures`, `name`, ...) to the function of the default compat instance,
 * which is created on first use. The nine relational exports (`equal`, `compare`,
 * `larger`, ...) forward the same way to the mathjs kernel functions of that instance
 * (#1788); they used to be the native functions with a unit adapter.
 *
 * The declared type of each export is the type of the function it replaces, so the
 * published declarations do not change. Each export is an alias of a forwarding constant:
 * it delegates to the instance function and defines no implementation of its own.
 *
 * @packageDocumentation
 */

import type { CompatMean, CompatMedian, CompatMode } from '../types/compat-statistics-types.js';
import type {
  CompatVectorMap,
  CompatVectorFilter,
  CompatVectorForEach,
} from '../types/compat-vector-callback-types.js';
import type { CompatConcat } from '../types/compat-concat-types.js';
import type * as Arithmetic from '../types/compat-arithmetic-types.js';
import { defaultInstanceMember } from './named-instance-exports.js';
import { setLazySignatures } from '../function-metadata.js';

type AnyFunction = (this: unknown, ...args: unknown[]) => unknown;

/**
 * A function that forwards to the member `name` of the default compat instance.
 *
 * The member is read on every call: the default instance is created lazily, and a call
 * before the module graph has finished loading must not cache a missing member.
 *
 * @param name - The function name.
 * @param functionName - The name exposed on the forwarding function.
 * @returns The forwarding function, a proxy whose properties are those of the member.
 */
function forward<T>(name: string, functionName = name): T {
  const member = (): AnyFunction => defaultInstanceMember(name) as AnyFunction;
  const target = {
    [functionName](this: unknown, ...args: unknown[]): unknown {
      return Reflect.apply(member(), this, args);
    },
  }[functionName];
  // Expose the public name without creating the default instance. Forward typed metadata.
  const proxy: unknown = new Proxy(target, {
    get: (fn, key) =>
      key === 'name' || key === 'prototype' ? Reflect.get(fn, key) : Reflect.get(member(), key),
    set: (fn, key, value, receiver) =>
      key === 'signatures'
        ? Reflect.set(member(), key, value)
        : Reflect.set(fn, key, value, receiver),
    has: (_fn, key) => key === 'name' || Reflect.has(member(), key),
    ownKeys: () => Reflect.ownKeys(member()).filter((key) => key !== 'prototype'),
    getOwnPropertyDescriptor: (fn, key) => {
      if (key === 'name') return Reflect.getOwnPropertyDescriptor(fn, key);
      if (key === 'prototype') return undefined;
      const resolved = member();
      const descriptor = Reflect.getOwnPropertyDescriptor(resolved, key);
      if (key === 'signatures' && descriptor?.set === setLazySignatures) {
        return {
          configurable: true,
          enumerable: descriptor.enumerable,
          writable: true,
          value: Reflect.get(resolved, key),
        };
      }
      // A proxy may only report a key of its target as non-configurable.
      return descriptor ? { ...descriptor, configurable: true } : undefined;
    },
  });
  return proxy as T;
}

/** Use the default instance matrix constructors for Lyapunov solutions. */
export const namedLyap: AnyFunction = /* #__PURE__ */ forward('lyap');
/** Use the default instance matrix constructors for pseudoinverses. */
export const namedPinv: typeof import('@danielsimonjr/mathts-functions').pinv =
  /* #__PURE__ */ forward('pinv');

/** The named atan2 uses the same dispatch and sparse results as the default instance. */
export const namedAtan2: Arithmetic.CompatAtan2 = /* #__PURE__ */ forward('atan2');

export const namedFormat: typeof import('../instance/instance-shared-overrides.js').format =
  /* #__PURE__ */ forward('format');

type Reexports = typeof import('./function-reexports.js');

/** Named `diff` with compatibility instance dispatch. */
export const namedDiff: import('../types/collection-types.js').CompatNumberDiff =
  /* #__PURE__ */ forward('diff');

/** Named `sort` with compatibility instance dispatch. */
export const namedSort: Reexports['sort'] = /* #__PURE__ */ forward('sort');

/** Named `filter` with compatibility instance dispatch. */
export const namedFilter: CompatVectorFilter = /* #__PURE__ */ forward('filter');

/** Construct a unit through the default compatibility registry. */
export const namedUnit: import('../types/compat-unit-function-type.js').CompatUnitFunction =
  /* #__PURE__ */ forward('unit');

/** Register a unit through the default compatibility registry. */
export const namedCreateUnit: import('../types/config-types.js').CompatCreateUnit =
  /* #__PURE__ */ forward('createUnit');

/** Named `forEach` with compatibility instance dispatch. */
export const namedForEach: CompatVectorForEach = /* #__PURE__ */ forward('forEach');

/** Named `map` with compatibility instance dispatch. */
export const namedMap: CompatVectorMap = /* #__PURE__ */ forward('map');

/** Named matrix construction with compatibility callback dispatch. */
export const namedMatrixFromFunction: import('../types/collection-types.js').CompatMatrixFromFunction =
  /* #__PURE__ */ forward('matrixFromFunction');

/** Named `mapSlices` with compatibility instance dispatch. */
export const namedMapSlices: Reexports['mapSlices'] = /* #__PURE__ */ forward('mapSlices');

/** Named `squeeze` with compatibility instance dispatch. */
export const namedSqueeze: Reexports['squeeze'] = /* #__PURE__ */ forward('squeeze');

/** Multinomial with MathJS instance dispatch and function metadata. */
export const namedMultinomial: typeof import('@danielsimonjr/mathts-functions').multinomial =
  /* #__PURE__ */ forward('multinomial');

/** Bernoulli numbers with MathJS instance dispatch and function metadata. */
export const namedBernoulli: Arithmetic.CompatBernoulli = /* #__PURE__ */ forward('bernoulli');

/** Bell numbers with MathJS instance dispatch and function metadata. */
export const namedBellNumbers: Reexports['bellNumbers'] = /* #__PURE__ */ forward('bellNumbers');

/** Catalan numbers with MathJS instance dispatch and function metadata. */
export const namedCatalan: Reexports['catalan'] = /* #__PURE__ */ forward('catalan');

/** Composition with the default instance's typed conversions. */
export const namedComposition: typeof import('@danielsimonjr/mathts-functions').composition =
  /* #__PURE__ */ forward('composition');

/** Stirling numbers of the second kind with MathJS instance dispatch and metadata. */
export const namedStirlingS2: Reexports['stirlingS2'] = /* #__PURE__ */ forward('stirlingS2');

/** The named bigint uses the typed conversion of the default instance. */
export const namedBigint: Reexports['bigint'] = /* #__PURE__ */ forward('bigint');

/** The named boolean uses the typed conversion of the default instance. */
export const namedBoolean: Reexports['boolean'] = /* #__PURE__ */ forward('boolean');

/** The declared type of the nine named relational exports. */
type Relational = (...args: unknown[]) => unknown;

// These entry points share the default instance’s branch cuts and typed dispatch.
export const namedSin: (typeof import('./shims.js'))['sin'] = /* #__PURE__ */ forward('sin');
export const namedCos: (typeof import('./shims.js'))['cos'] = /* #__PURE__ */ forward('cos');
export const namedTan: (typeof import('./shims.js'))['tan'] = /* #__PURE__ */ forward('tan');
export const namedCot: Reexports['cot'] = /* #__PURE__ */ forward('cot');
export const namedSec: Reexports['sec'] = /* #__PURE__ */ forward('sec');
export const namedCsc: Reexports['csc'] = /* #__PURE__ */ forward('csc');
export const namedAsin: (typeof import('./shims.js'))['asin'] = /* #__PURE__ */ forward('asin');
export const namedAcos: (typeof import('./shims.js'))['acos'] = /* #__PURE__ */ forward('acos');
export const namedAtan: (typeof import('./shims.js'))['atan'] = /* #__PURE__ */ forward('atan');
export const namedAcot: Reexports['acot'] = /* #__PURE__ */ forward('acot');
export const namedAsec: Reexports['asec'] = /* #__PURE__ */ forward('asec');
export const namedAcsc: Reexports['acsc'] = /* #__PURE__ */ forward('acsc');
export const namedSinh: Reexports['sinh'] = /* #__PURE__ */ forward('sinh');
export const namedCosh: Reexports['cosh'] = /* #__PURE__ */ forward('cosh');
export const namedTanh: Reexports['tanh'] = /* #__PURE__ */ forward('tanh');
export const namedCoth: Reexports['coth'] = /* #__PURE__ */ forward('coth');
export const namedSech: Reexports['sech'] = /* #__PURE__ */ forward('sech');
export const namedCsch: Reexports['csch'] = /* #__PURE__ */ forward('csch');
export const namedAsinh: Reexports['asinh'] = /* #__PURE__ */ forward('asinh');
export const namedAcosh: Reexports['acosh'] = /* #__PURE__ */ forward('acosh');
export const namedAtanh: Reexports['atanh'] = /* #__PURE__ */ forward('atanh');
export const namedAcoth: Reexports['acoth'] = /* #__PURE__ */ forward('acoth');
export const namedAsech: Reexports['asech'] = /* #__PURE__ */ forward('asech');
export const namedAcsch: Reexports['acsch'] = /* #__PURE__ */ forward('acsch');

const forwardedAdd: Arithmetic.CompatAdd = /* #__PURE__ */ forward('add');
const forwardedSubtract: Arithmetic.CompatSubtract = /* #__PURE__ */ forward('subtract');
const forwardedMultiply: Arithmetic.CompatMultiply = /* #__PURE__ */ forward('multiply');
const forwardedDivide: Arithmetic.CompatDivide = /* #__PURE__ */ forward('divide');
export const namedIdentity: typeof import('./shims.js').identity =
  /* #__PURE__ */ forward('identity');
export const namedOnes: typeof import('./shims.js').ones = /* #__PURE__ */ forward('ones');
export const namedZeros: typeof import('./shims.js').zeros = /* #__PURE__ */ forward('zeros');

const forwardedMod: Reexports['mod'] = /* #__PURE__ */ forward('mod');
const forwardedPow: Arithmetic.CompatTypedArithmetic = /* #__PURE__ */ forward('pow');
const forwardedSqrt: Arithmetic.CompatSqrt = /* #__PURE__ */ forward('sqrt');
const forwardedCbrt: Arithmetic.CompatCbrt = /* #__PURE__ */ forward('cbrt');
const forwardedNthRoot: Reexports['nthRoot'] = /* #__PURE__ */ forward('nthRoot');
const forwardedExp: Arithmetic.CompatExp = /* #__PURE__ */ forward('exp');
const forwardedExpm1: Reexports['expm1'] = /* #__PURE__ */ forward('expm1');
const forwardedLog: Arithmetic.CompatLog = /* #__PURE__ */ forward('log');
const forwardedLog2: Reexports['log2'] = /* #__PURE__ */ forward('log2');
const forwardedLog10: Reexports['log10'] = /* #__PURE__ */ forward('log10');
const forwardedLog1p: Reexports['log1p'] = /* #__PURE__ */ forward('log1p');
const forwardedAbs: Arithmetic.CompatAbs = /* #__PURE__ */ forward('abs');
export const namedCount: Reexports['count'] = /* #__PURE__ */ forward('count');
export const namedNumber: Reexports['number'] = /* #__PURE__ */ forward('number');
export const namedNumeric: Reexports['numeric'] = /* #__PURE__ */ forward('numeric');

const forwardedSign: Reexports['sign'] = /* #__PURE__ */ forward('sign');
const forwardedSquare: Reexports['square'] = /* #__PURE__ */ forward('square');
const forwardedCube: Arithmetic.CompatCube = /* #__PURE__ */ forward('cube');
const forwardedUnaryMinus: Reexports['unaryMinus'] = /* #__PURE__ */ forward('unaryMinus');
const forwardedUnaryPlus: Reexports['unaryPlus'] = /* #__PURE__ */ forward('unaryPlus');
const forwardedCeil: Arithmetic.CompatRounding = /* #__PURE__ */ forward('ceil');
const forwardedFloor: Arithmetic.CompatRounding = /* #__PURE__ */ forward('floor');
const forwardedFix: Arithmetic.CompatRounding = /* #__PURE__ */ forward('fix');
const forwardedRound: Arithmetic.CompatRounding = /* #__PURE__ */ forward('round');
export const namedErf: Reexports['erf'] = /* #__PURE__ */ forward('erf', 'name');

export const namedCompareNatural: Reexports['compareNatural'] =
  /* #__PURE__ */ forward('compareNatural');

const forwardedGcd: Arithmetic.CompatGcd = /* #__PURE__ */ forward('gcd');
const forwardedLcm: Arithmetic.CompatTypedArithmetic = /* #__PURE__ */ forward('lcm');
const forwardedXgcd: import('./named-instance-exports.js').NamedXgcd =
  /* #__PURE__ */ forward('xgcd');
const forwardedInvmod: Arithmetic.CompatTypedArithmetic = /* #__PURE__ */ forward('invmod');
const forwardedHypot: Reexports['hypot'] = /* #__PURE__ */ forward('hypot');
const forwardedFft: Reexports['fft'] = /* #__PURE__ */ forward('fft');
const forwardedIfft: Reexports['ifft'] = /* #__PURE__ */ forward('ifft');
const forwardedNum: typeof import('../instance/instance-symbols.js').instanceSymbols.num =
  /* #__PURE__ */ forward('num');
const forwardedDen: typeof import('../instance/instance-symbols.js').instanceSymbols.den =
  /* #__PURE__ */ forward('den');
const forwardedNorm: Reexports['norm'] = /* #__PURE__ */ forward('norm');
export const namedConcat: CompatConcat = /* #__PURE__ */ forward('concat');
const forwardedResize: Reexports['resize'] = /* #__PURE__ */ forward('resize');
const forwardedDotMultiply: Arithmetic.CompatDotMultiply = /* #__PURE__ */ forward('dotMultiply');
const forwardedDotDivide: Arithmetic.CompatDotDivide = /* #__PURE__ */ forward('dotDivide');
const forwardedDotPow: Arithmetic.CompatDotPow = /* #__PURE__ */ forward('dotPow');
const forwardedAddScalar: Reexports['addScalar'] = /* #__PURE__ */ forward('addScalar');
const forwardedSubtractScalar: Reexports['subtractScalar'] =
  /* #__PURE__ */ forward('subtractScalar');
const forwardedMultiplyScalar: Reexports['multiplyScalar'] =
  /* #__PURE__ */ forward('multiplyScalar');
const forwardedDivideScalar: Reexports['divideScalar'] = /* #__PURE__ */ forward('divideScalar');
export const namedAnd: Reexports['and'] = /* #__PURE__ */ forward('and');
export const namedOr: Reexports['or'] = /* #__PURE__ */ forward('or');
export const namedNot: typeof import('@danielsimonjr/mathts-functions').not =
  /* #__PURE__ */ forward('not');
export const namedNullish: typeof import('@danielsimonjr/mathts-functions').nullish =
  /* #__PURE__ */ forward('nullish');
export const namedXor: Reexports['xor'] = /* #__PURE__ */ forward('xor');

const forwardedBitAnd: Reexports['bitAnd'] = /* #__PURE__ */ forward('bitAnd');
const forwardedBitOr: Reexports['bitOr'] = /* #__PURE__ */ forward('bitOr');
const forwardedBitXor: Reexports['bitXor'] = /* #__PURE__ */ forward('bitXor');
const forwardedBitNot: Reexports['bitNot'] = /* #__PURE__ */ forward('bitNot');
const forwardedLeftShift: Reexports['leftShift'] = /* #__PURE__ */ forward('leftShift');
const forwardedRightArithShift: Reexports['rightArithShift'] =
  /* #__PURE__ */ forward('rightArithShift');
const forwardedRightLogShift: Reexports['rightLogShift'] = /* #__PURE__ */ forward('rightLogShift');

// #1788: the named relational exports are the functions of the default instance too,
// which come from the mathjs kernel of that instance (`kernel.ts`).
const forwardedEqual: Relational = /* #__PURE__ */ forward('equal');
const forwardedUnequal: Relational = /* #__PURE__ */ forward('unequal');
const forwardedEqualScalar: Relational = /* #__PURE__ */ forward('equalScalar');
const forwardedDeepEqual: Relational = /* #__PURE__ */ forward('deepEqual');
const forwardedCompare: Relational = /* #__PURE__ */ forward('compare');
const forwardedLarger: Relational = /* #__PURE__ */ forward('larger');
const forwardedSmaller: Relational = /* #__PURE__ */ forward('smaller');
const forwardedLargerEq: Relational = /* #__PURE__ */ forward('largerEq');
const forwardedSmallerEq: Relational = /* #__PURE__ */ forward('smallerEq');
// #1853: `mad` is the function of the default instance too (the mathjs kernel, #1788).
const forwardedMad: Relational = /* #__PURE__ */ forward('mad');
const forwardedCorr: Reexports['corr'] = /* #__PURE__ */ forward('corr');

export {
  forwardedEqual as equal,
  forwardedUnequal as unequal,
  forwardedEqualScalar as equalScalar,
  forwardedDeepEqual as deepEqual,
  forwardedCompare as compare,
  forwardedLarger as larger,
  forwardedSmaller as smaller,
  forwardedLargerEq as largerEq,
  forwardedSmallerEq as smallerEq,
  forwardedMad as mad,
  forwardedCorr as corr,
  forwardedAdd as add,
  forwardedSubtract as subtract,
  forwardedMultiply as multiply,
  forwardedDivide as divide,
  forwardedMod as mod,
  forwardedPow as pow,
  forwardedSqrt as sqrt,
  forwardedCbrt as cbrt,
  forwardedNthRoot as nthRoot,
  forwardedExp as exp,
  forwardedExpm1 as expm1,
  forwardedLog as log,
  forwardedLog2 as log2,
  forwardedLog10 as log10,
  forwardedLog1p as log1p,
  forwardedAbs as abs,
  forwardedSign as sign,
  forwardedSquare as square,
  forwardedCube as cube,
  forwardedUnaryMinus as unaryMinus,
  forwardedUnaryPlus as unaryPlus,
  forwardedCeil as ceil,
  forwardedFloor as floor,
  forwardedFix as fix,
  forwardedRound as round,
  forwardedGcd as gcd,
  forwardedLcm as lcm,
  forwardedXgcd as xgcd,
  forwardedInvmod as invmod,
  forwardedHypot as hypot,
  forwardedNorm as norm,
  forwardedResize as resize,
  forwardedFft as fft,
  forwardedIfft as ifft,
  forwardedNum as num,
  forwardedDen as den,
  forwardedDotMultiply as dotMultiply,
  forwardedDotDivide as dotDivide,
  forwardedDotPow as dotPow,
  forwardedAddScalar as addScalar,
  forwardedSubtractScalar as subtractScalar,
  forwardedMultiplyScalar as multiplyScalar,
  forwardedDivideScalar as divideScalar,
  forwardedBitAnd as bitAnd,
  forwardedBitOr as bitOr,
  forwardedBitXor as bitXor,
  forwardedBitNot as bitNot,
  forwardedLeftShift as leftShift,
  forwardedRightArithShift as rightArithShift,
  forwardedRightLogShift as rightLogShift,
};

/** Statistics on the default instance use the public MathJS signatures. */
export const namedMax: typeof import('./shims.js').max = /* #__PURE__ */ forward('max');
export const namedMin: typeof import('./shims.js').min = /* #__PURE__ */ forward('min');
export const namedMode: CompatMode = /* #__PURE__ */ forward('mode');
export const namedSum: typeof import('./shims.js').sum = /* #__PURE__ */ forward('sum');
export const namedMean: CompatMean = /* #__PURE__ */ forward('mean');
export const namedStd: typeof import('./shims.js').std = /* #__PURE__ */ forward('std');
export const namedVariance: typeof import('./shims.js').variance =
  /* #__PURE__ */ forward('variance');
export const namedRange: (...args: unknown[]) => unknown = /* #__PURE__ */ forward('range');
export const namedMedian: CompatMedian = /* #__PURE__ */ forward('median');
export const namedQuantileSeq: import('../types/compat-statistics-types.js').CompatQuantile =
  /* #__PURE__ */ forward('quantileSeq');
export const namedProd: Reexports['prod'] = /* #__PURE__ */ forward('prod');
export const namedCumsum: Reexports['cumsum'] = /* #__PURE__ */ forward('cumsum');

export const namedPolynomialRoot: Arithmetic.CompatPolynomialRoot =
  /* #__PURE__ */ forward('polynomialRoot');
export const namedDiag: Reexports['diag'] = /* #__PURE__ */ forward('diag');

/** The named reshape uses the same dimension handling as the default instance. */
export const namedReshape: (typeof import('@danielsimonjr/mathts-functions'))['reshape'] =
  /* #__PURE__ */ forward('reshape');
