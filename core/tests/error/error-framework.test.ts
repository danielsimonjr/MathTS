import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import * as core from '../../src/index.js';
import * as internal from '../../src/internal.js';
import * as errors from '../../src/error/index.js';
import {
  MathError,
  ArgumentsError,
  DimensionError,
  IndexError,
  createIndexError,
  DomainError,
  NumericError,
  ParseError,
  UnitParseError,
  DimensionMismatchError,
  AmbiguousUnitError,
  ERROR_CODES,
  formatErrorMessage,
  isErrorCode,
  isMathError,
  type ErrorCode,
  type ErrorMessageParams,
} from '../../src/error/index.js';
import { assertDependencies } from '../../src/factory-substrate/runtime/factory.js';
import { Unit } from '../../src/types/unit/unit-reexports.js';

/**
 * #1799: the unified error framework. The message text and the public shape of
 * the classes that mathjs 15.3.0 also has are frozen; the mathjs classes are the
 * oracle.
 */

// These runtime exports are absent from some mathjs declaration versions.
function oracleClass(name: string) {
  const ctor: unknown = Reflect.get(mathjs, name);
  if (typeof ctor !== 'function') throw new Error('Missing mathjs class ' + name);
  return ctor;
}
function oracleError(name: string, args: readonly unknown[]): Error {
  const error: unknown = Reflect.construct(oracleClass(name), args);
  if (!(error instanceof Error)) throw new Error('Invalid mathjs error ' + name);
  return error;
}

/** The named data fields of an error (mathjs sets `message` and `stack` as own properties too). */
function fields(error: Error, names: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(names.map((name) => [name, Reflect.get(error, name)]));
}

/** Run a function that must throw, and return what it threw. */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
}

