/**
 * The callback contract of `DenseMatrix.map` / `forEach` against the REAL mathjs 15.3.0
 * package (#1785, found while closing #1836).
 *
 * mathjs wraps the error of a typed-function callback in a `TypeError` that names the
 * callback, and leaves the error of a plain callback alone. Compat rewrote EVERY error of
 * a dense `map` as `TypeError: Function map cannot apply callback arguments ...`, with the
 * first element as the reported value. So `matrix.map(() => { throw new RangeError() })`
 * lost its class, and every element-wise function over a dense matrix (`gcd(matrix, 2.5)`,
 * `bitAnd(matrix, 1.5)`, ...) reported that text in place of its own error.
 */
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../src/index.js';

interface Matrix {
  map(callback: unknown): unknown;
  forEach(callback: unknown): void;
}

interface MathLike {
  matrix(data: unknown[]): Matrix;
  sqrt: (value: unknown) => unknown;
  factorial: (value: unknown) => unknown;
  typed(name: string, signatures: Record<string, (...args: never[]) => unknown>): unknown;
  format(value: unknown): string;
  map(collection: unknown, callback: unknown): unknown;
  forEach(collection: unknown, callback: unknown): void;
  gcd(...args: unknown[]): unknown;
  lcm(...args: unknown[]): unknown;
  bitAnd(...args: unknown[]): unknown;
  leftShift(...args: unknown[]): unknown;
  complex(re: number, im: number): unknown;
}

const oracleMath = oracle.create(oracle.all) as unknown as MathLike;
const compatMath = compat.create(compat.all) as unknown as MathLike;

function outcome(math: MathLike, run: (math: MathLike) => unknown): string {
  try {
    return `OK ${math.format(run(math))}`;
  } catch (error) {
    if (!(error instanceof Error)) return `THROW ${String(error)}`;
    return [
      `THROW ${error.name}`,
      error.message,
      `TypeError=${error instanceof TypeError}`,
      `RangeError=${error instanceof RangeError}`,
    ].join('|');
  }
}

const boom = (Ctor: ErrorConstructor) => (): never => {
  throw new Ctor('boom');
};

const CASES: Record<string, (math: MathLike) => unknown> = {
  // a plain callback: the error passes unchanged
  'map(plain callback throws Error)': (m) => m.matrix([1, 2]).map(boom(Error)),
  'map(plain callback throws RangeError)': (m) => m.matrix([1, 2]).map(boom(RangeError)),
  'map(plain callback throws TypeError)': (m) => m.matrix([1, 2]).map(boom(TypeError)),
  'map(plain callback throws at the second element)': (m) =>
    m.matrix([1, 2]).map((value: number, index: number[], array: { size(): number[] }) => {
      if (value === 2) throw new Error(`boom ${String(index)} ${String(array.size())}`);
      return value;
    }),
  'map(plain callback that calls a typed function)': (m) =>
    m.matrix(['a', 'b']).map((value: unknown) => m.sqrt(value)),
  'math.map(matrix, plain callback throws)': (m) => m.map(m.matrix([1, 2]), boom(Error)),
  'forEach(plain callback throws)': (m) => m.matrix([1, 2]).forEach(boom(RangeError)),
  'math.forEach(matrix, plain callback throws)': (m) =>
    m.forEach(m.matrix([1, 2]), boom(RangeError)),
  // a typed-function callback: a TypeError that names the callback
  'map(sqrt) over strings': (m) => m.matrix(['a', 'b']).map(m.sqrt),
  'map(sqrt), second element fails': (m) => m.matrix([4, 'b']).map(m.sqrt),
  'map(factorial) of a negative value': (m) => m.matrix([1, -2]).map(m.factorial),
  'map(typed callback that throws an Error)': (m) =>
    m.matrix([1, 2]).map(
      m.typed('boomer', {
        number: () => {
          throw new Error('inner boom');
        },
      })
    ),
  'map(typed (value, index) callback that throws)': (m) =>
    m.matrix([1, 2]).map(
      m.typed('two', {
        'number, Array': () => {
          throw new Error('inner two');
        },
      })
    ),
  'map(typed callback of the wrong type)': (m) =>
    m.matrix([1, 'two']).map(m.typed('plusOne', { number: (value: number) => value + 1 })),
  'map(typed callback, wrong type at the first element)': (m) =>
    m.matrix(['one', 2]).map(m.typed('plusOne', { number: (value: number) => value + 1 })),
  'math.map(matrix, sqrt) over strings': (m) => m.map(m.matrix(['a', 'b']), m.sqrt),
  'forEach(sqrt) over strings': (m) => m.matrix(['a', 'b']).forEach(m.sqrt),
  // typed callbacks that succeed, by arity
  'map(typed (value) callback)': (m) =>
    m.matrix([1, 2]).map(m.typed('plusOne', { number: (value: number) => value + 1 })),
  'map(typed (value, index) callback)': (m) =>
    m
      .matrix([
        [1, 2],
        [3, 4],
      ])
      .map(m.typed('withIndex', { 'number, Array': (v: number, i: number[]) => v + i[0] * 10 })),
  'map(typed (value, index, matrix) callback)': (m) =>
    m.matrix([1, 2]).map(
      m.typed('withMatrix', {
        'number, Array, Matrix': (v: number, i: number[], a: { size(): number[] }) =>
          v + i[0] + a.size()[0],
      })
    ),
  // element-wise functions map a plain callback: their own error reaches the caller
  'gcd(matrix, 2.5)': (m) => m.gcd(m.matrix([7, 9]), 2.5),
  'gcd(2.5, matrix)': (m) => m.gcd(2.5, m.matrix([7, 9])),
  'gcd(matrix, complex)': (m) => m.gcd(m.matrix([7, 9]), m.complex(1, 1)),
  'lcm(matrix, 2.5)': (m) => m.lcm(m.matrix([7, 9]), 2.5),
  'bitAnd(matrix, 1.5)': (m) => m.bitAnd(m.matrix([7, 9]), 1.5),
  'leftShift(matrix, 1.5)': (m) => m.leftShift(m.matrix([7, 9]), 1.5),
};

