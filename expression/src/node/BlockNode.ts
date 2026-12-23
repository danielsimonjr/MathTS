import { nodeDefaults } from './default-node.js';
import { isNode } from '../guards/is.js';
import { factory } from '../factory/factory.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import type { MathNode, StringOptions } from './Node.js';
import { jsonTagged, type JsonTagged, forEach, map } from '@danielsimonjr/mathts-core/internal';

const name = 'BlockNode';
const dependencies = ['ResultSet', 'Node'];

interface BlockItem {
  node: MathNode;
  visible: boolean;
}

export const createBlockNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    ResultSet,
    Node,
  }: {
    ResultSet: new (entries: unknown[]) => unknown;
    Node: new (...args: unknown[]) => MathNode;
  }) => {
    class BlockNode extends Node {
      blocks: BlockItem[];

      /**
       * @constructor BlockNode
       * @extends {Node}
       * Holds a set with blocks
       * @param blocks
       *            An array with blocks, where a block is constructed as an
       *            Object with properties block, which is a Node, and visible,
       *            which is a boolean. The property visible is optional and
       *            is true by default
       */
      constructor(blocks: Array<{ node: MathNode; visible?: boolean }>) {
        super();
        // validate input, copy blocks
        if (!Array.isArray(blocks)) throw new Error('Array expected');
        this.blocks = blocks.map(function (block) {
          const node = block && block.node;
          const visible = block && block.visible !== undefined ? block.visible : true;

          if (!isNode(node)) throw new TypeError('Property "node" must be a Node');
          if (typeof visible !== 'boolean') {
            throw new TypeError('Property "visible" must be a boolean');
          }

          return { node, visible };
        });
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isBlockNode(): boolean {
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
        const evalBlocks = map(this.blocks, function (block) {
          return {
            evaluate: block.node._compile(math, argNames),
            visible: block.visible,
          };
        });

        return function evalBlockNodes(
          scope: Map<string, unknown>,
          args: Record<string, unknown>,
          context: unknown
        ) {
          const results: unknown[] = [];

          forEach(evalBlocks, function evalBlockNode(block) {
            const result = block.evaluate(scope, args, context);
            if (block.visible) {
              results.push(result);
            }
          });

          return new ResultSet(results);
        };
      }

      /**
       * Execute a callback for each of the child blocks of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: MathNode) => void): void {
        for (let i = 0; i < this.blocks.length; i++) {
          callback(this.blocks[i].node, 'blocks[' + i + '].node', this);
        }
      }

      /**
       * Create a new BlockNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: MathNode) => MathNode): BlockNode {
        const blocks: BlockItem[] = [];
        for (let i = 0; i < this.blocks.length; i++) {
          const block = this.blocks[i];
          const node = this._ifNode(callback(block.node, 'blocks[' + i + '].node', this));
          blocks[i] = {
            node,
            visible: block.visible,
          };
        }
        return new BlockNode(blocks);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): BlockNode {
        const blocks = this.blocks.map(function (block) {
          return {
            node: block.node,
            visible: block.visible,
          };
        });

        return new BlockNode(blocks);
      }

      /**
       * Get string representation
       * @param options
       * @returns str
       * @override
       */
      _toString(options?: StringOptions): string {
        return this.blocks
          .map(function (param) {
            return param.node.toString(options) + (param.visible ? '' : ';');
          })
          .join('\n');
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { blocks: BlockItem[] }> {
        return jsonTagged(name, { blocks: this.blocks });
      }

      /**
       * Instantiate an BlockNode from its JSON representation
       * @param json
       *     An object structured like
       *     `{"mathjs": "BlockNode", blocks: [{node: ..., visible: false}, ...]}`,
       *     where mathjs is optional
       */
      static fromJSON(json: { blocks: Array<{ node: MathNode; visible?: boolean }> }): BlockNode {
        return new BlockNode(json.blocks);
      }

      /**
       * Get HTML representation
       * @param options
       * @returns str
       * @override
       */
      _toHTML(options?: StringOptions): string {
        return this.blocks
          .map(function (param) {
            return (
              param.node.toHTML(options) +
              (param.visible ? '' : '<span class="math-separator">;</span>')
            );
          })
          .join('<span class="math-separator"><br /></span>');
      }

      /**
       * Get the MathML representation of this node (mirrors `_toTex`).
       */
      _toMathML(): string {
        const parts = this.blocks.map(
          (param) => param.node.toMathML() + (param.visible ? '' : '<mo>;</mo>')
        );
        return `<mrow>${parts.join('<mspace width="1em"/>')}</mrow>`;
      }

      /**
       * Get LaTeX representation
       * @param options
       * @returns str
       */
      _toTex(options?: StringOptions): string {
        return this.blocks
          .map(function (param) {
            return param.node.toTex(options) + (param.visible ? '' : ';');
          })
          .join('\\;\\;\n');
      }
    }

    installObservedCompile(BlockNode);
    return BlockNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
