import { nodeDefaults } from './default-node.js';
import { customsFor } from '../sandbox/customs.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import { factory } from '../factory/factory.js';
import { isNode } from '../guards/is.js';
import { escapeMathML } from './serialization/mathml.js';
import type { MathNode } from './Node.js';
import {
  jsonTagged,
  type JsonTagged,
  hasOwnProperty,
  escape,
  stringify,
} from '@danielsimonjr/mathts-core/internal';

// Type definitions

type CompileFunction = (
  scope: Map<string, unknown>,
  args: Record<string, unknown>,
  context: unknown
) => unknown;

interface StringOptions {
  [key: string]: unknown;
}

interface Dependencies {
  Node: new (...args: unknown[]) => MathNode;
}

const name = 'ObjectNode';
const dependencies = ['Node'];

export const createObjectNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ Node }: Dependencies, supplied) => {
    const { getSafeProperty, setSafeProperty } = customsFor(supplied);
    function renderObjectEntries(
      properties: Record<string, MathNode>,
      entry: (key: string, node: MathNode) => string,
      separator: string,
      wrap: (joined: string) => string
    ): string {
      const entries: string[] = [];
      for (const key in properties) {
        if (hasOwnProperty(properties, key)) {
          entries.push(entry(key, properties[key]));
        }
      }
      return wrap(entries.join(separator));
    }

    class ObjectNode extends Node {
      properties: Record<string, MathNode>;

      /**
       * @constructor ObjectNode
       * @extends {Node}
       * Holds an object with keys/values
       * @param properties - Optional. object with key/value pairs
       */
      constructor(properties?: Record<string, MathNode>) {
        super();
        this.properties = properties || {};

        // validate input
        if (properties) {
          if (
            !(typeof properties === 'object') ||
            !Object.keys(properties).every(function (key: string): boolean {
              return isNode(properties[key]);
            })
          ) {
            throw new TypeError('Object containing Nodes expected');
          }
        }
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isObjectNode(): boolean {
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
      _compile(math: Record<string, unknown>, argNames: Record<string, boolean>): CompileFunction {
        const evalEntries: Record<string, CompileFunction> = {};

        for (const key in this.properties) {
          if (hasOwnProperty(this.properties, key)) {
            // we stringify/parse the key here to resolve unicode characters,
            // so you cannot create a key like {"co\\u006Estructor": null}
            const stringifiedKey = stringify(key);
            const parsedKey = JSON.parse(stringifiedKey);
            const prop = getSafeProperty(this.properties, key) as MathNode;

            // Validate the unicode-decoded key at compile time so a payload
            // like {"\\u005f\\u005fproto\\u005f\\u005f": ...} cannot land in
            // evalEntries (which would pollute that object) and is rejected
            // before evaluation. Matches the tree-walking compiler.
            setSafeProperty(evalEntries, parsedKey, prop._compile(math, argNames));
          }
        }

        return function evalObjectNode(
          scope: Map<string, unknown>,
          args: Record<string, unknown>,
          context: unknown
        ): Record<string, unknown> {
          const obj: Record<string, unknown> = {};

          for (const key in evalEntries) {
            if (hasOwnProperty(evalEntries, key)) {
              setSafeProperty(obj, key, evalEntries[key](scope, args, context));
            }
          }

          return obj;
        };
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: ObjectNode) => void): void {
        for (const key in this.properties) {
          if (hasOwnProperty(this.properties, key)) {
            callback(this.properties[key], 'properties[' + stringify(key) + ']', this);
          }
        }
      }

      /**
       * Create a new ObjectNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: ObjectNode) => MathNode): ObjectNode {
        const properties: Record<string, MathNode> = {};
        for (const key in this.properties) {
          if (hasOwnProperty(this.properties, key)) {
            setSafeProperty(
              properties,
              key,
              this._ifNode(
                callback(this.properties[key], 'properties[' + stringify(key) + ']', this)
              )
            );
          }
        }
        return new ObjectNode(properties);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): ObjectNode {
        const properties: Record<string, MathNode> = {};
        for (const key in this.properties) {
          if (hasOwnProperty(this.properties, key)) {
            setSafeProperty(properties, key, this.properties[key]);
          }
        }
        return new ObjectNode(properties);
      }

      /**
       * Get string representation
       * @param options
       * @returns str
       * @override
       */
      _toString(options?: StringOptions): string {
        return renderObjectEntries(
          this.properties,
          (key, node) => stringify(key) + ': ' + node.toString(options),
          ', ',
          (joined) => '{' + joined + '}'
        );
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { properties: Record<string, MathNode> }> {
        return jsonTagged(name, { properties: this.properties });
      }

      /**
       * Instantiate an OperatorNode from its JSON representation
       * @param json - An object structured like
       *                       `{"mathjs": "ObjectNode", "properties": {...}}`,
       *                       where mathjs is optional
       */
      static fromJSON(json: { properties: Record<string, MathNode> }): ObjectNode {
        return new ObjectNode(json.properties);
      }

      /**
       * Get HTML representation
       * @param options
       * @returns str
       * @override
       */
      _toHTML(options?: StringOptions): string {
        return renderObjectEntries(
          this.properties,
          (key, node) =>
            '<span class="math-symbol math-property">' +
            escape(key) +
            '</span>' +
            '<span class="math-operator math-assignment-operator ' +
            'math-property-assignment-operator math-binary-operator">' +
            ':</span>' +
            node.toHTML(options),
          '<span class="math-separator">,</span>',
          (joined) =>
            '<span class="math-parenthesis math-curly-parenthesis">{</span>' +
            joined +
            '<span class="math-parenthesis math-curly-parenthesis">}</span>'
        );
      }

      /**
       * Get the MathML representation of this node (mirrors `_toTex`: a
       * braced two-column table of `key:` / value).
       */
      _toMathML(): string {
        return renderObjectEntries(
          this.properties,
          (key, node) =>
            `<mtr><mtd><mtext>${escapeMathML(key)}:</mtext></mtd><mtd>${node.toMathML()}</mtd></mtr>`,
          '',
          (joined) =>
            `<mrow><mo>{</mo><mtable columnalign="left left">${joined}</mtable><mo>}</mo></mrow>`
        );
      }

      /**
       * Get LaTeX representation
       * @param options
       * @returns str
       */
      _toTex(options?: StringOptions): string {
        return renderObjectEntries(
          this.properties,
          (key, node) => '\\mathbf{' + key + ':} & ' + node.toTex(options) + '\\\\',
          '\n',
          (joined) => '\\left\\{\\begin{array}{ll}' + joined + '\\end{array}\\right\\}'
        );
      }
    }

    installObservedCompile(ObjectNode);
    return ObjectNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
