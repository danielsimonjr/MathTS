/**
 * #1799: the expression parser throws the `ParseError` of core. It is a
 * `SyntaxError` whose message and `char` are the ones the parser gave before,
 * and it adds the position (`offset`, `line`, `column`) and the source text.
 */
import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { ParseError, isMathError } from '@danielsimonjr/mathts-core';
import { parse } from '../../src/index.js';

/** Run `thunk` and return what it throws. */
function thrownBy(thunk: () => unknown): unknown {
  try {
    thunk();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
}

describe('#1799 the expression parser throws ParseError', () => {
  const sources = [
    '2 +',
    '(1 + 2',
    '[1, 2',
    '{a: 1',
    '"abc',
    '2 +* 3',
    'a = ',
    'f(x, ',
    '1 ? 2',
    'x = 1\ny = (2',
  ];
  it.each(sources)('%j: message and char of mathjs 15.3.0', (source) => {
    const error = thrownBy(() => parse(source)) as ParseError;
    const oracle = thrownBy(() => mathjs.parse(source)) as SyntaxError & { char: number };
    expect(oracle).toBeInstanceOf(SyntaxError);
    expect(error).toBeInstanceOf(ParseError);
    expect(error).toBeInstanceOf(SyntaxError);
    expect(error.name).toBe('ParseError');
    expect(error.code).toBe('PARSE_ERROR');
    expect(isMathError(error)).toBe(true);
    expect(error.message).toBe(oracle.message);
    expect(error.char).toBe(oracle.char);
    expect(error.offset).toBe(oracle.char - 1);
    expect(error.expression).toBe(source);
  });

  it('gives the line and the column of the position', () => {
    const error = thrownBy(() => parse('x = 1\ny = (2')) as ParseError;
    expect(error.line).toBe(2);
    expect(error.column).toBe(7);
    expect(error.char).toBe(13);
  });

  it('an error without a position is a ParseError too', () => {
    const error = thrownBy(() => parse('1e999999')) as ParseError;
    expect(error).toBeInstanceOf(ParseError);
    expect(error.message).toBe('Numeric overflow: "1e999999" is out of IEEE-754 range');
    expect(error.offset).toBeUndefined();
    expect(error.char).toBeUndefined();
  });
});