describe('#1799 message catalog', () => {
  /** One sample call per code: the catalog must hold exactly these codes. */
  const SAMPLES: { [C in ErrorCode]: [ErrorMessageParams[C], string] } = {
    MATH_ERROR: [{ message: 'free text' }, 'free text'],
    FACTORY_MISSING_DEPENDENCIES: [
      { name: 'log', missing: ['typed', 'Complex'] },
      'Cannot create function "log", some dependencies are missing: "typed", "Complex".',
    ],
    ARGUMENTS_COUNT: [
      { fn: 'add', count: 1, min: 2, max: 3 },
      'Wrong number of arguments in function add (1 provided, 2-3 expected)',
    ],
    DIMENSION_MISMATCH: [
      { actual: [2, 3], expected: [3, 2] },
      'Dimension mismatch ([2, 3] != [3, 2])',
    ],
    INDEX_OUT_OF_RANGE: [{ index: 5, min: 0, max: 3 }, 'Index out of range (5 > 2)'],
    DOMAIN_ERROR: [
      { fn: 'log', value: -1, domain: 'x > 0' },
      'Value -1 is outside the domain of function log (x > 0)',
    ],
    NUMERIC_ERROR: [{ message: 'numeric trouble' }, 'numeric trouble'],
    SINGULAR_MATRIX: [{ fn: 'inv' }, 'Matrix is singular in function inv'],
    NO_CONVERGENCE: [
      { fn: 'eigs', iterations: 100 },
      'No convergence in function eigs after 100 iterations',
    ],
    NUMERIC_OVERFLOW: [{ fn: 'factorial' }, 'Numeric overflow in function factorial'],
    PRECISION_LOSS: [{ fn: 'gamma' }, 'Loss of precision in function gamma'],
    PARSE_ERROR: [{ message: 'Value expected', offset: 2 }, 'Value expected (char 3)'],
    UNIT_PARSE: [{ message: 'Unknown unit "foo"' }, 'Unknown unit "foo"'],
    UNIT_DIMENSION_MISMATCH: [{ message: 'Units do not match' }, 'Units do not match'],
    UNIT_AMBIGUOUS: [
      { token: 'mK', readings: ['m*K', 'mK'], hint: 'Pick one.' },
      'Unit "mK" is ambiguous: m*K or mK. Pick one.',
    ],
  };

  it('ERROR_CODES lists every code once, and is frozen', () => {
    expect([...ERROR_CODES].sort()).toEqual(Object.keys(SAMPLES).sort());
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
    expect(Object.isFrozen(ERROR_CODES)).toBe(true);
  });

  it('formats every code, and gives the same text on every call', () => {
    for (const code of ERROR_CODES) {
      const [params, text] = SAMPLES[code] as [ErrorMessageParams[ErrorCode], string];
      const format = formatErrorMessage as (
        c: ErrorCode,
        p: ErrorMessageParams[ErrorCode]
      ) => string;
      expect(format(code, params), code).toBe(text);
      expect(format(code, params), code).toBe(text);
    }
  });

  it('formats the optional parts of each template', () => {
    expect(formatErrorMessage('ARGUMENTS_COUNT', { fn: 'f', count: 0, min: 1 })).toBe(
      'Wrong number of arguments in function f (0 provided, 1 expected)'
    );
    expect(formatErrorMessage('ARGUMENTS_COUNT', { fn: 'f', count: 0, min: 1, max: null })).toBe(
      'Wrong number of arguments in function f (0 provided, 1 expected)'
    );
    expect(
      formatErrorMessage('DIMENSION_MISMATCH', { actual: 2, expected: 3, relation: '<' })
    ).toBe('Dimension mismatch (2 < 3)');
    expect(formatErrorMessage('DIMENSION_MISMATCH', { actual: 2 })).toBe(
      'Dimension mismatch (2 != undefined)'
    );
    expect(formatErrorMessage('INDEX_OUT_OF_RANGE', { index: -1, min: 0, max: 3 })).toBe(
      'Index out of range (-1 < 0)'
    );
    expect(formatErrorMessage('INDEX_OUT_OF_RANGE', { index: 1 })).toBe('Index out of range (1)');
    expect(formatErrorMessage('DOMAIN_ERROR', {})).toBe('Argument is outside the domain');
    expect(formatErrorMessage('DOMAIN_ERROR', { value: 10n })).toBe(
      'Value 10 is outside the domain'
    );
    expect(formatErrorMessage('DOMAIN_ERROR', { fn: 'acosh' })).toBe(
      'Argument is outside the domain of function acosh'
    );
    expect(formatErrorMessage('SINGULAR_MATRIX', {})).toBe('Matrix is singular');
    expect(formatErrorMessage('NO_CONVERGENCE', {})).toBe('No convergence');
    expect(formatErrorMessage('NO_CONVERGENCE', { iterations: 7 })).toBe(
      'No convergence after 7 iterations'
    );
    expect(formatErrorMessage('NUMERIC_OVERFLOW', {})).toBe('Numeric overflow');
    expect(formatErrorMessage('PRECISION_LOSS', {})).toBe('Loss of precision');
    expect(formatErrorMessage('PARSE_ERROR', { message: 'Unexpected end' })).toBe('Unexpected end');
  });

  it('isErrorCode accepts the catalog codes only', () => {
    for (const code of ERROR_CODES) expect(isErrorCode(code)).toBe(true);
    expect(isErrorCode('NOPE')).toBe(false);
    expect(isErrorCode(undefined)).toBe(false);
    expect(isErrorCode(3)).toBe(false);
  });
});

