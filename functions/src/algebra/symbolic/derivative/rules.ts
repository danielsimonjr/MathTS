import { isConstantNode } from '../simplify/guards.js';
import { safeNumberType } from '@danielsimonjr/mathts-core/internal';

import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  ParenthesisNode,
  OperatorNode,
  FunctionAssignmentNode,
} from '../node-types.js';
import type { DerivativeDependencies } from './types.js';

/** Function name and arguments used by the chain rule. */
interface FuncNodeLike extends MathNode {
  name: string;
  args: MathNode[];
}
/**
 * Special functions whose derivative rules MathTS added (#1709). The mathjs
 * reference rule set has no rule for them and throws instead.
 */
const REFERENCE_UNSUPPORTED = new Set([
  'gamma',
  'lgamma',
  'loggamma',
  'digamma',
  'erf',
  'erfc',
  'erfi',
  'besselJ0',
  'besselJ1',
  'besselY0',
  'besselY1',
  'besselJ',
  'besselY',
  'besselI',
  'besselK',
  'lambertW',
  'sinIntegral',
  'cosIntegral',
  'expIntegralEi',
  'logIntegral',
  'fresnelC',
  'fresnelS',
  'airyAi',
  'airyBi',
  'airyAiPrime',
  'airyBiPrime',
  'ellipticK',
  'ellipticE',
]);

/** Options of {@link createRules}. */
export interface DerivativeRuleOptions {
  /** Use the mathjs reference rule set (no #1709 special-function rules). */
  reference?: boolean;
}

