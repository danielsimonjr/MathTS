import { nodeDefaults } from './default-node.js';
import {
  isAccessorNode,
  isArrayNode,
  isConstantNode,
  isFunctionNode,
  isIndexNode,
  isNode,
  isObjectNode,
  isParenthesisNode,
  isSymbolNode,
} from '../guards/is.js';
import { customsFor } from '../sandbox/customs.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import { factory } from '../factory/factory.js';
import { accessFactory } from './subset/access.js';
import type { MathNode, StringOptions } from './Node.js';
import { jsonTagged, type JsonTagged } from '@danielsimonjr/mathts-core/internal';

const name = 'AccessorNode';
const dependencies = ['subset', 'Node'];

// An IndexNode child node, as accepted/stored by AccessorNode.
interface IndexNodeChild extends MathNode {
  isObjectProperty: () => boolean;
  getObjectProperty: () => string | null;
  dotNotation: boolean;
}

// Runtime evaluation context threaded through compiled accessor functions.
interface EvalContext {
  optionalShortCircuit?: boolean;
}

export const createAccessorNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  (
    {
      subset,
      Node,
    }: {
      subset: (...args: unknown[]) => unknown;
      Node: new (...args: unknown[]) => MathNode;
    },
    supplied
  ) => {
    const compat = supplied?.compatSyntax === true;
    const customs = customsFor(supplied);
    const { getSafeProperty } = customs;
    const access = accessFactory({ subset, customs, compat });

    /**
     * Are parenthesis needed?
     * @private
     */
    function needParenthesis(node: MathNode): boolean {
      // TODO: maybe make a method on the nodes which tells whether they need parenthesis?
      return !(
        isAccessorNode(node) ||
        isArrayNode(node) ||
        isConstantNode(node) ||
        isFunctionNode(node) ||
        isObjectNode(node) ||
        isParenthesisNode(node) ||
        isSymbolNode(node)
      );
    }

    class AccessorNode extends Node {
      object: MathNode;
      index: IndexNodeChild; // IndexNode
      optionalChaining: boolean;

      /**
       * @constructor AccessorNode
       * @extends {Node}
       * Access an object property or get a matrix subset
       *
       * @param object - The object from which to retrieve
       *                                      a property or subset.
       * @param index - IndexNode containing ranges
       * @param optionalChaining - Default is `false`.
       *     Optional property, if the accessor was written as optional-chaining
       *     using `a?.b`, or `a?.["b"] with bracket notation.
       *     Forces evaluate to undefined if the given object is undefined or null.
       */
      constructor(object: MathNode, index: MathNode, optionalChaining: boolean = false) {
        super();
        if (!isNode(object)) {
          throw new TypeError('Node expected for parameter "object"');
        }
        if (!isIndexNode(index)) {
          throw new TypeError('IndexNode expected for parameter "index"');
        }

        this.object = object;
        this.index = index;
        this.optionalChaining = optionalChaining;
      }

      // readonly property name
      get name(): string {
        if (this.index) {
          return this.index.isObjectProperty() ? (this.index.getObjectProperty() as string) : '';
        } else {
          return 'name' in this.object && typeof this.object.name === 'string'
            ? this.object.name
            : '';
        }
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isAccessorNode(): boolean {
        return true;
      }

      /**
       * Compile a node into a JavaScript function.
       * This basically pre-calculates as much as possible and only leaves open
       * calculations which depend on a dynamic scope with variables.
       * @param math - Math.js namespace with functions and constants.
       * @param argNames - An object with argument names as key and `true`
       *                          as value. Used in the SymbolNode to optimize
       *                          for arguments from user assigned functions
       *                          (see FunctionAssignmentNode) or special symbols
       *                          like `end` (see IndexNode).
       * @returns Returns a function which can be called like:
       *                        evalNode(scope: Object, args: Object, context: *)
       */
      _compile(
        math: Record<string, unknown>,
        argNames: Record<string, boolean>
      ): (scope: Map<string, unknown>, args: Record<string, unknown>, context: unknown) => unknown {
        const evalObject = this.object._compile(math, argNames);
        const evalIndex = this.index._compile(math, argNames);

        const optionalChaining = this.optionalChaining;
        const prevOptionalChaining = isAccessorNode(this.object) && this.object.optionalChaining;

        if (this.index.isObjectProperty()) {
          const prop = this.index.getObjectProperty();
          return function evalAccessorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            const ctx = (context || {}) as EvalContext;
            const object = evalObject(scope, args, ctx);

            if (optionalChaining && object == null) {
              ctx.optionalShortCircuit = true;
              return undefined;
            }

            if (prevOptionalChaining && ctx?.optionalShortCircuit) {
              return undefined;
            }

            // get a property from an object evaluated using the scope.
            return getSafeProperty(object, prop);
          };
        } else {
          return function evalAccessorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            const ctx = (context || {}) as EvalContext;
            const object = evalObject(scope, args, ctx);

            if (optionalChaining && object == null) {
              ctx.optionalShortCircuit = true;
              return undefined;
            }

            if (prevOptionalChaining && ctx?.optionalShortCircuit) {
              return undefined;
            }

            // we pass just object here instead of context:
            const index = evalIndex(scope, args, object) as {
              isObjectProperty: () => boolean;
              getObjectProperty: () => string | null;
            };
            return access(object, index);
          };
        }
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: MathNode) => void): void {
        callback(this.object, 'object', this);
        callback(this.index, 'index', this);
      }

      /**
       * Create a new AccessorNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: MathNode) => MathNode): AccessorNode {
        return new AccessorNode(
          this._ifNode(callback(this.object, 'object', this)),
          this._ifNode(callback(this.index, 'index', this)),
          this.optionalChaining
        );
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): AccessorNode {
        return new AccessorNode(this.object, this.index, this.optionalChaining);
      }

      /**
       * Get string representation
       * @param options
       */
      _toString(options?: StringOptions): string {
        let object = this.object.toString(options);
        if (needParenthesis(this.object)) {
          object = '(' + object + ')';
        }
        const optionalChaining = this.optionalChaining ? (this.index.dotNotation ? '?' : '?.') : '';
        return object + optionalChaining + this.index.toString(options);
      }

      /**
       * Get HTML representation
       * @param options
       */
      _toHTML(options?: StringOptions): string {
        let object = this.object.toHTML(options);
        if (needParenthesis(this.object)) {
          object =
            '<span class="math-parenthesis math-round-parenthesis">(</span>' +
            object +
            '<span class="math-parenthesis math-round-parenthesis">)</span>';
        }

        return object + this.index.toHTML(options);
      }

      /**
       * Get LaTeX representation
       * @param options
       */
      _toTex(options?: StringOptions): string {
        let object = this.object.toTex(options);
        if (needParenthesis(this.object)) {
          object = "\\left(' + object + '\\right)";
        }

        return object + this.index.toTex(options);
      }

      /**
       * Get the MathML representation of this node (mirrors `_toTex`).
       */
      _toMathML(): string {
        let object = this.object.toMathML();
        if (needParenthesis(this.object)) {
          object = `<mrow><mo>(</mo>${object}<mo>)</mo></mrow>`;
        }
        if (this.index.dotNotation) {
          return `<mrow>${object}${this.index.toMathML()}</mrow>`;
        }
        // bracket notation is typeset as a subscript, like toTex
        return `<msub><mrow>${object}</mrow>${this.index.toMathML()}</msub>`;
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<
        string,
        { object: MathNode; index: IndexNodeChild; optionalChaining: boolean }
      > {
        return jsonTagged(name, {
          object: this.object,
          index: this.index,
          optionalChaining: this.optionalChaining,
        });
      }

      /**
       * Instantiate an AccessorNode from its JSON representation
       * @param json
       *     An object structured like
       *     `{"mathjs": "AccessorNode", object: ..., index: ...}`,
       *     where mathjs is optional
       */
      static fromJSON(json: {
        object: MathNode;
        index: MathNode;
        optionalChaining?: boolean;
      }): AccessorNode {
        return new AccessorNode(json.object, json.index, json.optionalChaining);
      }
    }

    installObservedCompile(AccessorNode);
    return AccessorNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
