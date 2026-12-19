import {
  isAccessorNode,
  isArrayNode,
  isConstantNode,
  isFunctionNode,
  isIndexNode,
  isObjectNode,
  isOperatorNode,
} from './simplify/guards.js';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { getOperator, type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { createUtil } from './simplifyUtil.js';
import type { MathNode } from './node-types.js';

type ScalarFn = (...args: unknown[]) => unknown;
type NodeCtor1 = new (a: MathNode) => MathNode;
type OperatorNodeCtor = new (
  op: string,
  fn: string,
  args: MathNode[],
  implicit?: boolean
) => MathNode;
type FunctionNodeCtor = new (fn: MathNode | string, args: MathNode[]) => MathNode;
type ConstantNodeCtor = new (value: unknown) => MathNode;
type ArrayNodeCtor = new (items: MathNode[]) => MathNode;
type AccessorNodeCtor = new (object: MathNode, index: MathNode) => MathNode;
type IndexNodeCtor = new (dimensions: MathNode[]) => MathNode;
type ObjectNodeCtor = new (properties: Record<string, MathNode>) => MathNode;
type SymbolNodeCtor = new (name: string) => MathNode;

const name = 'simplifyCore';
const dependencies = [
  'typed',
  'parse',
  'equal',
  'isZero',
  'add',
  'subtract',
  'multiply',
  'divide',
  'pow',
  'AccessorNode',
  'ArrayNode',
  'ConstantNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'SymbolNode',
];

export const createSimplifyCore = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    parse: _parse,
    equal,
    isZero,
    add: _add,
    subtract: _subtract,
    multiply: _multiply,
    divide: _divide,
    pow: _pow,
    AccessorNode,
    ArrayNode,
    ConstantNode,
    FunctionNode,
    IndexNode,
    ObjectNode,
    OperatorNode,
    ParenthesisNode: _ParenthesisNode,
    SymbolNode,
  }: {
    typed: TypedFunction;
    parse: (expr: string) => MathNode;
    equal: (a: unknown, b: unknown) => boolean;
    isZero: (x: unknown) => boolean;
    add: ScalarFn;
    subtract: ScalarFn;
    multiply: ScalarFn;
    divide: ScalarFn;
    pow: ScalarFn;
    AccessorNode: AccessorNodeCtor;
    ArrayNode: ArrayNodeCtor;
    ConstantNode: ConstantNodeCtor;
    FunctionNode: FunctionNodeCtor;
    IndexNode: IndexNodeCtor;
    ObjectNode: ObjectNodeCtor;
    OperatorNode: OperatorNodeCtor;
    ParenthesisNode: NodeCtor1;
    SymbolNode: SymbolNodeCtor;
  }) => {
    const node0 = new ConstantNode(0);
    const node1 = new ConstantNode(1);
    const nodeT = new ConstantNode(true);
    const nodeF = new ConstantNode(false);
    // test if a node will always have a boolean value (true/false)
    // not sure if this list is complete
    function isAlwaysBoolean(node: MathNode): boolean {
      return isOperatorNode(node) && ['and', 'not', 'or'].includes(node.op);
    }

    const { hasProperty, isCommutative } = createUtil({
      FunctionNode,
      OperatorNode,
      SymbolNode,
    });
    /**
     * simplifyCore() performs single pass simplification suitable for
     * applications requiring ultimate performance. To roughly summarize,
     * it handles cases along the lines of simplifyConstant() but where
     * knowledge of a single argument is sufficient to determine the value.
     * In contrast, simplify() extends simplifyCore() with additional passes
     * to provide deeper simplification (such as gathering like terms).
     *
     * Specifically, simplifyCore:
     *
     * * Converts all function calls with operator equivalents to their
     *   operator forms.
     * * Removes operators or function calls that are guaranteed to have no
     *   effect (such as unary '+').
     * * Removes double unary '-', '~', and 'not'
     * * Eliminates addition/subtraction of 0 and multiplication/division/powers
     *   by 1 or 0.
     * * Converts addition of a negation into subtraction.
     * * Eliminates logical operations with constant true or false leading
     *   arguments.
     * * Puts constants on the left of a product, if multiplication is
     *   considered commutative by the options (which is the default)
     *
     * Syntax:
     *
     *     math.simplifyCore(expr)
     *     math.simplifyCore(expr, options)
     *
     * Examples:
     *
     *     const f = math.parse('2 * 1 * x ^ (1 - 0)')
     *     math.simplifyCore(f)                          // Node "2 * x"
     *     math.simplify('2 * 1 * x ^ (1 - 0)', [math.simplifyCore]) // Node "2 * x"
     *
     * See also:
     *
     *     simplify, simplifyConstant, resolve, derivative
     *
     * @param {Node | string} nodeToSimplify
     *     The expression to be simplified
     * @param {Object} options
     *     Simplification options, as per simplify()
     * @return {Node} Returns expression with basic simplifications applied
     */
    function _simplifyCore(
      nodeToSimplify: MathNode,
      options: {
        context?: Record<string, Record<string, boolean>>;
        onRetainedRadical?: () => void;
      } = {}
    ): MathNode {
      const context = options ? options.context : undefined;
      if (hasProperty(nodeToSimplify, 'trivial', context)) {
        // This node does nothing if it has only one argument, so if so,
        // return that argument simplified
        if (isFunctionNode(nodeToSimplify) && nodeToSimplify.args.length === 1) {
          return _simplifyCore(nodeToSimplify.args[0], options);
        }
        // For other node types, we try the generic methods
        // Only record the first child here. Simplifying it inside the loop
        // would do the work a second time for every node with two children
        // (the binary branch below simplifies both), which doubles the cost
        // at each level of a left-nested sum or product: 2^depth (#1794).
        const children: MathNode[] = [];
        nodeToSimplify.forEach((c: MathNode) => {
          if (children.length < 2) children.push(c);
        });
        if (children.length === 1) {
          return _simplifyCore(children[0], options);
        }
      }
      let node: MathNode = nodeToSimplify;
      if (isFunctionNode(node)) {
        const fnode = node;
        if (options.onRetainedRadical && fnode.name === 'sqrt' && fnode.args.length === 1) {
          const base = _simplifyCore(fnode.args[0], options);
          const value = isConstantNode(base) ? base.value : undefined;
          // Normalize literal real roots to the same AST as a fractional power
          // before collecting powers. Do not apply real identities to complex roots.
          if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
            return new OperatorNode('^', 'pow', [
              base,
              new OperatorNode('/', 'divide', [node1, new ConstantNode(2)]),
            ]);
          }
        }
        const op = getOperator(fnode.name);
        if (op) {
          // Replace FunctionNode with a new OperatorNode
          if (fnode.args.length > 2 && hasProperty(node, 'associative', context)) {
            // unflatten into binary operations since that's what simplifyCore handles
            while (fnode.args.length > 2) {
              const last = fnode.args.pop()!;
              const seclast = fnode.args.pop()!;
              fnode.args.push(new OperatorNode(op, fnode.name, [last, seclast]));
            }
          }
          node = new OperatorNode(op, fnode.name, fnode.args);
        } else {
          return new FunctionNode(
            _simplifyCore(fnode.fn),
            fnode.args.map((n: MathNode) => _simplifyCore(n, options))
          );
        }
      }
      if (isOperatorNode(node) && node.isUnary()) {
        const a0 = _simplifyCore(node.args[0], options);

        if (node.op === '~') {
          // bitwise not
          if (isOperatorNode(a0) && a0.isUnary() && a0.op === '~') {
            return a0.args[0];
          }
        }
        if (node.op === 'not') {
          // logical not
          if (isOperatorNode(a0) && a0.isUnary() && a0.op === 'not') {
            // Has the effect of turning the argument into a boolean
            // So can only eliminate the double negation if
            // the inside is already boolean
            if (isAlwaysBoolean(a0.args[0])) {
              return a0.args[0];
            }
          }
        }
        if (node.op === '-' && isOperatorNode(a0) && a0.isBinary() && a0.fn === 'subtract') {
          // Continue with the binary subtraction in reverse order.
          node = new OperatorNode('-', 'subtract', [a0.args[1], a0.args[0]]);
        } else {
          if (node.op === '-' && isOperatorNode(a0) && a0.isUnary() && a0.op === '-') {
            return a0.args[0];
          }
          return new OperatorNode(node.op, node.fn, [a0]);
        }
      }
      if (isOperatorNode(node) && node.isBinary()) {
        const a0 = _simplifyCore(node.args[0], options);
        let a1 = _simplifyCore(node.args[1], options);

        let { op, fn } = node;
        if (op === '+') {
          if (isConstantNode(a0) && isZero(a0.value)) {
            return a1;
          }
          if (isConstantNode(a1) && isZero(a1.value)) {
            return a0;
          }
          if (isOperatorNode(a1) && a1.isUnary() && a1.op === '-') {
            a1 = a1.args[0];
            op = '-';
            fn = 'subtract';
          }
        }
        if (op === '-') {
          if (isOperatorNode(a1) && a1.isUnary() && a1.op === '-') {
            return _simplifyCore(new OperatorNode('+', 'add', [a0, a1.args[0]]), options);
          }
          if (isConstantNode(a0) && isZero(a0.value)) {
            return _simplifyCore(new OperatorNode('-', 'unaryMinus', [a1]));
          }
          if (isConstantNode(a1) && isZero(a1.value)) {
            return a0;
          }
          return new OperatorNode(op, fn, [a0, a1]);
        }
        if (op === '*') {
          if (isConstantNode(a0)) {
            if (isZero(a0.value)) {
              return node0;
            } else if (equal(a0.value, 1)) {
              return a1;
            }
          }
          if (isConstantNode(a1)) {
            if (isZero(a1.value)) {
              return node0;
            } else if (equal(a1.value, 1)) {
              return a0;
            }
            if (isCommutative(node, context)) {
              return new OperatorNode(op, fn, [a1, a0], node.implicit); // constants on left
            }
          }
          return new OperatorNode(op, fn, [a0, a1], node.implicit);
        }
        if (op === '/') {
          if (isConstantNode(a0) && isZero(a0.value)) {
            return node0;
          }
          if (isConstantNode(a1) && equal(a1.value, 1)) {
            return a0;
          }
          return new OperatorNode(op, fn, [a0, a1]);
        }
        if (op === '^') {
          if (isConstantNode(a1)) {
            if (isZero(a1.value)) {
              return node1;
            } else if (equal(a1.value, 1)) {
              return a0;
            }
          }
        }
        if (op === 'and') {
          if (isConstantNode(a0)) {
            if (a0.value) {
              if (isAlwaysBoolean(a1)) return a1;
              if (isConstantNode(a1)) {
                return a1.value ? nodeT : nodeF;
              }
            } else {
              return nodeF;
            }
          }
          if (isConstantNode(a1)) {
            if (a1.value) {
              if (isAlwaysBoolean(a0)) return a0;
            } else {
              return nodeF;
            }
          }
        }
        if (op === 'or') {
          if (isConstantNode(a0)) {
            if (a0.value) {
              return nodeT;
            } else {
              if (isAlwaysBoolean(a1)) return a1;
            }
          }
          if (isConstantNode(a1)) {
            if (a1.value) {
              return nodeT;
            } else {
              if (isAlwaysBoolean(a0)) return a0;
            }
          }
        }
        return new OperatorNode(op, fn, [a0, a1]);
      }
      if (isOperatorNode(node)) {
        return new OperatorNode(
          node.op,
          node.fn,
          node.args.map((a: MathNode) => _simplifyCore(a, options))
        );
      }
      if (isArrayNode(node)) {
        return new ArrayNode(node.items.map((n: MathNode) => _simplifyCore(n, options)));
      }
      if (isAccessorNode(node)) {
        return new AccessorNode(
          _simplifyCore(node.object, options),
          _simplifyCore(node.index, options)
        );
      }
      if (isIndexNode(node)) {
        return new IndexNode(node.dimensions.map((n: MathNode) => _simplifyCore(n, options)));
      }
      if (isObjectNode(node)) {
        const newProps: Record<string, MathNode> = {};
        for (const prop in node.properties) {
          newProps[prop] = _simplifyCore(node.properties[prop], options);
        }
        return new ObjectNode(newProps);
      }
      // cannot simplify
      return node;
    }

    return typed(name, { Node: _simplifyCore, 'Node,Object': _simplifyCore });
  }
);
