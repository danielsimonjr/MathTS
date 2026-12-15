import { nodeDefaults } from './default-node.js';
import { isNode, isConstantNode, isOperatorNode, isParenthesisNode } from '../guards/is.js';
import { map } from '../utils/array.js';
import { createSubScope } from '../evaluator/scope.js';
import { escape } from '../utils/string.js';
import { customsFor } from '../sandbox/customs.js';
import { getAssociativity, getPrecedence, isAssociativeWith, properties } from '../operators.js';
import { latexOperators } from '../utils/latex.js';
import { escapeMathML, inlineOperator, parenthesizeLower } from '../utils/mathml.js';
import { factory } from '../factory/factory.js';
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
  parenthesis?: 'keep' | 'auto' | 'all';
  implicit?: 'hide' | 'show';
  [key: string]: unknown;
}

interface Dependencies {
  Node: new (...args: unknown[]) => MathNode;
}

// Per-operator LaTeX parenthesization flags stored in `properties` (operators.ts).
type LatexProperties = {
  latexLeftParens?: boolean;
  latexRightParens?: boolean;
  latexParens?: boolean;
};

const name = 'OperatorNode';
const dependencies = ['Node'];

/**
 * Join the LaTeX of an operator and of its operand. A command (`\neg`, `\cdot`, `\wedge`)
 * that meets a letter needs a space, or TeX reads one command (`\negtrue`): the TeX of `true`,
 * `false` and `null` starts with a letter, and the TeX of a symbol carries its own leading space.
 * A digit, a bracket or a command needs no space.
 */