describe('#1799 frozen classes against the mathjs 15.3.0 oracle', () => {
  const ARGUMENTS: ReadonlyArray<[string, number, number, number?]> = [
    ['add', 1, 2],
    ['add', 1, 2, 3],
    ['resize', 4, 2, 3],
    ['f', 0, 0, 0],
  ];
  const DIMENSIONS: ReadonlyArray<[number | number[] | string, (number | number[])?, string?]> = [
    [2, 3],
    [
      [2, 3],
      [3, 2],
    ],
    [2, 3, '<'],
    [[1, 2], 3, '>'],
    ['custom message'],
    [3],
  ];
  const INDEXES: ReadonlyArray<[number, number?, number?]> = [
    [5, 3],
    [-1, 3],
    [5, 1, 3],
    [0, 1, 3],
    [2, 1, 3],
    [4],
    [-2],
  ];

  it('ArgumentsError: same message, name and data fields', () => {
    for (const args of ARGUMENTS) {
      const ours = new ArgumentsError(...args);
      const theirs = oracleError('ArgumentsError', args);
      expect(ours.message).toBe(theirs.message);
      expect(ours.name).toBe(theirs.name);
      const names = ['fn', 'count', 'min', 'max', 'isArgumentsError'];
      expect(fields(ours, names)).toEqual(fields(theirs, names));
    }
    const error = new ArgumentsError('add', 1, 2, 3);
    expect(error.message).toBe(
      'Wrong number of arguments in function add (1 provided, 2-3 expected)'
    );
    expect(Object.keys(error).sort()).toEqual([
      'count',
      'fn',
      'isArgumentsError',
      'max',
      'min',
      'name',
    ]);
    expect(Object.getPrototypeOf(ArgumentsError.prototype)).toBe(Error.prototype);
    expect(error).not.toBeInstanceOf(RangeError);
    expect(error.code).toBe('ARGUMENTS_COUNT');
  });

  it('DimensionError: same message, name and data fields', () => {
    for (const args of DIMENSIONS) {
      const ours = new DimensionError(...args);
      const theirs = oracleError('DimensionError', args);
      expect(ours.name).toBe(theirs.name);
      // The single-string form is a MathTS extension that predates #1799: the
      // string is the whole message and the three fields stay undefined. mathjs
      // formats it as an actual size.
      if (typeof args[0] === 'string') continue;
      expect(ours.message, JSON.stringify(args)).toBe(theirs.message);
      const names = ['actual', 'expected', 'relation', 'isDimensionError'];
      expect(fields(ours, names)).toEqual(fields(theirs, names));
    }
    const error = new DimensionError([2, 3], [3, 2]);
    expect(error.message).toBe('Dimension mismatch ([2, 3] != [3, 2])');
    expect(Object.keys(error).sort()).toEqual([
      'actual',
      'expected',
      'isDimensionError',
      'name',
      'relation',
    ]);
    expect(new DimensionError('custom message').message).toBe('custom message');
    expect(new DimensionError('custom message').actual).toBeUndefined();
    expect(Object.getPrototypeOf(DimensionError.prototype)).toBe(RangeError.prototype);
    expect(error.code).toBe('DIMENSION_MISMATCH');
  });

  it('IndexError: same message, name and data fields', () => {
    for (const args of INDEXES) {
      const ours = new IndexError(...args);
      const theirs = oracleError('IndexError', args);
      expect(ours.message, JSON.stringify(args)).toBe(theirs.message);
      expect(ours.name).toBe(theirs.name);
      const names = ['index', 'min', 'max', 'isIndexError'];
      expect(fields(ours, names)).toEqual(fields(theirs, names));
    }
    expect(new IndexError(5, 3).message).toBe('Index out of range (5 > 2)');
    expect(new IndexError(-1, 3).message).toBe('Index out of range (-1 < 0)');
    expect(new IndexError(4).message).toBe('Index out of range (4)');
    expect(Object.keys(new IndexError(5, 3)).sort()).toEqual([
      'index',
      'isIndexError',
      'max',
      'min',
      'name',
    ]);
    expect(Object.getPrototypeOf(IndexError.prototype)).toBe(RangeError.prototype);
    expect(createIndexError(5, 3)).toBeInstanceOf(IndexError);
    expect(new IndexError(5, 3).code).toBe('INDEX_OUT_OF_RANGE');
  });

  it('code and isMathError are not own properties of the frozen classes', () => {
    const instances = [
      new ArgumentsError('f', 1, 2),
      new DimensionError(1, 2),
      new IndexError(1, 0),
      new UnitParseError('x'),
      new DimensionMismatchError('x'),
      new AmbiguousUnitError('mK', ['mK', 'm*K']),
    ];
    for (const error of instances) {
      expect(Object.hasOwn(error, 'code'), error.name).toBe(false);
      expect(Object.hasOwn(error, 'isMathError'), error.name).toBe(false);
      expect(JSON.stringify(error)).not.toContain('code');
    }
  });
});

