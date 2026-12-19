import {
  isNode,
  isAccessorNode,
  isParenthesisNode,
  type AccessorNode,
  type FunctionNode,
  type OperatorNode,
  type ParenthesisNode,
  isConstantNode,
  isSymbolNode,
  isOperatorNode,
  isFunctionNode,
} from '../guards/is.js';
import { escapeMathML } from './serialization/mathml.js';

import { keywords } from '../parsing/keywords.js';
import { deepStrictEqual, createMap } from '@danielsimonjr/mathts-core/internal';
import { factory } from '../factory/factory.js';
import { markMathjsPolicyNode } from '../sandbox/customs.js';
import { getDefaultMathScope } from '../evaluator/default-math-scope.js';

// Type definitions
type Scope = Map<string, unknown>;

/**
 * The object that `Node.compile` returns.
 * Call `evaluate` to get the value of the compiled node.
 */
export interface CompiledExpression {
  evaluate: (scope?: Record<string, unknown>) => unknown;
}

type CompileFunction = (scope: Scope, args: Record<string, unknown>, context: unknown) => unknown;

/**
 * Options for `toString`, `toTex` and `toHTML` of a node.
 * `handler` is a custom function, or a map from node type to a custom function.
 * A handler that returns `undefined` falls back to the default output for that node.
 * `parenthesis` sets the parenthesis rule. `implicit` sets how implicit multiplication shows.
 * The index signature allows other keys.
 */
export interface StringOptions {
  handler?:
    | ((node: MathNode, options?: StringOptions) => string | undefined)
    | Record<string, (node: MathNode, options?: StringOptions) => string | undefined>;
  parenthesis?: 'keep' | 'auto' | 'all';
  implicit?: 'hide' | 'show';
  [key: string]: unknown;
}

interface Dependencies {
  mathWithTransform: Record<string, unknown>;
}

const parsedNodeScopes = new WeakMap<MathNode, Record<string, unknown>>();

/** Bind a parsed node whose constructor is shared across runtime math scopes. */
export function bindParsedNodeScope(node: MathNode, math: Record<string, unknown>): void {
  parsedNodeScopes.set(node, math);
}

const name = 'Node';
const dependencies = ['mathWithTransform'];

