/**
 * #1800: every expression value serializes under the key `mathts`, and `fromJSON`
 * reads a value written under `mathts` or under the mathjs key `mathjs`.
 */
import { describe, it, expect } from 'vitest';
import { ResultSet, createHelpClass, createParserClass, parse } from '../../src/index.js';

type Tagged = Record<string, unknown>;

interface WalkableNode {
  type: string;
  toJSON(): Tagged;
  traverse(callback: (node: WalkableNode) => void): void;
}

const NODE_SOURCES: Record<string, string> = {
  AccessorNode: 'a.b',
  ArrayNode: '[1, 2]',
  AssignmentNode: 'x = 1',
  BlockNode: '1; 2',
  ConditionalNode: 'a ? 1 : 2',
  ConstantNode: '1',
  FunctionAssignmentNode: 'f(x) = x',
  FunctionNode: 'sin(x)',
  IndexNode: 'a[1]',
  ObjectNode: '{a: 1}',
  OperatorNode: '1 + 2',
  ParenthesisNode: '(1)',
  RangeNode: '1:2',
  RelationalNode: '1 < 2 < 3',
  SymbolNode: 'x',
};

describe('#1800 every expression node writes the mathts key', () => {
  for (const [type, source] of Object.entries(NODE_SOURCES)) {
    it(`${type} writes { mathts: '${type}', ... }`, () => {
      const seen: Tagged[] = [];
      (parse(source) as unknown as WalkableNode).traverse((node) => {
        if (node.type === type) seen.push(node.toJSON());
      });
      expect(seen.length).toBeGreaterThan(0);
      for (const json of seen) {
        expect(Object.keys(json)[0]).toBe('mathts');
        expect(json.mathts).toBe(type);
        expect(Object.hasOwn(json, 'mathjs')).toBe(false);
      }
    });
  }

  it('a serialized tree holds no mathjs key', () => {
    const text = JSON.stringify(parse('f(x) = a[1] + {b: 2}.b ? [1, 2] : (3:4)'));
    expect(text).toContain('"mathts":"FunctionAssignmentNode"');
    expect(text).not.toContain('"mathjs"');
  });
});

describe('#1800 Help, Parser and ResultSet', () => {
  it('ResultSet writes mathts and reads both keys', () => {
    expect(JSON.stringify(new ResultSet([1, 2]))).toBe('{"mathts":"ResultSet","entries":[1,2]}');
    expect(ResultSet.fromJSON({ mathts: 'ResultSet', entries: [1] }).entries).toEqual([1]);
    expect(ResultSet.fromJSON({ mathjs: 'ResultSet', entries: [2] }).entries).toEqual([2]);
  });

  it('Help writes mathts after the doc fields and reads both keys', () => {
    const HelpClass = createHelpClass({ evaluate: () => undefined }) as unknown as {
      new (doc: object): { toJSON(): Tagged };
      fromJSON(json: Tagged): { doc: Tagged };
    };
    expect(JSON.stringify(new HelpClass({ name: 'foo', description: 'bar' }))).toBe(
      '{"name":"foo","description":"bar","mathts":"Help"}'
    );
    for (const key of ['mathts', 'mathjs']) {
      const help = HelpClass.fromJSON({ [key]: 'Help', name: 'foo' });
      expect(help.doc).toEqual({ name: 'foo' });
    }
  });

  it('Parser writes mathts', () => {
    const ParserClass = createParserClass({
      evaluate: () => undefined,
      parse,
    }) as unknown as { new (): { toJSON(): Tagged } };
    const json = new ParserClass().toJSON();
    expect(Object.keys(json)[0]).toBe('mathts');
    expect(json).toEqual({ mathts: 'Parser', variables: {}, functions: {} });
  });
});