describe('#1799 unit errors', () => {
  it('keep their text, names and chain, and carry codes', () => {
    const parse = new UnitParseError('Unknown unit "foo"');
    expect(parse.message).toBe('Unknown unit "foo"');
    expect(parse.name).toBe('UnitParseError');
    expect(parse.code).toBe('UNIT_PARSE');

    const mismatch = new DimensionMismatchError('Units do not match');
    expect(mismatch.message).toBe('Units do not match');
    expect(mismatch.name).toBe('DimensionMismatchError');
    expect(mismatch.code).toBe('UNIT_DIMENSION_MISMATCH');
    expect(mismatch).not.toBeInstanceOf(UnitParseError);

    const ambiguous = new AmbiguousUnitError('mK', ['mK', 'm*K']);
    expect(ambiguous.message).toBe(
      'Unit "mK" is ambiguous: m*K or mK. Write the product with "*" or use a single unit.'
    );
    expect(ambiguous.name).toBe('AmbiguousUnitError');
    expect(ambiguous.code).toBe('UNIT_AMBIGUOUS');
    expect(ambiguous).toBeInstanceOf(UnitParseError);
    expect(ambiguous.readings).toEqual(['m*K', 'mK']);
    expect(new AmbiguousUnitError('x', ['b', 'a'], 'Hint.').message).toBe(
      'Unit "x" is ambiguous: a or b. Hint.'
    );
  });

  it('an error that Unit throws is a framework error', () => {
    const error = thrown(() => Unit.parse('5 notAUnitAtAll'));
    expect(error).toBeInstanceOf(UnitParseError);
    expect(isMathError(error)).toBe(true);
  });
});