export const createNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ mathWithTransform }: Dependencies, supplied) => {
    /**
     * Validate the symbol names of a scope.
     * Throws an error when the scope contains an illegal symbol.
     * @param scope
     */
    function _validateScope(scope: Scope): void {
      for (const symbol of [...keywords]) {
        if (scope.has(symbol)) {
          throw new Error(
            'Scope contains an illegal symbol, "' + symbol + '" is a reserved keyword'
          );
        }
      }
    }

    /**
     * Escape a label for safe embedding inside a DOT `label="..."` attribute.
     * @param s
     */
    function dotEscape(s: string): string {
      return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
    }

    /**
     * Build the (unescaped) DOT label for a single AST node: its type, plus
     * the defining value/name for leaf-ish node kinds.
     * @param node
     */
    function dotNodeLabel(node: Node): string {
      const t = node.type;
      if (isConstantNode(node)) return `${t}: ${String(node.value)}`;
      if (isSymbolNode(node)) return `${t}: ${node.name}`;
      if (isOperatorNode(node)) return `${t}: ${node.op}`;
      if (isFunctionNode(node)) return `${t}: ${node.name}`;
      return t;
    }

    class Node {
      get type(): string {
        return 'Node';
      }
      get isNode(): boolean {
        return true;
      }

      /**
       * Evaluate the node
       * @param scope - Optional. Scope to read/write variables
       * @returns Returns the result
       */
      evaluate(scope?: Record<string, unknown>): unknown {
        return this.compile().evaluate(scope);
      }

      /**
       * Compile the node into an optimized, evauatable JavaScript function
       * @returns object
       *                Returns an object with a function 'evaluate',
       *                which can be invoked as expr.evaluate([scope: Object]),
       *                where scope is an optional object with
       *                variables.
       */
      compile(): CompiledExpression {
        const expr = this._compile(parsedNodeScopes.get(this) ?? mathWithTransform, {});
        const args: Record<string, unknown> = {};
        const context: unknown = null;

        function evaluate(scope?: Record<string, unknown>): unknown {
          const s = createMap(scope);
          _validateScope(s);
          return expr(s, args, context);
        }

        return {
          evaluate,
        };
      }

      /**
       * Compile a node into a JavaScript function.
       * This basically pre-calculates as much as possible and only leaves open
       * calculations which depend on a dynamic scope with variables.
       * @param _math - Math.js namespace with functions and constants.
       * @param _argNames - An object with argument names as key and `true`
       *                          as value. Used in the SymbolNode to optimize
       *                          for arguments from user assigned functions
       *                          (see FunctionAssignmentNode) or special symbols
       *                          like `end` (see IndexNode).
       * @returns Returns a function which can be called like:
       *                        evalNode(scope: Object, args: Object, context: *)
       */
      _compile(
        _math: Record<string, unknown>,
        _argNames: Record<string, boolean>
      ): CompileFunction {
        throw new Error('Method _compile must be implemented by type ' + this.type);
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param _callback
       */
      forEach(_callback: (child: Node, path: string, parent: Node) => void): void {
        // must be implemented by each of the Node implementations
        throw new Error('Cannot run forEach on a Node interface');
      }

      /**
       * Create a new Node whose children are the results of calling the
       * provided callback function for each child of the original node.
       * @param _callback
       * @returns Returns a transformed copy of the node
       */
      map(_callback: (child: Node, path: string, parent: Node) => Node): Node {
        // must be implemented by each of the Node implementations
        throw new Error('Cannot run map on a Node interface');
      }

      /**
       * Validate whether an object is a Node, for use with map
       * @param node
       * @returns Returns the input if it's a node, else throws an Error
       * @protected
       */
      _ifNode(node: unknown): Node {
        if (!isNode(node)) {
          throw new TypeError('Callback function must return a Node');
        }
        return node as Node;
      }

      /**
       * Recursively traverse all nodes in a node tree. Executes given callback for
       * this node and each of its child nodes.
       * @param callback
       *          A callback called for every node in the node tree.
       */
      traverse(callback: (node: Node, path: string | null, parent: Node | null) => void): void {
        // execute callback for itself
        callback(this, null, null);

        // recursively traverse over all children of a node
        function _traverse(
          node: Node,
          callback: (node: Node, path: string | null, parent: Node | null) => void
        ): void {
          node.forEach(function (child: Node, path: string, parent: Node) {
            callback(child, path, parent);
            _traverse(child, callback);
          });
        }

        _traverse(this, callback);
      }

      /**
       * Recursively transform a node tree via a transform function.
       *
       * For example, to replace all nodes of type SymbolNode having name 'x' with
       * a ConstantNode with value 2:
       *
       *     const res = Node.transform(function (node, path, parent) {
       *       if (node && node.isSymbolNode) && (node.name === 'x')) {
       *         return new ConstantNode(2)
       *       }
       *       else {
       *         return node
       *       }
       *     })
       *
       * @param callback
       *          A mapping function accepting a node, and returning
       *          a replacement for the node or the original node. The "signature"
       *          of the callback must be:
       *          callback(node: Node, index: string, parent: Node) : Node
       * @returns Returns the original node or its replacement
       */
      transform(callback: (node: Node, path: string | null, parent: Node | null) => Node): Node {
        function _transform(child: Node, path: string | null, parent: Node | null): Node {
          const replacement = callback(child, path, parent);

          if (replacement !== child) {
            // stop iterating when the node is replaced
            return replacement;
          }

          return child.map(_transform);
        }

        return _transform(this, null, null);
      }

      /**
       * Find any node in the node tree matching given filter function. For
       * example, to find all nodes of type SymbolNode having name 'x':
       *
       *     const results = Node.filter(function (node) {
       *       return (node && node.isSymbolNode) && (node.name === 'x')
       *     })
       *
       * @param callback
       *            A test function returning true when a node matches, and false
       *            otherwise. Function signature:
       *            callback(node: Node, index: string, parent: Node) : boolean
       * @returns nodes
       *            An array with nodes matching given filter criteria
       */
      filter(callback: (node: Node, path: string | null, parent: Node | null) => boolean): Node[] {
        const nodes: Node[] = [];

        this.traverse(function (node: Node, path: string | null, parent: Node | null) {
          if (callback(node, path, parent)) {
            nodes.push(node);
          }
        });

        return nodes;
      }

      /**
       * Create a shallow clone of this node
       */
      clone(): Node {
        // must be implemented by each of the Node implementations
        throw new Error('Cannot clone a Node interface');
      }

      /**
       * Create a deep clone of this node
       */
      cloneDeep(): Node {
        return this.map(function (node: Node): Node {
          return node.cloneDeep();
        });
      }

      /**
       * Deep compare this node with another node.
       * @param other
       * @returns Returns true when both nodes are of the same type and
       *                   contain the same values (as do their childs)
       */
      equals(other: Node | null | undefined): boolean {
        return other ? this.type === other.type && deepStrictEqual(this, other) : false;
      }

      /**
       * Get string representation. (wrapper function)
       *
       * This function can get an object of the following form:
       * {
       *    handler: //This can be a callback function of the form
       *             // "function callback(node, options)"or
       *             // a map that maps function names (used in FunctionNodes)
       *             // to callbacks
       *    parenthesis: "keep" //the parenthesis option (This is optional)
       * }
       *
       * @param options - Optional.
       */
      toString(options?: StringOptions): string {
        const customString = this._getCustomString(options);

        if (typeof customString !== 'undefined') {
          return customString;
        }

        return this._toString(options);
      }

      /**
       * Internal function to generate the string output.
       * This has to be implemented by every Node
       *
       * @throws Error
       */
      _toString(_options?: StringOptions): string {
        // must be implemented by each of the Node implementations
        throw new Error('_toString not implemented for ' + this.type);
      }

      /**
       * Get a JSON representation of the node
       * Both .toJSON() and the static .fromJSON(json) should be implemented by all
       * implementations of Node
       */
      toJSON(): Record<string, unknown> {
        throw new Error('Cannot serialize object: toJSON not implemented by ' + this.type);
      }

      /**
       * Get HTML representation. (wrapper function)
       *
       * This function can get an object of the following form:
       * {
       *    handler: //This can be a callback function of the form
       *             // "function callback(node, options)" or
       *             // a map that maps function names (used in FunctionNodes)
       *             // to callbacks
       *    parenthesis: "keep" //the parenthesis option (This is optional)
       * }
       *
       * @param options - Optional.
       */
      toHTML(options?: StringOptions): string {
        const customString = this._getCustomString(options);

        if (typeof customString !== 'undefined') {
          return customString;
        }

        return this._toHTML(options);
      }

      /**
       * Internal function to generate the HTML output.
       * This has to be implemented by every Node
       *
       * @throws Error
       */
      _toHTML(_options?: StringOptions): string {
        // must be implemented by each of the Node implementations
        throw new Error('_toHTML not implemented for ' + this.type);
      }

      /**
       * Get LaTeX representation. (wrapper function)
       *
       * This function can get an object of the following form:
       * {
       *    handler: //This can be a callback function of the form
       *             // "function callback(node, options)"or
       *             // a map that maps function names (used in FunctionNodes)
       *             // to callbacks
       *    parenthesis: "keep" //the parenthesis option (This is optional)
       * }
       *
       * @param options - Optional.
       */
      toTex(options?: StringOptions): string {
        const customString = this._getCustomString(options);

        if (typeof customString !== 'undefined') {
          return customString;
        }

        return this._toTex(options);
      }

      /**
       * Render this node as Markdown-embeddable math. Display (block) math by
       * default (`$$…$$`), inline (`$…$`) when `options.inline` is true. Thin
       * wrapper over toTex(); adds no failure mode beyond toTex's own.
       * @param options - Optional.
       */
      toMarkdown(options?: { inline?: boolean } & StringOptions): string {
        const tex = this.toTex(options);
        return options?.inline ? '$' + tex + '$' : '$$\n' + tex + '\n$$';
      }

      /**
       * Render the AST subtree rooted at this node as a Graphviz digraph: one
       * DOT node per AST node (label = node type + a value for leaves), with
       * parent→child edges. Never throws.
       * @param options - Optional.
       */
      toDOT(options?: { name?: string }): string {
        const ids = new Map<Node, string>();
        const nodes: string[] = [];
        const edges: string[] = [];
        let counter = 0;
        this.traverse((node: Node, _path: string | null, parent: Node | null) => {
          const id = 'n' + counter++;
          ids.set(node, id);
          nodes.push(`  ${id} [label="${dotEscape(dotNodeLabel(node))}"];`);
          if (parent) {
            const pid = ids.get(parent);
            if (pid) edges.push(`  ${pid} -> ${id};`);
          }
        });
        const name = options?.name ?? 'AST';
        return `digraph ${name} {\n${nodes.concat(edges).join('\n')}\n}`;
      }

      /**
       * Render this node to a MathML fragment (the MathML analog of `toTex`).
       * Like `toTex`, this returns the body — wrap it in a `<math>` element with
       * `mathMLDocument(node)` to render. Never throws: a failing node degrades
       * to an escaped `<merror>` fragment.
       */
      toMathML(): string {
        try {
          return this._toMathML();
        } catch {
          return '<merror><mtext>render error</mtext></merror>';
        }
      }

      /**
       * Internal MathML generator. Overridden by the node types that render as
       * typeset math; the base falls back to escaped text (best-effort display),
       * rather than throwing like `_toTex`, so unhandled nodes degrade gracefully.
       */
      _toMathML(): string {
        return `<mtext>${escapeMathML(this._toString())}</mtext>`;
      }

      /**
       * Internal function to generate the LaTeX output.
       * This has to be implemented by every Node
       *
       * @param _options - Optional.
       * @throws Error
       */
      _toTex(_options?: StringOptions): string {
        // must be implemented by each of the Node implementations
        throw new Error('_toTex not implemented for ' + this.type);
      }

      /**
       * Helper used by `to...` functions.
       */
      _getCustomString(options?: StringOptions): string | undefined {
        if (options && typeof options === 'object') {
          switch (typeof options.handler) {
            case 'object':
            case 'undefined':
              return;
            case 'function':
              return options.handler(this, options);
            default:
              throw new TypeError('Object or function expected as callback');
          }
        }
        return undefined;
      }

      /**
       * Get identifier.
       */
      getIdentifier(): string {
        return this.type;
      }

      /**
       * Get the content of the current Node.
       * @returns node
       **/
      getContent(): Node {
        return this;
      }
    }

    if (supplied?.compatSyntax === true) markMathjsPolicyNode(Node);
    return Node;
  },
  { isClass: true, isNode: true },
  (_supplied, missing) =>
    missing.includes('mathWithTransform') ? { mathWithTransform: getDefaultMathScope() } : {}
);

