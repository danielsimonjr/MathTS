/**
 * Canonical Hamiltonian dynamics for symbolic scalar expressions.
 *
 * @packageDocumentation
 */
import { exDiff } from '../calculus-kernel/ex-calculus.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import { exAdd, exMul, exNeg, exSymbols, type Ex } from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { simpleText, variableNames } from './field-input.js';

/** Order the canonical pairs once and keep the rates symbolic until the final operation. */
function canonicalFlow(
  hamiltonian: SymInput,
  coordinates: readonly string[],
  momenta: readonly string[],
  caller: string
): { variables: string[]; rates: Ex[] } {
  if (!Array.isArray(coordinates) || !Array.isArray(momenta)) {
    throw new TypeError(`${caller}: expected arrays of coordinates and momenta`);
  }
  if (coordinates.length !== momenta.length) {
    throw new RangeError(`${caller}: each coordinate needs one conjugate momentum`);
  }
  const variables = variableNames([...coordinates, ...momenta], caller);
  for (const name of variables) {
    if (name === 'Infinity' || !exSymbols(exParse(name, caller)).includes(name)) {
      throw new TypeError(`${caller}: '${name}' is a constant, expected a variable`);
    }
  }
  const h = exParse(hamiltonian, caller);
  const rates = [
    ...momenta.map((p) => exDiff(h, p)),
    ...coordinates.map((q) => exNeg(exDiff(h, q))),
  ];
  return { variables, rates };
}

/**
 * Compute Hamilton's equations for a scalar Hamiltonian in canonical coordinates.
 *
 * @param hamiltonian - Energy expression, with any extra symbols treated as parameters.
 * @param coordinates - Nonempty list of position variables.
 * @param momenta - Conjugate momentum variables in matching order.
 * @returns All position rates `dH/dp` followed by all momentum rates `-dH/dq`, as expressions.
 * @throws RangeError if the lists differ in length or any variable occurs twice.
 * @throws TypeError if both lists are empty or a name is invalid or denotes a constant.
 * @example
 * hamiltonianVectorField('(p^2 + q^2)/2', ['q'], ['p']) // ['p', '-q']
 */
export function hamiltonianVectorField(
  hamiltonian: SymInput,
  coordinates: readonly string[],
  momenta: readonly string[]
): string[] {
  const { rates } = canonicalFlow(hamiltonian, coordinates, momenta, 'hamiltonianVectorField');
  return rates.map(simpleText);
}

/**
 * Compute the canonical Poisson bracket of two scalar expressions.
 * With `g` as the Hamiltonian, the bracket gives the change in `f` due to the flow.
 * If `f` also depends explicitly on time, add its partial time derivative for the total rate.
 *
 * @param f - Observable to differentiate.
 * @param g - Generator of the flow.
 * @param coordinates - Nonempty list of position variables.
 * @param momenta - Conjugate momentum variables in matching order.
 * @returns The expression for the sum of `(df/dq)(dg/dp) - (df/dp)(dg/dq)` over the pairs.
 * @throws RangeError if the lists differ in length or any variable occurs twice.
 * @throws TypeError if both lists are empty or a name is invalid or denotes a constant.
 * @example
 * poissonBracket('q', 'p', ['q'], ['p']) // '1'
 * poissonBracket('p', '(p^2 + q^2)/2', ['q'], ['p']) // '-q'
 */
export function poissonBracket(
  f: SymInput,
  g: SymInput,
  coordinates: readonly string[],
  momenta: readonly string[]
): string {
  const { variables, rates } = canonicalFlow(g, coordinates, momenta, 'poissonBracket');
  const observable = exParse(f, 'poissonBracket');
  return simpleText(
    exAdd(...rates.map((rate, i) => exMul(exDiff(observable, variables[i]), rate)))
  );
}
