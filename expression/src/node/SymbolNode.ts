import { EXPRESSION_SCOPE_OMIT } from '../evaluator/default-math-scope.js';
import { nodeDefaults } from './default-node.js';
import { customsFor } from '../sandbox/customs.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import { factory } from '../factory/factory.js';
import { toSymbol } from './serialization/latex.js';
import { toMathMLSymbol } from './serialization/mathml.js';
import type { MathNode } from './Node.js';
import { jsonTagged, type JsonTagged, escape } from '@danielsimonjr/mathts-core/internal';

// Type definitions

type CompileFunction = (
  scope: Map<string, unknown>,
  args: Record<string, unknown>,
  context: unknown
) => unknown;

interface StringOptions {
  [key: string]: unknown;
}

interface UnitConstructor {
  new (value: unknown, name: string): unknown;
  isValuelessUnit: (name: string) => boolean;
}

interface Dependencies {
  math: Record<string, unknown>;
  Unit?: UnitConstructor;
  Node: new (...args: unknown[]) => MathNode;
}

const name = 'SymbolNode';
const dependencies = ['math', '?Unit', 'Node'];

export const createSymbolNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ math, Unit, Node }: Dependencies, supplied) => {
    const { getMathNamespaceBinding, getSafeProperty } = customsFor(supplied);
    /**
     * Resolve the unit registry for a symbol in this namespace.
     * @param name
     */
    function unitRegistry(name: string): UnitConstructor | undefined {
      return EXPRESSION_SCOPE_OMIT.has(name)
        ? Unit
        : ((math.Unit as UnitConstructor | undefined) ?? Unit);
    }

    class SymbolNode extends Node {
      name: string;

      /**
       * @constructor SymbolNode
       * @extends {Node}
       * A symbol node can hold and resolve a symbol
       * @param name
       * @extends {Node}
       */
      constructor(name: string) {
        super();
        // validate input
        if (typeof name !== 'string') {
          throw new TypeError('String expected for parameter "name"');
        }

        this.name = name;
      }

      get type(): string {
        return 'SymbolNode';
      }
      get isSymbolNode(): boolean {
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
        const name = this.name;

        if (argNames[name] === true) {
          // this is a FunctionAssignment argument
          // (like an x when inside the expression of a function
          // assignment `f(x) = ...`)
          return function (
            _scope: Map<string, unknown>,
            args: Record<string, unknown>,
            _context: unknown
          ): unknown {
            return getSafeProperty(args, name);
          };
        } else if (name in math) {
          return function (
            scope: Map<string, unknown>,
            _args: Record<string, unknown>,
            _context: unknown
          ): unknown {
            return scope.has(name) ? scope.get(name) : getMathNamespaceBinding(math, name);
          };
        } else {
          const unitClass = unitRegistry(name);
          const isUnit = unitClass?.isValuelessUnit(name);

          return function (
            scope: Map<string, unknown>,
            _args: Record<string, unknown>,
            _context: unknown
          ): unknown {
            return scope.has(name)
              ? scope.get(name)
              : isUnit
                ? new unitClass!(null, name)
                : SymbolNode.onUndefinedSymbol(name);
          };
        }
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param _callback
       */
      forEach(_callback: (child: MathNode, path: string, parent: SymbolNode) => void): void {
        // nothing to do, we don't have any children
      }

      /**
       * Create a new SymbolNode with children produced by the given callback.
       * Trivial since a SymbolNode has no children
       * @param _callback
       * @returns Returns a clone of the node
       */
      map(_callback: (child: MathNode, path: string, parent: SymbolNode) => MathNode): SymbolNode {
        return this.clone();
      }

      /**
       * Throws an error 'Undefined symbol {name}'
       * @param name
       */
      static onUndefinedSymbol(name: string): never {
        throw new Error('Undefined symbol ' + name);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): SymbolNode {
        return new SymbolNode(this.name);
      }

      /**
       * Get string representation
       * @param _options
       * @returns str
       * @override
       */
      _toString(_options?: StringOptions): string {
        return this.name;
      }

      /**
       * Get HTML representation
       * @param _options
       * @returns str
       * @override
       */
      _toHTML(_options?: StringOptions): string {
        const name = escape(this.name);

        if (name === 'true' || name === 'false') {
          return '<span class="math-symbol math-boolean">' + name + '</span>';
        } else if (name === 'i') {
          return '<span class="math-symbol math-imaginary-symbol">' + name + '</span>';
        } else if (name === 'Infinity') {
          return '<span class="math-symbol math-infinity-symbol">' + name + '</span>';
        } else if (name === 'NaN') {
          return '<span class="math-symbol math-nan-symbol">' + name + '</span>';
        } else if (name === 'null') {
          return '<span class="math-symbol math-null-symbol">' + name + '</span>';
        } else if (name === 'undefined') {
          return '<span class="math-symbol math-undefined-symbol">' + name + '</span>';
        }

        return '<span class="math-symbol">' + name + '</span>';
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { name: string }> {
        return jsonTagged('SymbolNode', { name: this.name });
      }

      /**
       * Instantiate a SymbolNode from its JSON representation
       * @param json - An object structured like
       *                       `{"mathjs": "SymbolNode", name: "x"}`,
       *                       where mathjs is optional
       */
      static fromJSON(json: { name: string }): SymbolNode {
        return new SymbolNode(json.name);
      }

      /**
       * Get the MathML representation of this node.
       * @returns str
       * @override
       */
      _toMathML(): string {
        return toMathMLSymbol(this.name);
      }

      _toTex(_options?: StringOptions): string {
        let isUnit = false;
        if (
          typeof math[this.name] === 'undefined' &&
          unitRegistry(this.name)?.isValuelessUnit(this.name)
        ) {
          isUnit = true;
        }
        const symbol = toSymbol(this.name, isUnit);
        if (symbol[0] === '\\') {
          // no space needed if the symbol starts with '\'
          return symbol;
        }
        // the space prevents symbols from breaking stuff like '\cdot'
        // if it's written right before the symbol
        return ' ' + symbol;
      }
    }

    installObservedCompile(SymbolNode);
    return SymbolNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
