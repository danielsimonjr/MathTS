/**
 * #1799: the native packages throw the canonical error classes of core
 * (`ParseError`, `NumericError`, `DomainError`); compat still throws what mathjs
 * 15.3.0 throws. Every case runs the same call on the mathjs oracle and on
 * compat (the default instance, a `create(all)` instance and the named exports)
 * and compares the whole observable error: constructor, prototype, `name`,
 * `message`, and the own properties with their values.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import {
  AmbiguousUnitError,
  DomainError,
  MathError,
  NumericError,
  ParseError,
  UnitParseError,
  isMathError,
} from '@danielsimonjr/mathts-core';
import * as coreInternal from '@danielsimonjr/mathts-core/internal';
import * as functions from '@danielsimonjr/mathts-functions';
import * as compat from '../src/index.js';
import {
  MATHJS_ERROR_BOUNDARY_NAMES,
  applyMathjsErrorBoundaries,
  runWithMathjsErrors,
  toMathjsError,
  withMathjsErrors,
} from '../src/error-mapping.js';

/** The loose surface the cases call: mathjs and compat take the same calls. */
interface Surface {
  [name: string]: (...args: unknown[]) => unknown;
}
/** A chain, a parser or a node, reached through a surface. */
interface Fluent {
  [name: string]: (...args: unknown[]) => Fluent;
}

const oracle = mathjs as unknown as Surface;
const named = compat as unknown as Surface;
const instance = compat.create(compat.all) as unknown as Surface;
const oracleInstance = mathjs.create(mathjs.all) as unknown as Surface;

/** Everything of an error that a caller can observe, except the stack. */
interface ErrorShape {
  constructorName: string;
  plainPrototype: boolean;
  name: string;
  message: string;
  ownNames: string[];
  enumerable: Record<string, unknown>;
}

const PLAIN_PROTOTYPES = new Map<string, object>([
  ['Error', Error.prototype],
  ['SyntaxError', SyntaxError.prototype],
  ['RangeError', RangeError.prototype],
  ['TypeError', TypeError.prototype],
]);

/**
 * The own properties that the engine gives every error (`message` and `stack`
 * in V8; JavaScriptCore adds `line`, `column`, `sourceURL`, ...).
 */
const ENGINE_OWN_NAMES = new Set(Object.getOwnPropertyNames(new Error('m')));

function shapeOf(run: () => unknown): ErrorShape {
  let error: unknown;
  try {
    run();
  } catch (thrown) {
    error = thrown;
  }
  if (!(error instanceof Error)) throw new Error('expected the call to throw an Error');
  const enumerable: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(error)) {
    enumerable[key] = typeof value === 'object' ? JSON.stringify(value) : value;
  }
  return {
    constructorName: error.constructor.name,
    plainPrototype: PLAIN_PROTOTYPES.get(error.constructor.name) === Object.getPrototypeOf(error),
    name: error.name,
    message: error.message,
    ownNames: Object.getOwnPropertyNames(error)
      .filter((key) => !ENGINE_OWN_NAMES.has(key))
      .sort(),
    enumerable,
  };
}

const SINGULAR = [
  [1, 2],
  [2, 4],
];
const LOWER_SINGULAR = [
  [0, 0],
  [1, 1],
];
const UPPER_SINGULAR = [
  [1, 1],
  [0, 0],
];
const ZERO = [
  [0, 0],
  [0, 0],
];
const IDENTITY = [
  [1, 0],
  [0, 1],
];

/** A call that fails in both libraries, and the class mathjs throws. */
type Case = [label: string, run: (math: Surface) => unknown, mathjsClass: string];

