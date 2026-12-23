/**
 * The definitions of a worksheet. A name whose definition failed keeps the failure, so every
 * expression that reads it reports where the error comes from instead of an unknown name or, for
 * a name such as `m`, a unit of the same name.
 *
 * @packageDocumentation
 */

import { RangeVariable } from './range-variable.js';
import { checkSystemVariable } from './system-variables.js';

/** One step from an error back to its origin. */
export interface TraceStep {
  /** The name that has no value, or `undefined` for a region that defines nothing. */
  readonly name?: string;
  /** The text of the region. */
  readonly source: string;
  /** What went wrong there. */
  readonly message: string;
}

/** An error of a region, with the chain of definitions that leads to its origin. */
export class WorksheetError extends Error {
  /** From the region that was evaluated to the region where the error started. */
  readonly trace: readonly TraceStep[];

  constructor(message: string, trace: readonly TraceStep[], cause: unknown) {
    super(message, { cause });
    this.name = 'WorksheetError';
    this.trace = trace;
  }
}

/** The names of a worksheet and their values. */
export class WorksheetScope extends Map<string, unknown> {
  readonly #failures = new Map<string, WorksheetError>();

  override has(name: string): boolean {
    return super.has(name) || this.#failures.has(name);
  }

  override get(name: string): unknown {
    const failure = this.#failures.get(name);
    if (failure === undefined) return super.get(name);
    const origin = failure.trace.at(-1) as TraceStep;
    throw new WorksheetError(
      `${name} has no value: its definition failed (${origin.message}, in ${origin.source})`,
      failure.trace,
      failure
    );
  }

  override set(name: string, value: unknown): this {
    checkSystemVariable(name, value);
    this.#failures.delete(name);
    return super.set(name, value);
  }

  /** True for a name that is a range variable. A failed name is none, and it does not throw. */
  isRange(name: string): boolean {
    return super.get(name) instanceof RangeVariable;
  }

  /** Forget the value of a name and remember why it has none. */
  fail(name: string, failure: WorksheetError): void {
    super.delete(name);
    this.#failures.set(name, failure);
  }

  override delete(name: string): boolean {
    return this.#failures.delete(name) || super.delete(name);
  }

  override clear(): void {
    this.#failures.clear();
    super.clear();
  }
}
