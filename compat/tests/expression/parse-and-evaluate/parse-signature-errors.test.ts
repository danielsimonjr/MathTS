import { requireMembers } from '../../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '@danielsimonjr/mathts-compat';

type Handler = (...args: unknown[]) => unknown;
type Surface = {
  parse: Handler & { signatures: Record<string, Handler> };
  typed: { find(fn: Handler, signature: string): Handler };
  matrix?(data: string[]): unknown;
};

function failure(run: () => unknown) {
  try {
    run();
  } catch (error) {
    const syntax = error as SyntaxError & { char?: number };
    return [syntax.constructor, syntax.message, syntax.char, Object.keys(syntax)];
  }
  throw new Error('Expected invalid expression to throw');
}

it.each([
  ['named', compat, mathjs],
  ['full', compat.create(compat.all), mathjs.create(mathjs.all)],
  [
    'selected',
    compat.create({ parseDependencies: compat.parseDependencies }),
    mathjs.create({ parseDependencies: mathjs.parseDependencies }),
  ],
] as const)(
  'translates all direct %s parse signatures and typed lookups',
  (_kind, source, oracle) => {
    const actual = requireMembers<Surface>(source, 'parse', 'typed', 'matrix');
    const expected = requireMembers<Surface>(oracle, 'parse', 'typed', 'matrix');
    for (const key of Object.keys(expected.parse.signatures)) {
      const handler = actual.parse.signatures[key];
      expect(actual.typed.find(actual.parse, key)).toBe(handler);
      function args(surface: Surface) {
        const first = key.startsWith('Matrix')
          ? (surface.matrix ?? mathjs.matrix)(['x +'])
          : key.startsWith('Array')
            ? ['x +']
            : 'x +';
        return key.endsWith(',Object') ? [first, {}] : [first];
      }
      const reference = failure(() => expected.parse.signatures[key](...args(expected)));
      expect(failure(() => handler(...args(actual)))).toEqual(reference);
      expect(failure(() => actual.typed.find(actual.parse, key)(...args(actual)))).toEqual(
        reference
      );
    }
  }
);