describe('#1799 MathError and the new classes', () => {
  it('MathError: code, details, cause, name', () => {
    const plain = new MathError('boom');
    expect(plain).toBeInstanceOf(Error);
    expect(plain.message).toBe('boom');
    expect(plain.name).toBe('MathError');
    expect(plain.code).toBe('MATH_ERROR');
    expect(plain.details).toBeUndefined();
    expect(plain.cause).toBeUndefined();
    expect(Object.hasOwn(plain, 'cause')).toBe(false);
    expect(plain.isMathError).toBe(true);
    expect(String(plain)).toBe('MathError: boom');

    const cause = new TypeError('inner');
    const rich = new MathError('outer', { code: 'NUMERIC_ERROR', details: { n: 3 }, cause });
    expect(rich.code).toBe('NUMERIC_ERROR');
    expect(rich.details).toEqual({ n: 3 });
    expect(rich.cause).toBe(cause);
  });

  it('DomainError', () => {
    const error = new DomainError({ fn: 'log', value: -1, domain: 'x > 0' });
    expect(error).toBeInstanceOf(MathError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DomainError');
    expect(error.code).toBe('DOMAIN_ERROR');
    expect(error.message).toBe('Value -1 is outside the domain of function log (x > 0)');
    expect([error.fn, error.value, error.domain]).toEqual(['log', -1, 'x > 0']);

    const cause = new Error('inner');
    const custom = new DomainError('sqrt of a negative number', { cause });
    expect(custom.message).toBe('sqrt of a negative number');
    expect(custom.code).toBe('DOMAIN_ERROR');
    expect(custom.fn).toBeUndefined();
    expect(custom.cause).toBe(cause);
  });

  it('NumericError: one code per reason', () => {
    const cases = [
      ['singular', 'SINGULAR_MATRIX', 'Matrix is singular in function inv'],
      ['convergence', 'NO_CONVERGENCE', 'No convergence in function inv after 9 iterations'],
      ['overflow', 'NUMERIC_OVERFLOW', 'Numeric overflow in function inv'],
      ['precision', 'PRECISION_LOSS', 'Loss of precision in function inv'],
    ] as const;
    for (const [reason, code, message] of cases) {
      const error = new NumericError({
        reason,
        fn: 'inv',
        iterations: reason === 'convergence' ? 9 : undefined,
      });
      expect(error).toBeInstanceOf(MathError);
      expect(error.name).toBe('NumericError');
      expect(error.code).toBe(code);
      expect(error.message).toBe(message);
      expect(error.reason).toBe(reason);
      expect(error.fn).toBe('inv');
    }
    expect(new NumericError({ reason: 'convergence', iterations: 9 }).iterations).toBe(9);

    const cause = new RangeError('inner');
    const custom = new NumericError('determinant is zero', { cause });
    expect(custom.code).toBe('NUMERIC_ERROR');
    expect(custom.message).toBe('determinant is zero');
    expect(custom.reason).toBeUndefined();
    expect(custom.cause).toBe(cause);
  });

  it('a structured description may carry its own message', () => {
    const numeric = new NumericError({
      reason: 'singular',
      fn: 'inv',
      message: 'Cannot calculate inverse, determinant is zero',
    });
    expect(numeric.message).toBe('Cannot calculate inverse, determinant is zero');
    expect(numeric.code).toBe('SINGULAR_MATRIX');
    expect(numeric.reason).toBe('singular');
    expect(numeric.fn).toBe('inv');

    const convergence = new NumericError({
      reason: 'convergence',
      iterations: 4,
      message: 'did not converge',
    });
    expect(convergence.message).toBe('did not converge');
    expect(convergence.code).toBe('NO_CONVERGENCE');
    expect(convergence.iterations).toBe(4);

    const domain = new DomainError({
      fn: 'factorial',
      value: -1,
      domain: 'n >= 0',
      message: 'Value must be non-negative',
    });
    expect(domain.message).toBe('Value must be non-negative');
    expect(domain.code).toBe('DOMAIN_ERROR');
    expect(domain.fn).toBe('factorial');
    expect(domain.value).toBe(-1);
    expect(domain.domain).toBe('n >= 0');
  });

  it('ParseError: a SyntaxError with position metadata', () => {
    const error = new ParseError('Value expected', { offset: 6, expression: '1 +\n2 *' });
    expect(error).toBeInstanceOf(SyntaxError);
    expect(error).not.toBeInstanceOf(MathError);
    expect(error.name).toBe('ParseError');
    expect(error.code).toBe('PARSE_ERROR');
    expect(error.message).toBe('Value expected (char 7)');
    expect(error.offset).toBe(6);
    expect(error.char).toBe(7);
    expect(error.line).toBe(2);
    expect(error.column).toBe(3);
    expect(error.expression).toBe('1 +\n2 *');

    const first = new ParseError('Value expected', { offset: 0, expression: '+' });
    expect([first.line, first.column, first.char]).toEqual([1, 1, 1]);

    const bare = new ParseError('Unexpected end');
    expect(bare.message).toBe('Unexpected end');
    expect([bare.offset, bare.char, bare.line, bare.column]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(new ParseError('x', { offset: 3 }).line).toBeUndefined();
  });

  it('ParseError.from keeps the message of a mathjs-style SyntaxError', () => {
    const source = thrown(() => mathjs.parse('2 +'));
    expect(source).toBeInstanceOf(SyntaxError);
    const syntaxError = source as SyntaxError & { char: number };
    const wrapped = ParseError.from(syntaxError, '2 +');
    expect(wrapped.message).toBe(syntaxError.message);
    expect(wrapped.message).toBe('Unexpected end of expression (char 4)');
    expect(wrapped.char).toBe(syntaxError.char);
    expect(wrapped.offset).toBe(3);
    expect(wrapped.cause).toBe(syntaxError);
    expect(wrapped.expression).toBe('2 +');

    const plain = ParseError.from(new SyntaxError('no position'));
    expect(plain.message).toBe('no position');
    expect(plain.offset).toBeUndefined();
  });
});

describe('#1799 isMathError, identity and stacks', () => {
  /** One instance of every class of the hierarchy. */
  const ALL: ReadonlyArray<[string, () => Error, ErrorCode]> = [
    ['MathError', () => new MathError('m'), 'MATH_ERROR'],
    ['ArgumentsError', () => new ArgumentsError('f', 1, 2), 'ARGUMENTS_COUNT'],
    ['DimensionError', () => new DimensionError(1, 2), 'DIMENSION_MISMATCH'],
    ['IndexError', () => new IndexError(3, 2), 'INDEX_OUT_OF_RANGE'],
    ['DomainError', () => new DomainError({}), 'DOMAIN_ERROR'],
    ['NumericError', () => new NumericError('n'), 'NUMERIC_ERROR'],
    ['ParseError', () => new ParseError('p'), 'PARSE_ERROR'],
    ['UnitParseError', () => new UnitParseError('u'), 'UNIT_PARSE'],
    ['DimensionMismatchError', () => new DimensionMismatchError('d'), 'UNIT_DIMENSION_MISMATCH'],
    ['AmbiguousUnitError', () => new AmbiguousUnitError('t', ['a', 'b']), 'UNIT_AMBIGUOUS'],
  ];

  it('every class has its name, its code and the brand', () => {
    for (const [name, make, code] of ALL) {
      const error = make();
      expect(error.name).toBe(name);
      expect(isMathError(error), name).toBe(true);
      if (isMathError(error)) expect(error.code).toBe(code);
    }
  });

  it('isMathError rejects other values', () => {
    expect(isMathError(new Error('x'))).toBe(false);
    expect(isMathError(new RangeError('x'))).toBe(false);
    expect(isMathError({ isMathError: true, code: 'MATH_ERROR' })).toBe(false);
    expect(isMathError(Object.assign(new Error('x'), { isMathError: true, code: 'NOPE' }))).toBe(
      false
    );
    expect(isMathError(null)).toBe(false);
    expect(isMathError('MathError')).toBe(false);
  });

  it('the stack starts with the error and points at the caller', () => {
    function throwSite(make: () => Error): Error {
      return make();
    }
    for (const [name, make] of ALL) {
      const error = throwSite(make);
      expect(typeof error.stack, name).toBe('string');
      expect(error.stack, name).toContain(error.message);
      expect(error.stack, name).toContain('error-framework.test');
    }
  });

  it('a cause keeps its own stack', () => {
    const cause = new Error('root');
    const error = new NumericError({ reason: 'singular' }, { cause });
    expect((error.cause as Error).stack).toBe(cause.stack);
  });

  it('the root, /internal and error/index export one identity per class', () => {
    const names = [
      'MathError',
      'ArgumentsError',
      'DimensionError',
      'IndexError',
      'createIndexError',
      'DomainError',
      'NumericError',
      'ParseError',
      'UnitParseError',
      'DimensionMismatchError',
      'AmbiguousUnitError',
      'ERROR_CODES',
      'formatErrorMessage',
      'isErrorCode',
      'isMathError',
    ] as const;
    for (const name of names) {
      expect(core[name], `root ${name}`).toBe(errors[name]);
    }
    for (const name of names.filter((n) => !/Unit|DimensionMismatch/.test(n))) {
      expect(Reflect.get(internal, name), `internal ${name}`).toBe(errors[name]);
    }
  });

  it('ArgumentsError, DimensionError and IndexError are mathjs export names', () => {
    for (const name of ['ArgumentsError', 'DimensionError', 'IndexError'] as const) {
      expect(typeof oracleClass(name)).toBe('function');
    }
  });
});

describe('#1800 the former mathjs-named alias is gone', () => {
  it('MathError is the one base class; no legacy alias on the root or /internal', () => {
    expect('MathjsError' in core).toBe(false);
    expect('MathjsError' in internal).toBe(false);
    expect(internal.MathError).toBe(MathError);
    const error = new internal.MathError('legacy');
    expect(error).toBeInstanceOf(MathError);
    expect(error.message).toBe('legacy');
    expect(error.code).toBe('MATH_ERROR');
  });

  it('a missing factory dependency throws a MathError', () => {
    const error = thrown(() => assertDependencies('log', ['typed', 'Complex'], {}));
    expect(error).toBeInstanceOf(internal.MathError);
    expect(error).toBeInstanceOf(MathError);
    const mathError = error as MathError;
    expect(mathError.message).toBe(
      'Cannot create function "log", some dependencies are missing: "typed", "Complex".'
    );
    expect(mathError.code).toBe('FACTORY_MISSING_DEPENDENCIES');
    expect(mathError.details).toEqual({ name: 'log', missing: ['typed', 'Complex'] });
  });
});
