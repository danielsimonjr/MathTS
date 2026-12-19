import { requireMembers } from '../../helpers/runtime-surface.js';
import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { create, all } from '../../../src/index.js';

/**
 * Dogfood #1179: `eigs` of a Matrix. Since #1791 the compat `eigs` is the mathjs 15.3.0
 * function (the native solver stays in `@danielsimonjr/mathts-functions`), so the expected
 * outcome of each call is the oracle's: mathjs 15.3.0 does not converge on the matrix with a
 * complex pair below, and throws with the eigenvalues it found; the 3x3 triage matrix has the
 * mathjs values and vectors, to the bit.
 *
 * mathjs starts the inverse iteration of an eigenvector from `Math.random()`, so the sign of
 * a vector varies from call to call in mathjs itself; both libraries draw from one seeded
 * generator, reset before every call.
 */
const A = [
  [1.552, -1.952, 1.325, 4.959],
  [1.795, 1.731, -3.273, 3.832],
  [2.073, 3.275, 2.394, -1.623],
  [2.939, -3.078, 0.799, -2.662],
];
const T = [
  [-2.28, -4.27, -4.75],
  [-2.03, 3.95, -0.25],
  [-3, -0.76, 1.39],
];

interface Surface {
  eigs(m: unknown): unknown;
  matrix(a: unknown): unknown;
  evaluate(e: string, scope?: Record<string, unknown>): unknown;
}

let randomState = 1;
const nativeRandom = Math.random;
beforeAll(() => {
  Math.random = () => {
    randomState = (randomState * 1103515245 + 12345) % 2147483648;
    return randomState / 2147483648;
  };
});
afterAll(() => {
  Math.random = nativeRandom;
});

/** The result as JSON, or the error with its class, message and own data. */
function outcome(run: () => unknown): string {
  randomState = 1;
  try {
    return `ok ${JSON.stringify(run())}`;
  } catch (error) {
    const e = error as Error;
    return `throw ${e.constructor.name}|${e.message}|${JSON.stringify(Object.keys(e))}`;
  }
}

describe('compat eigs of a Matrix (#1179)', () => {
  // The one cast of this file: compat and mathjs are read through the same loose surface.
  const math = requireMembers<Surface>(create(all), 'eigs', 'matrix');
  const oracle = requireMembers<Surface>(mathjs.create(mathjs.all), 'eigs', 'matrix');
  const calls: [string, (lib: Surface) => unknown][] = [
    ['the matrix with a complex pair', (lib) => lib.eigs(lib.matrix(A))],
    ['the 3x3 triage matrix', (lib) => lib.eigs(lib.matrix(T))],
    ['evaluate("eigs(A)")', (lib) => lib.evaluate('eigs(A)', { A: lib.matrix(A) })],
  ];

  it.each(calls)('%s gives what mathjs 15.3.0 gives', (_label, call) => {
    const expected = outcome(() => call(oracle));
    expect(outcome(() => call(math))).toBe(expected);
  });

  it('mathjs does not converge on the matrix with a complex pair', () => {
    expect(() => math.eigs(math.matrix(A))).toThrow(
      'The eigenvalues failed to converge. Only found these eigenvalues: 4.549990885267571'
    );
  });
});
