import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(parser: unknown, options: object): unknown {
  try {
    Reflect.apply(parser as (...args: unknown[]) => unknown, undefined, [options]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected parser to reject an options argument');
}

it('matches the MathJS parser factory arity and preserves policy on a separate API', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    for (const options of [{ safe: true }, { unsafe: true }]) {
      expect(errorShape(candidate.parser, options)).toEqual(errorShape(reference.parser, options));
    }
    expect(candidate.parser().evaluate('2 + 3')).toBe(reference.parser().evaluate('2 + 3'));
    const safeParser = candidate.parserWithOptions({ safe: true });
    expect(safeParser.evaluate('2 + 3')).toBe(5);
    expect(() => safeParser.evaluate('x = 2')).toThrow(/assignment expressions are disabled/);
    const shimParser = Reflect.construct(candidate.Parser, [{ safe: true }]);
    const OracleParser = Reflect.get(reference, 'Parser') as typeof candidate.Parser;
    const oracleParser = Reflect.construct(OracleParser, [{ safe: true }]);
    expect(shimParser.evaluate('x = 2')).toBe(oracleParser.evaluate('x = 2'));
  }
});
