/**
 * #1799: the native packages throw the canonical error classes of core
 * (`ParseError`, `NumericError`, `DomainError`); compat still throws what mathjs
 * 15.3.0 throws. Every case runs the same call on the mathjs oracle and on
 * compat (the default instance, a `create(all)` instance and the named exports)
 * and compares the whole observable error: constructor, prototype, `name`,
 * `message`, and the own properties with their values.
 */
import { requireMembers } from '../helpers/runtime-surface.js';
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
import * as compat from '../../src/index.js';
import {
  COMPAT_ERROR_BOUNDARY_NAMES,
  applyCompatErrorBoundaries,
  runWithCompatErrors,
  toCompatError,
  withCompatErrors,
} from '../../src/errors/error-mapping.js';

/** The loose surface the cases call: mathjs and compat take the same calls. */
interface Surface {
  [name: string]: (...args: unknown[]) => unknown;
}
/** A chain, a parser or a node, reached through a surface. */
interface Fluent {
  [name: string]: (...args: unknown[]) => Fluent;
}

const oracle = requireMembers<Surface>(mathjs, 'add');
const named = requireMembers<Surface>(compat, 'add');
const instance = requireMembers<Surface>(compat.create(compat.all), 'add');
const oracleInstance = requireMembers<Surface>(mathjs.create(mathjs.all), 'add');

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
  ['factorial: integral Fraction', (m) => m.factorial(m.fraction(3)), 'TypeError'],
  ['factorial: nonintegral Fraction', (m) => m.factorial(m.fraction(3, 2)), 'TypeError'],
  ['factorial: nested Fraction', (m) => m.factorial([[1, m.fraction(3, 2)]]), 'TypeError'],
  ['factorial: Matrix of Fractions', (m) => m.factorial(m.matrix([m.fraction(3)])), 'TypeError'],
  ['factorial: earlier negative input', (m) => m.factorial([-1, m.fraction(3)]), 'Error'],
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
  // #1843 row 4: mathjs 15.3.0 inverts the matrix in the first step of the square-root
  // iteration, so a nilpotent matrix throws the "determinant is zero" error of `inv`. The
  // expected shape is the oracle's.
  it('sqrtm of a nilpotent matrix throws the mathjs error', () => {
    const nilpotent = [
      [0, 1],
      [0, 0],
    ];
    const expected = shapeOf(() => oracle.sqrtm(nilpotent));
    expect(expected.constructorName).toBe('Error');
    expect(expected.plainPrototype).toBe(true);
    expect(shapeOf(() => oracleInstance.sqrtm(nilpotent))).toEqual(expected);
    for (const surface of [named, instance]) {
      expect(shapeOf(() => surface.sqrtm(nilpotent))).toEqual(expected);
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
    const mapped = toCompatError(native) as Error & { values: number[]; vectors: unknown[] };
    expect(Object.getPrototypeOf(mapped)).toBe(Error.prototype);
    expect(mapped.message).toBe(native.message);
    expect(Object.keys(mapped)).toEqual(['values', 'vectors']);
    expect(mapped.values).toBe(native.values);
  });
});

