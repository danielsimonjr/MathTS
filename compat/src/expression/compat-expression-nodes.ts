/**
 * Per-instance AST node constructors bound to the compat parse/evaluate scope (#1786).
 */
import {
  createAccessorNode,
  createArrayNode,
  createAssignmentNode,
  createBlockNode,
  createConditionalNode,
  createConstantNode,
  createFunctionAssignmentNode,
  createFunctionNode,
  createIndexNode,
  createNode,
  createObjectNode,
  createOperatorNode,
  createParenthesisNode,
  createRangeNode,
  createRelationalNode,
  createSymbolNode,
  ResultSet,
} from '@danielsimonjr/mathts-expression';
import type { MathNode } from '@danielsimonjr/mathts-expression';
import type { JsonTypeTag } from '@danielsimonjr/mathts-core/internal';
import { compatExpressionView } from './compat-expression-view.js';
import { nameUndefinedFunction } from './compat-function-node-callback.js';
import { compatJsonTag } from '../serialization/json-type-key.js';

/** AST node constructors wired to one compat instance parse/compile scope (#1786). */
export type CompatExpressionNodeConstructors = Record<string, new (...args: unknown[]) => MathNode>;

type BuildNodesHost = Record<string, unknown>;

/**
 * Every compat node class is built under the mathjs policy of the expression
 * package: the mathjs 15.3.0 member-access rules and messages (`compatCustoms`).
 */
const POLICY = { compatSyntax: true } as const;

function isBounded(value: unknown): boolean {
  return Number.isFinite(Number(value));
}

/** Node methods of the expression package that mathjs 15.3.0 does not have. */
const NATIVE_ONLY_NODE_MEMBERS = ['_toMathML', 'toMathML', 'toDOT', 'toMarkdown'] as const;

/** A copy of every nested Array of `value`; the entries are the same objects. */
function copyNestedArrays(value: unknown): unknown {
  return Array.isArray(value) ? value.map(copyNestedArrays) : value;
}

/** Build node classes that resolve symbols against `scope` (mathjs `createParse(create(all))`). */
export function buildCompatExpressionNodeConstructors(
  scope: Record<string, unknown>,
  instance?: Record<string, unknown>
): CompatExpressionNodeConstructors {
  const base = compatExpressionView(scope);
  const math =
    instance === undefined
      ? base
      : new Proxy(base, {
          get(_target, key, receiver) {
            if (typeof key === 'string') {
              const live = instance[key];
              if (typeof live === 'function') return live;
            }
            return Reflect.get(base, key, receiver);
          },
          has(_target, key) {
            if (typeof key === 'string' && typeof instance[key] === 'function') return true;
            return Reflect.has(base, key);
          },
        });
  const host = (instance ?? scope) as BuildNodesHost;
  const Node = createNode({ mathWithTransform: math, ...POLICY });
  const SymbolNode = createSymbolNode({
    math,
    Node,
    Unit: host.Unit,
    ...POLICY,
  });
  const hostFn = (name: string, stub: unknown): unknown => host[name] ?? stub;
  const hostMatrix = hostFn('matrix', () => ({})) as (data: unknown[]) => {
    subset(index: unknown, value: unknown): { valueOf(): unknown[] };
  };
  // An assignment evaluates to its right-hand side, and mathjs leaves that value as it
  // was. The compat matrix `subset` reshapes an Array replacement in place (`[5, 6]`
  // becomes `[[5, 6]]`), so it gets a copy of the nested Arrays (never of the entries).
  const assignMatrix = (data: unknown[]) => {
    const target = hostMatrix(data);
    return {
      subset: (index: unknown, value: unknown) => target.subset(index, copyNestedArrays(value)),
    };
  };
  const nodes: CompatExpressionNodeConstructors = {
    Node: Node as new (...args: unknown[]) => MathNode,
    SymbolNode: SymbolNode as new (...args: unknown[]) => MathNode,
    AccessorNode: createAccessorNode({
      subset: hostFn('subset', (obj: unknown) => obj),
      Node,
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    ArrayNode: createArrayNode({ Node, ...POLICY }) as new (...args: unknown[]) => MathNode,
    AssignmentNode: createAssignmentNode({
      subset: hostFn('subset', (_obj: unknown, _idx: unknown, val: unknown) => val),
      matrix: assignMatrix,
      Node,
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    BlockNode: createBlockNode({
      ResultSet: host.ResultSet ?? ResultSet,
      Node,
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    ConditionalNode: createConditionalNode({ Node, ...POLICY }) as new (
      ...args: unknown[]
    ) => MathNode,
    ConstantNode: createConstantNode({
      Node,
      isBounded: (host.isBounded as ((v: unknown) => boolean) | undefined) ?? isBounded,
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    FunctionAssignmentNode: createFunctionAssignmentNode({
      typed: host.typed,
      Node,
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    FunctionNode: nameUndefinedFunction(
      createFunctionNode({ math, Node, SymbolNode, ...POLICY })
    ) as new (...args: unknown[]) => MathNode,
    IndexNode: createIndexNode({
      Node,
      size: hostFn('size', () => []),
      ...POLICY,
    }) as new (...args: unknown[]) => MathNode,
    ObjectNode: createObjectNode({ Node, ...POLICY }) as new (...args: unknown[]) => MathNode,
    OperatorNode: createOperatorNode({ Node, ...POLICY }) as new (...args: unknown[]) => MathNode,
    ParenthesisNode: createParenthesisNode({ Node, ...POLICY }) as new (
      ...args: unknown[]
    ) => MathNode,
    RangeNode: createRangeNode({ Node, ...POLICY }) as new (...args: unknown[]) => MathNode,
    RelationalNode: createRelationalNode({ Node, ...POLICY }) as new (
      ...args: unknown[]
    ) => MathNode,
  };
  // mathjs nodes have no MathML, DOT or Markdown output. These classes belong to one
  // compat instance, so removing the members here leaves the native classes whole.
  for (const NodeClass of Object.values(nodes)) {
    const prototype = NodeClass.prototype as Record<string, unknown>;
    for (const member of NATIVE_ONLY_NODE_MEMBERS) delete prototype[member];
    const serializer = Object.getOwnPropertyDescriptor(prototype, 'toJSON');
    if (NodeClass === nodes.Node || typeof serializer?.value !== 'function') continue;
    const toJSON = serializer.value as (this: MathNode) => JsonTypeTag;
    Object.defineProperty(prototype, 'toJSON', {
      ...serializer,
      value(this: MathNode) {
        return compatJsonTag(toJSON.call(this));
      },
    });
  }
  return nodes;
}