// Export the Node type for use in other modules
/**
 * The instance type of the `Node` class that `createNode` makes.
 */
export type MathNode = InstanceType<ReturnType<typeof createNode>>;

/**
 * Map each entry in a node's child array through a callback, using `parent._ifNode`
 * so invalid callback results throw the same `TypeError` as the node `map` methods.
 * Used by `IndexNode`, `OperatorNode`, `FunctionNode`, and `ArrayNode` (not exported
 * from the package barrel).
 *
 * @param parent - Node instance supplying `_ifNode`
 * @param children - Child nodes to map (not mutated)
 * @param pathPrefix - Path segment before the index, e.g. `'dimensions'` or `'args'`
 * @param callback - Receives each child, full path (`prefix + '[' + i + ']'`), and parent
 * @returns New array of mapped child nodes
 */
export function mapChildArray<P extends { _ifNode(node: unknown): MathNode }>(
  parent: P,
  children: readonly MathNode[],
  pathPrefix: string,
  callback: (child: MathNode, path: string, parent: P) => MathNode
): MathNode[] {
  const out: MathNode[] = [];
  for (let i = 0; i < children.length; i++) {
    out[i] = parent._ifNode(callback(children[i], pathPrefix + '[' + i + ']', parent));
  }
  return out;
}

/** Narrow a parsed OperatorNode and retain the base type of its children. */
export function isOperatorTree(node: MathNode): node is MathNode & OperatorNode<MathNode> {
  return isOperatorNode(node);
}

/** Narrow a parsed ParenthesisNode and retain the base type of its children. */
export function isParenthesisTree(node: MathNode): node is MathNode & ParenthesisNode<MathNode> {
  return isParenthesisNode(node);
}

/** Narrow a parsed AccessorNode and retain the base type of its children. */
export function isAccessorTree(node: MathNode): node is MathNode & AccessorNode<MathNode> {
  return isAccessorNode(node);
}

/** Narrow a parsed FunctionNode and retain the base type of its children. */
export function isFunctionTree(node: MathNode): node is MathNode & FunctionNode<MathNode> {
  return isFunctionNode(node);
}