const syntaxCases: Case[] = [
  ['parse', (m) => m.parse('2 +'), 'SyntaxError'],
  ['parse: open parenthesis', (m) => m.parse('(1+2'), 'SyntaxError'],
  ['parse: array of expressions', (m) => m.parse(['1', '[1,2']), 'SyntaxError'],
  ['evaluate', (m) => m.evaluate('2 +* 3'), 'SyntaxError'],
  ['evaluate: array of expressions', (m) => m.evaluate(['1', '2 +']), 'SyntaxError'],
  ['evaluate: several lines', (m) => m.evaluate('1 +\n\n 2 +'), 'SyntaxError'],
  ['evaluate: nested evaluate', (m) => m.evaluate('evaluate("2 +")'), 'SyntaxError'],
  ['evaluate: nested parse', (m) => m.evaluate('parse("2 +")'), 'SyntaxError'],
  ['evaluate: nested simplify', (m) => m.evaluate('simplify("2 +")'), 'SyntaxError'],
  ['compile', (m) => m.compile('a = '), 'SyntaxError'],
  ['parser().evaluate', (m) => (m.parser() as Fluent).evaluate('2 +'), 'SyntaxError'],
  ['chain().evaluate', (m) => (m.chain('2 +') as Fluent).evaluate().done(), 'SyntaxError'],
  ['chain().parse', (m) => (m.chain('2 +') as Fluent).parse().done(), 'SyntaxError'],
  ['chain().simplify', (m) => (m.chain('2 +') as Fluent).simplify().done(), 'SyntaxError'],
  ['simplify', (m) => m.simplify('2x +'), 'SyntaxError'],
  ['simplifyCore', (m) => m.simplifyCore('2x +'), 'SyntaxError'],
  ['derivative', (m) => m.derivative('x^', 'x'), 'SyntaxError'],
  ['rationalize', (m) => m.rationalize('2x +'), 'SyntaxError'],
  ['resolve', (m) => m.resolve('x+', {}), 'SyntaxError'],
  ['leafCount', (m) => m.leafCount('x+'), 'SyntaxError'],
  ['symbolicEqual', (m) => m.symbolicEqual('x+', 'x'), 'SyntaxError'],
];

const singularCases: Case[] = [
  ['inv', (m) => m.inv(SINGULAR), 'Error'],
  ['inv: 1x1', (m) => m.inv([[0]]), 'Error'],
  ['inv: Matrix', (m) => m.inv(m.matrix([[0]])), 'Error'],
  ['inv: in an expression', (m) => m.evaluate('inv([[1,2],[2,4]])'), 'Error'],
  ['inv: compiled', (m) => (m.compile('inv([[0]])') as Fluent).evaluate(), 'Error'],
  ['inv: parsed node', (m) => (m.parse('inv([[0]])') as Fluent).evaluate(), 'Error'],
  ['inv: compiled node', (m) => (m.parse('inv([[0]])') as Fluent).compile().evaluate(), 'Error'],
  ['inv: parser', (m) => (m.parser() as Fluent).evaluate('inv([[0]])'), 'Error'],
  ['inv: chain', (m) => (m.chain(SINGULAR) as Fluent).inv().done(), 'Error'],
  ['lsolve', (m) => m.lsolve(LOWER_SINGULAR, [1, 2]), 'Error'],
  ['lsolve: sparse', (m) => m.lsolve(m.sparse(LOWER_SINGULAR), [1, 2]), 'Error'],
  ['usolve', (m) => m.usolve(UPPER_SINGULAR, [1, 2]), 'Error'],
  ['usolve: sparse', (m) => m.usolve(m.sparse(UPPER_SINGULAR), [1, 2]), 'Error'],
  ['usolve: in an expression', (m) => m.evaluate('usolve([[1,1],[0,0]], [1,2])'), 'Error'],
  ['lyap', (m) => m.lyap(ZERO, IDENTITY), 'Error'],
  ['sylvester', (m) => m.sylvester(ZERO, ZERO, IDENTITY), 'Error'],
];

const domainCases: Case[] = [
  ['factorial', (m) => m.factorial(-1), 'Error'],
  ['factorial: BigNumber', (m) => m.factorial(m.bignumber(-1)), 'Error'],
  ['factorial: array', (m) => m.factorial([1, -1]), 'Error'],
  ['factorial: in an expression', (m) => m.evaluate('factorial(-2)'), 'Error'],
  ['factorial: the ! operator', (m) => m.evaluate('(-2)!'), 'Error'],
  ['factorial: parsed node', (m) => (m.parse('(-2)!') as Fluent).evaluate(), 'Error'],
  ['factorial: chain', (m) => (m.chain(-1) as Fluent).factorial().done(), 'Error'],
  ['permutations', (m) => m.permutations(-1), 'Error'],
];

