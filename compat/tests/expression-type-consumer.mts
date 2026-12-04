import {
  all,
  ArrayNode,
  ConstantNode,
  isArrayNode,
  isNode,
  isSymbolNode,
  OperatorNode,
  ParenthesisNode,
  RangeNode,
  isRangeNode,
  isResultSet,
  type OperatorNodeMap,
  type OperatorNodeFn,
  type OperatorNodeOp,
  SymbolNode,
  chain,
  compile,
  complex,
  create,
  evaluate,
  derivative,
  resolve,
  parse,
  parser,
  polynomialRoot,
  type Parser,
  type EvalFunction,
  type MapLike,
  type MathNode,
  type MathNodeCommon,
  type SimplifyRule,
  simplify,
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

const operator: OperatorNodeMap['add'] = '+';
const fn: OperatorNodeFn = 'add';
const addition = new OperatorNode(operator, fn, [numeric, symbol]);
const negation = new configured.OperatorNode('-', 'unaryMinus', [addition]);
export const typedOperator: OperatorNode<'+', 'add', [ConstantNode, SymbolNode]> =
  negation.cloneDeep().args[0];
export const operatorName: OperatorNodeOp = addition.op;
export const operandName: string = typedOperator.args[1].name;

const interval: RangeNode<ConstantNode, SymbolNode, ConstantNode> = new RangeNode(
  numeric,
  symbol,
  numeric
);
const grouped = new configured.ParenthesisNode(interval);
export const groupedRange: ParenthesisNode<typeof interval> = grouped.cloneDeep();
export const nullableStep: ConstantNode | null = groupedRange.content.step;
export function rangeEnd(value: unknown): MathNode | undefined {
  return configured.isParenthesisNode(value) && isRangeNode(value.content)
    ? value.content.end
    : undefined;
}

export const substituted: MathNode = resolve('x + y', { x: 2 });
export const substitutions: MathNode[] = configured.resolve([node, 'x*x'], new Map([['x', 2]]));
export const differentiated: MathNode = derivative(node, 'x', { simplify: false });
export const derivativeValue = configured.derivative('x^3 + x^2', 'x').evaluate({ x: 2 });
type PolynomialRoot = number | ReturnType<typeof complex>;
export const namedRoots: PolynomialRoot[] = polynomialRoot(2, -2, 1);
export const instanceRoots: PolynomialRoot[] = configured.polynomialRoot(complex(6, 3), 3);

const results = evaluate('1 + 1; 2 + 2;');
export const namedResultEntries: unknown[] = isResultSet(results)
  ? results.valueOf().slice(-1)
  : [];
export const configuredResultEntries: unknown[] = configured.isResultSet(results)
  ? results.valueOf()
  : [];

export const resolvedChainNode: MathNode = configured.chain('x + y').parse().resolve(record).done();
export const resolvedChainNodes: MathNode[] = chain(['x+y', '2*x']).parse().resolve().done();
export const resolvedExistingNode: MathNode = chain(node).resolve(scope).done();

export const nodeCommon: MathNodeCommon = parse('x + 0');
export const defaultRules: SimplifyRule[] = simplify.rules;
export const configuredRules: SimplifyRule[] = configured.simplify.rules;
export const localRule: SimplifyRule = {
  l: 'n + 0',
  r: 'n',
  assuming: { add: { associative: true } },
};

const arrayExpression = new ArrayNode([new ConstantNode(2), new SymbolNode('x')]);
export const firstArrayNodeChild: ConstantNode = arrayExpression.items[0];
export const secondArrayNodeChild: SymbolNode = arrayExpression.items[1];
export function arraySymbolName(value: unknown): string | undefined {
  if (!isNode(value) || !isArrayNode(value)) return;
  const child = value.items[1];
  return isSymbolNode(child) ? child.name : undefined;
}
