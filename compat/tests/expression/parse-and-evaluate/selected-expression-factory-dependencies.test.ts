import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { all, create, parserDependencies } from '../../../src/index.js';

const expressionFactories = [
  'createAccessorNode',
  'createArrayNode',
  'createAssignmentNode',
  'createBlockNode',
  'createConditionalNode',
  'createConstantNode',
  'createFunctionAssignmentNode',
  'createFunctionNode',
  'createIndexNode',
  'createObjectNode',
  'createOperatorNode',
  'createParenthesisNode',
  'createParser',
  'createParserClass',
  'createRangeNode',
  'createRelationalNode',
  'createSymbolNode',
] as const;

function diagnostic(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.message];
  }
  throw new Error('Expected a missing-dependency error');
}

it.each(expressionFactories)('%s matches the selected MathJS dependency error', (name) => {
  const builtin = all[name];
  const reference = mathjs.all![name];
  const actual = create({ [name]: builtin });
  const expected = mathjs.create({ [name]: reference });
  expect(diagnostic(() => Reflect.get(actual, builtin.fn))).toEqual(
    diagnostic(() => Reflect.get(expected, builtin.fn))
  );
});

it('loads a complete selected parser bundle', () => {
  const selected = create({ parserDependencies });
  const parser = selected.parser();
  expect(parser.evaluate('17')).toBe(17);
});