/**
 * A callback that is not a function. mathjs has no check of its own here: the `TypeError` is
 * the engine's, so its text depends on the engine and on the mathjs source expression (V8:
 * "fastCallbackFn is not a function"; JavaScriptCore adds the call expression). The class
 * and the cases that do not throw are engine-independent.
 */
const NON_FUNCTION_CASES: Record<string, (math: MathLike) => unknown> = {
  'map("not-fn")': (m) => m.matrix([[1, 2]]).map('not-fn'),
  'map("not-fn") on an empty matrix': (m) => m.matrix([]).map('not-fn'),
  'map(5)': (m) => m.matrix([1]).map(5),
  'map({})': (m) => m.matrix([1]).map({}),
  'map(undefined)': (m) => m.matrix([1]).map(undefined),
  'map(null)': (m) => m.matrix([1]).map(null),
  'forEach("not-fn")': (m) => m.matrix([1]).forEach('not-fn'),
  'forEach("not-fn") on an empty matrix': (m) => m.matrix([]).forEach('not-fn'),
  'math.map(matrix, "not-fn")': (m) => m.map(m.matrix([1]), 'not-fn'),
};

/** The outcome without the engine's wording: the value, or the class of the error. */
function outcomeClass(math: MathLike, run: (math: MathLike) => unknown): string {
  const full = outcome(math, run);
  if (!full.startsWith('THROW ')) return full;
  const [name, , ...classes] = full.split('|');
  return [name, ...classes].join('|');
}

describe('DenseMatrix map/forEach callback errors match mathjs 15.3.0 (#1785)', () => {
  it('the oracle is the mathjs package at 15.3.0', () => {
    expect(oracle.version).toBe('15.3.0');
  });

  it.each(Object.keys(NON_FUNCTION_CASES))('not a function: %s', (label) => {
    const run = NON_FUNCTION_CASES[label];
    expect(`${label} => ${outcomeClass(compatMath, run)}`).toBe(
      `${label} => ${outcomeClass(oracleMath, run)}`
    );
    // On V8 (Node) the text is the same too.
    if (!process.versions.bun) {
      expect(`${label} => ${outcome(compatMath, run)}`).toBe(
        `${label} => ${outcome(oracleMath, run)}`
      );
    }
  });

  it.each(Object.keys(CASES))('%s', (label) => {
    const run = CASES[label];
    expect(`${label} => ${outcome(compatMath, run)}`).toBe(
      `${label} => ${outcome(oracleMath, run)}`
    );
  });

  it('a plain callback error keeps its identity', () => {
    const error = new RangeError('mine');
    let caught: unknown;
    try {
      compatMath.matrix([1, 2]).map(() => {
        throw error;
      });
    } catch (thrown) {
      caught = thrown;
    }
    expect(caught).toBe(error);
  });
});
