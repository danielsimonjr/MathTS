/**
 * The iteration count of a worksheet run. Loops, range variables, sums and products all take
 * from one budget, whichever function of the worksheet they are in.
 *
 * @packageDocumentation
 */

import { MAX_WORKSHEET_ITERATIONS } from '../sandbox/limits.js';

/** Thrown when a run takes more iterations than its limit. `try ... on error` does not catch it. */
export class IterationLimitError extends RangeError {
  constructor(limit: number) {
    super(`the worksheet took more than ${limit} iterations; set maxIterations to allow more`);
    this.name = 'IterationLimitError';
  }
}

interface Budget {
  readonly limit: number;
  left: number;
}

let active: Budget | undefined;

/**
 * Run `fn` with a budget of `limit` iterations. A call inside a run that has a budget already
 * shares that budget. Every evaluation is synchronous, so the budget belongs to one run.
 */
export function withIterationBudget<T>(limit: number, fn: () => T): T {
  if (active !== undefined) return fn();
  active = { limit, left: limit };
  try {
    return fn();
  } finally {
    active = undefined;
  }
}

/** Run a loop, under the budget of the run or, outside a worksheet run, one of its own. */
export function countedLoop<T>(loop: (step: () => void) => T): T {
  return withIterationBudget(MAX_WORKSHEET_ITERATIONS, () => {
    const budget = active as Budget;
    return loop(() => {
      if (budget.left <= 0) throw new IterationLimitError(budget.limit);
      budget.left--;
    });
  });
}
