/**
 * The built-in variables of a worksheet, as in Mathcad.
 *
 * @packageDocumentation
 */

/** The value of each system variable before a worksheet sets it. */
export interface SystemVariables {
  /** The first index of an array. Mathcad starts at 0; a MathTS index starts at 1. */
  ORIGIN: number;
  /** Convergence tolerance of the numeric derivatives, integrals and solvers. */
  TOL: number;
  /** How far a solution of a solve block may be from a constraint. */
  CTOL: number;
  /** Significant digits that `WRITEPRN` writes. */
  PRNPRECISION: number;
  /** Width of a column that `WRITEPRN` writes. */
  PRNCOLWIDTH: number;
  /** Folder that the host resolves file names against. */
  CWD: string;
  /** Frame of an animation, from 0. */
  FRAME: number;
}

/**
 * The defaults: those of Mathcad, except where the library has its own. `ORIGIN` is 1 as in every
 * expression, and `TOL` and `CTOL` are those of the solve blocks, where Mathcad has 0.001.
 */
export const DEFAULT_SYSTEM_VARIABLES: Readonly<SystemVariables> = /* @__PURE__ */ Object.freeze({
  ORIGIN: 1,
  TOL: 1e-8,
  CTOL: 1e-8,
  PRNPRECISION: 4,
  PRNCOLWIDTH: 8,
  CWD: '',
  FRAME: 0,
});

/** The names of the system variables: only the worksheet itself can define them, not a program. */
export const SYSTEM_VARIABLE_NAMES: ReadonlySet<string> = /* @__PURE__ */ new Set(
  Object.keys(DEFAULT_SYSTEM_VARIABLES)
);

/** Check a value that a worksheet gives to a system variable. */
export function checkSystemVariable(name: string, value: unknown): void {
  const isCount = typeof value === 'number' && Number.isInteger(value);
  switch (name) {
    case 'ORIGIN':
      if (!isCount) throw new TypeError('ORIGIN must be an integer');
      return;
    case 'TOL':
    case 'CTOL':
      if (typeof value !== 'number' || !(value > 0) || value >= 1) {
        throw new RangeError(`${name} must be a number between 0 and 1`);
      }
      return;
    case 'PRNPRECISION':
    case 'PRNCOLWIDTH':
      if (!isCount || value < 1 || value > 100) {
        throw new RangeError(`${name} must be an integer from 1 to 100`);
      }
      return;
    case 'FRAME':
      if (!isCount || value < 0) throw new RangeError('FRAME must be an integer of at least 0');
      return;
    case 'CWD':
      if (typeof value !== 'string') throw new TypeError('CWD must be a text');
  }
}
