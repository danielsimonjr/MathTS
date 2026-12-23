import { nodeDefaults } from './default-node.js';
import { isArrayNode, isNode } from '../guards/is.js';
import { factory } from '../factory/factory.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import { currentConfig } from '../factory/current-config.js';
import type { MathNode, StringOptions } from './Node.js';
import { mapChildArray } from './Node.js';
import { jsonTagged, type JsonTagged, map } from '@danielsimonjr/mathts-core/internal';

const name = 'ArrayNode';
const dependencies = ['Node'];

export const createArrayNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ Node }: { Node: new (...args: unknown[]) => MathNode }) => {
    class ArrayNode extends Node {
      items: MathNode[];

      /**
       * @constructor ArrayNode
       * @extends {Node}
       * Holds an 1-dimensional array with items
       * @param items - Optional. 1 dimensional array with items
       */
      constructor(items?: MathNode[]) {
        super();
        this.items = items || [];

        // validate input
        if (!Array.isArray(this.items) || !this.items.every(isNode)) {
          throw new TypeError('Array containing Nodes expected');
        }
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isArrayNode(): boolean {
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
        const evalItems = map(this.items, function (item) {
          return item._compile(math, argNames);
        });

        const asMatrix = currentConfig(math.config as Record<string, unknown>).matrix !== 'Array';
        if (asMatrix) {
          const matrix = math.matrix as (value: unknown[]) => unknown;
          return function evalArrayNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            return matrix(
              map(evalItems, function (evalItem) {
                return evalItem(scope, args, context);
              })
            );
          };
        } else {
          return function evalArrayNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            return map(evalItems, function (evalItem) {
              return evalItem(scope, args, context);
            });
          };
        }
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: MathNode) => void): void {
        for (let i = 0; i < this.items.length; i++) {
          const node = this.items[i];
          callback(node, 'items[' + i + ']', this);
        }
      }

      /**
       * Create a new ArrayNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: MathNode) => MathNode): ArrayNode {
        const items = mapChildArray(this, this.items, 'items', callback);
        return new ArrayNode(items);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): ArrayNode {
        return new ArrayNode(this.items.slice(0));
      }

      /**
       * Get string representation
       * @param options
       * @returns str
       * @override
       */
      _toString(options?: StringOptions): string {
        const items = this.items.map(function (node) {
          return node.toString(options);
        });
        return '[' + items.join(', ') + ']';
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { items: MathNode[] }> {
        return jsonTagged(name, { items: this.items });
      }

      /**
       * Instantiate an ArrayNode from its JSON representation
       * @param json - An object structured like
       *                       `{"mathjs": "ArrayNode", items: [...]}`,
       *                       where mathjs is optional
       */
      static fromJSON(json: { items: MathNode[] }): ArrayNode {
        return new ArrayNode(json.items);
      }

      /**
       * Get HTML representation
       * @param options
       * @returns str
       * @override
       */
      _toHTML(options?: StringOptions): string {
        const items = this.items.map(function (node) {
          return node.toHTML(options);
        });
        return (
          '<span class="math-parenthesis math-square-parenthesis">[</span>' +
          items.join('<span class="math-separator">,</span>') +
          '<span class="math-parenthesis math-square-parenthesis">]</span>'
        );
      }

      /**
       * Get the MathML representation of this node (mirrors `_toTex`: a
       * bracketed `mtable`, a flat array is a column vector).
       */
      _toMathML(): string {
        interface Built {
          wrapped: boolean;
          rows: string[][];
        }
        const tableOf = (rows: string[][]): string =>
          '<mrow><mo>[</mo><mtable>' +
          rows
            .map((row) => '<mtr>' + row.map((cell) => `<mtd>${cell}</mtd>`).join('') + '</mtr>')
            .join('') +
          '</mtable><mo>]</mo></mrow>';
        const build = (items: MathNode[], nested: boolean): Built => {
          const mixedItems = items.some(isArrayNode) && !items.every(isArrayNode);
          const itemsFormRow = nested || mixedItems;
          const pieces: string[][] = items.map((node: MathNode) => {
            const arrayItems = (node as { items?: MathNode[] }).items;
            if (arrayItems) {
              const sub = build(arrayItems, !nested);
              return sub.wrapped ? [tableOf(sub.rows)] : sub.rows[0];
            }
            return [node.toMathML()];
          });
          return {
            wrapped: mixedItems || !itemsFormRow || (itemsFormRow && !nested),
            rows: itemsFormRow ? [pieces.flat()] : pieces,
          };
        };
        return tableOf(build(this.items, false).rows);
      }

      /**
       * Get LaTeX representation
       * @param options
       * @returns str
       */
      _toTex(options?: StringOptions): string {
        function itemsToTex(items: MathNode[], nested: boolean): string {
          const mixedItems = items.some(isArrayNode) && !items.every(isArrayNode);
          const itemsFormRow = nested || mixedItems;
          const itemSep = itemsFormRow ? '&' : '\\\\';
          const itemsTex = items
            .map(function (node: MathNode) {
              const arrayItems = (node as { items?: MathNode[] }).items;
              if (arrayItems) {
                return itemsToTex(arrayItems, !nested);
              } else {
                return node.toTex(options);
              }
            })
            .join(itemSep);
          return mixedItems || !itemsFormRow || (itemsFormRow && !nested)
            ? '\\begin{bmatrix}' + itemsTex + '\\end{bmatrix}'
            : itemsTex;
        }
        return itemsToTex(this.items, false);
      }
    }

    installObservedCompile(ArrayNode);
    return ArrayNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
