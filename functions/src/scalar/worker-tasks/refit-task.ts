/**
 * One parameter refit of the search as a unit of work: the caller thread and the scalar
 * worker run the same {@link runRefitTask}, so a refit has the same result on either.
 *
 * @packageDocumentation
 */

import { createSeededRngFromState, type SeededRngState } from '@danielsimonjr/mathts-core';
import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import { fitScalarParameters, type FitScalarOptions, type FitScalarResult } from '../fit-scalar.js';
import type { ScalarLossOption } from '../scalar-losses.js';

/** One refit. Without a function as loss it is plain data that can go to a worker. */
export interface ScalarRefitTask {
  readonly node: ScalarNode;
  readonly columns: readonly Float64Array[];
  readonly observed: Float64Array;
  readonly variables: readonly string[];
  readonly options: Omit<FitScalarOptions, 'rng'>;
  readonly rng: SeededRngState;
}

/** The spec object of a loss descriptor, whose methods cannot be copied. */
function plainLoss(loss: ScalarLossOption | undefined): ScalarLossOption | undefined {
  if (typeof loss !== 'object' || !('value' in loss)) return loss;
  const {
    kind: _kind,
    differentiable: _differentiable,
    value: _value,
    deriv: _deriv,
    ...spec
  } = loss;
  return spec as ScalarLossOption;
}

/** The task as a message for a worker. */
export function refitMessage(task: ScalarRefitTask): ScalarRefitTask {
  return { ...task, options: { ...task.options, loss: plainLoss(task.options.loss) } };
}

/**
 * Fits the parameters of one tree; `undefined` when no row of the data gives the tree a
 * value or a custom loss is not finite at the start.
 */
export function runRefitTask(task: ScalarRefitTask): FitScalarResult | undefined {
  try {
    return fitScalarParameters(task.node, task.columns, task.observed, task.variables, {
      ...task.options,
      rng: createSeededRngFromState(task.rng),
    });
  } catch (err) {
    if (
      err instanceof RangeError &&
      (err.message.includes('no valid rows to fit') ||
        err.message.includes('custom loss returned a non-finite value'))
    ) {
      return undefined;
    }
    throw err;
  }
}
