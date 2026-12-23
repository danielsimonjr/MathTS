/**
 * Units that share a name with a function: `5 min`, `1 degree`, `60 km/min`.
 *
 * @packageDocumentation
 */

import { isSymbolNode } from '../guards/is.js';
import type { MathNode } from '../node/Node.js';
import { isCompatPolicyNode } from '../sandbox/customs.js';
import type { CompiledNode } from './scope-types.js';

/** A constructor of units, as the math namespace has it under `Unit`. */
interface UnitConstructor {
  new (value: null, unitName: string): unknown;
  isValuelessUnit(unitName: string): boolean;
}

/** The operators whose operands can be a unit and can never be a function. */
const UNIT_OPERATORS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  ...['multiply', 'divide', 'pow', 'to'],
  ...['dotMultiply', 'dotDivide', 'dotPow'],
]);

/**
 * Compile an operand of an operator that is the bare name of a function and of a unit. A
 * function cannot be multiplied, divided, raised to a power or be the target of `to`, so there
 * the name is the unit. A variable of the scope with this name still wins, and `min(2, 3)` and a
 * bare `min` in any other place stay the function.
 *
 * @param operator - The function name of the operator, such as `multiply`
 * @param operand - The operand
 * @param math - The math namespace
 * @param argNames - The parameters of the enclosing expression function
 * @returns The compiled unit, or `undefined` for any other operand. A tree with the mathjs
 *   policy gives `undefined` too: mathjs refuses `5 min`.
 */
export function compileUnitOperand(
  operator: string,
  operand: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>
): CompiledNode | undefined {
  if (!UNIT_OPERATORS.has(operator) || !isSymbolNode(operand)) return undefined;
  const { name } = operand;
  if (argNames[name] === true || !Object.hasOwn(math, name)) return undefined;
  if (typeof math[name] !== 'function' || isCompatPolicyNode(operand.constructor)) return undefined;
  const Unit = math.Unit as UnitConstructor | undefined;
  if (typeof Unit !== 'function' || typeof Unit.isValuelessUnit !== 'function') return undefined;
  if (!Unit.isValuelessUnit(name)) return undefined;
  return (scope) => (scope.has(name) ? scope.get(name) : new Unit(null, name));
}
