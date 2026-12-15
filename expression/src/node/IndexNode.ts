import { nodeDefaults } from './default-node.js';
import { map } from '../utils/array.js';
import { customsFor } from '../sandbox/customs.js';
import { factory } from '../factory/factory.js';
import {
  isArray,
  isBigNumber,
  isConstantNode,
  isMatrix,
  isNode,
  isString,
  isSymbolNode,
  typeOf,
} from '../guards/is.js';
import { escape } from '../utils/string.js';
import { toMathMLSymbol } from '../utils/mathml.js';
import type { MathNode } from './Node.js';
import { mapChildArray } from './Node.js';
import { jsonTagged, type JsonTagged } from '@danielsimonjr/mathts-core/internal';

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
  size: (value: unknown) => number[];
}

/**
 * Convert a BigNumber index value to a number. Index values must be integers;
 * a non-integer or non-safe BigNumber is rejected rather than silently truncated.
 * Non-BigNumber values (numbers, ranges, arrays, strings) pass through untouched.
 */
function coerceIndexValue(value: unknown): unknown {
  if (isBigNumber(value)) {
    const big = value as unknown as {
      isInteger(): boolean;
      toNumber(): number;
      toString(): string;
    };
    const n = big.toNumber();
    if (!big.isInteger() || !Number.isSafeInteger(n)) {
      throw new RangeError(
        `Index must be an integer within the safe range, got BigNumber ${big.toString()}`
      );
    }
    return n;
  }
  return value;
}

const name = 'IndexNode';
const dependencies = ['Node', 'size'];

