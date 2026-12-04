import {
  all,
  ConstantNode,
  SymbolNode,
  compile,
  create,
  evaluate,
  parse,
  parser,
  type Parser,
  type EvalFunction,
  type MapLike,
  type MathNode,
  type MathScope,
} from '@danielsimonjr/mathts-compat';

const values = new Map([['x', 2]]);
const bindings: MapLike<string, number> = {
  get: (name) => values.get(name) ?? 0,
  has: (name) => values.has(name),
  set(name, value) {
    values.set(name, value);
    return this;
  },
  keys: () => Array.from(values.keys()),
};
const scope: MathScope<number> = bindings;
const record: MathScope<number> = { x: 2 };
const node: MathNode = parse('x + 1');
const program: EvalFunction = compile('x + 1');
const fromNode: EvalFunction = node.compile();
const configured = create(all);
const stateful: Parser = parser();
stateful.set('x', 2);
stateful.evaluate(['x = 2', 'x + 1']);
evaluate('x + 1', record);
evaluate('x + 1', scope);
program.evaluate(scope);
fromNode.evaluate(scope);
node.evaluate(scope);
parse('x + 1').compile().evaluate(scope);
configured.parse('x + 1', {}).evaluate(scope);

const constant: ConstantNode<string> = new ConstantNode('a');
export const constantValue: string = constant.cloneDeep().value;
const numeric: ConstantNode = new configured.ConstantNode(1);
export const numericValue: number = numeric.clone().value;
const symbol: SymbolNode = new SymbolNode('x');
const configuredSymbol: SymbolNode = new configured.SymbolNode('y');
export const names = [symbol.name, configuredSymbol.name];
