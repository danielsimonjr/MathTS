/**
 * Finite differences of symbolic expressions (#1622).
 *
 * @packageDocumentation
 */

import {
  requireDistinct,
  requireTransformVariable,
  transformText,
} from '../integral-transforms/transform-input.js';
import { binomialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxMul as mul,
  kxNum as num,
  kxPowi as powi,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { kxSubstitute } from '../symbolic-kernel/ops.js';
import { decimalNode, parseKx } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';

/** The highest order of a difference. */
const MAX_ORDER = 100;

function requireOrder(order: unknown, caller: string): number {
  if (typeof order !== 'number') throw new TypeError(`${caller}: order must be a number`);
  if (!Number.isInteger(order) || order < 0 || order > MAX_ORDER) {
    throw new RangeError(`${caller}: order must be an integer from 0 to ${MAX_ORDER}`);
  }
  return order;
}

/** `sum of (-1)^(m - j) C(m, j) f(x + j h)`. */
function difference(f: Kx, x: string, order: number, h: Kx): Kx {
  return add(
    ...Array.from({ length: order + 1 }, (_, j) => {
      const c = binomialBig(order, j) * ((order - j) % 2 === 0 ? 1n : -1n);
      return mul(num(c), kxSubstitute(f, x, add(sym(x), mul(num(j), h))));
    })
  );
}

function requireStep(step: unknown, caller: string, x: string): number | string {
  if (typeof step !== 'number' && typeof step !== 'string') {
    throw new TypeError(`${caller}: the step must be a number or a string`);
  }
  if (typeof step === 'number' && !Number.isFinite(step)) {
    throw new RangeError(`${caller}: the step must be finite`);
  }
  if (step === x) throw new RangeError(`${caller}: the step must not be the variable ${x}`);
  return step;
}

const stepNode = (step: number | string, caller: string): Kx =>
  typeof step === 'number' ? decimalNode(step) : parseKx(step, caller);

/**
 * The forward difference `f(n + h) - f(n)`, or its power for a higher order.
 *
 * @param expr - the expression
 * @param n - the variable
 * @param order - how often the difference applies, default 1
 * @param step - the step `h`: a number or an expression, default 1
 * @returns the text of the difference
 *
 * @example
 * DifferenceDelta('n^2', 'n') // '2*n + 1'
 * DifferenceDelta('n^2', 'n', 1, 'h') // 'h*(2*n + h)'
 */
export function DifferenceDelta(
  expr: string,
  n: string,
  order = 1,
  step: number | string = 1
): string {
  const caller = 'DifferenceDelta';
  const x = requireTransformVariable(n, caller, 'the variable');
  const m = requireOrder(order, caller);
  const h = requireStep(step, caller, x);
  return transformText(caller, expr, { variables: [x] }, (f) =>
    shortestForm(difference(f, x, m, stepNode(h, caller)))
  );
}

/**
 * The difference quotient `(f(x + h) - f(x))/h`, or the quotient of a higher difference by `h^m`.
 * The factor `h` is cancelled for a rational function.
 *
 * @param expr - the expression
 * @param x - the variable
 * @param h - the step: a name, an expression or a number other than 0, default `'h'`
 * @param order - the order `m` of the difference, default 1
 * @returns the text of the quotient
 *
 * @example
 * DifferenceQuotient('x^2', 'x') // '2*x + h'
 */
export function DifferenceQuotient(
  expr: string,
  x: string,
  h: number | string = 'h',
  order = 1
): string {
  const caller = 'DifferenceQuotient';
  const v = requireTransformVariable(x, caller, 'the variable');
  const m = requireOrder(order, caller);
  requireStep(h, caller, v);
  if (h === 0) throw new RangeError(`${caller}: the step must not be 0`);
  const variables = [v];
  if (typeof h === 'string' && /^[A-Za-z_]\w*$/.test(h)) {
    requireDistinct([v, h], caller);
    variables.push(requireTransformVariable(h, caller, 'the step'));
  }
  return transformText(caller, expr, { variables }, (f) => {
    const step = typeof h === 'string' && variables.length > 1 ? sym(h) : stepNode(h, caller);
    if (isZeroNode(step)) throw new RangeError('the step must not be 0');
    return shortestForm(div(difference(f, v, m, step), powi(step, m)));
  });
}
