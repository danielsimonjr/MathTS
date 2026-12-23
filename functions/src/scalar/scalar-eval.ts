/**
 * Evaluate a scalar node with MathTS numeric functions.
 *
 * {@link scalar} is a {@link createScalarBuilder} instance. {@link evaluateScalar}
 * normalizes a typed tree (builder nodes, or `symbol` / `op` / `transcendental`
 * / `abs`) and evaluates it. A formula string is rejected.
 *
 * Symbol lookup is the caller scope, then a decimal literal spelling of the
 * name (`'2'`, `'-1'`, `'1e-3'`). Names such as `pi`, `e`, `c`, and `6pi` are
 * unresolved unless the scope supplies them.
 *
 * `+ - * /` fold left to right. An empty `*` or `/` is 1; an empty `+` or `-`
 * is 0. A one-argument `-` negates: it is `(-1) * x`. A one-argument `+ * /`
 * returns that argument. `^` requires two arguments and calls MathTS `pow`.
 * Every other operator needs its exact number of arguments. All arguments are
 * evaluated, so `cond(x, y)` throws when `y` is not finite even if `x <= 0`.
 *
 * A non-finite operator or call result throws {@link ScalarEvalError}. That
 * includes `sqrt` of a negative argument (complex-valued in MathTS), and
 * `sqrt(Infinity)` / `sqrt(NaN)`. A bare symbol or number is returned as
 * stored, including a non-finite value.
 *
 * @packageDocumentation
 */

import {
  ScalarBuildError,
  createScalarBuilder,
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarUnaryOperator,
  type LoweredScalarFn,
  type ScalarNode,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';

/** Scope for {@link evaluateScalar}. Caller bindings win over literal names. */
export type ScalarScope = Readonly<Record<string, number>>;

/** The shared scalar builder. `ln` lowers to natural `log`; `log` lowers to `log10`. */
export const scalar = createScalarBuilder();

/** A scalar node could not be evaluated. */
export class ScalarEvalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScalarEvalError';
  }
}

/**
 * Decimal spellings both evaluators bind as symbol names (`'2'`, `'1e-3'`).
 * Hex, blank, `Infinity`, `NaN`, and underscores do not match. A match is
 * bound only when `Number(name)` is finite (`'1e309'` matches and is rejected).
 * Internal: not re-exported from `index.ts`.
 */
export const NUMERIC_LITERAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** Plain numeric spellings for error messages (never a Complex or other typed wrapper). */
function nonFiniteDetail(value: unknown, inputsFinite: boolean): string {
  if (typeof value === 'number') {
    if (value === Number.POSITIVE_INFINITY) {
      return 'Infinity';
    }
    if (value === Number.NEGATIVE_INFINITY) {
      return '-Infinity';
    }
    if (Number.isNaN(value)) {
      // A NaN from finite real inputs (e.g. sqrt(-1), log(-1)) reflects an
      // out-of-real-domain evaluation; report '(non-finite)' to match the real-only contract.
      return inputsFinite ? 'non-finite' : 'NaN';
    }
  }
  return 'non-finite';
}

function requireFinite(value: unknown, label: string, inputsFinite: boolean): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ScalarEvalError(
      `evaluateScalar: '${label}' produced a non-finite value (${nonFiniteDetail(value, inputsFinite)}).`
    );
  }
  return value;
}

function resolveSymbol(name: string, scope: ScalarScope): number {
  if (Object.prototype.hasOwnProperty.call(scope, name)) {
    const value = scope[name];
    if (typeof value !== 'number') {
      throw new ScalarEvalError(`evaluateScalar: scope['${name}'] is not a number.`);
    }
    return value;
  }
  if (NUMERIC_LITERAL.test(name)) {
    const literal = Number(name);
    if (Number.isFinite(literal)) return literal;
  }
  throw new ScalarEvalError(
    `evaluateScalar: symbol '${name}' has no value (not in scope, not a numeric literal).`
  );
}

function evalOp(op: ScalarOperator, args: readonly ScalarNode[], scope: ScalarScope): number {
  const spec = getScalarBinaryOperator(op);
  if (spec === undefined) {
    const nary = getScalarNaryOperator(op);
    if (nary !== undefined) {
      if (args.length !== nary.arity) {
        throw new ScalarEvalError(
          `evaluateScalar: '${op}' needs exactly ${nary.arity} args, got ${args.length}.`
        );
      }
      const values = args.map((arg) => evalNode(arg, scope));
      return requireFinite(nary.evaluate(...values), op, values.every(Number.isFinite));
    }
    throw new ScalarEvalError(`evaluateScalar: unknown scalar operator '${String(op)}'.`);
  }
  if (spec.exactArity) {
    if (args.length !== 2) {
      throw new ScalarEvalError(
        `evaluateScalar: '${op}' needs exactly 2 args, got ${args.length}.`
      );
    }
    const left = evalNode(args[0], scope);
    const right = evalNode(args[1], scope);
    return requireFinite(
      spec.evaluate(left, right),
      op,
      Number.isFinite(left) && Number.isFinite(right)
    );
  }
  if (args.length === 0) return spec.emptyIdentity ?? 0;
  if (op === '-' && args.length === 1) {
    const arg = evalNode(args[0], scope);
    return requireFinite(-1 * arg, op, Number.isFinite(arg));
  }
  let acc = evalNode(args[0], scope);
  for (let i = 1; i < args.length; i++) {
    const right = evalNode(args[i], scope);
    acc = requireFinite(
      spec.evaluate(acc, right),
      op,
      Number.isFinite(acc) && Number.isFinite(right)
    );
  }
  return requireFinite(acc, op, Number.isFinite(acc));
}

function evalCall(fn: LoweredScalarFn, arg: number): number {
  const spec = getScalarUnaryOperator(fn);
  if (spec === undefined) {
    throw new ScalarEvalError(`evaluateScalar: unknown scalar function '${String(fn)}'.`);
  }
  return requireFinite(spec.evaluate(arg), fn, Number.isFinite(arg));
}

function evalNode(node: ScalarNode, scope: ScalarScope): number {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'symbol':
      return resolveSymbol(node.name, scope);
    case 'op':
      return evalOp(node.op, node.args, scope);
    case 'call':
      return evalCall(node.fn, evalNode(node.arg, scope));
  }
}

function normalizeScope(scope: ScalarScope): ScalarScope {
  if (scope === null || typeof scope !== 'object' || Array.isArray(scope)) {
    throw new ScalarEvalError('evaluateScalar: scope must be an object of numbers.');
  }
  return scope;
}

/**
 * Evaluate `node` with MathTS scalar functions.
 *
 * `node` may be a builder node or a typed `symbol` / `op` / `transcendental` /
 * `abs` tree. `scalar.from` normalizes it first.
 */
export function evaluateScalar(node: unknown, scope: ScalarScope = {}): number {
  const bound = normalizeScope(scope);
  let canonical: ScalarNode;
  try {
    canonical = scalar.from(node);
  } catch (err) {
    if (err instanceof ScalarBuildError) throw new ScalarEvalError(err.message);
    throw err;
  }
  return evalNode(canonical, bound);
}
