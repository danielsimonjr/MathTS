import {
  isAccessorNode,
  isFunctionAssignmentNode,
  isIndexNode,
  isNode,
  isSymbolNode,
} from '../utils/is.js';
import { escape, format } from '../utils/string.js';
import { hasOwnProperty } from '../utils/object.js';
import { customsFor } from '../utils/customs.js';
import { createSubScope } from '../utils/scope.js';
import { factory } from '../utils/factory.js';
import type { DefaultDependencies } from '../utils/factory.js';
import { nodeDefaults } from './default-node.js';
import { createSymbolNode } from './SymbolNode.js';
import { defaultTemplate, latexFunctions } from '../utils/latex.js';
import { toMathMLSymbol } from '../utils/mathml.js';
import type { MathNode, StringOptions } from './Node.js';
import { mapChildArray } from './Node.js';
import { jsonTagged, type JsonTagged } from '@danielsimonjr/mathts-core/internal';

const name = 'FunctionNode';
const dependencies = ['math', 'Node', 'SymbolNode'];

/**
 * FunctionNode also needs a SymbolNode class. The default is built on the same
 * `Node` base as the other defaults, and on the caller's `math` and `Node` when
 * the caller supplied them.
 */
const functionNodeDefaults: DefaultDependencies = (supplied, missing) => {
  const fill = nodeDefaults(supplied, missing);
  if (missing.includes('SymbolNode')) {
    const math = (supplied?.math ?? fill.math) as Record<string, unknown>;
    const Node = supplied?.Node ?? fill.Node;
    fill.SymbolNode = createSymbolNode({ math, Node } as Parameters<typeof createSymbolNode>[0]);
  }
  return fill;
};