export const createOperatorNode = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ Node }: Dependencies, supplied) => {
    const { getSafeProperty, isSafeMethod } = customsFor(supplied);
    const compat = supplied?.compatSyntax === true;
    /**
     * Join the LaTeX of an operator and of its operand. A command (`\\neg`, `\\cdot`, `\\wedge`)
     * that meets a letter needs a space, or TeX reads one command (`\\negtrue`): the TeX of `true`,
     * `false` and `null` starts with a letter, and the TeX of a symbol carries its own leading space.
     * A digit, a bracket or a command needs no space. mathjs adds no space; the mathjs
     * policy follows it.
     */
    function joinOperatorTex(op: string, operand: string): string {
      if (compat) return op + operand;
      return op + (/\\[A-Za-z]+$/.test(op) && /^[A-Za-z]/.test(operand) ? ' ' : '') + operand;
    }
    /**
     * Returns true if the expression starts with a constant, under
     * the current parenthesization.
     * @param expr - The node to test.
     * @param parenthesis - The parenthesis option. If the value is `'auto'`, the test skips ParenthesisNode wrappers.
     * @returns `true` if the node, or the first argument along a chain of OperatorNodes, is a ConstantNode.
     */
    function startsWithConstant(expr: MathNode, parenthesis: string): boolean {
      let curNode = expr;
      if (parenthesis === 'auto') {
        while (isParenthesisNode(curNode))
          curNode = (curNode as unknown as { content: MathNode }).content;
      }
      if (isConstantNode(curNode)) return true;
      if (isOperatorNode(curNode)) {
        return startsWithConstant(
          (curNode as unknown as { args: MathNode[] }).args[0],
          parenthesis
        );
      }
      return false;
    }

    /**
     * ConstantNode(-2).toString() is `-2`. Used as an infix operand that
     * string is parsed as unary minus, so `-2 ^ 2` becomes `-(2^2)`.
     * Parenthesize the negative literal; LaTeX already braces it as `{-2}`.
     */
    function isNegativeNumberConstant(arg: MathNode): boolean {
      const content = arg.getContent();
      if (!isConstantNode(content)) return false;
      const value = (content as { value?: unknown }).value;
      return typeof value === 'number' && value < 0;
    }

    function parenthesizeNegativeConstants(args: MathNode[], parens: boolean[]): boolean[] {
      return args.map((arg, i) => parens[i] === true || isNegativeNumberConstant(arg));
    }

    /**
     * Calculate which parentheses are necessary. Gets an OperatorNode
     * (which is the root of the tree) and an Array of Nodes
     * (this.args) and returns an array where 'true' means that an argument
     * has to be enclosed in parentheses whereas 'false' means the opposite.
     *
     * @param root
     * @param parenthesis
     * @param args
     * @param latex
     * @private
     */
    function calculateNecessaryParentheses(
      root: OperatorNode,
      parenthesis: string,
      implicit: string,
      args: MathNode[],
      latex: boolean
    ): boolean[] {
      // precedence of the root OperatorNode. `root` is always an OperatorNode
      // with a registered operator identifier when this runs (it is the node
      // being stringified), so getPrecedence never returns null for it — only
      // operands may lack a precedence. Narrowed to `number` accordingly.
      const precedence = getPrecedence(root, parenthesis, implicit, undefined) as number;
      const associativity = getAssociativity(root, parenthesis);

      if (
        parenthesis === 'all' ||
        (args.length > 2 &&
          root.getIdentifier() !== 'OperatorNode:add' &&
          root.getIdentifier() !== 'OperatorNode:multiply')
      ) {
        return parenthesizeNegativeConstants(
          args,
          args.map(function (arg: MathNode): boolean {
            switch (
              arg.getContent().type // Nodes that don't need extra parentheses
            ) {
              case 'ArrayNode':
              case 'ConstantNode':
              case 'SymbolNode':
              case 'ParenthesisNode':
                return false;
              default:
                return true;
            }
          })
        );
      }

      // Initialised to [] so the n-ary `default` branch is definitely assigned;
      // that branch is only reached for add/multiply (the early return above
      // handles every other >2-arg operator), so this default is never observed.
      let result: boolean[] = [];
      switch (args.length) {
        case 0:
          result = [];
          break;

        case 1: // unary operators
          {
            // precedence of the operand
            const operandPrecedence = getPrecedence(args[0], parenthesis, implicit, root);

            // handle special cases for LaTeX, where some of the parentheses aren't needed
            if (latex && operandPrecedence !== null) {
              let operandIdentifier: string;
              let rootIdentifier: string;
              if (parenthesis === 'keep') {
                operandIdentifier = args[0].getIdentifier();
                rootIdentifier = root.getIdentifier();
              } else {
                // Ignore Parenthesis Nodes when not in 'keep' mode
                operandIdentifier = args[0].getContent().getIdentifier();
                rootIdentifier = root.getContent().getIdentifier();
              }
              if (
                (properties[precedence] as unknown as Record<string, LatexProperties>)[
                  rootIdentifier
                ].latexLeftParens === false
              ) {
                result = [false];
                break;
              }

              if (
                (properties[operandPrecedence] as unknown as Record<string, LatexProperties>)[
                  operandIdentifier
                ].latexParens === false
              ) {
                result = [false];
                break;
              }
            }

            if (operandPrecedence === null) {
              // if the operand has no defined precedence, no parens are needed
              result = [false];
              break;
            }

            if (operandPrecedence <= precedence) {
              // if the operands precedence is lower, parens are needed
              result = [true];
              break;
            }

            // otherwise, no parens needed
            result = [false];
          }
          break;
        case 2: // binary operators
          {
            let lhsParens: boolean; // left hand side needs parenthesis?
            // precedence of the left hand side
            const lhsPrecedence = getPrecedence(args[0], parenthesis, implicit, root);
            // is the root node associative with the left hand side
            const assocWithLhs = isAssociativeWith(root, args[0], parenthesis);

            if (lhsPrecedence === null) {
              // if the left hand side has no defined precedence, no parens are needed
              // FunctionNode for example
              lhsParens = false;
            } else if (lhsPrecedence === precedence && associativity === 'right' && !assocWithLhs) {
              // In case of equal precedence, if the root node is left associative
              // parens are **never** necessary for the left hand side.
              // If it is right associative however, parens are necessary
              // if the root node isn't associative with the left hand side
              lhsParens = true;
            } else if (lhsPrecedence < precedence) {
              lhsParens = true;
            } else {
              lhsParens = false;
            }

            let rhsParens: boolean; // right hand side needs parenthesis?
            // precedence of the right hand side
            const rhsPrecedence = getPrecedence(args[1], parenthesis, implicit, root);
            // is the root node associative with the right hand side?
            const assocWithRhs = isAssociativeWith(root, args[1], parenthesis);

            if (rhsPrecedence === null) {
              // if the right hand side has no defined precedence, no parens are needed
              // FunctionNode for example
              rhsParens = false;
            } else if (rhsPrecedence === precedence && associativity === 'left' && !assocWithRhs) {
              // In case of equal precedence, if the root node is right associative
              // parens are **never** necessary for the right hand side.
              // If it is left associative however, parens are necessary
              // if the root node isn't associative with the right hand side
              rhsParens = true;
            } else if (rhsPrecedence < precedence) {
              rhsParens = true;
            } else {
              rhsParens = false;
            }

            // handle special cases for LaTeX, where some of the parentheses aren't needed
            if (latex) {
              let rootIdentifier: string;
              let lhsIdentifier: string;
              let rhsIdentifier: string;
              if (parenthesis === 'keep') {
                rootIdentifier = root.getIdentifier();
                lhsIdentifier = root.args[0].getIdentifier();
                rhsIdentifier = root.args[1].getIdentifier();
              } else {
                // Ignore ParenthesisNodes when not in 'keep' mode
                rootIdentifier = root.getContent().getIdentifier();
                lhsIdentifier = root.args[0].getContent().getIdentifier();
                rhsIdentifier = root.args[1].getContent().getIdentifier();
              }

              if (lhsPrecedence !== null) {
                if (
                  (properties[precedence] as unknown as Record<string, LatexProperties>)[
                    rootIdentifier
                  ].latexLeftParens === false
                ) {
                  lhsParens = false;
                }

                if (
                  (properties[lhsPrecedence] as unknown as Record<string, LatexProperties>)[
                    lhsIdentifier
                  ].latexParens === false
                ) {
                  lhsParens = false;
                }
              }

              if (rhsPrecedence !== null) {
                if (
                  (properties[precedence] as unknown as Record<string, LatexProperties>)[
                    rootIdentifier
                  ].latexRightParens === false
                ) {
                  rhsParens = false;
                }

                if (
                  (properties[rhsPrecedence] as unknown as Record<string, LatexProperties>)[
                    rhsIdentifier
                  ].latexParens === false
                ) {
                  rhsParens = false;
                }
              }
            }

            result = [lhsParens, rhsParens];
          }
          break;

        default:
          if (
            root.getIdentifier() === 'OperatorNode:add' ||
            root.getIdentifier() === 'OperatorNode:multiply'
          ) {
            result = args.map(function (arg: MathNode): boolean {
              const argPrecedence = getPrecedence(arg, parenthesis, implicit, root);
              const assocWithArg = isAssociativeWith(root, arg, parenthesis);
              const argAssociativity = getAssociativity(arg, parenthesis);
              if (argPrecedence === null) {
                // if the argument has no defined precedence, no parens are needed
                return false;
              } else if (
                precedence === argPrecedence &&
                associativity === argAssociativity &&
                !assocWithArg
              ) {
                return true;
              } else if (argPrecedence < precedence) {
                return true;
              }

              return false;
            });
          }
          break;
      }

      // Handles an edge case of parentheses with implicit multiplication
      // of ConstantNode.
      // In that case, parenthesize ConstantNodes that follow an unparenthesized
      // expression, even though they normally wouldn't be printed.
      if (
        args.length >= 2 &&
        root.getIdentifier() === 'OperatorNode:multiply' &&
        root.implicit &&
        parenthesis !== 'all' &&
        implicit === 'hide'
      ) {
        for (let i = 1; i < result.length; ++i) {
          if (
            startsWithConstant(args[i], parenthesis) &&
            !result[i - 1] &&
            (parenthesis !== 'keep' || !isParenthesisNode(args[i - 1]))
          ) {
            result[i] = true;
          }
        }
      }

      return parenthesizeNegativeConstants(args, result);
    }

    class OperatorNode extends Node {
      // Declared in the order mathjs assigns them, which is the order of `Object.keys`.
      implicit: boolean;
      isPercentage: boolean;
      op: string;
      fn: string;
      args: MathNode[];

      /**
       * @constructor OperatorNode
       * @extends {Node}
       * An operator with two arguments, like 2+3
       *
       * @param op - Operator name, for example '+'
       * @param fn - Function name, for example 'add'
       * @param args - Operator arguments
       * @param implicit - Optional. Is this an implicit multiplication?
       * @param isPercentage - Optional. Is this an percentage Operation?
       */
      constructor(
        op: string,
        fn: string,
        args: MathNode[],
        implicit?: boolean,
        isPercentage?: boolean
      ) {
        super();
        // validate input
        if (typeof op !== 'string') {
          throw new TypeError('string expected for parameter "op"');
        }
        if (typeof fn !== 'string') {
          throw new TypeError('string expected for parameter "fn"');
        }
        if (!Array.isArray(args) || !args.every(isNode)) {
          throw new TypeError('Array containing Nodes expected for parameter "args"');
        }

        this.implicit = implicit === true;
        this.isPercentage = isPercentage === true;
        this.op = op;
        this.fn = fn;
        this.args = args || [];
      }
      static name = name;
      get type(): string {
        return name;
      }
      get isOperatorNode(): boolean {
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
        // validate fn
        if (typeof this.fn !== 'string' || !isSafeMethod(math, this.fn)) {
          if (!math[this.fn]) {
            throw new Error('Function ' + this.fn + ' missing in provided namespace "math"');
          } else {
            throw new Error('No access to function "' + this.fn + '"');
          }
        }

        const fn = getSafeProperty(math, this.fn) as ((...args: unknown[]) => unknown) & {
          rawArgs?: boolean;
        };
        const evalArgs = map(this.args, function (arg: MathNode): CompileFunction {
          return arg._compile(math, argNames);
        });

        if (typeof fn === 'function' && fn.rawArgs === true) {
          // pass unevaluated parameters (nodes) to the function
          // "raw" evaluation
          const rawArgs = this.args;
          return function evalOperatorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            _context: unknown
          ): unknown {
            return fn(rawArgs, math, createSubScope(scope, args));
          };
        } else if (evalArgs.length === 1) {
          const evalArg0 = evalArgs[0];
          return function evalOperatorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ): unknown {
            return fn(evalArg0(scope, args, context));
          };
        } else if (evalArgs.length === 2) {
          const evalArg0 = evalArgs[0];
          const evalArg1 = evalArgs[1];
          return function evalOperatorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ): unknown {
            return fn(evalArg0(scope, args, context), evalArg1(scope, args, context));
          };
        } else {
          return function evalOperatorNode(
            scope: Map<string, unknown>,
            args: Record<string, unknown>,
            context: unknown
          ): unknown {
            return fn(
              ...map(evalArgs, function (evalArg: CompileFunction): unknown {
                return evalArg(scope, args, context);
              })
            );
          };
        }
      }

      /**
       * Execute a callback for each of the child nodes of this node
       * @param callback
       */
      forEach(callback: (child: MathNode, path: string, parent: OperatorNode) => void): void {
        for (let i = 0; i < this.args.length; i++) {
          callback(this.args[i], 'args[' + i + ']', this);
        }
      }

      /**
       * Create a new OperatorNode whose children are the results of calling
       * the provided callback function for each child of the original node.
       * @param callback
       * @returns Returns a transformed copy of the node
       */
      map(
        callback: (child: MathNode, path: string, parent: OperatorNode) => MathNode
      ): OperatorNode {
        const args = mapChildArray(this, this.args, 'args', callback);
        return new OperatorNode(this.op, this.fn, args, this.implicit, this.isPercentage);
      }

      /**
       * Create a clone of this node, a shallow copy
       */
      clone(): OperatorNode {
        return new OperatorNode(
          this.op,
          this.fn,
          this.args.slice(0),
          this.implicit,
          this.isPercentage
        );
      }

      /**
       * Check whether this is an unary OperatorNode:
       * has exactly one argument, like `-a`.
       * @returns `true` when an unary operator node, `false` otherwise.
       */
      isUnary(): boolean {
        return this.args.length === 1;
      }

      /**
       * Check whether this is a binary OperatorNode:
       * has exactly two arguments, like `a + b`.
       * @returns `true` when a binary operator node, `false` otherwise.
       */
      isBinary(): boolean {
        return this.args.length === 2;
      }

      /**
       * Get string representation.
       * @param options
       * @returns str
       */
      _toString(options?: StringOptions): string {
        const parenthesis = options && options.parenthesis ? options.parenthesis : 'keep';
        const implicit = options && options.implicit ? options.implicit : 'hide';
        const args = this.args;
        const parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, false);

        if (args.length === 1) {
          // unary operators
          const assoc = getAssociativity(this, parenthesis);

          let operand = args[0].toString(options);
          if (parens[0]) {
            operand = '(' + operand + ')';
          }

          // for example for "not", we want a space between operand and argument
          const opIsNamed = /[a-zA-Z]+/.test(this.op);

          if (assoc === 'right') {
            // prefix operator
            return this.op + (opIsNamed ? ' ' : '') + operand;
          } else if (assoc === 'left') {
            // postfix
            return operand + (opIsNamed ? ' ' : '') + this.op;
          }

          // fall back to postfix
          return operand + this.op;
        } else if (args.length === 2) {
          let lhs = args[0].toString(options); // left hand side
          let rhs = args[1].toString(options); // right hand side
          if (parens[0]) {
            // left hand side in parenthesis?
            lhs = '(' + lhs + ')';
          }
          if (parens[1]) {
            // right hand side in parenthesis?
            rhs = '(' + rhs + ')';
          }

          if (
            this.implicit &&
            this.getIdentifier() === 'OperatorNode:multiply' &&
            implicit === 'hide'
          ) {
            return lhs + ' ' + rhs;
          }

          return lhs + ' ' + this.op + ' ' + rhs;
        } else if (
          args.length > 2 &&
          (this.getIdentifier() === 'OperatorNode:add' ||
            this.getIdentifier() === 'OperatorNode:multiply')
        ) {
          const stringifiedArgs = args.map(function (arg: MathNode, index: number): string {
            let argStr = arg.toString(options);
            if (parens[index]) {
              // put in parenthesis?
              argStr = '(' + argStr + ')';
            }

            return argStr;
          });

          if (
            this.implicit &&
            this.getIdentifier() === 'OperatorNode:multiply' &&
            implicit === 'hide'
          ) {
            return stringifiedArgs.join(' ');
          }

          return stringifiedArgs.join(' ' + this.op + ' ');
        } else {
          // fallback to formatting as a function call
          return this.fn + '(' + this.args.join(', ') + ')';
        }
      }

      /**
       * Get a JSON representation of the node
       */
      toJSON(): JsonTagged<
        string,
        { op: string; fn: string; args: MathNode[]; implicit: boolean; isPercentage: boolean }
      > {
        return jsonTagged(name, {
          op: this.op,
          fn: this.fn,
          args: this.args,
          implicit: this.implicit,
          isPercentage: this.isPercentage,
        });
      }

      /**
       * Instantiate an OperatorNode from its JSON representation
       * @param json
       *     An object structured like
       *     ```
       *     {"mathjs": "OperatorNode",
       *      "op": "+", "fn": "add", "args": [...],
       *      "implicit": false,
       *      "isPercentage":false}
       *     ```
       *     where mathjs is optional
       */
      static fromJSON(json: {
        op: string;
        fn: string;
        args: MathNode[];
        implicit: boolean;
        isPercentage: boolean;
      }): OperatorNode {
        return new OperatorNode(json.op, json.fn, json.args, json.implicit, json.isPercentage);
      }

      /**
       * Get HTML representation.
       * @param options
       * @returns str
       */
      _toHTML(options?: StringOptions): string {
        const parenthesis = options && options.parenthesis ? options.parenthesis : 'keep';
        const implicit = options && options.implicit ? options.implicit : 'hide';
        const args = this.args;
        const parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, false);

        if (args.length === 1) {
          // unary operators
          const assoc = getAssociativity(this, parenthesis);

          let operand = args[0].toHTML(options);
          if (parens[0]) {
            operand =
              '<span class="math-parenthesis math-round-parenthesis">(</span>' +
              operand +
              '<span class="math-parenthesis math-round-parenthesis">)</span>';
          }

          if (assoc === 'right') {
            // prefix operator
            return (
              '<span class="math-operator math-unary-operator ' +
              'math-lefthand-unary-operator">' +
              escape(this.op) +
              '</span>' +
              operand
            );
          } else {
            // postfix when assoc === 'left' or undefined
            return (
              operand +
              '<span class="math-operator math-unary-operator ' +
              'math-righthand-unary-operator">' +
              escape(this.op) +
              '</span>'
            );
          }
        } else if (args.length === 2) {
          // binary operatoes
          let lhs = args[0].toHTML(options); // left hand side
          let rhs = args[1].toHTML(options); // right hand side
          if (parens[0]) {
            // left hand side in parenthesis?
            lhs =
              '<span class="math-parenthesis math-round-parenthesis">(</span>' +
              lhs +
              '<span class="math-parenthesis math-round-parenthesis">)</span>';
          }
          if (parens[1]) {
            // right hand side in parenthesis?
            rhs =
              '<span class="math-parenthesis math-round-parenthesis">(</span>' +
              rhs +
              '<span class="math-parenthesis math-round-parenthesis">)</span>';
          }

          if (
            this.implicit &&
            this.getIdentifier() === 'OperatorNode:multiply' &&
            implicit === 'hide'
          ) {
            return (
              lhs +
              '<span class="math-operator math-binary-operator ' +
              'math-implicit-binary-operator"></span>' +
              rhs
            );
          }

          return (
            lhs +
            '<span class="math-operator math-binary-operator ' +
            'math-explicit-binary-operator">' +
            escape(this.op) +
            '</span>' +
            rhs
          );
        } else {
          const stringifiedArgs = args.map(function (arg: MathNode, index: number): string {
            let argStr = arg.toHTML(options);
            if (parens[index]) {
              // put in parenthesis?
              argStr =
                '<span class="math-parenthesis math-round-parenthesis">(</span>' +
                argStr +
                '<span class="math-parenthesis math-round-parenthesis">)</span>';
            }

            return argStr;
          });

          if (
            args.length > 2 &&
            (this.getIdentifier() === 'OperatorNode:add' ||
              this.getIdentifier() === 'OperatorNode:multiply')
          ) {
            if (
              this.implicit &&
              this.getIdentifier() === 'OperatorNode:multiply' &&
              implicit === 'hide'
            ) {
              return stringifiedArgs.join(
                '<span class="math-operator math-binary-operator ' +
                  'math-implicit-binary-operator"></span>'
              );
            }

            return stringifiedArgs.join(
              '<span class="math-operator math-binary-operator ' +
                'math-explicit-binary-operator">' +
                escape(this.op) +
                '</span>'
            );
          } else {
            // fallback to formatting as a function call
            return (
              '<span class="math-function">' +
              escape(this.fn) +
              '</span><span class="math-paranthesis math-round-parenthesis">' +
              '(</span>' +
              stringifiedArgs.join('<span class="math-separator">,</span>') +
              '<span class="math-paranthesis math-round-parenthesis">)</span>'
            );
          }
        }
      }

      /**
       * Get the MathML representation of this node.
       * @returns str
       */
      _toMathML(): string {
        const fn = this.fn;
        const args = this.args;
        if (fn === 'divide' && args.length === 2) {
          return `<mfrac><mrow>${args[0].toMathML()}</mrow><mrow>${args[1].toMathML()}</mrow></mfrac>`;
        }
        if (fn === 'pow' && args.length === 2) {
          return `<msup><mrow>${args[0].toMathML()}</mrow><mrow>${args[1].toMathML()}</mrow></msup>`;
        }
        // Wrap a child operator of lower precedence in visual parens.
        const child = (arg: MathNode): string =>
          parenthesizeLower(
            arg.toMathML(),
            isOperatorNode(arg) ? (arg as unknown as { fn: string }).fn : undefined,
            fn
          );
        if (args.length === 1) {
          const op = this.op === '-' || this.op === '+' ? this.op : escapeMathML(this.op);
          const operand = child(args[0]);
          // Postfix when left-associative (factorial `5!`, ctranspose `A'`),
          // prefix otherwise (unaryMinus `-x`, not) — mirrors `_toHTML`.
          return getAssociativity(this, 'keep') === 'right'
            ? `<mrow><mo>${op}</mo>${operand}</mrow>`
            : `<mrow>${operand}<mo>${op}</mo></mrow>`;
        }
        if (args.length >= 2) {
          const opMml =
            fn === 'multiply'
              ? this.implicit
                ? '<mo>&#x2062;</mo>'
                : '<mo>&#x22C5;</mo>'
              : inlineOperator(fn, this.op);
          return `<mrow>${args.map(child).join(opMml)}</mrow>`;
        }
        return `<mtext>${escapeMathML(this.toString())}</mtext>`;
      }

      _toTex(options?: StringOptions): string {
        const parenthesis = options && options.parenthesis ? options.parenthesis : 'keep';
        const implicit = options && options.implicit ? options.implicit : 'hide';
        const args = this.args;
        const parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, true);

        let op = (latexOperators as Record<string, string>)[this.fn];
        op = typeof op === 'undefined' ? this.op : op; // fall back to using this.op

        if (args.length === 1) {
          // unary operators
          const assoc = getAssociativity(this, parenthesis);

          let operand = args[0].toTex(options);
          if (parens[0]) {
            operand = `\\left(${operand}\\right)`;
          }

          if (assoc === 'right') {
            // prefix operator
            return joinOperatorTex(op, operand);
          } else if (assoc === 'left') {
            // postfix operator
            return operand + op;
          }

          // fall back to postfix
          return operand + op;
        } else if (args.length === 2) {
          // binary operators
          const lhs = args[0]; // left hand side
          let lhsTex = lhs.toTex(options);
          if (parens[0]) {
            lhsTex = `\\left(${lhsTex}\\right)`;
          }

          const rhs = args[1]; // right hand side
          let rhsTex = rhs.toTex(options);
          if (parens[1]) {
            rhsTex = `\\left(${rhsTex}\\right)`;
          }

          // handle some exceptions (due to the way LaTeX works)
          let lhsIdentifier: string;
          if (parenthesis === 'keep') {
            lhsIdentifier = lhs.getIdentifier();
          } else {
            // Ignore ParenthesisNodes if in 'keep' mode
            lhsIdentifier = lhs.getContent().getIdentifier();
          }
          switch (this.getIdentifier()) {
            case 'OperatorNode:divide':
              // op contains '\\frac' at this point
              return op + '{' + lhsTex + '}' + '{' + rhsTex + '}';
            case 'OperatorNode:pow':
              lhsTex = '{' + lhsTex + '}';
              rhsTex = '{' + rhsTex + '}';
              switch (lhsIdentifier) {
                case 'ConditionalNode': //
                case 'OperatorNode:divide':
                  lhsTex = `\\left(${lhsTex}\\right)`;
              }
              break;
            case 'OperatorNode:multiply':
              if (this.implicit && implicit === 'hide') {
                return lhsTex + '~' + rhsTex;
              }
          }
          return lhsTex + joinOperatorTex(op, rhsTex);
        } else if (
          args.length > 2 &&
          (this.getIdentifier() === 'OperatorNode:add' ||
            this.getIdentifier() === 'OperatorNode:multiply')
        ) {
          const texifiedArgs = args.map(function (arg: MathNode, index: number): string {
            let argStr = arg.toTex(options);
            if (parens[index]) {
              argStr = `\\left(${argStr}\\right)`;
            }
            return argStr;
          });

          if (
            this.getIdentifier() === 'OperatorNode:multiply' &&
            this.implicit &&
            implicit === 'hide'
          ) {
            return texifiedArgs.join('~');
          }

          return texifiedArgs.reduce((tex, arg) => tex + joinOperatorTex(op, arg));
        } else {
          // fall back to formatting as a function call
          // as this is a fallback, it doesn't use
          // fancy function names
          return (
            '\\mathrm{' +
            this.fn +
            '}\\left(' +
            args
              .map(function (arg: MathNode): string {
                return arg.toTex(options);
              })
              .join(',') +
            '\\right)'
          );
        }
      }

      /**
       * Get identifier.
       */
      getIdentifier(): string {
        return this.type + ':' + this.fn;
      }
    }

    return OperatorNode;
  },
  { isClass: true, isNode: true },
  nodeDefaults
);
