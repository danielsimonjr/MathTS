/**
 * The tolerances that every solve block uses when a call does not set its own (Mathcad `TOL` and
 * `CTOL`).
 *
 * @packageDocumentation
 */

/** Tolerances of the solve blocks. */
export interface SolveBlockTolerances {
  /** Convergence tolerance: a solver stops when its steps fall below it (Mathcad `TOL`). */
  TOL: number;
  /** Constraint tolerance: how far a solution may miss an equation or inequality (`CTOL`). */
  CTOL: number;
}

const DEFAULTS: Readonly<SolveBlockTolerances> = Object.freeze({ TOL: 1e-8, CTOL: 1e-8 });
let current: Readonly<SolveBlockTolerances> = DEFAULTS;

/** The tolerances in effect; both are `1e-8` until {@link setSolveBlockTolerances} changes them. */
export function getSolveBlockTolerances(): SolveBlockTolerances {
  return { ...current };
}

/** Check one tolerance: a positive finite number. */
export function positiveTolerance(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!(value > 0) || !Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be positive and finite`);
  }
  return value;
}

/**
 * Set the tolerances of every later {@link solveBlock}, `find` and `minerr` call that has none of
 * its own. A tolerance that is left out keeps its value; no argument resets both to `1e-8`.
 *
 * @param tolerances - `{ TOL?, CTOL? }`, each a positive number
 * @returns The tolerances now in effect
 * @throws TypeError on an unknown name or a value that is not a number
 * @throws RangeError on a value that is not positive and finite
 *
 * @example
 * ```typescript
 * setSolveBlockTolerances({ TOL: 1e-10 }); // { TOL: 1e-10, CTOL: 1e-8 }
 * setSolveBlockTolerances(); // back to the defaults
 * ```
 */
export function setSolveBlockTolerances(
  tolerances?: Partial<SolveBlockTolerances>
): SolveBlockTolerances {
  if (tolerances === undefined) {
    current = DEFAULTS;
    return getSolveBlockTolerances();
  }
  if (tolerances === null || typeof tolerances !== 'object') {
    throw new TypeError('setSolveBlockTolerances: expected { TOL?, CTOL? }');
  }
  const next = { ...current };
  for (const [name, value] of Object.entries(tolerances)) {
    if (name !== 'TOL' && name !== 'CTOL') {
      throw new TypeError(`setSolveBlockTolerances: unknown tolerance "${name}"`);
    }
    if (value !== undefined) next[name] = positiveTolerance('setSolveBlockTolerances', name, value);
  }
  current = Object.freeze(next);
  return getSolveBlockTolerances();
}
