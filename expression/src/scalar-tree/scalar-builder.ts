/**
 * Public scalar-expression builder.
 *
 * Builds {@link ScalarNode} trees for numeric evaluation without parsing a
 * formula string. `call('ln', x)` and a `transcendental` node whose `fn` is
 * `ln` store MathTS natural `log`. `call('log', x)` and `fn: 'log'` store
 * `log10`. `log10` and `log2` stay themselves.
 *
 * The node returned by {@link ScalarBuilder.call} and {@link ScalarBuilder.from}
 * already carries the lowered MathTS name on `fn`. Passing that node through
 * `from` again keeps natural `log`; it does not treat it as base-10.
 *
 * @packageDocumentation
 */

import {
  customOperatorSpec,
  getScalarBinaryOperator,
  getScalarNaryOperator,
  hasScalarBinaryOperator,
  hasScalarNaryOperator,
  hasScalarUnaryOperator,
  type CustomScalarOperatorName,
  type ScalarBinaryOperatorName,
  type ScalarNaryOperatorName,
  type ScalarUnaryOperatorName,
} from './scalar-operators.js';

/**
 * Operators stored on an `op` node: the binary built-ins (`+ - * / ^ pow_abs max
 * greater ...`), the built-ins with three arguments (`clamp fma muladd`), and
 * custom operators with two or more arguments.
 */
export type ScalarOperator =
  ScalarBinaryOperatorName | ScalarNaryOperatorName | CustomScalarOperatorName;

/**
 * Input names accepted by {@link ScalarBuilder.call} and by a
 * `transcendental` node. `ln` and `log` are in this set; the stored node uses
 * the lowered name from {@link SCALAR_FUNCTION_LOWERING}.
 *
 * The original 14 input names remain first in their exact legacy order; smooth
 * and safe `*_abs` operators follow.
 */
export const SCALAR_FUNCTION_LOWERING = {
  exp: 'exp',
  ln: 'log',
  log: 'log10',
  log2: 'log2',
  log10: 'log10',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  abs: 'abs',
  sqrt: 'sqrt',
  atan: 'atan',
  inv: 'inv',
  square: 'square',
  cube: 'cube',
  cbrt: 'cbrt',
  neg: 'neg',
  asin: 'asin',
  acos: 'acos',
  asinh: 'asinh',
  acosh: 'acosh',
  atanh: 'atanh',
  erf: 'erf',
  erfc: 'erfc',
  gamma: 'gamma',
  log1p: 'log1p',
  sqrt_abs: 'sqrt_abs',
  log_abs: 'log_abs',
  log2_abs: 'log2_abs',
  log10_abs: 'log10_abs',
  log1p_abs: 'log1p_abs',
  acosh_abs: 'acosh_abs',
  ceil: 'ceil',
  floor: 'floor',
  round: 'round',
  sign: 'sign',
  relu: 'relu',
  atanh_clip: 'atanh_clip',
} as const satisfies Record<string, ScalarUnaryOperatorName>;

/** Names a caller may pass to {@link ScalarBuilder.call}. */
export type ScalarFunctionName = keyof typeof SCALAR_FUNCTION_LOWERING;

/** MathTS function stored on a built call node. */
export type LoweredScalarFn = ScalarUnaryOperatorName | CustomScalarOperatorName;

/**
 * Input names, in lowering-table order. Present so a consumer can see the
 * scalar set without parsing a formula.
 */
export const SCALAR_FUNCTIONS: readonly ScalarFunctionName[] = Object.freeze(
  Object.keys(SCALAR_FUNCTION_LOWERING) as ScalarFunctionName[]
);

/** A scalar node. Call `fn` is the lowered MathTS name. */
export type ScalarNode =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'symbol'; readonly name: string }
  | { readonly kind: 'op'; readonly op: ScalarOperator; readonly args: readonly ScalarNode[] }
  | { readonly kind: 'call'; readonly fn: LoweredScalarFn; readonly arg: ScalarNode };

/** Builds {@link ScalarNode} values. Each call returns a new builder. */
export interface ScalarBuilder {
  /** A numeric leaf. `value` must be a number (finite or not). */
  number(value: number): ScalarNode;
  /** A named leaf. Resolution of the name happens at evaluation. */
  symbol(name: string): ScalarNode;
  /**
   * An operator node. `+`, `-`, `*`, and `/` may be empty or n-ary; evaluation
   * folds them left to right. Every other operator requires its exact number of
   * arguments (two for `^` and `max`, three for `clamp`).
   */
  op(op: ScalarOperator, args: readonly ScalarNode[]): ScalarNode;
  /**
   * A unary call. `ln` is stored as `log` (natural). `log` is stored as
   * `log10`. A custom operator with one argument is stored under its own name.
   */
  call(fn: ScalarFunctionName | CustomScalarOperatorName, arg: ScalarNode): ScalarNode;
  /**
   * Normalize a typed tree. Accepts builder nodes and the scalar arms
   * `symbol`, `op`, `transcendental`, and `abs`. A string is rejected.
   */
  from(node: unknown): ScalarNode;
}

