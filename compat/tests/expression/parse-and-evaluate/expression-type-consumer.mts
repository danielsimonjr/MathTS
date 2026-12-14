import * as ast from '@danielsimonjr/mathts-compat';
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
const configuredAst = ast.create(ast.all);
const identifier = new ast.SymbolNode('x');
const literal = new configuredAst.ConstantNode(2);
const dimensions = new ast.IndexNode([literal], false);
const access = new configuredAst.AccessorNode(identifier, dimensions);
const assignment = new ast.AssignmentNode(access, dimensions, literal);
const block = new configuredAst.BlockNode([{ node: identifier }]);
const conditional = new ast.ConditionalNode(identifier, literal, identifier);
const definition = new configuredAst.FunctionAssignmentNode('f', ['x'], literal);
const obj = new ast.ObjectNode({ x: identifier });
const dimValue: number = dimensions.dimensions[0].value;
const accessorName: string = access.object.name;
const assignmentValue: number = assignment.value.value;
const bodyValue: number = definition.expr.value;
const propertyName: string = obj.properties.x.name;
// @ts-expect-error An index requires expression nodes.
new ast.IndexNode([1]);
// @ts-expect-error Access requires an index.
new ast.AccessorNode(identifier, literal);
// @ts-expect-error A scalar cannot be assigned as a node.
new configuredAst.AssignmentNode(identifier, 2);
// @ts-expect-error Block visibility is boolean.
new ast.BlockNode([{ node: identifier, visible: 'yes' }]);
// @ts-expect-error Conditional branches must be expressions.
new configuredAst.ConditionalNode(identifier, literal, false);
// @ts-expect-error The function body must be an expression.
new ast.FunctionAssignmentNode('f', ['x'], 'x');
// @ts-expect-error Object property values must be expressions.
new configuredAst.ObjectNode({ x: 2 });
export const compoundChildren = [dimValue, accessorName, assignmentValue, bodyValue, propertyName];
export const blockChildName: string = block.blocks[0].node.name;
export const conditionalChildValue: number = conditional.trueExpr.value;

export function compoundChild(value: unknown): ast.MathNode | undefined {
  if (ast.isAccessorNode(value)) return value.object;
  if (configuredAst.isAssignmentNode(value)) return value.value;
  if (ast.isBlockNode(value)) return value.blocks[0]?.node;
  if (configuredAst.isConditionalNode(value)) return value.trueExpr;
  if (ast.isFunctionAssignmentNode(value)) return value.expr;
  if (configuredAst.isIndexNode(value)) return value.dimensions[0];
  if (ast.isObjectNode(value)) return value.properties.x;
}

const fallbackMath = create(all);
fallbackMath.SymbolNode.onUndefinedSymbol = (name) => (name === 'missing' ? null : name);
fallbackMath.FunctionNode.onUndefinedFunction = (name) => () => name.length;

const taggedConstant = Object.assign(new ast.ConstantNode(1), { custom: true });
export const clonedNumber: number = ast.clone(taggedConstant).value;
const cloneMath = ast.create(ast.all);
export const clonedText: string = cloneMath.clone(new cloneMath.ConstantNode('x')).value;
// @ts-expect-error Cloning a constant reconstructs the node without extra own properties.
export const missingCloneProperty = ast.clone(taggedConstant).custom;
