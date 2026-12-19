import { describe, it, expect } from 'vitest';
import * as parser from '../src/index.js';

/**
 * This package re-exports the parser surface from
 * `@danielsimonjr/mathts-expression`. These tests assert that the re-exported
 * symbols are present and are the genuine MathTS factory functions (with the
 * correct factory identity), so the focused entry point can't silently drift
 * from what `expression` provides. The parser's behaviour itself is covered by
 * the expression package's own `parse`/`Parser` tests.
 */
describe('@danielsimonjr/mathts-parser re-export surface', () => {
  it('exposes the parse function factory', () => {
    expect(typeof parser.createParse).toBe('function');
    expect(parser.createParse).toHaveProperty('isFactory', true);
    expect(parser.createParse).toHaveProperty('fn', 'parse');
    expect(parser.createParse).toHaveProperty('dependencies', expect.any(Array));
  });

  it('exposes the Parser class factory', () => {
    expect(typeof parser.createParserClass).toBe('function');
    expect(parser.createParserClass).toHaveProperty('isFactory', true);
    expect(parser.createParserClass).toHaveProperty('fn', 'Parser');
  });

  it('exposes the parser() instance factory', () => {
    expect(typeof parser.createParser).toBe('function');
    expect(parser.createParser).toHaveProperty('isFactory', true);
    expect(parser.createParser).toHaveProperty('fn', 'parser');
  });

  it('exposes the AST node constructors the parser produces', () => {
    const nodeFactories = [
      parser.createNode,
      parser.createAccessorNode,
      parser.createArrayNode,
      parser.createAssignmentNode,
      parser.createBlockNode,
      parser.createConditionalNode,
      parser.createConstantNode,
      parser.createFunctionAssignmentNode,
      parser.createFunctionNode,
      parser.createIndexNode,
      parser.createObjectNode,
      parser.createOperatorNode,
      parser.createParenthesisNode,
      parser.createRangeNode,
      parser.createRelationalNode,
      parser.createSymbolNode,
    ];
    for (const f of nodeFactories) {
      expect(typeof f).toBe('function');
      expect(f).toHaveProperty('isFactory', true);
    }
  });

  it('exposes the operator/keyword metadata the parser relies on', () => {
    expect(parser.keywords instanceof Set).toBe(true);
    expect(Array.isArray(parser.properties)).toBe(true);
    expect(typeof parser.getPrecedence).toBe('function');
    expect(typeof parser.getAssociativity).toBe('function');
    expect(typeof parser.isAssociativeWith).toBe('function');
    expect(typeof parser.getOperator).toBe('function');
  });
});