describe('#1799 compat throws the mathjs error, not the native class', () => {
  const families: [string, Case[]][] = [
    ['syntax error', syntaxCases],
    ['singular matrix', singularCases],
    ['domain error', domainCases],
  ];
  for (const [family, cases] of families) {
    describe(family, () => {
      it.each(cases)('%s', (_label, run, mathjsClass) => {
        const expected = shapeOf(() => run(oracle));
        // The oracle side pins the premise: mathjs throws a plain built-in error.
        expect(expected.constructorName).toBe(mathjsClass);
        expect(expected.plainPrototype).toBe(true);
        expect(expected.name).toBe(mathjsClass);
        expect(shapeOf(() => run(oracleInstance))).toEqual(expected);

        expect(shapeOf(() => run(named))).toEqual(expected);
        expect(shapeOf(() => run(instance))).toEqual(expected);
      });
    });
  }

  it('a syntax error has `char` as its only own property', () => {
    const shape = shapeOf(() => named.parse('2 +'));
    expect(shape.ownNames).toEqual(['char']);
    expect(shape.enumerable).toEqual({ char: 4 });
  });

  it('a singular-matrix error and a domain error have no own property', () => {
    expect(shapeOf(() => instance.inv(SINGULAR)).ownNames).toEqual([]);
    expect(shapeOf(() => instance.factorial(-1)).ownNames).toEqual([]);
  });

  it('the native functions throw the canonical classes in the same process', () => {
    expect(() => functions.parse('2 +')).toThrow(ParseError);
    expect(() => functions.inv(SINGULAR)).toThrow(NumericError);
    expect(() => functions.factorial(-1)).toThrow(DomainError);
  });
});

describe('#1799 convergence failure', () => {
  // mathjs 15.3.0 and compat reach the square-root iteration limit on different
  // inputs (mathjs inverts first and throws "determinant is zero" for this
  // one), so the oracle for the class is a plain Error and the text is the
  // mathjs text of the iteration failure.
  it('sqrtm throws a plain Error with the mathjs message', () => {
    const nilpotent = [
      [0, 1],
      [0, 0],
    ];
    for (const surface of [named, instance]) {
      const shape = shapeOf(() => surface.sqrtm(nilpotent));
      expect(shape).toEqual({
        constructorName: 'Error',
        plainPrototype: true,
        name: 'Error',
        message: 'computing square root of matrix: iterative method could not converge',
        ownNames: [],
        enumerable: {},
      });
    }
    expect(() => functions.sqrtm(nilpotent)).toThrow(NumericError);
  });

  it('the eigs convergence error keeps `values` and `vectors`, as in mathjs', () => {
    const native = Object.assign(
      new NumericError({
        reason: 'convergence',
        fn: 'eigs',
        message: 'The eigenvalues failed to converge. Only found these eigenvalues: 1',
      }),
      { values: [1], vectors: [] }
    );
    const mapped = toMathjsError(native) as Error & { values: number[]; vectors: unknown[] };
    expect(Object.getPrototypeOf(mapped)).toBe(Error.prototype);
    expect(mapped.message).toBe(native.message);
    expect(Object.keys(mapped)).toEqual(['values', 'vectors']);
    expect(mapped.values).toBe(native.values);
  });
});

