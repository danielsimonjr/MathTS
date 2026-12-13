/**
 * A mathjs kernel with the classes and the default config of the package (#1788), for
 * code that belongs to no instance: the construction of a SparseMatrix.
 *
 * It is built on the first call.
 */
import { config as nativeConfig } from '@danielsimonjr/mathts-functions';
import { compatMatrixConstructors, instanceSymbols } from '../instance/instance-symbols.js';
import { mathjsFractionClass } from '../fraction/mathjs-fraction-class.js';
import { createMathjsKernel, type KernelResolver } from './mathjs-kernel.js';

let shared: KernelResolver | undefined;

/** The function `name` of the shared kernel. */
export function sharedKernelFunction(name: string): (...args: unknown[]) => unknown {
  shared ??= createMathjsKernel({
    config: nativeConfig(),
    BigNumber: instanceSymbols.BigNumber,
    Complex: instanceSymbols.Complex,
    Fraction: mathjsFractionClass,
    DenseMatrix: compatMatrixConstructors.DenseMatrix,
    SparseMatrix: compatMatrixConstructors.SparseMatrix,
    Unit: instanceSymbols.Unit,
  });
  return shared(name) as (...args: unknown[]) => unknown;
}