/** A node or name the builder cannot represent. */
export class ScalarBuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScalarBuildError';
  }
}

function isScalarFunctionName(fn: string): fn is ScalarFunctionName {
  return Object.prototype.hasOwnProperty.call(SCALAR_FUNCTION_LOWERING, fn);
}

/** The stored name for an accepted input name, or `undefined`. */
function lowerFunctionName(fn: string): LoweredScalarFn | undefined {
  if (isScalarFunctionName(fn)) return SCALAR_FUNCTION_LOWERING[fn];
  // A built-in lowered name that is not an input name does not exist today, but
  // `call` must keep rejecting one; only a custom operator passes under its own name.
  return customOperatorSpec(fn) !== undefined && hasScalarUnaryOperator(fn) ? fn : undefined;
}

function isCanonicalNode(value: unknown): value is ScalarNode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const kind = (value as { kind?: unknown }).kind;
  return kind === 'number' || kind === 'symbol' || kind === 'op' || kind === 'call';
}

function readRecord(node: unknown): Record<string, unknown> {
  if (typeof node === 'string') {
    throw new ScalarBuildError(
      'scalar builder reads a typed node. A formula string is not accepted.'
    );
  }
  if (typeof node !== 'object' || node === null || Array.isArray(node)) {
    throw new ScalarBuildError('scalar builder reads a typed node');
  }
  return node as Record<string, unknown>;
}

/**
 * A builder of scalar nodes. Safe to call more than once; builders share no
 * mutable state.
 */
export function createScalarBuilder(): ScalarBuilder {
  function number(value: unknown): ScalarNode {
    if (typeof value !== 'number') {
      throw new ScalarBuildError('scalar number node requires a number value');
    }
    return { kind: 'number', value };
  }

  function symbol(name: unknown): ScalarNode {
    if (typeof name !== 'string') {
      throw new ScalarBuildError('scalar symbol node requires a string name');
    }
    return { kind: 'symbol', name };
  }

  function call(fn: ScalarFunctionName | CustomScalarOperatorName, arg: ScalarNode): ScalarNode {
    const lowered = typeof fn === 'string' ? lowerFunctionName(fn) : undefined;
    if (lowered === undefined) {
      throw new ScalarBuildError(`unknown scalar function '${String(fn)}'`);
    }
    if (!isCanonicalNode(arg)) {
      throw new ScalarBuildError('scalar call argument must be a scalar node');
    }
    return { kind: 'call', fn: lowered, arg };
  }

  function op(operator: ScalarOperator, args: readonly ScalarNode[]): ScalarNode {
    const spec = getScalarBinaryOperator(operator) ?? getScalarNaryOperator(operator);
    if (spec === undefined) {
      throw new ScalarBuildError(`unknown scalar operator '${String(operator)}'`);
    }
    if (!Array.isArray(args)) {
      throw new ScalarBuildError('scalar operator args must be an array of scalar nodes');
    }
    const copied: ScalarNode[] = [];
    for (const arg of args) {
      if (!isCanonicalNode(arg)) {
        throw new ScalarBuildError('scalar operator argument must be a scalar node');
      }
      copied.push(arg);
    }
    if (spec.exactArity && copied.length !== spec.arity) {
      throw new ScalarBuildError(
        `'${operator}' needs exactly ${spec.arity} args, got ${copied.length}`
      );
    }
    return { kind: 'op', op: operator, args: copied };
  }

  function from(node: unknown): ScalarNode {
    const record = readRecord(node);
    const kind = record.kind;
    if (typeof kind !== 'string') {
      throw new ScalarBuildError('scalar node is missing a string kind');
    }
    switch (kind) {
      case 'number':
        return number(record.value);
      case 'symbol':
        return symbol(record.name);
      case 'op': {
        const operator = record.op;
        if (
          typeof operator !== 'string' ||
          !(hasScalarBinaryOperator(operator) || hasScalarNaryOperator(operator))
        ) {
          throw new ScalarBuildError(`unknown scalar operator '${String(operator)}'`);
        }
        const args = record.args;
        if (!Array.isArray(args)) {
          throw new ScalarBuildError('scalar operator node is missing args');
        }
        return op(
          operator,
          args.map((arg) => from(arg))
        );
      }
      case 'call': {
        const fn = record.fn;
        if (typeof fn !== 'string' || !hasScalarUnaryOperator(fn)) {
          throw new ScalarBuildError(
            `scalar call '${String(fn)}' must already use a lowered MathTS name`
          );
        }
        return { kind: 'call', fn, arg: from(record.arg) };
      }
      case 'transcendental': {
        const fn = record.fn;
        const lowered = typeof fn === 'string' ? lowerFunctionName(fn) : undefined;
        if (lowered === undefined) {
          throw new ScalarBuildError(`unknown scalar function '${String(fn)}'`);
        }
        return { kind: 'call', fn: lowered, arg: from(record.arg) };
      }
      case 'abs':
        return call('abs', from(record.arg));
      default:
        throw new ScalarBuildError(
          `scalar builder: node kind '${kind}' is out of scope (symbol, op, transcendental, abs)`
        );
    }
  }

  return { number, symbol, op, call, from };
}