describe('#1799 toMathjsError', () => {
  it('maps a ParseError to a SyntaxError with char', () => {
    const mapped = toMathjsError(
      new ParseError('Value expected', { offset: 3, expression: '2 +*' })
    );
    expect(Object.getPrototypeOf(mapped)).toBe(SyntaxError.prototype);
    expect((mapped as Error).message).toBe('Value expected (char 4)');
    expect(Object.getOwnPropertyNames(mapped).filter((key) => !ENGINE_OWN_NAMES.has(key))).toEqual([
      'char',
    ]);
    expect((mapped as { char: number }).char).toBe(4);
  });

  it('maps a ParseError without a position to a SyntaxError without char', () => {
    const mapped = toMathjsError(new ParseError('too long'));
    expect(Object.getPrototypeOf(mapped)).toBe(SyntaxError.prototype);
    expect(Object.keys(mapped as object)).toEqual([]);
  });

  it.each([
    ['MathError', new MathError('m')],
    ['DomainError', new DomainError({ fn: 'f', value: 1, domain: 'x > 1' })],
    ['NumericError', new NumericError({ reason: 'overflow', fn: 'f' })],
  ])('maps a %s to a plain Error with the same message', (_name, native) => {
    const mapped = toMathjsError(native) as Error;
    expect(Object.getPrototypeOf(mapped)).toBe(Error.prototype);
    expect(mapped.name).toBe('Error');
    expect(mapped.message).toBe(native.message);
    expect(Object.keys(mapped)).toEqual([]);
    expect(isMathError(mapped)).toBe(false);
  });

  it('maps the unit parse errors to a SyntaxError', () => {
    for (const native of [
      new UnitParseError('Unit "foo" not found.'),
      new AmbiguousUnitError('min', ['minute', 'milli-inch'], 'Write the full name.'),
    ]) {
      const mapped = toMathjsError(native) as Error;
      expect(Object.getPrototypeOf(mapped)).toBe(SyntaxError.prototype);
      expect(mapped.message).toBe(native.message);
      expect(Object.keys(mapped)).toEqual([]);
    }
  });

  it('returns the classes that mathjs has, and every other value, unchanged', () => {
    const same: unknown[] = [
      new compat.ArgumentsError('f', 1, 2),
      new compat.DimensionError(1, 2),
      new compat.IndexError(5, 3),
      new TypeError('t'),
      new RangeError('r'),
      new Error('e'),
      'text',
      undefined,
      null,
    ];
    for (const value of same) expect(toMathjsError(value)).toBe(value);
  });

  it('returns a native subclass of a canonical class unchanged', () => {
    const error = new functions.GL4ConvergenceError();
    expect(toMathjsError(error)).toBe(error);
  });

  it('runWithMathjsErrors returns the result or throws the mapped error', () => {
    expect(runWithMathjsErrors(() => 7)).toBe(7);
    expect(
      shapeOf(() =>
        runWithMathjsErrors(() => {
          throw new NumericError({ reason: 'singular' });
        })
      )
    ).toMatchObject({ constructorName: 'Error', plainPrototype: true, ownNames: [] });
  });
});

describe('#1799 withMathjsErrors', () => {
  it('keeps the name, the length, the statics and `this`', () => {
    function original(this: { base: number }, a: number, b: number): number {
      return this.base + a + b;
    }
    const tagged = Object.assign(original, { rules: ['r'] });
    const wrapped = withMathjsErrors(tagged);
    expect(wrapped).not.toBe(tagged);
    expect(wrapped.name).toBe('original');
    expect(wrapped.length).toBe(2);
    expect(wrapped.rules).toBe(tagged.rules);
    expect(wrapped.call({ base: 1 }, 2, 3)).toBe(6);
    expect(Object.hasOwn(wrapped, 'prototype')).toBe(false);
  });

  it('does not wrap a wrapper again', () => {
    const wrapped = withMathjsErrors(() => 1);
    expect(withMathjsErrors(wrapped)).toBe(wrapped);
  });

  it('keeps the typed-function surface of the boundary functions', () => {
    const typed = instance.typed as unknown as { isTypedFunction(value: unknown): boolean };
    for (const name of ['factorial', 'simplify', 'lsolve', 'sqrtm', 'derivative']) {
      expect(typed.isTypedFunction(instance[name])).toBe(true);
      // The wrapper carries the signatures of the function it wraps.
      const native = (functions as unknown as Record<string, { signatures: object }>)[name]!;
      expect(Object.keys((instance[name] as unknown as { signatures: object }).signatures)).toEqual(
        Object.keys(native.signatures)
      );
      expect(Object.keys((named[name] as unknown as { signatures: object }).signatures)).toEqual(
        Object.keys(native.signatures)
      );
      expect((instance[name] as (...args: unknown[]) => unknown).name).toBe(name);
    }
  });

  it('applyMathjsErrorBoundaries wraps the listed functions of a surface', () => {
    const inv = (): never => {
      throw new NumericError({ reason: 'singular', fn: 'inv' });
    };
    const other = (): number => 1;
    const surface: Record<string, unknown> = { inv, other, factorial: 3 };
    expect(applyMathjsErrorBoundaries(surface)).toEqual(['inv']);
    expect(surface.other).toBe(other);
    expect(surface.factorial).toBe(3);
    expect(shapeOf(surface.inv as () => unknown).plainPrototype).toBe(true);
  });

  it('every boundary name is a function of the mathjs surface and of compat', () => {
    for (const name of MATHJS_ERROR_BOUNDARY_NAMES) {
      expect(typeof oracle[name], name).toBe('function');
      expect(typeof named[name], name).toBe('function');
      expect(typeof instance[name], name).toBe('function');
    }
  });
});