/** Bind the recursive differentiation rules to the node constructors. */
export function createRules(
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
  }: Pick<
    DerivativeDependencies,
    | 'typed'
    | 'config'
    | 'equal'
    | 'isZero'
    | 'numeric'
    | 'ConstantNode'
    | 'FunctionNode'
    | 'OperatorNode'
    | 'ParenthesisNode'
    | 'SymbolNode'
  >,
  { reference = false }: DerivativeRuleOptions = {}
) {
  /**
   * Applies differentiation rules.
   *
   * @param  {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} node
   * @param  {function} isConst  Function that tells if a node is constant
   * @return {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode}    The derivative of `expr`
   */
  const _derivative = typed('_derivative', {
    'ConstantNode, function': function (): ConstantNode {
      return createConstantNode(0);
    },

    'SymbolNode, function': function (
      node: SymbolNode,
      isConst: (node: MathNode) => boolean
    ): ConstantNode {
      if (isConst(node)) {
        return createConstantNode(0);
      }
      return createConstantNode(1);
    },

    'ParenthesisNode, function': function (
      node: ParenthesisNode,
      isConst: (node: MathNode) => boolean
    ): ParenthesisNode {
      return new ParenthesisNode(_derivative(node.content, isConst));
    },

    'FunctionAssignmentNode, function': function (
      node: FunctionAssignmentNode,
      isConst: (node: MathNode) => boolean
    ): MathNode {
      if (isConst(node)) {
        return createConstantNode(0);
      }
      return _derivative(node.expr, isConst);
    },

    'FunctionNode, function': function (
      node: FuncNodeLike,
      isConst: (node: MathNode) => boolean
    ): MathNode {
      if (isConst(node)) {
        return createConstantNode(0);
      }
      if (reference && REFERENCE_UNSUPPORTED.has(node.name)) {
        throw new Error(
          'Cannot process function "' +
            node.name +
            '" in derivative: ' +
            'the function is not supported, undefined, or the number of arguments passed to it are not supported'
        );
      }

      const arg0 = node.args[0];
      let arg1: MathNode | undefined;

      let div = false; // is output a fraction?
      let negative = false; // is output negative?

      let funcDerivative: MathNode | undefined;
      switch (node.name) {
        case 'cbrt':
          // d/dx(cbrt(x)) = 1 / (3x^(2/3))
          div = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            createConstantNode(3),
            new OperatorNode('^', 'pow', [
              arg0,
              new OperatorNode('/', 'divide', [createConstantNode(2), createConstantNode(3)]),
            ]),
          ]);
          break;
        case 'sqrt':
        case 'nthRoot':
          // d/dx(sqrt(x)) = 1 / (2*sqrt(x))
          if (node.args.length === 1) {
            div = true;
            funcDerivative = new OperatorNode('*', 'multiply', [
              createConstantNode(2),
              new FunctionNode('sqrt', [arg0]),
            ]);
          } else if (node.args.length === 2) {
            // Rearrange from nthRoot(x, a) -> x^(1/a)
            arg1 = new OperatorNode('/', 'divide', [createConstantNode(1), node.args[1]]);

            return _derivative(new OperatorNode('^', 'pow', [arg0, arg1]), isConst);
          }
          break;
        case 'log10':
        case 'log':
          if (node.name === 'log10') {
            arg1 = createConstantNode(10);
          }
          if (!arg1 && node.args.length === 1) {
            // d/dx(log(x)) = 1 / x
            funcDerivative = arg0.clone();
            div = true;
          } else if (
            (node.args.length === 1 && arg1) ||
            (node.args.length === 2 && isConst(node.args[1]))
          ) {
            // d/dx(log(x, c)) = 1 / (x*ln(c))
            funcDerivative = new OperatorNode('*', 'multiply', [
              arg0.clone(),
              new FunctionNode('log', [arg1 || node.args[1]]),
            ]);
            div = true;
          } else if (node.args.length === 2) {
            // d/dx(log(f(x), g(x))) = d/dx(log(f(x)) / log(g(x)))
            return _derivative(
              new OperatorNode('/', 'divide', [
                new FunctionNode('log', [arg0]),
                new FunctionNode('log', [node.args[1]]),
              ]),
              isConst
            );
          }
          break;
        case 'pow':
          if (node.args.length === 2) {
            // Pass to pow operator node parser
            return _derivative(new OperatorNode('^', 'pow', [arg0, node.args[1]]), isConst);
          }
          break;
        case 'exp':
          // d/dx(e^x) = e^x
          funcDerivative = new FunctionNode('exp', [arg0.clone()]);
          break;
        case 'sin':
          // d/dx(sin(x)) = cos(x)
          funcDerivative = new FunctionNode('cos', [arg0.clone()]);
          break;
        case 'cos':
          // d/dx(cos(x)) = -sin(x)
          funcDerivative = new OperatorNode('-', 'unaryMinus', [
            new FunctionNode('sin', [arg0.clone()]),
          ]);
          break;
        case 'tan':
          // d/dx(tan(x)) = sec(x)^2
          funcDerivative = new OperatorNode('^', 'pow', [
            new FunctionNode('sec', [arg0.clone()]),
            createConstantNode(2),
          ]);
          break;
        case 'sec':
          // d/dx(sec(x)) = sec(x)tan(x)
          funcDerivative = new OperatorNode('*', 'multiply', [
            node,
            new FunctionNode('tan', [arg0.clone()]),
          ]);
          break;
        case 'csc':
          // d/dx(csc(x)) = -csc(x)cot(x)
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            node,
            new FunctionNode('cot', [arg0.clone()]),
          ]);
          break;
        case 'cot':
          // d/dx(cot(x)) = -csc(x)^2
          negative = true;
          funcDerivative = new OperatorNode('^', 'pow', [
            new FunctionNode('csc', [arg0.clone()]),
            createConstantNode(2),
          ]);
          break;
        case 'asin':
          // d/dx(asin(x)) = 1 / sqrt(1 - x^2)
          div = true;
          funcDerivative = new FunctionNode('sqrt', [
            new OperatorNode('-', 'subtract', [
              createConstantNode(1),
              new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
            ]),
          ]);
          break;
        case 'acos':
          // d/dx(acos(x)) = -1 / sqrt(1 - x^2)
          div = true;
          negative = true;
          funcDerivative = new FunctionNode('sqrt', [
            new OperatorNode('-', 'subtract', [
              createConstantNode(1),
              new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
            ]),
          ]);
          break;
        case 'atan':
          // d/dx(atan(x)) = 1 / (x^2 + 1)
          div = true;
          funcDerivative = new OperatorNode('+', 'add', [
            new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
            createConstantNode(1),
          ]);
          break;
        case 'asec':
          // d/dx(asec(x)) = 1 / (|x|*sqrt(x^2 - 1))
          div = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            new FunctionNode('abs', [arg0.clone()]),
            new FunctionNode('sqrt', [
              new OperatorNode('-', 'subtract', [
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
                createConstantNode(1),
              ]),
            ]),
          ]);
          break;
        case 'acsc':
          // d/dx(acsc(x)) = -1 / (|x|*sqrt(x^2 - 1))
          div = true;
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            new FunctionNode('abs', [arg0.clone()]),
            new FunctionNode('sqrt', [
              new OperatorNode('-', 'subtract', [
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
                createConstantNode(1),
              ]),
            ]),
          ]);
          break;
        case 'acot':
          // d/dx(acot(x)) = -1 / (x^2 + 1)
          div = true;
          negative = true;
          funcDerivative = new OperatorNode('+', 'add', [
            new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
            createConstantNode(1),
          ]);
          break;
        case 'sinh':
          // d/dx(sinh(x)) = cosh(x)
          funcDerivative = new FunctionNode('cosh', [arg0.clone()]);
          break;
        case 'cosh':
          // d/dx(cosh(x)) = sinh(x)
          funcDerivative = new FunctionNode('sinh', [arg0.clone()]);
          break;
        case 'tanh':
          // d/dx(tanh(x)) = sech(x)^2
          funcDerivative = new OperatorNode('^', 'pow', [
            new FunctionNode('sech', [arg0.clone()]),
            createConstantNode(2),
          ]);
          break;
        case 'sech':
          // d/dx(sech(x)) = -sech(x)tanh(x)
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            node,
            new FunctionNode('tanh', [arg0.clone()]),
          ]);
          break;
        case 'csch':
          // d/dx(csch(x)) = -csch(x)coth(x)
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            node,
            new FunctionNode('coth', [arg0.clone()]),
          ]);
          break;
        case 'coth':
          // d/dx(coth(x)) = -csch(x)^2
          negative = true;
          funcDerivative = new OperatorNode('^', 'pow', [
            new FunctionNode('csch', [arg0.clone()]),
            createConstantNode(2),
          ]);
          break;
        case 'asinh':
          // d/dx(asinh(x)) = 1 / sqrt(x^2 + 1)
          div = true;
          funcDerivative = new FunctionNode('sqrt', [
            new OperatorNode('+', 'add', [
              new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
              createConstantNode(1),
            ]),
          ]);
          break;
        case 'acosh':
          // d/dx(acosh(x)) = 1 / sqrt(x^2 - 1); XXX potentially only for x >= 1 (the real spectrum)
          div = true;
          funcDerivative = new FunctionNode('sqrt', [
            new OperatorNode('-', 'subtract', [
              new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
              createConstantNode(1),
            ]),
          ]);
          break;
        case 'atanh':
          // d/dx(atanh(x)) = 1 / (1 - x^2)
          div = true;
          funcDerivative = new OperatorNode('-', 'subtract', [
            createConstantNode(1),
            new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
          ]);
          break;
        case 'asech':
          // d/dx(asech(x)) = -1 / (x*sqrt(1 - x^2))
          div = true;
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            arg0.clone(),
            new FunctionNode('sqrt', [
              new OperatorNode('-', 'subtract', [
                createConstantNode(1),
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
              ]),
            ]),
          ]);
          break;
        case 'acsch':
          // d/dx(acsch(x)) = -1 / (|x|*sqrt(x^2 + 1))
          div = true;
          negative = true;
          funcDerivative = new OperatorNode('*', 'multiply', [
            new FunctionNode('abs', [arg0.clone()]),
            new FunctionNode('sqrt', [
              new OperatorNode('+', 'add', [
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
                createConstantNode(1),
              ]),
            ]),
          ]);
          break;
        case 'acoth':
          // d/dx(acoth(x)) = 1 / (1 - x^2)
          div = true;
          funcDerivative = new OperatorNode('-', 'subtract', [
            createConstantNode(1),
            new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
          ]);
          break;
        case 'abs':
          // d/dx(abs(x)) = abs(x)/x
          funcDerivative = new OperatorNode('/', 'divide', [
            new FunctionNode(new SymbolNode('abs'), [arg0.clone()]),
            arg0.clone(),
          ]);
          break;
        case 'gamma':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(gamma(x)) = gamma(x) * digamma(x)
          funcDerivative = new OperatorNode('*', 'multiply', [
            new FunctionNode('gamma', [arg0.clone()]),
            new FunctionNode('digamma', [arg0.clone()]),
          ]);
          break;
        case 'lgamma':
        case 'loggamma':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(lgamma(x)) = digamma(x)
          funcDerivative = new FunctionNode('digamma', [arg0.clone()]);
          break;
        case 'digamma':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(digamma(x)) = trigamma(x)
          funcDerivative = new FunctionNode('trigamma', [arg0.clone()]);
          break;
        case 'erf':
        case 'erfc':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(erf(x)) = 2 / sqrt(pi) * exp(-x^2); d/dx(erfc(x)) = -2 / sqrt(pi) * exp(-x^2)
          negative = node.name === 'erfc';
          funcDerivative = new OperatorNode('*', 'multiply', [
            new OperatorNode('/', 'divide', [
              createConstantNode(2),
              new FunctionNode('sqrt', [new SymbolNode('pi')]),
            ]),
            new FunctionNode('exp', [
              new OperatorNode('-', 'unaryMinus', [
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
              ]),
            ]),
          ]);
          break;
        case 'erfi':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(erfi(x)) = 2 / sqrt(pi) * exp(x^2)
          funcDerivative = new OperatorNode('*', 'multiply', [
            new OperatorNode('/', 'divide', [
              createConstantNode(2),
              new FunctionNode('sqrt', [new SymbolNode('pi')]),
            ]),
            new FunctionNode('exp', [
              new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
            ]),
          ]);
          break;
        case 'besselJ0':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(J_0(x)) = -J_1(x)
          negative = true;
          funcDerivative = new FunctionNode('besselJ1', [arg0.clone()]);
          break;
        case 'besselJ1':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(J_1(x)) = J_0(x) - J_1(x) / x
          funcDerivative = new OperatorNode('-', 'subtract', [
            new FunctionNode('besselJ0', [arg0.clone()]),
            new OperatorNode('/', 'divide', [
              new FunctionNode('besselJ1', [arg0.clone()]),
              arg0.clone(),
            ]),
          ]);
          break;
        case 'besselY0':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Y_0(x)) = -Y_1(x)
          negative = true;
          funcDerivative = new FunctionNode('besselY1', [arg0.clone()]);
          break;
        case 'besselY1':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Y_1(x)) = Y_0(x) - Y_1(x) / x
          funcDerivative = new OperatorNode('-', 'subtract', [
            new FunctionNode('besselY0', [arg0.clone()]),
            new OperatorNode('/', 'divide', [
              new FunctionNode('besselY1', [arg0.clone()]),
              arg0.clone(),
            ]),
          ]);
          break;
        case 'besselJ':
        case 'besselY':
        case 'besselI':
        case 'besselK': {
          if (node.args.length === 2 && isConst(arg0)) {
            const zArg = node.args[1];
            const nuMinus = new OperatorNode('-', 'subtract', [
              arg0.clone(),
              createConstantNode(1),
            ]);
            const nuPlus = new OperatorNode('+', 'add', [arg0.clone(), createConstantNode(1)]);
            const fnName = node.name;
            const leftTerm = new FunctionNode(fnName, [nuMinus, zArg.clone()]);
            const rightTerm = new FunctionNode(fnName, [nuPlus, zArg.clone()]);
            const combineOp = fnName === 'besselJ' || fnName === 'besselY' ? '-' : '+';
            const combineFn = fnName === 'besselJ' || fnName === 'besselY' ? 'subtract' : 'add';
            const combined = new OperatorNode(combineOp, combineFn, [leftTerm, rightTerm]);
            const halfComb = new OperatorNode('/', 'divide', [combined, createConstantNode(2)]);
            const signedComb =
              fnName === 'besselK' ? new OperatorNode('-', 'unaryMinus', [halfComb]) : halfComb;
            return new OperatorNode('*', 'multiply', [_derivative(zArg, isConst), signedComb]);
          }
          throw new Error(
            'Cannot process function "' +
              node.name +
              '" in derivative: ' +
              'the function is not supported, undefined, or the number of arguments passed to it are not supported'
          );
        }
        case 'lambertW':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(W(x)) = W(x) / (x * (1 + W(x)))
          funcDerivative = new OperatorNode('/', 'divide', [
            new FunctionNode('lambertW', [arg0.clone()]),
            new OperatorNode('*', 'multiply', [
              arg0.clone(),
              new OperatorNode('+', 'add', [
                createConstantNode(1),
                new FunctionNode('lambertW', [arg0.clone()]),
              ]),
            ]),
          ]);
          break;
        case 'sinIntegral':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Si(x)) = sin(x) / x
          funcDerivative = new OperatorNode('/', 'divide', [
            new FunctionNode('sin', [arg0.clone()]),
            arg0.clone(),
          ]);
          break;
        case 'cosIntegral':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Ci(x)) = cos(x) / x
          funcDerivative = new OperatorNode('/', 'divide', [
            new FunctionNode('cos', [arg0.clone()]),
            arg0.clone(),
          ]);
          break;
        case 'expIntegralEi':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Ei(x)) = exp(x) / x
          funcDerivative = new OperatorNode('/', 'divide', [
            new FunctionNode('exp', [arg0.clone()]),
            arg0.clone(),
          ]);
          break;
        case 'logIntegral':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(li(x)) = 1 / log(x)
          div = true;
          funcDerivative = new FunctionNode('log', [arg0.clone()]);
          break;
        case 'fresnelC':
        case 'fresnelS':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(C(x)) = cos(pi * x^2 / 2); d/dx(S(x)) = sin(pi * x^2 / 2)
          funcDerivative = new FunctionNode(node.name === 'fresnelC' ? 'cos' : 'sin', [
            new OperatorNode('/', 'divide', [
              new OperatorNode('*', 'multiply', [
                new SymbolNode('pi'),
                new OperatorNode('^', 'pow', [arg0.clone(), createConstantNode(2)]),
              ]),
              createConstantNode(2),
            ]),
          ]);
          break;
        case 'airyAi':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Ai(x)) = Ai'(x)
          funcDerivative = new FunctionNode('airyAiPrime', [arg0.clone()]);
          break;
        case 'airyBi':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Bi(x)) = Bi'(x)
          funcDerivative = new FunctionNode('airyBiPrime', [arg0.clone()]);
          break;
        case 'airyAiPrime':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Ai'(x)) = x * Ai(x)
          funcDerivative = new OperatorNode('*', 'multiply', [
            arg0.clone(),
            new FunctionNode('airyAi', [arg0.clone()]),
          ]);
          break;
        case 'airyBiPrime':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dx(Bi'(x)) = x * Bi(x)
          funcDerivative = new OperatorNode('*', 'multiply', [
            arg0.clone(),
            new FunctionNode('airyBi', [arg0.clone()]),
          ]);
          break;
        case 'ellipticK':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dm(K(m)) = (E(m) - (1 - m) * K(m)) / (2 * m * (1 - m))
          funcDerivative = new OperatorNode('/', 'divide', [
            new OperatorNode('-', 'subtract', [
              new FunctionNode('ellipticE', [arg0.clone()]),
              new OperatorNode('*', 'multiply', [
                new OperatorNode('-', 'subtract', [createConstantNode(1), arg0.clone()]),
                new FunctionNode('ellipticK', [arg0.clone()]),
              ]),
            ]),
            new OperatorNode('*', 'multiply', [
              new OperatorNode('*', 'multiply', [createConstantNode(2), arg0.clone()]),
              new OperatorNode('-', 'subtract', [createConstantNode(1), arg0.clone()]),
            ]),
          ]);
          break;
        case 'ellipticE':
          if (node.args.length !== 1) {
            throw new Error(
              'Cannot process function "' +
                node.name +
                '" in derivative: ' +
                'the function is not supported, undefined, or the number of arguments passed to it are not supported'
            );
          }
          // d/dm(E(m)) = (E(m) - K(m)) / (2 * m)
          funcDerivative = new OperatorNode('/', 'divide', [
            new OperatorNode('-', 'subtract', [
              new FunctionNode('ellipticE', [arg0.clone()]),
              new FunctionNode('ellipticK', [arg0.clone()]),
            ]),
            new OperatorNode('*', 'multiply', [createConstantNode(2), arg0.clone()]),
          ]);
          break;
        default:
          throw new Error(
            'Cannot process function "' +
              node.name +
              '" in derivative: ' +
              'the function is not supported, undefined, or the number of arguments passed to it are not supported'
          );
      }

      let op: string;
      let func: string;
      if (div) {
        op = '/';
        func = 'divide';
      } else {
        op = '*';
        func = 'multiply';
      }

      /* Apply chain rule to all functions:
         F(x)  = f(g(x))
         F'(x) = g'(x)*f'(g(x)) */
      let chainDerivative = _derivative(arg0, isConst);
      if (negative) {
        chainDerivative = new OperatorNode('-', 'unaryMinus', [chainDerivative]);
      }
      return new OperatorNode(op, func, [chainDerivative, funcDerivative!]);
    },

    'OperatorNode, function': function (
      node: OperatorNode,
      isConst: (node: MathNode) => boolean
    ): MathNode {
      if (isConst(node)) {
        return createConstantNode(0);
      }

      if (node.op === '+') {
        // d/dx(sum(f(x)) = sum(f'(x))
        return new OperatorNode(
          node.op,
          node.fn,
          node.args.map(function (arg: MathNode) {
            return _derivative(arg, isConst);
          })
        );
      }

      if (node.op === '-') {
        // d/dx(+/-f(x)) = +/-f'(x)
        if (node.isUnary()) {
          return new OperatorNode(node.op, node.fn, [_derivative(node.args[0], isConst)]);
        }

        // Linearity of differentiation, d/dx(f(x) +/- g(x)) = f'(x) +/- g'(x)
        if (node.isBinary()) {
          return new OperatorNode(node.op, node.fn, [
            _derivative(node.args[0], isConst),
            _derivative(node.args[1], isConst),
          ]);
        }
      }

      if (node.op === '*') {
        // d/dx(c*f(x)) = c*f'(x)
        const constantTerms = node.args.filter(function (arg: MathNode) {
          return isConst(arg);
        });

        if (constantTerms.length > 0) {
          const nonConstantTerms = node.args.filter(function (arg: MathNode) {
            return !isConst(arg);
          });

          const nonConstantNode =
            nonConstantTerms.length === 1
              ? nonConstantTerms[0]
              : new OperatorNode('*', 'multiply', nonConstantTerms);

          const newArgs = constantTerms.concat(_derivative(nonConstantNode, isConst));

          return new OperatorNode('*', 'multiply', newArgs);
        }

        // Product Rule, d/dx(f(x)*g(x)) = f'(x)*g(x) + f(x)*g'(x)
        return new OperatorNode(
          '+',
          'add',
          node.args.map(function (argOuter: MathNode) {
            return new OperatorNode(
              '*',
              'multiply',
              node.args.map(function (argInner: MathNode) {
                return argInner === argOuter ? _derivative(argInner, isConst) : argInner.clone();
              })
            );
          })
        );
      }

      if (node.op === '/' && node.isBinary()) {
        const arg0 = node.args[0];
        const arg1 = node.args[1];

        // d/dx(f(x) / c) = f'(x) / c
        if (isConst(arg1)) {
          return new OperatorNode('/', 'divide', [_derivative(arg0, isConst), arg1]);
        }

        // Reciprocal Rule, d/dx(c / f(x)) = -c(f'(x)/f(x)^2)
        if (isConst(arg0)) {
          return new OperatorNode('*', 'multiply', [
            new OperatorNode('-', 'unaryMinus', [arg0]),
            new OperatorNode('/', 'divide', [
              _derivative(arg1, isConst),
              new OperatorNode('^', 'pow', [arg1.clone(), createConstantNode(2)]),
            ]),
          ]);
        }

        // Quotient rule, d/dx(f(x) / g(x)) = (f'(x)g(x) - f(x)g'(x)) / g(x)^2
        return new OperatorNode('/', 'divide', [
          new OperatorNode('-', 'subtract', [
            new OperatorNode('*', 'multiply', [_derivative(arg0, isConst), arg1.clone()]),
            new OperatorNode('*', 'multiply', [arg0.clone(), _derivative(arg1, isConst)]),
          ]),
          new OperatorNode('^', 'pow', [arg1.clone(), createConstantNode(2)]),
        ]);
      }

      if (node.op === '^' && node.isBinary()) {
        const arg0 = node.args[0];
        const arg1 = node.args[1];

        if (isConst(arg0)) {
          // If is secretly constant; 0^f(x) = 1 (in JS), 1^f(x) = 1
          if (isConstantNode(arg0) && (isZero(arg0.value) || equal(arg0.value, 1))) {
            return createConstantNode(0);
          }

          // d/dx(c^f(x)) = c^f(x)*ln(c)*f'(x)
          return new OperatorNode('*', 'multiply', [
            node,
            new OperatorNode('*', 'multiply', [
              new FunctionNode('log', [arg0.clone()]),
              _derivative(arg1.clone(), isConst),
            ]),
          ]);
        }

        if (isConst(arg1)) {
          if (isConstantNode(arg1)) {
            // If is secretly constant; f(x)^0 = 1 -> d/dx(1) = 0
            if (isZero(arg1.value)) {
              return createConstantNode(0);
            }
            // Ignore exponent; f(x)^1 = f(x)
            if (equal(arg1.value, 1)) {
              return _derivative(arg0, isConst);
            }
          }

          // Elementary Power Rule, d/dx(f(x)^c) = c*f'(x)*f(x)^(c-1)
          const powMinusOne = new OperatorNode('^', 'pow', [
            arg0.clone(),
            new OperatorNode('-', 'subtract', [arg1, createConstantNode(1)]),
          ]);

          return new OperatorNode('*', 'multiply', [
            arg1.clone(),
            new OperatorNode('*', 'multiply', [_derivative(arg0, isConst), powMinusOne]),
          ]);
        }

        // Functional Power Rule, d/dx(f^g) = f^g*[f'*(g/f) + g'ln(f)]
        return new OperatorNode('*', 'multiply', [
          new OperatorNode('^', 'pow', [arg0.clone(), arg1.clone()]),
          new OperatorNode('+', 'add', [
            new OperatorNode('*', 'multiply', [
              _derivative(arg0, isConst),
              new OperatorNode('/', 'divide', [arg1.clone(), arg0.clone()]),
            ]),
            new OperatorNode('*', 'multiply', [
              _derivative(arg1, isConst),
              new FunctionNode('log', [arg0.clone()]),
            ]),
          ]),
        ]);
      }

      throw new Error(
        'Cannot process operator "' +
          node.op +
          '" in derivative: ' +
          'the operator is not supported, undefined, or the number of arguments passed to it are not supported'
      );
    },
  }) as (...args: unknown[]) => MathNode;

  /**
   * Helper function to create a constant node with a specific type
   * (number, BigNumber, Fraction)
   * @param {number} value
   * @param {string} [valueType]
   * @return {ConstantNode}
   */
  function createConstantNode(value: number, valueType?: string): ConstantNode {
    return new ConstantNode(numeric(value, valueType || safeNumberType(String(value), config)));
  }

  return _derivative;
}
