import {
  matrixFromColumns as nativeMatrixFromColumns,
  matrixFromRows as nativeMatrixFromRows,
} from '@danielsimonjr/mathts-functions';
import { compatMatrixConstructors } from './instance-symbols.js';
import { createCompatMatrixFromRows } from './mathjs-parity-1785-surfaces.js';
import { matrix } from './shims.js';

/** Assemble rows using the native implementation and the MathJS result storage policy. */
export const namedCompatMatrixFromRows = /* #__PURE__ */ createCompatMatrixFromRows(
  nativeMatrixFromRows as (...args: unknown[]) => unknown,
  matrix,
  compatMatrixConstructors
) as typeof nativeMatrixFromRows;

/** Assemble columns using the native implementation and the MathJS result storage policy. */
export const namedCompatMatrixFromColumns = /* #__PURE__ */ createCompatMatrixFromRows(
  nativeMatrixFromColumns as (...args: unknown[]) => unknown,
  matrix,
  compatMatrixConstructors
) as typeof nativeMatrixFromColumns;
