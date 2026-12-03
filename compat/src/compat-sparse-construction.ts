import { nearlyEqual } from '@danielsimonjr/mathts-core/internal';
import type { MathJSConfig } from './config-types.js';

type ReadTolerances = () => Pick<MathJSConfig, 'relTol' | 'absTol'>;

function filterSparseNumberZeros(data: unknown[], readTolerances: ReadTolerances): unknown[] {
  const { relTol, absTol } = readTolerances();
  const filterCell = (cell: unknown): unknown =>
    typeof cell === 'number' && nearlyEqual(cell, 0, relTol, absTol) ? 0 : cell;
  return data.map((row) => (Array.isArray(row) ? row.map(filterCell) : filterCell(row)));
}

function prepareSparseData(
  args: unknown[],
  datatype: unknown,
  readTolerances: ReadTolerances
): void {
  if (Array.isArray(args[0]) && (datatype === undefined || datatype === 'number')) {
    args[0] = filterSparseNumberZeros(args[0], readTolerances);
  }
}

/** Apply tolerance only when callers explicitly construct a sparse matrix from numeric data. */
export function withSparseFactoryTolerance<T extends (...args: never[]) => unknown>(
  factory: T,
  readTolerances: ReadTolerances,
  matrixFormatArgument = false
): T {
  return new Proxy(factory, {
    apply(target, receiver, args: unknown[]) {
      if (matrixFormatArgument ? args.length <= 3 && args[1] === 'sparse' : args.length <= 2) {
        prepareSparseData(args, args[matrixFormatArgument ? 2 : 1], readTolerances);
      }
      return Reflect.apply(target, receiver, args);
    },
  });
}

/** Keep the supplied instance's tolerance on its public SparseMatrix constructor. */
export function withSparseConstructorTolerance<T extends new (...args: never[]) => unknown>(
  ctor: T,
  readTolerances: ReadTolerances
): T {
  return new Proxy(ctor, {
    construct(target, args: unknown[], newTarget) {
      if (args.length <= 2) prepareSparseData(args, args[1], readTolerances);
      return Reflect.construct(target, args, newTarget);
    },
  });
}
