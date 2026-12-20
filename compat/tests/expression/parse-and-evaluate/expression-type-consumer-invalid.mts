// Negative type fixture (Refs #2691): each INVALID line is a node constructor call the
// public compat declarations reject. `expression-type-consumer-2691.test.ts` compiles this
// file and checks that every INVALID line is reported.
import * as ast from '@danielsimonjr/mathts-compat';

const configuredAst = ast.create(ast.all);
const identifier = new ast.SymbolNode('x');
const literal = new configuredAst.ConstantNode(2);

new ast.IndexNode([1]); // INVALID: An index requires expression nodes.
new ast.AccessorNode(identifier, literal); // INVALID: Access requires an index.
new configuredAst.AssignmentNode(identifier, 2); // INVALID: A scalar cannot be assigned as a node.
new ast.BlockNode([{ node: identifier, visible: 'yes' }]); // INVALID: Block visibility is boolean.
new configuredAst.ConditionalNode(identifier, literal, false); // INVALID: Conditional branches must be expressions.
new ast.FunctionAssignmentNode('f', ['x'], 'x'); // INVALID: The function body must be an expression.
new configuredAst.ObjectNode({ x: 2 }); // INVALID: Object property values must be expressions.
