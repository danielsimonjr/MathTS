/**
 * `FunctionNode`, `RelationalNode`, `Help` and `ResultSet` are runtime classes in
 * mathjs 15.3.0 and also names of types in its `types/index.d.ts`. Compat exported
 * only the value, so `import type { Help }` failed with TS2749. Each export now
 * merges a type over the native class. `tsc -p compat/tsconfig.test.json` locks
 * the types; the runtime half compares the same calls with pinned mathjs.
 * Refs #2484, Refs #1855.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import {
  ConstantNode,
  FunctionNode,
  Help,
  RelationalNode,
  ResultSet,
  SymbolNode,
  evaluate,
  help,
  isFunctionNode,
  isHelp,
  isRelationalNode,
  isResultSet,
} from '../../src/index.js';

describe('#2484 value and type merges', () => {
  it('constructs a FunctionNode typed by its callee and arguments', () => {
    const call: FunctionNode<SymbolNode, [ConstantNode]> = new FunctionNode(new SymbolNode('sin'), [
      new ConstantNode(1),
    ]);
    const byName: FunctionNode = new FunctionNode('sin', [new ConstantNode(1)]);
    const oracle = new mathjs.FunctionNode('sin', [new mathjs.ConstantNode(1)]);
    expect(isFunctionNode(call)).toBe(true);
    expect(call.fn.name).toBe('sin');
    expect(byName.fn.toString()).toBe(oracle.fn.toString());
    expect(byName.type).toBe(oracle.type);
    expect(byName.toString()).toBe(oracle.toString());
  });

  it('constructs a RelationalNode typed by its parameters', () => {
    const node: RelationalNode<[ConstantNode, SymbolNode]> = new RelationalNode(
      ['smaller'],
      [new ConstantNode(1), new SymbolNode('x')]
    );
    const oracle = new mathjs.RelationalNode(
      ['smaller'],
      [new mathjs.ConstantNode(1), new mathjs.SymbolNode('x')]
    );
    expect(isRelationalNode(node)).toBe(true);
    expect(node.conditionals).toEqual(oracle.conditionals);
    expect(node.params[1].name).toBe('x');
    expect(node.toString()).toBe(oracle.toString());
  });

  it('types the help result as Help', () => {
    const doc: Help = help('sin');
    expect(isHelp(doc)).toBe(true);
    expect(doc).toBeInstanceOf(Help);
    expect(doc.toString()).toBe(String(mathjs.evaluate('help(sin)')));
  });

  it('types a ResultSet and its entries', () => {
    const results: ResultSet = new ResultSet([2]);
    expect(isResultSet(results)).toBe(true);
    expect(results.valueOf()).toEqual(mathjs.evaluate('1; 2').valueOf());
    const blocks: unknown = evaluate('1; 2');
    expect(isResultSet(blocks) ? blocks.entries : undefined).toEqual(
      mathjs.evaluate('1; 2').entries
    );
  });
});
