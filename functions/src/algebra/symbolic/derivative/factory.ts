import { isSymbolNode, isConstantNode } from '../simplify/guards.js';
import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  factoryTypeOf as typeOf,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  ParenthesisNode,
  FunctionNode,
  OperatorNode,
  FunctionAssignmentNode,
} from '../node-types.js';
import type { ConstNodeLike, DerivativeDependencies } from './types.js';
import { createRules } from './rules.js';

const name = 'derivative';
const dependencies = [
  'typed',
  'config',
  'parse',
  'simplify',
  'equal',
  'isZero',
  'numeric',
  'ConstantNode',
  'FunctionNode',
  'OperatorNode',
  'ParenthesisNode',
  'SymbolNode',
];

/**
 * Build the derivative factory. The reference variant keeps the mathjs 15.3.0 rule
 * set: it throws for the special functions whose derivatives MathTS added (#1709),
 * so the compat layer reports what mathjs reports.
 */
function derivativeFactory(reference: boolean) {
  return factory(
    name,
    dependencies,
    ({
      typed,
      config,
      parse,
      simplify,
      equal,
      isZero,
      numeric,
      ConstantNode,
      FunctionNode,
      OperatorNode,
      ParenthesisNode,
      SymbolNode,
    }: DerivativeDependencies) => {
      /**
       * Takes the derivative of an expression expressed in parser Nodes.
       * The derivative will be taken over the supplied variable in the
       * second parameter. If there are multiple variables in the expression,
       * it will return a partial derivative.
       *
       * This uses rules of differentiation which can be found here:
       *
       * - [Differentiation rules (Wikipedia)](https://en.wikipedia.org/wiki/Differentiation_rules)
       *
       * Syntax:
       *
       *     math.derivative(expr, variable)
       *     math.derivative(expr, variable, options)
       *
       * Examples:
       *
       *     math.derivative('x^2', 'x')                     // Node '2 * x'
       *     math.derivative('x^2', 'x', {simplify: false})  // Node '2 * 1 * x ^ (2 - 1)'
       *     math.derivative('sin(2x)', 'x'))                // Node '2 * cos(2 * x)'
       *     math.derivative('2*x', 'x').evaluate()          // number 2
       *     math.derivative('x^2', 'x').evaluate({x: 4})    // number 8
       *     const f = math.parse('x^2')
       *     const x = math.parse('x')
       *     math.derivative(f, x)                           // Node {2 * x}
       *
       * See also:
       *
       *     simplify, parse, evaluate
       *
       * @param  {Node | string} expr           The expression to differentiate
       * @param  {SymbolNode | string} variable The variable over which to differentiate
       * @param  {{simplify: boolean}} [options]
       *                         There is one option available, `simplify`, which
       *                         is true by default. When false, output will not
       *                         be simplified.
       * @return {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode}    The derivative of `expr`
       */
      function plainDerivative(
        expr: MathNode,
        variable: SymbolNode,
        options: { simplify?: boolean; order?: number } = { simplify: true }
      ): MathNode {
        const order = options.order !== undefined ? options.order : 1;
        if (!Number.isInteger(order) || order < 0) {
          throw new TypeError('Option "order" must be a non-negative integer');
        }

        const variableName = variable.name;
        let res = expr;
        for (let i = 0; i < order; i++) {
          // The cache is keyed by node identity and MUST be rebuilt each pass:
          // `_derivative` returns a fresh tree, so constness answers from the
          // previous pass describe nodes that are no longer in play.
          const cache = new Map<MathNode, boolean>();
          function isConstCached(node: MathNode): boolean {
            const cached = cache.get(node);
            if (cached !== undefined) {
              return cached;
            }
            const r = _isConst(isConstCached, node, variableName);
            cache.set(node, r);
            return r;
          }

          res = _derivative(res, isConstCached);
          // Simplify between passes so the next derivative sees a compact tree;
          // the final pass is simplified by the return below.
          if (options.simplify !== false && i < order - 1) {
            res = simplify(res);
          }
        }

        // `!== false`, not a truthiness test: an options object that omits
        // `simplify` (e.g. `{ order: 2 }`) must still simplify, which is what the
        // no-options default `{ simplify: true }` implies.
        return options.simplify !== false ? simplify(res) : res;
      }

      function parseIdentifier(string: string): SymbolNode {
        const symbol = parse(string);
        if (!isSymbolNode(symbol)) {
          throw new TypeError(
            'Invalid variable. ' +
              `Cannot parse ${JSON.stringify(string)} into a variable in function derivative`
          );
        }
        return symbol;
      }

      const derivative = typed(name, {
        'Node, SymbolNode': plainDerivative,
        'Node, SymbolNode, Object': plainDerivative,
        'Node, string': (node: MathNode, symbol: string) =>
          plainDerivative(node, parseIdentifier(symbol)),
        'Node, string, Object': (
          node: MathNode,
          symbol: string,
          options: { simplify?: boolean; order?: number }
        ) => plainDerivative(node, parseIdentifier(symbol), options),
      }) as TypedFunction & {
        _simplify?: boolean;
        toTex?: (deriv: { args: unknown[] }) => string;
      };

      derivative._simplify = true;

      derivative.toTex = function (deriv: { args: unknown[] }): string {
        return _derivTex(...deriv.args);
      };

      // FIXME: move the toTex method of derivative to latex.js. Difficulty is that it relies on parse.
      // NOTE: the optional "order" parameter here is currently unused
      const _derivTex = typed('_derivTex', {
        'Node, SymbolNode': function (expr: MathNode, x: SymbolNode): string {
          if (isConstantNode(expr) && typeOf(expr.value) === 'string') {
            return _derivTex(parse(expr.value as string).toString(), x.toString(), 1);
          } else {
            return _derivTex(expr.toTex(), x.toString(), 1);
          }
        },
        'Node, ConstantNode': function (expr: MathNode, x: ConstNodeLike): string {
          if (typeOf(x.value) === 'string') {
            return _derivTex(expr, parse(x.value as string));
          } else {
            throw new Error("The second parameter to 'derivative' is a non-string constant");
          }
        },
        'Node, SymbolNode, ConstantNode': function (
          expr: MathNode,
          x: SymbolNode,
          order: ConstantNode
        ): string {
          return _derivTex(expr.toString(), x.name, order.value);
        },
        'string, string, number': function (expr: string, x: string, order: number): string {
          let d: string;
          if (order === 1) {
            d = '{d\\over d' + x + '}';
          } else {
            d = '{d^{' + order + '}\\over d' + x + '^{' + order + '}}';
          }
          return d + `\\left[${expr}\\right]`;
        },
      }) as (...args: unknown[]) => string;

      /**
       * Checks if a node is constants (e.g. 2 + 2).
       * Accepts (usually memoized) version of self as the first parameter for recursive calls.
       * Classification is done as follows:
       *
       *   1. ConstantNodes are constants.
       *   2. If there exists a SymbolNode, of which we are differentiating over,
       *      in the subtree it is not constant.
       *
       * @param  {function} isConst  Function that tells whether sub-expression is a constant
       * @param  {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} node
       * @param  {string} varName     Variable that we are differentiating
       * @return {boolean}  if node is constant
       */
      const _isConst = typed('_isConst', {
        'function, ConstantNode, string': function (): boolean {
          return true;
        },

        'function, SymbolNode, string': function (
          _isConst: (node: MathNode, varName: string) => boolean,
          node: SymbolNode,
          varName: string
        ): boolean {
          // Treat other variables like constants. For reasoning, see:
          //   https://en.wikipedia.org/wiki/Partial_derivative
          return node.name !== varName;
        },

        'function, ParenthesisNode, string': function (
          isConst: (node: MathNode, varName: string) => boolean,
          node: ParenthesisNode,
          varName: string
        ): boolean {
          return isConst(node.content, varName);
        },

        'function, FunctionAssignmentNode, string': function (
          isConst: (node: MathNode, varName: string) => boolean,
          node: FunctionAssignmentNode,
          varName: string
        ): boolean {
          if (!node.params.includes(varName)) {
            return true;
          }
          return isConst(node.expr, varName);
        },

        'function, FunctionNode | OperatorNode, string': function (
          isConst: (node: MathNode, varName: string) => boolean,
          node: FunctionNode | OperatorNode,
          varName: string
        ): boolean {
          return node.args.every((arg: MathNode) => isConst(arg, varName));
        },
      }) as (...args: unknown[]) => boolean;

      const _derivative = createRules(
        {
          typed,
          config,
          equal,
          isZero,
          numeric,
          ConstantNode,
          FunctionNode,
          OperatorNode,
          ParenthesisNode,
          SymbolNode,
        },
        { reference }
      );
      return derivative;
    }
  );
}

/** Create the native symbolic derivative (includes the #1709 special-function rules). */
export const createDerivative = /* #__PURE__ */ derivativeFactory(false);

/** Create the mathjs-compatible derivative (the mathjs 15.3.0 rule set). */
export const createReferenceDerivative = /* #__PURE__ */ derivativeFactory(true);