export const createFunctionNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  (
    {
      math,
      Node,
      SymbolNode,
    }: {
      math: Record<string, unknown>;
      Node: new (...args: unknown[]) => MathNode;
      SymbolNode: new (name: string) => MathNode;
    },
    supplied
  ) => {
    const compat = supplied?.compatSyntax === true;
    const {
      getMathNamespaceBinding,
      getSafeMethod,
      getSafeProperty,
      isSafeMethod,
      isSafeProperty,
    } = customsFor(supplied);

    /**
     * Sandbox-safe "is this member undefined?" test for `obj?.method()`. It never
     * reads an unsafe member: an unsafe name (`__proto__`, `constructor`, ...) that
     * exists is reported as present so the caller's getSafeMethod rejects it.
     * Under the mathjs policy the test is the one of mathjs: `object[prop] === undefined`
     * (a read, never a call; getSafeMethod still decides whether the member may be called).
     */
    function isMissingMember(object: unknown, prop: string): boolean {
      if (compat) return (object as Record<string, unknown>)[prop] === undefined;
      if (!(prop in Object(object))) return true; // absent: `in` reads no value
      if (isSafeMethod(object, prop)) return false;
      if (isSafeProperty(object, prop)) return getSafeProperty(object, prop) === undefined;
      return false;
    }
    type CompileFunction = (
      scope: Map<string, unknown>,
      args: Record<string, unknown>,
      context: unknown
    ) => unknown;

    // A resolved callable from the math namespace or scope; may carry a `rawArgs` flag.
    type MathFunction = ((...fnArgs: unknown[]) => unknown) & { rawArgs?: boolean };

    // Structural view of an AccessorNode (avoids a hard dependency on its class type).
    interface AccessorNodeLike {
      object: {
        _compile: (
          math: Record<string, unknown>,
          argNames: Record<string, boolean>
        ) => CompileFunction;
      };
      index: { isObjectProperty: () => boolean; getObjectProperty: () => string };
      optionalChaining?: boolean;
    }

    // A LaTeX converter as found in latexFunctions / on a math function's `.toTex`.
    type LatexConverter =
      | ((node: MathNode, options?: StringOptions) => string)
      | string
      | Record<number, ((node: MathNode, options?: StringOptions) => string) | string>;

    /* format to fixed length */
    const strin = (entity: unknown): string => format(entity, { truncate: 78 });

    /*
     * Expand a LaTeX template
     *
     * @param {string} template
     * @param {Node} node
     * @param {Object} options
     * @private
     **/
    function expandTemplate(template: string, node: MathNode, options?: StringOptions): string {
      let latex = '';

      // Match everything of the form ${identifier} or ${identifier[2]} or $$
      // while submatching identifier and 2 (in the second case)
      const regex = /\$(?:\{([a-z_][a-z_0-9]*)(?:\[([0-9]+)\])?\}|\$)/gi;

      let inputPos = 0; // position in the input string
      let matchOrNull: RegExpExecArray | null;
      while ((matchOrNull = regex.exec(template)) !== null) {
        // Bind to a const so the non-null narrowing survives inside the nested
        // map() closure below (a loop-reassigned `let` would widen back to null).
        const match = matchOrNull;
        // go through all matches
        // add everything in front of the match to the LaTeX string
        latex += template.substring(inputPos, match.index);
        inputPos = match.index;

        if (match[0] === '$$') {
          // escaped dollar sign
          latex += '$';
          inputPos++;
        } else {
          // template parameter
          inputPos += match[0].length;
          const property = (node as unknown as Record<string, unknown>)[match[1]];
          if (!property) {
            throw new ReferenceError('Template: Property ' + match[1] + ' does not exist.');
          }
          if (match[2] === undefined) {
            // no square brackets
            switch (typeof property) {
              case 'string':
                latex += property;
                break;
              case 'object':
                if (isNode(property)) {
                  latex += (property as MathNode).toTex(options);
                } else if (Array.isArray(property)) {
                  // make array of Nodes into comma separated list
                  latex += property
                    .map(function (arg, index) {
                      if (isNode(arg)) {
                        return (arg as MathNode).toTex(options);
                      }
                      throw new TypeError(
                        'Template: ' + match[1] + '[' + index + '] is not a Node.'
                      );
                    })
                    .join(',');
                } else {
                  throw new TypeError(
                    'Template: ' + match[1] + ' has to be a Node, String or array of Nodes'
                  );
                }
                break;
              default:
                throw new TypeError(
                  'Template: ' + match[1] + ' has to be a Node, String or array of Nodes'
                );
            }
          } else {
            // with square brackets
            const indexed = (property as Record<string, unknown>)[match[2]];
            if (isNode(indexed)) {
              latex += (indexed as MathNode).toTex(options);
            } else {
              throw new TypeError('Template: ' + match[1] + '[' + match[2] + '] is not a Node.');
            }
          }
        }
      }
      latex += template.slice(inputPos); // append rest of the template

      return latex;
    }

    class FunctionNode extends Node {
      fn: MathNode;
      args: MathNode[];
      optional: boolean;

      /**
       * @constructor FunctionNode
       * @extends {./Node}
       * invoke a list with arguments on a node
       * @param fn
       *     Item resolving to a function on which to invoke
       *     the arguments, typically a SymbolNode or AccessorNode
       * @param args
       */
      constructor(fn: MathNode | string, args: MathNode[], optional?: boolean) {
        super();
        if (typeof fn === 'string') {
          fn = new SymbolNode(fn);
        }

        // validate input
        if (!isNode(fn)) throw new TypeError('Node expected as parameter "fn"');
        if (!Array.isArray(args) || !args.every(isNode)) {
          throw new TypeError('Array containing Nodes expected for parameter "args"');
        }
        const optionalType = typeof optional;
        if (!(optionalType === 'undefined' || optionalType === 'boolean')) {
          throw new TypeError('optional flag, if specified, must be boolean');
        }

        this.fn = fn as MathNode;
        this.args = args || [];
        this.optional = !!optional;
      }

      // readonly property name
      get name(): string {
        return (this.fn as { name?: string }).name || '';
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isFunctionNode(): boolean {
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
        // compile arguments
        const evalArgs = this.args.map((arg) => arg._compile(math, argNames));
        const fromOptionalChaining =
          this.optional ||
          (isAccessorNode(this.fn) && (this.fn as unknown as AccessorNodeLike).optionalChaining);

        if (isSymbolNode(this.fn)) {
          const name = (this.fn as unknown as { name: string }).name;
          if (!argNames[name]) {
            // we can statically determine whether the function
            // has the rawArgs property
            const fn =
              name in math ? (getMathNamespaceBinding(math, name) as MathFunction) : undefined;
            const isRaw = typeof fn === 'function' && fn.rawArgs === true;

            const resolveFn = (scope: Map<string, unknown>): MathFunction | undefined => {
              let value: unknown;
              if (scope.has(name)) {
                value = scope.get(name);
              } else if (name in math) {
                value = getMathNamespaceBinding(math, name);
              } else if (fromOptionalChaining) value = undefined;
              else return FunctionNode.onUndefinedFunction(name);

              if (typeof value === 'function' || (fromOptionalChaining && value === undefined)) {
                return value as MathFunction | undefined;
              }

              throw new TypeError(`'${name}' is not a function; its value is:\n  ${strin(value)}`);
            };

            if (isRaw) {
              // pass unevaluated parameters (nodes) to the function
              // "raw" evaluation
              const rawArgs = this.args;
              return function evalFunctionNode(
                scope: Map<string, unknown>,
                args: Record<string, unknown>,
                context: unknown
              ) {
                const fn = resolveFn(scope);

                // the original function can be overwritten in the scope with a non-rawArgs function
                if (fn!.rawArgs === true) {
                  return fn!(rawArgs, math, createSubScope(scope, args));
                } else {
                  // "regular" evaluation
                  const values = evalArgs.map((evalArg) => evalArg(scope, args, context));
                  return fn!(...values);
                }
              };
            } else {
              // "regular" evaluation
              switch (evalArgs.length) {
                case 0:
                  return function evalFunctionNode(
                    scope: Map<string, unknown>,
                    _args: Record<string, unknown>,
                    _context: unknown
                  ) {
                    const fn = resolveFn(scope);
                    if (fromOptionalChaining && fn === undefined) return undefined;
                    return fn!();
                  };
                case 1:
                  return function evalFunctionNode(
                    scope: Map<string, unknown>,
                    args: Record<string, unknown>,
                    context: unknown
                  ) {
                    const fn = resolveFn(scope);
                    if (fromOptionalChaining && fn === undefined) return undefined;
                    const evalArg0 = evalArgs[0];
                    return fn!(evalArg0(scope, args, context));
                  };
                case 2:
                  return function evalFunctionNode(
                    scope: Map<string, unknown>,
                    args: Record<string, unknown>,
                    context: unknown
                  ) {
                    const fn = resolveFn(scope);
                    if (fromOptionalChaining && fn === undefined) return undefined;
                    const evalArg0 = evalArgs[0];
                    const evalArg1 = evalArgs[1];
                    return fn!(evalArg0(scope, args, context), evalArg1(scope, args, context));
                  };
                default:
                  return function evalFunctionNode(
                    scope: Map<string, unknown>,
                    args: Record<string, unknown>,
                    context: unknown
                  ) {
                    const fn = resolveFn(scope);
                    if (fromOptionalChaining && fn === undefined) return undefined;
                    const values = evalArgs.map((evalArg) => evalArg(scope, args, context));
                    return fn!(...values);
                  };
              }
            }
          } else {
            // the function symbol is an argName
            const rawArgs = this.args;
            return function evalFunctionNode(
              scope: Map<string, unknown>,
              args: Record<string, unknown>,
              context: unknown
            ) {
              const fn = getSafeProperty(args, name) as MathFunction | undefined;
              if (fromOptionalChaining && fn === undefined) return undefined;
              if (typeof fn !== 'function') {
                throw new TypeError(
                  `Argument '${name}' was not a function; received: ${strin(fn)}`
                );
              }
              if (fn.rawArgs) {
                // "Raw" evaluation
                return fn(rawArgs, math, createSubScope(scope, args));
              } else {
                const values = evalArgs.map((evalArg) => evalArg(scope, args, context));
                return fn.apply(fn, values);
              }
            };
          }
        } else if (
          isAccessorNode(this.fn) &&
          isIndexNode((this.fn as unknown as AccessorNodeLike).index) &&
          (this.fn as unknown as AccessorNodeLike).index.isObjectProperty()
        ) {
          // execute the function with the right context:
          // the object of the AccessorNode

          const accessor = this.fn as unknown as AccessorNodeLike;
          const evalObject = accessor.object._compile(math, argNames);
          const prop = accessor.index.getObjectProperty();
          const rawArgs = this.args;

          return function evalFunctionNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            const object = evalObject(scope, args, context);

            // Optional chaining: if the base object is nullish, short-circuit to undefined
            if (fromOptionalChaining && (object == null || isMissingMember(object, prop))) {
              return undefined;
            }

            const fn = getSafeMethod(object, prop) as MathFunction;

            if (fn?.rawArgs) {
              // "Raw" evaluation
              return fn(rawArgs, math, createSubScope(scope, args));
            } else {
              // "regular" evaluation
              const values = evalArgs.map((evalArg) => evalArg(scope, args, context));
              return fn.apply(object, values);
            }
          };
        } else {
          // (node as any).fn.isAccessorNode && !(node as any).fn.index.isObjectProperty()
          // we have to dynamically determine whether the function has the
          // rawArgs property
          const fnExpr = this.fn.toString();
          const evalFn = this.fn._compile(math, argNames);
          const rawArgs = this.args;

          return function evalFunctionNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ) {
            const fn = evalFn(scope, args, context);
            if (fromOptionalChaining && fn === undefined) return undefined;
            if (typeof fn !== 'function') {
              throw new TypeError(
                `Expression '${fnExpr}' did not evaluate to a function; value is:` +
                  `\n  ${strin(fn)}`
              );
            }
            if ((fn as MathFunction).rawArgs) {
              // "Raw" evaluation
              return fn(rawArgs, math, createSubScope(scope, args));
            } else {
              // "regular" evaluation
              const values = evalArgs.map((evalArg) => evalArg(scope, args, context));
              return fn.apply(fn, values);
            }
          };
        }
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: MathNode) => void): void {
        callback(this.fn, 'fn', this);

        for (let i = 0; i < this.args.length; i++) {
          callback(this.args[i], 'args[' + i + ']', this);
        }
      }

      /**
       * Create a new FunctionNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(callback: (child: MathNode, path: string, parent: MathNode) => MathNode): FunctionNode {
        const fn = this._ifNode(callback(this.fn, 'fn', this));
        const args = mapChildArray(this, this.args, 'args', callback);
        return new FunctionNode(fn, args);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): FunctionNode {
        return new FunctionNode(this.fn, this.args.slice(0));
      }

      /**
       * Throws an error 'Undefined function {name}'
       * @param name
       */
      static onUndefinedFunction = function (name: string): never {
        throw new Error('Undefined function ' + name);
      };

      /**
       * Get string representation. (wrapper function)
       * This overrides parts of Node's toString function.
       * If callback is an object containing callbacks, it
       * calls the correct callback for the current node,
       * otherwise it falls back to calling Node's toString
       * function.
       *
       * @param options
       * @returns str
       * @override
       */
      toString(options?: StringOptions): string {
        let customString;
        const name = this.fn.toString(options);
        if (
          options &&
          typeof options.handler === 'object' &&
          hasOwnProperty(options.handler, name)
        ) {
          // callback is a map of callback functions
          customString = options.handler[name](this, options);
        }

        if (typeof customString !== 'undefined') {
          return customString;
        }

        // fall back to Node's toString
        return super.toString(options);
      }

      /**
       * Get string representation
       * @param options
       * @returns str
       */
      _toString(options?: StringOptions): string {
        const args = this.args.map(function (arg) {
          return arg.toString(options);
        });

        const fn = isFunctionAssignmentNode(this.fn)
          ? '(' + this.fn.toString(options) + ')'
          : this.fn.toString(options);

        // format the arguments like "add(2, 4.2)"
        return fn + '(' + args.join(', ') + ')';
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<string, { fn: MathNode; args: MathNode[] }> {
        return jsonTagged(name, { fn: this.fn, args: this.args });
      }

      /**
       * Instantiate an AssignmentNode from its JSON representation
       * @param json - An object structured like
       *                       `{"mathjs": "FunctionNode", fn: ..., args: ...}`,
       *                       where mathjs is optional
       */
      static fromJSON = function (json: { fn: MathNode; args: MathNode[] }): FunctionNode {
        return new FunctionNode(json.fn, json.args);
      };

      /**
       * Get HTML representation
       * @param options
       * @returns str
       */
      _toHTML(options?: StringOptions): string {
        const args = this.args.map(function (arg) {
          return arg.toHTML(options);
        });

        // format the arguments like "add(2, 4.2)"
        return (
          '<span class="math-function">' +
          escape(this.fn) +
          '</span><span class="math-paranthesis math-round-parenthesis">(</span>' +
          args.join('<span class="math-separator">,</span>') +
          '<span class="math-paranthesis math-round-parenthesis">)</span>'
        );
      }

      /**
       * Get LaTeX representation. (wrapper function)
       * This overrides parts of Node's toTex function.
       * If callback is an object containing callbacks, it
       * calls the correct callback for the current node,
       * otherwise it falls back to calling Node's toTex
       * function.
       *
       * @param options
       */
      toTex(options?: StringOptions): string {
        let customTex;
        if (
          options &&
          typeof options.handler === 'object' &&
          hasOwnProperty(options.handler, this.name)
        ) {
          // callback is a map of callback functions
          customTex = options.handler[this.name](this, options);
        }

        if (typeof customTex !== 'undefined') {
          return customTex;
        }

        // fall back to Node's toTex
        return super.toTex(options);
      }

      /**
       * Get the MathML representation of this node.
       * @returns str
       */
      _toMathML(): string {
        const fnNode = this.fn as unknown as { name?: string };
        const name = fnNode.name ?? String(this.fn);
        const args = this.args;
        if (name === 'sqrt' && args.length === 1) return `<msqrt>${args[0].toMathML()}</msqrt>`;
        if (name === 'cbrt' && args.length === 1) {
          return `<mroot><mrow>${args[0].toMathML()}</mrow><mn>3</mn></mroot>`;
        }
        if (name === 'nthRoot' && args.length === 2) {
          return `<mroot><mrow>${args[0].toMathML()}</mrow><mrow>${args[1].toMathML()}</mrow></mroot>`;
        }
        if (name === 'abs' && args.length === 1) {
          return `<mrow><mo>|</mo>${args[0].toMathML()}<mo>|</mo></mrow>`;
        }
        const inner = args.map((a) => a.toMathML()).join('<mo>,</mo>');
        return `<mrow>${toMathMLSymbol(name)}<mo>&#x2061;</mo><mrow><mo>(</mo>${inner}<mo>)</mo></mrow></mrow>`;
      }

      _toTex(options?: StringOptions): string {
        const args = this.args.map(function (arg) {
          // get LaTeX of the arguments
          return arg.toTex(options);
        });

        let latexConverter: LatexConverter | undefined;

        if ((latexFunctions as Record<string, LatexConverter>)[this.name]) {
          latexConverter = (latexFunctions as Record<string, LatexConverter>)[this.name];
        }

        // toTex property on the function itself
        const mathEntry = math[this.name] as { toTex?: LatexConverter } | undefined;
        if (
          mathEntry &&
          (typeof mathEntry.toTex === 'function' ||
            typeof mathEntry.toTex === 'object' ||
            typeof mathEntry.toTex === 'string')
        ) {
          // .toTex is a callback function
          latexConverter = mathEntry.toTex;
        }

        let customToTex: string | undefined;
        switch (typeof latexConverter) {
          case 'function': // a callback function
            customToTex = latexConverter(this, options);
            break;
          case 'string': // a template string
            customToTex = expandTemplate(latexConverter, this, options);
            break;
          case 'object': {
            // an object with different "converters" for different
            // numbers of arguments
            const conv = latexConverter[args.length];
            switch (typeof conv) {
              case 'function':
                customToTex = conv(this, options);
                break;
              case 'string':
                customToTex = expandTemplate(conv, this, options);
                break;
            }
            break;
          }
        }

        if (typeof customToTex !== 'undefined') {
          return customToTex;
        }

        return expandTemplate(defaultTemplate, this, options);
      }

      /**
       * Get identifier.
       */
      getIdentifier(): string {
        return this.type + ':' + this.name;
      }
    }

    return FunctionNode;
  },
  { isClass: true, isNode: true },
  functionNodeDefaults
);
