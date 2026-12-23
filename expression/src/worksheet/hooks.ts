/**
 * The calculus that a worksheet takes from its host. This package has the syntax and the sums;
 * numeric derivatives, integrals, limits and symbolic evaluation are functions of the host, such
 * as `@danielsimonjr/mathts-functions`.
 *
 * @packageDocumentation
 */

import type { Scope } from '../compiler/scope-types.js';

/** One step after `→`, with its arguments as text. */
export interface SymbolicStep {
  readonly name: string;
  readonly args: readonly string[];
}

/** A function of one variable that the host may call. */
export type WorksheetFunction = (x: unknown) => unknown;

/** The calculus of a worksheet host. Each member is needed only by the operator that uses it. */
export interface WorksheetHost {
  /** `f'(x)` and `∂(e, x, n)`: the derivative of order `order` of `f` at `x`. */
  differentiate?(f: WorksheetFunction, x: unknown, order: number, scope: Scope): unknown;
  /** `∫(e, x, a, b)`: the integral of `f` from `a` to `b`, by the named method if one is given. */
  integrate?(
    f: WorksheetFunction,
    a: unknown,
    b: unknown,
    method: string | undefined,
    scope: Scope
  ): unknown;
  /** `∑(e, k, a, Infinity)`: the sum of an infinite series. */
  sumSeries?(f: WorksheetFunction, from: number, scope: Scope): unknown;
  /** `lim(e, x, a, side)`: the limit of the expression text. */
  limit?(
    expression: string,
    variable: string,
    at: unknown,
    side: 'left' | 'right' | 'both'
  ): unknown;
  /** Run one region: the place to apply the system variables of the scope (`TOL`, `CTOL`). */
  during?<T>(scope: Scope, evaluate: () => T): T;
  /** `e → step → step`: the symbolic value of the expression text. */
  symbolic?(expression: string, steps: readonly SymbolicStep[]): unknown;
}

const HOST: unique symbol = /* @__PURE__ */ Symbol.for('mathts.expression.worksheetHost');

type Operation = Exclude<keyof WorksheetHost, 'during'>;

const WHAT: Record<Operation, string> = {
  differentiate: 'numeric derivative',
  integrate: 'numeric integral',
  sumSeries: 'sum of an infinite series',
  limit: 'limit',
  symbolic: 'symbolic evaluation',
};

/** Put the calculus of a host on a math namespace. An expression cannot name the symbol key. */
export function installWorksheetHost(math: Record<string, unknown>, host: WorksheetHost): void {
  Object.defineProperty(math, HOST, { value: host });
}

/** The calculus on a namespace; an operation that its host does not have throws when used. */
export function worksheetHooks(math: Record<string, unknown>): Required<WorksheetHost> {
  const host = ((math as Record<symbol, unknown>)[HOST] ?? {}) as WorksheetHost;
  const need = <K extends Operation>(name: K): Required<WorksheetHost>[K] => {
    const operation = host[name];
    if (operation === undefined) {
      throw new Error(
        `this worksheet has no ${WHAT[name]}: use worksheet() of ` +
          '@danielsimonjr/mathts-functions, or pass the operation as an option'
      );
    }
    return operation as Required<WorksheetHost>[K];
  };
  return {
    during: (scope, evaluate) => (host.during ? host.during(scope, evaluate) : evaluate()),
    differentiate: (...args) => need('differentiate')(...args),
    integrate: (...args) => need('integrate')(...args),
    sumSeries: (...args) => need('sumSeries')(...args),
    limit: (...args) => need('limit')(...args),
    symbolic: (...args) => need('symbolic')(...args),
  };
}