describe('#1799 toMathjsError', () => {
  it('maps a ParseError to a SyntaxError with char', () => {
    const mapped = toCompatError(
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
    const mapped = toCompatError(new ParseError('too long'));
    expect(Object.getPrototypeOf(mapped)).toBe(SyntaxError.prototype);
    expect(Object.keys(mapped as object)).toEqual([]);
  });

  it.each([
    ['MathError', new MathError('m')],
    ['DomainError', new DomainError({ fn: 'f', value: 1, domain: 'x > 1' })],
    ['NumericError', new NumericError({ reason: 'overflow', fn: 'f' })],
  ])('maps a %s to a plain Error with the same message', (_name, native) => {
    const mapped = toCompatError(native) as Error;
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
      const mapped = toCompatError(native) as Error;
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
    for (const value of same) expect(toCompatError(value)).toBe(value);
  });

  it('returns a native subclass of a canonical class unchanged', () => {
    const error = new functions.GL4ConvergenceError();
    expect(toCompatError(error)).toBe(error);
  });

  it('runWithMathjsErrors returns the result or throws the mapped error', () => {
    expect(runWithCompatErrors(() => 7)).toBe(7);
    expect(
      shapeOf(() =>
        runWithCompatErrors(() => {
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
    const wrapped = withCompatErrors(tagged);
    expect(wrapped).not.toBe(tagged);
    expect(wrapped.name).toBe('original');
    expect(wrapped.length).toBe(2);
    expect(wrapped.rules).toBe(tagged.rules);
    expect(wrapped.call({ base: 1 }, 2, 3)).toBe(6);
    expect(Object.hasOwn(wrapped, 'prototype')).toBe(false);
  });

  it('does not wrap a wrapper again', () => {
    const wrapped = withCompatErrors(() => 1);
    expect(withCompatErrors(wrapped)).toBe(wrapped);
  });

  it('exposes the MathJS factorial signatures and translates direct signature errors', () => {
    const selected = compat.create({ factorialDependencies: compat.factorialDependencies });
    const oracleSelected = mathjs.create({
      factorialDependencies: Reflect.get(mathjs, 'factorialDependencies'),
    });
    for (const [actual, expected] of [
      [named, oracle],
      [instance, oracleInstance],
      [
        requireMembers<Surface>(selected, 'factorial'),
        requireMembers<Surface>(oracleSelected, 'factorial'),
      ],
    ]) {
      const signatures = Reflect.get(actual.factorial, 'signatures');
      const reference = Reflect.get(expected.factorial, 'signatures');
      expect(Object.keys(signatures)).toEqual(Object.keys(reference));
      for (const args of [[], [1, 2], [2n ** 60n], [null], [undefined], ['bad']]) {
        expect(shapeOf(() => actual.factorial(...args))).toEqual(
          shapeOf(() => expected.factorial(...args))
        );
      }
      for (const input of [true, 5n, '4']) {
        expect(actual.factorial(input)).toBe(expected.factorial(input));
      }
      for (const [key, input] of [
        ['number', (_m: Surface, n: number) => n],
        ['BigNumber', (m: Surface, n: number) => m.bignumber(n)],
        ['Array', (_m: Surface, n: number) => [n, [2, 3]]],
        ['Matrix', (m: Surface, n: number) => m.matrix([0, n])],
      ] as const) {
        expect(named.format(signatures[key](input(named, 5)))).toBe(
          oracle.format(reference[key](input(oracle, 5)))
        );
        expect(shapeOf(() => signatures[key](input(named, -1)))).toEqual(
          shapeOf(() => reference[key](input(oracle, -1)))
        );
      }
    }
  });

  it('keeps the typed-function surface of the boundary functions', () => {
    const typed = requireMembers<{ isTypedFunction(value: unknown): boolean }>(
      instance.typed,
      'isTypedFunction'
    );
    for (const name of ['simplify', 'lsolve', 'sqrtm', 'derivative']) {
      expect(typed.isTypedFunction(instance[name])).toBe(true);
      // The wrapper carries the signatures of the function it wraps.
      const native = requireMembers<{ signatures: object }>(
        Reflect.get(functions, name),
        'signatures'
      );
      expect(
        Object.keys(requireMembers<{ signatures: object }>(instance[name], 'signatures').signatures)
      ).toEqual(Object.keys(native.signatures));
      expect(
        Object.keys(requireMembers<{ signatures: object }>(named[name], 'signatures').signatures)
      ).toEqual(Object.keys(native.signatures));
      expect((instance[name] as (...args: unknown[]) => unknown).name).toBe(name);
    }
  });

  it('applyMathjsErrorBoundaries wraps the listed functions of a surface', () => {
    const inv = (): never => {
      throw new NumericError({ reason: 'singular', fn: 'inv' });
    };
    const other = (): number => 1;
    const surface: Record<string, unknown> = { inv, other, factorial: 3 };
    expect(applyCompatErrorBoundaries(surface)).toEqual(['inv']);
    expect(surface.other).toBe(other);
    expect(surface.factorial).toBe(3);
    expect(shapeOf(surface.inv as () => unknown).plainPrototype).toBe(true);
  });

  it('every boundary name is a function of the mathjs surface and of compat', () => {
    for (const name of COMPAT_ERROR_BOUNDARY_NAMES) {
      expect(typeof oracle[name], name).toBe('function');
      expect(typeof named[name], name).toBe('function');
      expect(typeof instance[name], name).toBe('function');
    }
  });
});

describe('#1799 an instance built from selected factories', () => {
  const selected = requireMembers<Surface>(
    compat.create({
      parseDependencies: compat.parseDependencies,
      evaluateDependencies: compat.evaluateDependencies,
      compileDependencies: compat.compileDependencies,
      parserDependencies: compat.parserDependencies,
      invDependencies: compat.invDependencies,
      factorialDependencies: compat.factorialDependencies,
    }),
    'parse',
    'evaluate',
    'compile'
  );
  const selectedOracle = requireMembers<Surface>(
    mathjs.create({
      parseDependencies: mathjs.parseDependencies,
      evaluateDependencies: mathjs.evaluateDependencies,
      compileDependencies: mathjs.compileDependencies,
      parserDependencies: mathjs.parserDependencies,
      invDependencies: mathjs.invDependencies,
      factorialDependencies: mathjs.factorialDependencies,
    }),
    'parse',
    'evaluate',
    'compile'
  );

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
    const compiled = requireMembers<Fluent>(selected.compile('1 + 2'), 'evaluate');
    const compiledOracle = requireMembers<Fluent>(selectedOracle.compile('1 + 2'), 'evaluate');
    expect(Object.keys(compiled)).toEqual(Object.keys(compiledOracle));
    expect(compiled.evaluate()).toBe(3);
    const node = requireMembers<Fluent>(selected.parse('1 + 2'), 'evaluate');
    expect(Object.keys(node)).toEqual(Object.keys(functions.parse('1 + 2')));
    expect(node.evaluate()).toBe(3);
    expect(node.compile().evaluate()).toBe(3);
    const parser = requireMembers<Fluent>(selected.parser(), 'evaluate');
    expect(Object.keys(parser)).toEqual(Object.keys(selectedOracle.parser() as object));
    expect(parser.evaluate('1 + 2')).toBe(3);
  });
});

describe('#1799 compat error class boundaries', () => {
  it('keeps the native arguments error contract', () => {
    expect(functions.ArgumentsError).toBe(coreInternal.ArgumentsError);
  });

  it('projects native-only solver and regression failures on full instances', () => {
    for (const surface of [compat.default, compat.create(compat.all)].map((value) =>
      requireMembers<Surface>(value, 'add')
    )) {
      for (const [name, run] of [
        ['linsolve', () => surface.linsolve(SINGULAR, [1, 2])],
        ['fsolve', () => surface.fsolve(() => [1], [0])],
        ['root', () => surface.root(() => [1], [0])],
        ['fixedPoint', () => surface.fixedPoint((x: number) => x + 1, 0, { maxIter: 1 })],
        ['ridders', () => surface.ridders((x: number) => x * x - 2, 0, 2, { maxIter: 1 })],
        ['newton', () => surface.newton((x: number) => x * x - 2, 1, { maxIter: 1 })],
        ['halley', () => surface.halley((x: number) => x * x - 2, 1, { maxIter: 1 })],
        ['secant', () => surface.secant((x: number) => x * x - 2, 1, 2, { maxIter: 1 })],
        [
          'ldl',
          () =>
            surface.ldl([
              [0, 0],
              [0, 0],
            ]),
        ],
        ['ols', () => surface.ols([[0], [0], [0], [0]], [1, 2, 3, 4])],
      ] as const) {
        const error = shapeOf(run);
        expect(error.constructorName, name).toBe('Error');
        expect(error.plainPrototype, name).toBe(true);
        expect(error.ownNames).not.toContain('code');
        expect(error.ownNames).not.toContain('reason');
      }
    }
    expect(typeof Reflect.get(compat, 'linsolve')).toBe('undefined');
    expect(typeof Reflect.get(compat, 'fsolve')).toBe('undefined');
    expect(typeof Reflect.get(compat, 'root')).toBe('undefined');
  });

  it('projects native-only instance domain and singularity errors while retaining their messages', () => {
    const calls: [string, unknown[]][] = [
      ['matrixPower', [SINGULAR, -1]],
      ['lfilterZi', [[1], [1, -1]]],
      [
        'katzCentrality',
        [
          [
            [0, 1],
            [1, 0],
          ],
          1,
        ],
      ],
      [
        'mahalanobis',
        [
          [0, 0],
          [0, 0],
          [
            [0, 0],
            [0, 0],
          ],
        ],
      ],
      [
        'hotellingT2',
        [
          [
            [0, 0],
            [0, 0],
            [0, 0],
          ],
          [0, 0],
        ],
      ],
      ['lerchPhi', [0.5, 1, -1]],
      ['coulombF', [0, 1, -1]],
      ['coulombG', [0, 1, 0]],
      ['noncentralChi2CDF', [1, 0, 1]],
      ['noncentralFCDF', [1, 0, 1, 1]],
      ['noncentralTCDF', [1, 0, 1]],
      ['vonMisesPDF', [0, 0, -1]],
      ['normalDist', [0, -1]],
      ['betaDist', [0, 1]],
      ['binomialDist', [3, 2]],
      ['weibullDist', [0, 1]],
      ['chiSquaredDist', [0]],
      ['exponentialDist', [0]],
      ['fDist', [0, 1]],
      ['logNormalDist', [0, -1]],
      ['poissonDist', [-1]],
      ['tDist', [0]],
      ['negativeBinomialDist', [1, -1]],
      ['paretoDist', [0, 1]],
      ['rayleighDist', [0]],
      ['gumbelDist', [0, 0]],
      ['invGaussDist', [0, 1]],
    ];
    const surfaces = [compat.default, compat.create(compat.all)].map((value) =>
      requireMembers<Surface>(value, 'add')
    );
    for (const [name, args] of calls) {
      const native = shapeOf(() => Reflect.apply(Reflect.get(functions, name), undefined, args));
      expect(['NumericError', 'DomainError']).toContain(native.constructorName);
      for (const surface of surfaces) {
        const error = shapeOf(() => surface[name](...args));
        expect(error.constructorName, name).toBe('Error');
        expect(error.message, name).toBe(native.message);
        expect(error.ownNames, name).toEqual([]);
      }
    }
  });

  it('returns the Jacobi functions for a parameter above 1 (mpmath ellipfun, m = 2)', () => {
    for (const value of [compat.default, compat.create(compat.all)]) {
      const surface = requireMembers<Record<string, (u: number, m: number) => number>>(
        value,
        'add'
      );
      expect(surface.jacobiSN(1, 2)).toBeCloseTo(0.6721019039743272, 13);
      expect(surface.jacobiCN(1, 2)).toBeCloseTo(0.7404586623668361, 13);
      expect(surface.jacobiDN(1, 2)).toBeCloseTo(0.3107379303338561, 13);
    }
  });

  it('projects errors from a native extension signature and its typed lookup', () => {
    for (const surface of [compat.default, compat.create(compat.all)]) {
      const solver = Reflect.get(surface as object, 'lfilterZi');
      const direct = solver.signatures['any,any'];
      const found = surface.typed.find(solver, 'any,any');
      expect(found).toBe(direct);
      for (const implementation of [direct, found]) {
        const error = shapeOf(() => implementation([1], [1, -1]));
        expect(error.constructorName).toBe('Error');
        expect(error.ownNames).toEqual([]);
      }
    }
  });

  it('preserves exceptions from derivative callbacks in frozen solver options', () => {
    const error = new NumericError({ reason: 'singular', fn: 'user derivative' });
    const fail = () => {
      throw error;
    };
    for (const surface of [compat.default, compat.create(compat.all)].map((value) =>
      requireMembers<Surface>(value, 'add')
    )) {
      for (const [name, options] of [
        ['newton', { fprime: fail }],
        ['halley', { fprime: () => 2, fprime2: fail }],
      ] as const) {
        let caught;
        try {
          surface[name]((x: number) => x * x - 2, 1, Object.freeze(options));
        } catch (thrown) {
          caught = thrown;
        }
        expect(caught).toBe(error);
      }
    }
  });

  it('rethrows user callback errors from native-only fsolve and root unchanged', () => {
    const callbackError = new NumericError({ reason: 'singular', fn: 'callback' });
    for (const surface of [compat.default, compat.create(compat.all)].map((value) =>
      requireMembers<Surface>(value, 'add')
    )) {
      for (const name of ['fsolve', 'root'] as const) {
        let thrown: unknown;
        try {
          surface[name](() => {
            throw callbackError;
          }, [0]);
        } catch (error) {
          thrown = error;
        }
        expect(thrown, name).toBe(callbackError);
      }
    }
  });
});