export const createIndexNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ Node, size }: Dependencies, supplied) => {
    const { getSafeProperty } = customsFor(supplied);
    class IndexNode extends Node {
      dimensions: MathNode[];
      dotNotation: boolean;

      /**
       * @constructor IndexNode
       * @extends Node
       *
       * Describes a subset of a matrix or an object property.
       * Cannot be used on its own, needs to be used within an AccessorNode or
       * AssignmentNode.
       *
       * @param dimensions
       * @param dotNotation - Default is `false`.
       *     Optional property describing whether this index was written using dot
       *     notation like `a.b`, or using bracket notation like `a["b"]`
       *     (which is the default). This property is used for string conversion.
       */
      constructor(dimensions: MathNode[], dotNotation?: boolean) {
        super();
        this.dimensions = dimensions;
        this.dotNotation = dotNotation || false;

        // validate input
        if (!Array.isArray(dimensions) || !dimensions.every(isNode)) {
          throw new TypeError('Array containing Nodes expected for parameter "dimensions"');
        }
        if (this.dotNotation && !this.isObjectProperty()) {
          throw new Error('dotNotation only applicable for object properties');
        }
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isIndexNode(): boolean {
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
        // BigNumber index values are converted to plain numbers explicitly
        // (see coerceIndexValue): integers convert exactly, anything else throws.

        // TODO: Optimization: when the range values are ConstantNodes,
        //       we can beforehand resolve the zero-based value

        // optimization for a simple object property
        const evalDimensions = map(
          this.dimensions,
          function (dimension: MathNode, i: number): CompileFunction {
            const needsEnd =
              dimension.filter((node: MathNode) => isSymbolNode(node) && node.name === 'end')
                .length > 0;

            if (needsEnd) {
              // SymbolNode 'end' is used inside the index,
              // like in `A[end]` or `A[end - 2]`
              const childArgNames = Object.create(argNames);
              childArgNames.end = true;

              const _evalDimension = dimension._compile(math, childArgNames);

              return function evalDimension(
                scope: Map<string, unknown>,
                args: Record<string, unknown>,
                context: unknown
              ): unknown {
                if (!isMatrix(context) && !isArray(context) && !isString(context)) {
                  throw new TypeError(
                    'Cannot resolve "end": ' +
                      'context must be a Matrix, Array, or string but is ' +
                      typeOf(context)
                  );
                }

                const s = size(context);
                const childArgs = Object.create(args);
                childArgs.end = s[i];

                return _evalDimension(scope, childArgs, context);
              };
            } else {
              // SymbolNode `end` not used
              return dimension._compile(math, argNames);
            }
          }
        );

        const index = getSafeProperty(math, 'index') as (...args: unknown[]) => unknown;

        return function evalIndexNode(
          scope: Map<string, unknown>,
          args: Record<string, unknown>,
          context: unknown
        ): unknown {
          const dimensions = map(
            evalDimensions,
            function (evalDimension: CompileFunction): unknown {
              return coerceIndexValue(evalDimension(scope, args, context));
            }
          );

          return index(...dimensions);
        };
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: IndexNode) => void): void {
        for (let i = 0; i < this.dimensions.length; i++) {
          callback(this.dimensions[i], 'dimensions[' + i + ']', this);
        }
      }

      /**
       * Create a new IndexNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: IndexNode) => MathNode): IndexNode {
        const dimensions = mapChildArray(this, this.dimensions, 'dimensions', callback);
        return new IndexNode(dimensions, this.dotNotation);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): IndexNode {
        return new IndexNode(this.dimensions.slice(0), this.dotNotation);
      }

      /**
       * Test whether this IndexNode contains a single property name
       */
      isObjectProperty(): boolean {
        return (
          this.dimensions.length === 1 &&
          isConstantNode(this.dimensions[0]) &&
          typeof this.dimensions[0].value === 'string'
        );
      }

      /**
       * Returns the property name if IndexNode contains a property.
       * If not, returns null.
       */
      getObjectProperty(): string | null {
        // isObjectProperty() guarantees dimensions[0] is a ConstantNode holding a string
        const first = this.dimensions[0];
        return this.isObjectProperty() && isConstantNode(first) ? (first.value as string) : null;
      }

      /**
       * Get string representation
       * @param _options
       * @returns str
       */
      _toString(_options?: StringOptions): string {
        // format the parameters like "[1, 0:5]"
        return this.dotNotation
          ? '.' + this.getObjectProperty()
          : '[' + this.dimensions.join(', ') + ']';
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { dimensions: MathNode[]; dotNotation: boolean }> {
        return jsonTagged(name, { dimensions: this.dimensions, dotNotation: this.dotNotation });
      }

      /**
       * Instantiate an IndexNode from its JSON representation
       * @param json
       *     An object structured like
       *     `{"mathjs": "IndexNode", dimensions: [...], dotNotation: false}`,
       *     where mathjs is optional
       */
      static fromJSON(json: { dimensions: MathNode[]; dotNotation: boolean }): IndexNode {
        return new IndexNode(json.dimensions, json.dotNotation);
      }

      /**
       * Get HTML representation
       * @param _options
       * @returns str
       */
      _toHTML(_options?: StringOptions): string {
        // format the parameters like "[1, 0:5]"
        const dimensions: string[] = [];
        for (let i = 0; i < this.dimensions.length; i++) {
          dimensions[i] = this.dimensions[i].toHTML();
        }
        if (this.dotNotation) {
          return (
            '<span class="math-operator math-accessor-operator">.</span>' +
            '<span class="math-symbol math-property">' +
            escape(this.getObjectProperty() as string) +
            '</span>'
          );
        } else {
          return (
            '<span class="math-parenthesis math-square-parenthesis">[</span>' +
            dimensions.join('<span class="math-separator">,</span>') +
            '<span class="math-parenthesis math-square-parenthesis">]</span>'
          );
        }
      }

      /**
       * Get the MathML representation of this node (mirrors `_toTex`): `.prop`
       * for dot notation, otherwise the comma-separated dimensions (the
       * AccessorNode places them as a subscript).
       */
      _toMathML(): string {
        if (this.dotNotation) {
          return `<mo>.</mo>${toMathMLSymbol(String(this.getObjectProperty()))}`;
        }
        const dims = this.dimensions.map((range: MathNode) => range.toMathML());
        return `<mrow>${dims.join('<mo>,</mo>')}</mrow>`;
      }

      /**
       * Get LaTeX representation
       * @param options
       * @returns str
       */
      _toTex(options?: StringOptions): string {
        const dimensions = this.dimensions.map(function (range: MathNode): string {
          return range.toTex(options);
        });

        return this.dotNotation
          ? '.' + this.getObjectProperty() + ''
          : '_{' + dimensions.join(',') + '}';
      }
    }

    return IndexNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