describe('#1799 an instance built from selected factories', () => {
  const selected = compat.create({
    parseDependencies: compat.parseDependencies,
    evaluateDependencies: compat.evaluateDependencies,
    compileDependencies: compat.compileDependencies,
    parserDependencies: compat.parserDependencies,
    invDependencies: compat.invDependencies,
    factorialDependencies: compat.factorialDependencies,
  }) as unknown as Surface;
  const selectedOracle = mathjs.create({
    parseDependencies: mathjs.parseDependencies,
    evaluateDependencies: mathjs.evaluateDependencies,
    compileDependencies: mathjs.compileDependencies,
    parserDependencies: mathjs.parserDependencies,
    invDependencies: mathjs.invDependencies,
    factorialDependencies: mathjs.factorialDependencies,
  }) as unknown as Surface;

  const cases: Case[] = [
    ['parse', (m) => m.parse('2 +'), 'SyntaxError'],
    ['evaluate', (m) => m.evaluate('(1 + 2'), 'SyntaxError'],
    ['compile', (m) => m.compile('[1, 2'), 'SyntaxError'],
    ['parser().evaluate', (m) => (m.parser() as Fluent).evaluate('2 +'), 'SyntaxError'],
    ['inv', (m) => m.inv(SINGULAR), 'Error'],
    ['inv: in an expression', (m) => m.evaluate('inv([[0]])'), 'Error'],
    ['inv: compiled', (m) => (m.compile('inv([[0]])') as Fluent).evaluate(), 'Error'],
    ['inv: parsed node', (m) => (m.parse('inv([[0]])') as Fluent).evaluate(), 'Error'],
    ['inv: compiled node', (m) => (m.parse('inv([[0]])') as Fluent).compile().evaluate(), 'Error'],
    ['inv: parser', (m) => (m.parser() as Fluent).evaluate('inv([[0]])'), 'Error'],
    ['factorial', (m) => m.factorial(-1), 'Error'],
    ['factorial: the ! operator', (m) => m.evaluate('(-2)!'), 'Error'],
  ];
  it.each(cases)('%s', (_label, run, mathjsClass) => {
    const expected = shapeOf(() => run(selectedOracle));
    expect(expected.constructorName).toBe(mathjsClass);
    expect(expected.plainPrototype).toBe(true);
    expect(shapeOf(() => run(selected))).toEqual(expected);
  });

  it('the wrappers do not add a key to a compiled expression, a parser or a node', () => {
    const compiled = selected.compile('1 + 2') as unknown as Fluent;
    const compiledOracle = selectedOracle.compile('1 + 2') as unknown as Fluent;
    expect(Object.keys(compiled)).toEqual(Object.keys(compiledOracle));
    expect(compiled.evaluate()).toBe(3);
    const node = selected.parse('1 + 2') as unknown as Fluent;
    expect(Object.keys(node)).toEqual(Object.keys(functions.parse('1 + 2')));
    expect(node.evaluate()).toBe(3);
    expect(node.compile().evaluate()).toBe(3);
    const parser = selected.parser() as unknown as Fluent;
    expect(Object.keys(parser)).toEqual(Object.keys(selectedOracle.parser() as object));
    expect(parser.evaluate('1 + 2')).toBe(3);
  });
});

describe('#1799 compat error classes are the core classes', () => {
  it.each(['ArgumentsError', 'DimensionError', 'IndexError'] as const)('%s', (name) => {
    const coreClass = coreInternal[name] as unknown as { prototype: object };
    const compatClass = compat[name] as unknown as { prototype: object };
    const instanceClass = instance[name] as unknown as { prototype: object };
    // compat exports the core class behind a guard that makes a call without
    // `new` throw, as mathjs does (#1774): the prototype, and so `instanceof`
    // and the `constructor` of every instance, is the one of core.
    expect(compatClass.prototype).toBe(coreClass.prototype);
    expect(instanceClass).toBe(compatClass);
  });

  it('an error thrown by compat is an instance of the core class', () => {
    let error: unknown;
    try {
      instance.subset([1, 2, 3], instance.index(7));
    } catch (thrown) {
      error = thrown;
    }
    expect(error).toBeInstanceOf(coreInternal.IndexError);
    expect((error as Error).constructor).toBe(coreInternal.IndexError);
    expect(new compat.DimensionError(1, 2)).toBeInstanceOf(coreInternal.DimensionError);
    expect(new compat.ArgumentsError('f', 1, 2).constructor).toBe(coreInternal.ArgumentsError);
    expect(functions.ArgumentsError).toBe(coreInternal.ArgumentsError);
  });
});
