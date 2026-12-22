import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import {
  DomainError,
  MathError,
  NumericError,
  ParseError,
  isMathError,
  type ErrorCode,
} from '@danielsimonjr/mathts-core';
import * as f from '../../../src/index.js';

/**
 * #1799: the native throw sites of a numeric failure, a domain error and a
 * syntax error throw the canonical classes of core. The message text did not
 * change: where mathjs 15.3.0 has the function, the mathjs message is the
 * oracle; elsewhere the text is the one the site threw before.
 */

type Thunk = () => unknown;

/** Run `thunk` and return what it throws. */
function thrownBy(thunk: Thunk): unknown {
  try {
    thunk();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
}

/** The message that mathjs 15.3.0 throws for the same call. */
function mathjsMessage(thunk: Thunk): string {
  const error = thrownBy(thunk);
  expect(error).toBeInstanceOf(Error);
  return (error as Error).message;
}

const SINGULAR_2X2 = [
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

describe('#1799 NumericError at native throw sites', () => {
  const singular: [string, Thunk, string, string | undefined][] = [
    ['inv', () => f.inv(SINGULAR_2X2), mathjsMessage(() => mathjs.inv(SINGULAR_2X2)), 'inv'],
    ['inv 1x1', () => f.inv([[0]]), mathjsMessage(() => mathjs.inv([[0]])), 'inv'],
    [
      'lsolve',
      () => f.lsolve(LOWER_SINGULAR, [1, 2]),
      mathjsMessage(() => mathjs.lsolve(LOWER_SINGULAR, [1, 2])),
      'lsolve',
    ],
    [
      'usolve',
      () => f.usolve(UPPER_SINGULAR, [1, 2]),
      mathjsMessage(() => mathjs.usolve(UPPER_SINGULAR, [1, 2])),
      'usolve',
    ],
    [
      'lusolve',
      () => f.lusolve(SINGULAR_2X2, [1, 2]),
      'Linear system cannot be solved since matrix is singular',
      'lusolve',
    ],
    ['linsolve', () => f.linsolve(SINGULAR_2X2, [1, 2]), 'linsolve: singular matrix', 'linsolve'],
    [
      'matrixPower',
      () => f.matrixPower(SINGULAR_2X2, -1),
      'matrixPower: singular matrix cannot be inverted',
      'matrixPower',
    ],
    [
      'ldl',
      () =>
        f.ldl([
          [0, 0],
          [0, 0],
        ]),
      'ldl: singular 1x1 pivot at step 0',
      'ldl',
    ],
    [
      'lfilterZi',
      () => f.lfilterZi([1], [1, -1]),
      'lfilterZi: filter has a pole at z=1 (singular I − Aᵀ); steady-state zi is undefined',
      'lfilterZi',
    ],
    [
      'fsolve',
      () => f.fsolve(() => [1], [1]),
      'fsolve: singular Jacobian at iteration 0 (linsolve: singular matrix)',
      'fsolve',
    ],
  ];
  it.each(singular)('%s: singular matrix', (_name, thunk, message, fn) => {
    const error = thrownBy(thunk) as NumericError;
    expect(error).toBeInstanceOf(NumericError);
    expect(error).toBeInstanceOf(MathError);
    expect(error.name).toBe('NumericError');
    expect(error.code).toBe('SINGULAR_MATRIX' satisfies ErrorCode);
    expect(error.reason).toBe('singular');
    expect(error.fn).toBe(fn);
    expect(error.message).toBe(message);
    expect(isMathError(error)).toBe(true);
  });

  it('fsolve keeps the linsolve error as the cause', () => {
    const error = thrownBy(() => f.fsolve(() => [1], [1])) as NumericError;
    expect(error.cause).toBeInstanceOf(NumericError);
    expect((error.cause as NumericError).fn).toBe('linsolve');
  });

  const convergence: [string, Thunk, string | RegExp][] = [
    [
      'sqrtm',
      () =>
        f.sqrtm([
          [0, 1],
          [0, 0],
        ]),
      'computing square root of matrix: iterative method could not converge',
    ],
    [
      'fsolve',
      () => f.fsolve((x: number[]) => [x[0]! * x[0]! + 1], [1], { maxIter: 3 }),
      /^fsolve: failed to converge within 3 iterations \(max \|F\| = /,
    ],
    [
      'newton',
      () => f.newton((x: number) => x * x + 1, 1, { maxIter: 5 }),
      'newton: failed to converge within 5 iterations',
    ],
    [
      'ridders',
      () => f.ridders((x: number) => x * x - 2, 0, 2, { maxIter: 1 }),
      'ridders: did not converge within maxIter',
    ],
    [
      'fixedPoint',
      () => f.fixedPoint((x: number) => x + 1, 0, { maxIter: 3 }),
      'fixedPoint: did not converge within maxIter',
    ],
  ];
  it.each(convergence)('%s: no convergence', (_name, thunk, message) => {
    const error = thrownBy(thunk) as NumericError;
    expect(error).toBeInstanceOf(NumericError);
    expect(error.name).toBe('NumericError');
    expect(error.code).toBe('NO_CONVERGENCE' satisfies ErrorCode);
    expect(error.reason).toBe('convergence');
    if (typeof message === 'string') expect(error.message).toBe(message);
    else expect(error.message).toMatch(message);
  });

  it('GL4ConvergenceError is a NumericError and keeps its name', () => {
    const error = new f.GL4ConvergenceError();
    expect(error).toBeInstanceOf(NumericError);
    expect(error.name).toBe('GL4ConvergenceError');
    expect(error.code).toBe('NO_CONVERGENCE' satisfies ErrorCode);
    expect(error.message).toBe('Picard iteration did not converge');
    expect(new f.GL4ConvergenceError('custom text').message).toBe('custom text');
  });
});

describe('#1799 DomainError at native throw sites', () => {
  it('factorial of a negative number', () => {
    const error = thrownBy(() => f.factorial(-1)) as DomainError;
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(MathError);
    expect(error.name).toBe('DomainError');
    expect(error.code).toBe('DOMAIN_ERROR' satisfies ErrorCode);
    expect(error.message).toBe(mathjsMessage(() => mathjs.factorial(-1)));
    expect(error.fn).toBe('factorial');
    expect(error.value).toBe(-1);
    expect(error.domain).toBe('n >= 0');
  });

  it('factorial of a negative BigNumber', () => {
    const error = thrownBy(() => f.factorial(f.bignumber(-2))) as DomainError;
    expect(error).toBeInstanceOf(DomainError);
    expect(error.message).toBe(mathjsMessage(() => mathjs.factorial(mathjs.bignumber(-2))));
    expect(error.value).toBe('-2');
  });

  const prefixed: [string, Thunk, string][] = [
    // #1627 continues lerchPhi to every `a` except the poles a = 0, -1, -2, ….
    ['lerchPhi', () => f.lerchPhi(0.5, 1, -1), 'a must not be a non-positive integer'],
    ['coulombF', () => f.coulombF(0, 1, -1), 'rho must be >= 0'],
    ['coulombG', () => f.coulombG(0, 1, 0), 'rho must be > 0 (G is singular at the origin)'],
    ['noncentralChi2CDF', () => f.noncentralChi2CDF(1, 0, 1), 'df must be positive'],
    ['noncentralFCDF', () => f.noncentralFCDF(1, 0, 1, 1), 'dfn and dfd must be positive'],
    ['noncentralTCDF', () => f.noncentralTCDF(1, 0, 1), 'df must be positive'],
    ['vonMisesPDF', () => f.vonMisesPDF(0, 0, -1), 'kappa must be non-negative'],
    ['normalDist', () => f.normalDist(0, -1), 'sigma must be positive'],
    ['betaDist', () => f.betaDist(0, 1), 'alpha and beta must be positive'],
    ['binomialDist', () => f.binomialDist(3, 2), 'p must be in [0, 1]'],
    ['weibullDist', () => f.weibullDist(0, 1), 'k and lambda must be positive'],
  ];
  it.each(prefixed)('%s: parameter outside the domain', (fn, thunk, domain) => {
    const error = thrownBy(thunk) as DomainError;
    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe('DOMAIN_ERROR' satisfies ErrorCode);
    expect(error.fn).toBe(fn);
    expect(error.domain).toBe(domain);
    expect(error.message).toBe(`${fn}: ${domain}`);
  });
});

describe('#1799 ParseError from the expression entry points', () => {
  const syntax: [string, Thunk, Thunk][] = [
    ['parse', () => f.parse('2 +'), () => mathjs.parse('2 +')],
    ['evaluate', () => f.evaluate('(1 + 2'), () => mathjs.evaluate('(1 + 2')],
    ['compileExpr', () => f.compileExpr('[1, 2'), () => mathjs.compile('[1, 2')],
    ['simplify', () => f.simplify('2x +'), () => mathjs.simplify('2x +')],
    ['derivative', () => f.derivative('x^', 'x'), () => mathjs.derivative('x^', 'x')],
  ];
  it.each(syntax)('%s throws a ParseError with the mathjs message and char', (_n, run, oracle) => {
    const error = thrownBy(run) as ParseError;
    const expected = thrownBy(oracle) as SyntaxError & { char: number };
    expect(expected).toBeInstanceOf(SyntaxError);
    expect(error).toBeInstanceOf(ParseError);
    expect(error).toBeInstanceOf(SyntaxError);
    expect(error.name).toBe('ParseError');
    expect(error.code).toBe('PARSE_ERROR' satisfies ErrorCode);
    expect(error.message).toBe(expected.message);
    expect(error.char).toBe(expected.char);
    expect(error.offset).toBe(expected.char - 1);
    expect(isMathError(error)).toBe(true);
  });
});
