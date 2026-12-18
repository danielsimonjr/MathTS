import { instanceSymbols } from './instance-symbols.js';
import * as allFactories from '../factories/all-factories.js';
import { BigNumber as CompatBigNumberCtor } from '../bignumber/bignumber.js';
import { COMPAT_INTERNAL_NAMES } from './internal-names.generated.js';
import { Complex as CompatComplex } from '@danielsimonjr/mathts-core';
import { mathjsFractionClass } from '../fraction/fraction-class.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { createCompatArg, createForeignScalarConverter } from '../parity/parity-g02.js';
import { createKernelArgumentConverter } from '../dispatch/kernel.js';
import { sharedKernelFunction } from '../dispatch/shared-kernel.js';
import { bindSparseCellZeroTest } from '../matrix/sparse-structural-zero.js';
import type { MathJSConfig } from '../types/config-types.js';

/** BigNumber ctor used for promotion in instance-scoped wrappers (#1780). */
/** When false, wrapped calls skip `runWithConfig` (instance config unchanged since create). */
export function instanceConfigUsesOverlay(current: MathJSConfig, baseline: MathJSConfig): boolean {
  const keys = new Set([...Object.keys(baseline), ...Object.keys(current)]) as Set<
    keyof MathJSConfig
  >;
  for (const key of keys) {
    const a = current[key];
    const b = baseline[key];
    if (a !== b && !(a === undefined && b === undefined)) {
      return true;
    }
  }
  return false;
}

// =============================================================================
// Math Instance
// =============================================================================

export const fullFactoryBundle = Symbol.for('mathts.compat.all');

/** The complete mathjs factory bundle, identifiable across installed package copies. */
const all: typeof allFactories = /* #__PURE__ */ Object.freeze(
  Object.assign(
    Object.defineProperty(Object.create(null), fullFactoryBundle, { value: true }),
    allFactories
  )
);

/** The internal names of the functions namespace (#1216). */
export const INTERNAL_NAMES: ReadonlySet<string> = new Set(COMPAT_INTERNAL_NAMES);

// G02 (#1550, #1583, #1588): the mathjs-shaped adapters, shared by the instance
// surface and the named exports.
const bridgeDenseProto = Object.getPrototypeOf(mathFunctions.matrix([[1]])) as object;
const bridgeSparseProto = Object.getPrototypeOf(mathFunctions.sparse([[0, 1]])) as object;
const isOwnBridgeMatrix = (x: unknown): boolean => {
  if (Array.isArray(x) || typeof x !== 'object' || x === null) return false;
  const proto = Object.getPrototypeOf(x);
  return proto === bridgeDenseProto || proto === bridgeSparseProto;
};
export const convertForeignScalar = createForeignScalarConverter({
  FractionClass: mathjsFractionClass as unknown as new (
    n: bigint,
    d: bigint
  ) => import('@danielsimonjr/mathts-core').Fraction,
  BigNumberClass: CompatBigNumberCtor,
  ComplexClass: CompatComplex,
  denseFrom: mathFunctions.matrix as (nested: unknown) => unknown,
  sparseFrom: mathFunctions.sparse as (nested: unknown) => unknown,
  isOwnMatrix: isOwnBridgeMatrix,
});
export const kernelArgumentConverter = createKernelArgumentConverter(convertForeignScalar);
// #1788: a SparseMatrix asks the mathjs `isZero` whether it can store a cell.
bindSparseCellZeroTest((value) => sharedKernelFunction('isZero')(value));
export const compatArgDefault = createCompatArg(instanceSymbols.BigNumber);

/**
 * All available factory functions
 *
 * Use with `create(all)` to get a fully-featured math instance.
 */
export { all };
