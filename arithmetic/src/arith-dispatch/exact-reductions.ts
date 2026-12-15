/**
 * Typed arithmetic reads these operations at call time. Standalone activation supplies
 * scalar folds and matrix operations. The host can install its exact reduction factories
 * later without replacing the typed functions that callers already hold.
 */
/** A factory reduction, called with the arguments of the public function. */
export type ExactReductionFn = (...args: unknown[]) => unknown;

/** The factory reductions that the typed reductions use for input that is not plain numbers. */
export interface ExactReductions {
  sum: ExactReductionFn;
  mean: ExactReductionFn;
  min: ExactReductionFn;
  max: ExactReductionFn;
  variance: ExactReductionFn;
  sqrt: ExactReductionFn;
  dot: ExactReductionFn;
  varianceDdof: ExactReductionFn;
  isNaN: ExactReductionFn;
  transpose: ExactReductionFn;
}

const registered: { fns?: ExactReductions } = {};

/**
 * Install the exact operations for the active factory scope.
 *
 * @param fns - The factory reductions that the typed functions fall back to.
 */
export function registerExactReductions(fns: ExactReductions): void {
  registered.fns = fns;
}

/**
 * The registered exact reductions.
 *
 * @param name - The public function that needs the exact reductions, for the error message.
 * @returns The exact reductions.
 * @throws Error when the factory layer has not registered them.
 */
export function exactReductions(name: string): ExactReductions {
  if (registered.fns === undefined) {
    throw new Error(
      `${name}: the exact reductions are not registered; ` +
        'import the package entry, which loads the arithmetic factories'
    );
  }
  return registered.fns;
}
