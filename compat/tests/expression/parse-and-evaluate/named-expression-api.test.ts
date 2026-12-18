import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import {
  all,
  chain,
  compile,
  create,
  evaluate,
  parse,
  Parser,
  parser,
} from '../../../src/index.js';

describe('named compatibility expression imports', () => {
  it('exposes MathJS names on expression functions', () => {
    expect(evaluate.name).toBe(oracle.evaluate.name);
    expect(compile.name).toBe(oracle.compile.name);
    expect(parser.name).toBe(oracle.parser.name);
  });

  it('exposes MathJS names on instance expression functions and compiled evaluators', () => {
    const math = create(all);
    const upstream = oracle.create(oracle.all);
    for (const name of ['evaluate', 'compile', 'parser'] as const) {
      expect(math[name].name).toBe(upstream[name].name);
    }
    expect(math.compile('1').evaluate.name).toBe(upstream.compile('1').evaluate.name);
  });

  it.each(['BigNumber', 'Parser'] as const)(
    'exposes the MathJS constructor length descriptor on instance %s',
    (name) => {
      const math = create(all);
      const upstream = oracle.create(oracle.all);
      expect(Object.getOwnPropertyDescriptor(math[name], 'length')).toEqual(
        Object.getOwnPropertyDescriptor(Reflect.get(upstream, name), 'length')
      );
    }
  );

  it('uses the default matrix, constant, and compilation behavior', () => {
    const asMatrix = (value: unknown) => (value as { valueOf(): unknown }).valueOf();
    expect(asMatrix(evaluate('[1, PI]'))).toEqual(asMatrix(oracle.evaluate('[1, PI]')));
    expect(evaluate(['x', 'x + 1'], new Map([['x', 4]]))).toEqual([4, 5]);
    expect(compile('cos(pi)').evaluate()).toBe(oracle.compile('cos(pi)').evaluate());
    expect(parse(['1', '2']).map((node) => node.evaluate())).toEqual([1, 2]);
    expect(parse.isDigit('4')).toBe(true);
    expect(parse('x+1').toString()).toBe(oracle.parse('x+1').toString());
  });

  it('constructs parsers with independent retained scopes', () => {
    const first = parser();
    const second = new Parser();
    expect(first).toBeInstanceOf(Parser);
    expect(second).toBeInstanceOf(Parser);
    first.set('x', 2);
    second.set('x', 5);
    expect(first.evaluate('x^2')).toBe(4);
    expect(second.evaluate('x^2')).toBe(25);
  });

  it('supports fluent named chains', () => {
    expect(chain(2).add(3).done()).toBe(oracle.chain(2).add(3).done());
  });
});
