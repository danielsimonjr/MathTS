/**
 * Operators keyed by number of arguments (PySR `operators={1: [...], 2: [...], 3: [...]}`).
 *
 * @packageDocumentation
 */

import {
  SCALAR_FUNCTION_LOWERING,
  getScalarOperator,
  type LoweredScalarFn,
  type ScalarFunctionName,
  type ScalarGrammar,
  type ScalarOperator,
  type ScalarOperatorHandle,
} from '@danielsimonjr/mathts-expression';
import { defineScalarOperatorFromFormula } from './formula-operator.js';

/** A definition such as `'inv2(x) = 1/x^2'`. */
export type ScalarOperatorFormula = `${string}=${string}`;

/** One operator: a name, the handle of `defineScalarOperator`, or a formula. */
export type ScalarOperatorEntry =
  ScalarFunctionName | ScalarOperator | ScalarOperatorHandle | ScalarOperatorFormula;

/** Operators keyed by their number of arguments. */
export type ScalarOperatorsByArity = Readonly<Record<number, readonly ScalarOperatorEntry[]>>;

function isInputName(name: string): name is ScalarFunctionName {
  return Object.prototype.hasOwnProperty.call(SCALAR_FUNCTION_LOWERING, name);
}

/** The stored name of `entry`, checked to have `arity` arguments. */
function resolveEntry(entry: ScalarOperatorEntry, arity: number, prefix: string): string {
  const given: unknown = entry;
  let name: string;
  if (typeof given === 'string') {
    name = given.includes('=')
      ? defineScalarOperatorFromFormula(given).name
      : arity === 1 && isInputName(given)
        ? SCALAR_FUNCTION_LOWERING[given]
        : given;
  } else if (typeof given === 'object' && given !== null && 'name' in given) {
    name = String(given.name);
  } else {
    throw new TypeError(`${prefix} an operator must be a name, a handle or a formula`);
  }
  const spec = getScalarOperator(name);
  if (spec === undefined) {
    throw new RangeError(`${prefix} unknown operator '${name}'`);
  }
  if (spec.arity !== arity) {
    throw new RangeError(
      `${prefix} '${name}' has ${spec.arity} argument${spec.arity === 1 ? '' : 's'}, not ${arity}`
    );
  }
  return name;
}

/**
 * Turn operators keyed by arity into the `unary`, `binary` and `nary` fields of a
 * {@link ScalarGrammar}. Formulas are defined on the way. `ln` is natural log and
 * `log` is base 10, as in the scalar builder.
 *
 * @param operators - `{ 1: [...], 2: [...], 3: [...] }`; an omitted arity has no operators.
 * @returns Grammar fields without duplicates, in the given order.
 * @throws TypeError when the argument or an entry has the wrong type.
 * @throws RangeError when a key is not an integer `>= 1`, or an operator is unknown
 *   or has another arity.
 *
 * @example
 * ```ts
 * import { scalarOperatorSet } from '@danielsimonjr/mathts-functions';
 * scalarOperatorSet({ 1: ['sin'], 2: ['+', 'max'], 3: ['clamp'] });
 * // { unary: ['sin'], binary: ['+', 'max'], nary: ['clamp'] }
 * ```
 */
export function scalarOperatorSet(
  operators: ScalarOperatorsByArity
): Required<Pick<ScalarGrammar, 'unary' | 'binary' | 'nary'>> {
  const prefix = 'scalarOperatorSet:';
  if (typeof operators !== 'object' || operators === null || Array.isArray(operators)) {
    throw new TypeError(`${prefix} expected an object keyed by number of arguments`);
  }
  const unary: string[] = [];
  const binary: string[] = [];
  const nary: string[] = [];
  for (const [key, entries] of Object.entries(operators)) {
    const arity = Number(key);
    if (!Number.isInteger(arity) || arity < 1) {
      throw new RangeError(`${prefix} key '${key}' is not an integer >= 1`);
    }
    if (!Array.isArray(entries)) {
      throw new TypeError(`${prefix} operators of arity ${arity} must be an array`);
    }
    const target = arity === 1 ? unary : arity === 2 ? binary : nary;
    for (const entry of entries as readonly ScalarOperatorEntry[]) {
      const name = resolveEntry(entry, arity, prefix);
      if (!target.includes(name)) target.push(name);
    }
  }
  return {
    unary: unary as LoweredScalarFn[],
    binary: binary as ScalarOperator[],
    nary: nary as NonNullable<ScalarGrammar['nary']>[number][],
  };
}
