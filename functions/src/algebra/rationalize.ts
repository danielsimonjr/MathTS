import { isInteger } from '../utils/number.js';
import { factory } from '../utils/factory.js';
import { expand as algebraExpand } from '../typed/algebra.js';
import { polyFromExpression, polyToDenseCoefficients } from '../typed/polynomial-ideal.js';
import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  OperatorNode,
  ParenthesisNode,
} from '../utils/node.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../shared/config.js';

// Type definitions for rationalize
interface ConstantNodeConstructor {
  new (value: unknown): ConstantNode;
}

interface OperatorNodeConstructor {
  new (op: string, fn: string, args: MathNode[]): OperatorNode;
}

interface SymbolNodeConstructor {
  new (name: string): SymbolNode;
}

interface RationalizeDependencies {
  config: ConfigOptions;
  typed: TypedFunction;
  equal: TypedFunction;
  isZero: (x: unknown) => boolean;
  add: TypedFunction;
  subtract: TypedFunction;
  multiply: TypedFunction;
  divide: TypedFunction;
  pow: TypedFunction;
  parse: (expr: string) => MathNode;
  simplifyConstant: TypedFunction;
  simplifyCore: TypedFunction;
  simplify: TypedFunction;
  fraction?: TypedFunction;
  bignumber?: TypedFunction;
  mathWithTransform: Record<string, TypedFunction>;
  matrix: TypedFunction;
  AccessorNode: unknown;
  ArrayNode: unknown;
  ConstantNode: ConstantNodeConstructor;
  FunctionNode: unknown;
  IndexNode: unknown;
  ObjectNode: unknown;
  OperatorNode: OperatorNodeConstructor;
  SymbolNode: SymbolNodeConstructor;
  ParenthesisNode: unknown;
}

/** Result of the polynomial() helper */
interface PolynomialResult {
  expression: MathNode;
  variables: string[];
}

/** Detailed result returned by rationalize when `detailed` is true */
interface RationalizeDetailed {
  expression?: MathNode;
  numerator?: MathNode;
  denominator?: MathNode | null;
  variables?: string[];
  coefficients?: number[];
}

/** Named sets of rewrite rules (each a list of typed functions and rule objects) */
type RuleSet = Record<string, unknown[]>;

/** Internal accumulator used by polyToCanonical/recurPol */
interface PolyState {
  cte: number;
  oper: string;
  fire: string;
  noFil?: number;
}

/**
 * The rule engine distributes a product of sums term by term, and its cost grows with the term
 * count of the expansion: (1+x)^3 takes 0.3 s, (1+x)^4 takes 2.7 s, and the fourth power of a
 * trinomial does not finish. A one-variable expression whose estimated expansion is larger than
 * this count is read with exact polynomial arithmetic instead. The count is the measured knee: every
 * expression at or below it keeps the rule engine path and its text.
 */
const DIRECT_READ_TERM_LIMIT = 8;

/**
 * Upper estimate of the number of terms in the expansion of a polynomial expression: a sum adds
 * the counts of its terms, a product multiplies the counts of its factors, a power of a sum with
 * a non-negative integer exponent raises the count of the base to that exponent, and any other node
 * counts as one term.
 */
function estimateExpandedTerms(node: MathNode): number {
  if (node.type === 'ParenthesisNode') {
    return estimateExpandedTerms((node as ParenthesisNode).content);
  }
  if (node.type !== 'OperatorNode') return 1;
  const operator = node as OperatorNode;
  const counts = operator.args.map(estimateExpandedTerms);
  switch (operator.fn) {
    case 'add':
    case 'subtract':
      return counts.reduce((total, count) => total + count, 0);
    case 'multiply':
    case 'divide':
      return counts.reduce((total, count) => total * count, 1);
    case 'unaryMinus':
    case 'unaryPlus':
      return counts[0];
    case 'pow': {
      const exponent = operator.args[1];
      const power =
        exponent.type === 'ConstantNode' ? Number((exponent as ConstantNode).value) : NaN;
      return Number.isInteger(power) && power >= 0 ? counts[0] ** power : counts[0];
    }
    default:
      return 1;
  }
}

/**
 * The degree in `variable` that the expansion of a polynomial expression has before any terms
 * cancel: a sum takes the larger degree of its terms, a product adds the degrees of its factors,
 * and a power with a non-negative integer exponent multiplies. Null when the node is not one of
 * these (the caller then pads nothing).
 */
function formalDegree(node: MathNode, variable: string): number | null {
  if (node.type === 'ParenthesisNode') {
    return formalDegree((node as ParenthesisNode).content, variable);
  }
  if (node.type === 'ConstantNode') return 0;
  if (node.type === 'SymbolNode') return (node as SymbolNode).name === variable ? 1 : 0;
  if (node.type !== 'OperatorNode') return null;
  const operator = node as OperatorNode;
  const degrees: number[] = [];
  for (const arg of operator.args) {
    const degree = formalDegree(arg, variable);
    if (degree === null) return null;
    degrees.push(degree);
  }
  switch (operator.fn) {
    case 'add':
    case 'subtract':
      return Math.max(...degrees);
    case 'multiply':
      return degrees.reduce((total, degree) => total + degree, 0);
    case 'divide':
      return degrees[1] === 0 ? degrees[0] : null;
    case 'unaryMinus':
    case 'unaryPlus':
      return degrees[0];
    case 'pow': {
      const exponent = operator.args[1];
      const power =
        exponent.type === 'ConstantNode' ? Number((exponent as ConstantNode).value) : NaN;
      return Number.isInteger(power) && power >= 0 ? degrees[0] * power : null;
    }
    default:
      return null;
  }
}

const name = 'rationalize';
const dependencies = [
  'config',
  'typed',
  'equal',
  'isZero',
  'add',
  'subtract',
  'multiply',
  'divide',
  'pow',
  'parse',
  'simplifyConstant',
  'simplifyCore',
  'simplify',
  '?bignumber',
  '?fraction',
  'mathWithTransform',
  'matrix',
  'AccessorNode',
  'ArrayNode',
  'ConstantNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'SymbolNode',
  'ParenthesisNode',
];

/**
 * Build `rationalize`. With `exactReader` a large one-variable expansion is read with exact
 * polynomial arithmetic, and a near canonical form that the reader of the rule engine rejects is
 * expanded and read again. Without it every expression takes the rule engine alone.
 */
const buildRationalize =
  (exactReader: boolean) =>
  ({
    config: _config,
    typed,
    equal: _equal,
    isZero: _isZero,
    add: _add,
    subtract: _subtract,
    multiply: _multiply,
    divide: _divide,
    pow: _pow,
    parse: _parse,
    simplifyConstant,
    simplifyCore,
    simplify,
    fraction: _fraction,
    bignumber: _bignumber,
    mathWithTransform: _mathWithTransform,
    matrix: _matrix,
    AccessorNode: _AccessorNode,
    ArrayNode: _ArrayNode,
    ConstantNode,
    FunctionNode: _FunctionNode,
    IndexNode: _IndexNode,
    ObjectNode: _ObjectNode,
    OperatorNode,
    SymbolNode,
    ParenthesisNode: _ParenthesisNode,
  }: RationalizeDependencies) => {
    /**
     * Transform a rationalizable expression in a rational fraction.
     * If rational fraction is one variable polynomial then converts
     * the numerator and denominator in canonical form, with decreasing
     * exponents, returning the coefficients of numerator.
     *
     * Syntax:
     *
     *     math.rationalize(expr)
     *     math.rationalize(expr, detailed)
     *     math.rationalize(expr, scope)
     *     math.rationalize(expr, scope, detailed)
     *
     * Examples:
     *
     *     math.rationalize('sin(x)+y')
     *                   //  Error: There is an unsolved function call
     *     math.rationalize('2x/y - y/(x+1)')
     *                   // (2*x^2-y^2+2*x)/(x*y+y)
     *     math.rationalize('(2x+1)^6')
     *                   // 64*x^6+192*x^5+240*x^4+160*x^3+60*x^2+12*x+1
     *     math.rationalize('2x/( (2x-1) / (3x+2) ) - 5x/ ( (3x+4) / (2x^2-5) ) + 3')
     *                   // -20*x^4+28*x^3+104*x^2+6*x-12)/(6*x^2+5*x-4)
     *     math.rationalize('x/(1-x)/(x-2)/(x-3)/(x-4) + 2x/ ( (1-2x)/(2-3x) )/ ((3-4x)/(4-5x) )') =
     *                   // (-30*x^7+344*x^6-1506*x^5+3200*x^4-3472*x^3+1846*x^2-381*x)/
     *                   //     (-8*x^6+90*x^5-383*x^4+780*x^3-797*x^2+390*x-72)
     *
     *     math.rationalize('x+x+x+y',{y:1}) // 3*x+1
     *     math.rationalize('x+x+x+y',{})    // 3*x+y
     *
     *     const ret = math.rationalize('x+x+x+y',{},true)
     *                   // ret.expression=3*x+y, ret.variables = ["x","y"]
     *     const ret = math.rationalize('-2+5x^2',{},true)
     *                   // ret.expression=5*x^2-2, ret.variables = ["x"], ret.coefficients=[-2,0,5]
     *
     * See also:
     *
     *     simplify
     *
     * @param  {Node|string} expr    The expression to check if is a polynomial expression
     * @param  {Object|boolean} scope  optional scope of expression or true for already evaluated rational expression at input
     * @param  {Boolean}  detailed   optional True if return an object, false if return expression node (default)
     *
     * @return {Object | Node}    The rational polynomial of `expr` or an object
     *            `{expression, numerator, denominator, variables, coefficients}`, where
     *              `expression` is a `Node` with the node simplified expression,
     *              `numerator` is a `Node` with the simplified numerator of expression,
     *              `denominator` is a `Node` or `boolean` with the simplified denominator or `false` (if there is no denominator),
     *              `variables` is an array with variable names,
     *              and `coefficients` is an array with coefficients of numerator sorted by increased exponent
     *           {Expression Node}  node simplified expression
     *
     */
    function _rationalize(
      expr: MathNode,
      scope: Record<string, unknown> = {},
      detailed: boolean = false
    ): MathNode | RationalizeDetailed {
      const setRules = rulesRationalize(); // Rules for change polynomial in near canonical form
      const polyRet = polynomial(expr, scope, true, setRules.firstRules); // Check if expression is a rationalizable polynomial
      const nVars = polyRet.variables.length;
      const noExactFractions = { exactFractions: false };
      const withExactFractions = { exactFractions: true };
      expr = polyRet.expression;

      // A large expansion is read exactly and skips the rule engine (see DIRECT_READ_TERM_LIMIT).
      const direct =
        exactReader && nVars === 1 ? directCanonical(expr, polyRet.variables[0]) : null;
      // The rule engine path reports one coefficient per power up to the degree the expansion
      // has before its terms cancel ((x+1)^3 - x^3 gives [1, 3, 3, 0]), as mathjs does. The
      // direct read drops cancelled leading powers, so its coefficients are padded to that length.
      const directDegree = direct !== null ? formalDegree(expr, polyRet.variables[0]) : null;

      if (direct !== null) {
        expr = direct;
      } else if (nVars >= 1) {
        // If expression in not a constant
        expr = expandPower(expr); // First expand power of polynomials (cannot be made from rules!)
        let sBefore: string; // Previous expression
        let rules: unknown[];
        let eDistrDiv = true;
        let redoInic = false;
        // Apply the initial rules, including succ div rules:
        expr = simplify(expr, setRules.firstRules, {}, noExactFractions) as MathNode;
        let s: string;
        while (true) {
          // Alternate applying successive division rules and distr.div.rules
          // until there are no more changes:
          rules = eDistrDiv ? setRules.distrDivRules : setRules.sucDivRules;
          expr = simplify(expr, rules, {}, withExactFractions) as MathNode;
          eDistrDiv = !eDistrDiv; // Swap between Distr.Div and Succ. Div. Rules

          s = expr.toString();
          if (s === sBefore!) {
            break; // No changes : end of the loop
          }

          redoInic = true;
          sBefore = s;
        }

        if (redoInic) {
          // Apply first rules again without succ div rules (if there are changes)
          expr = simplify(expr, setRules.firstRulesAgain, {}, noExactFractions) as MathNode;
        }
        // Apply final rules:
        expr = simplify(expr, setRules.finalRules, {}, noExactFractions) as MathNode;
      } // NVars >= 1

      const coefficients: number[] = [];
      const retRationalize: RationalizeDetailed = {};

      if (
        expr.type === 'OperatorNode' &&
        (expr as OperatorNode).isBinary() &&
        (expr as OperatorNode).op === '/'
      ) {
        // Separate numerator from denominator
        if (nVars === 1) {
          (expr as OperatorNode).args[0] = polyToCanonical(
            (expr as OperatorNode).args[0],
            coefficients
          );
          (expr as OperatorNode).args[1] = polyToCanonical((expr as OperatorNode).args[1]);
        }
        if (detailed) {
          retRationalize.numerator = (expr as OperatorNode).args[0];
          retRationalize.denominator = (expr as OperatorNode).args[1];
        }
      } else {
        if (nVars === 1) {
          // mathjs reads the near canonical form as it is. The expand step below is MathTS only:
          // it writes a decimal coefficient as a fraction (1 / 3 * x ^ 2), which polyToCanonical
          // rejects ("Operator / invalid"), so it runs only when the direct read fails on a power.
          try {
            expr = polyToCanonical(expr, coefficients);
          } catch (error) {
            if (!exactReader || !/\^/.test(expr.toString())) throw error;
            coefficients.length = 0;
            expr = polyToCanonical(_parse(algebraExpand(expr.toString())), coefficients);
          }
        }
        if (detailed) {
          retRationalize.numerator = expr;
          retRationalize.denominator = null;
        }
      }
      // nVars

      if (!detailed) return expr;
      if (directDegree !== null) {
        while (coefficients.length <= directDegree) coefficients.push(0);
      }
      retRationalize.coefficients = coefficients;
      retRationalize.variables = polyRet.variables;
      retRationalize.expression = expr;
      return retRationalize;
    }

    /**
     * The one-variable polynomial `node` as a near canonical node (descending powers, one term
     * per power), or null when the rule engine path must read it: the expansion is not larger than
     * DIRECT_READ_TERM_LIMIT, or the expression is not one that the exact reader accepts.
     * The coefficients come from exact polynomial arithmetic, so they are exact up to double rounding.
     * The reader lives in typed/polynomial-ideal.ts: cas/syntax-tree.ts imports the evaluator, and an
     * import of it here would make a load cycle through factories/index.ts.
     */
    function directCanonical(node: MathNode, variable: string): MathNode | null {
      if (estimateExpandedTerms(node) <= DIRECT_READ_TERM_LIMIT) return null;
      let coefficients: number[];
      try {
        coefficients = polyToDenseCoefficients(
          polyFromExpression(node.toString({ implicit: 'show' }), [variable])
        );
      } catch {
        // The reader accepts constants, the variable, + - * / ^, and refuses anything else (a call
        // such as log(2), a degree or a term count over the limit): the rule engine path decides then.
        return null;
      }
      if (!coefficients.every(Number.isFinite)) return null;

      let text = '';
      for (let power = coefficients.length - 1; power >= 0; power--) {
        const coefficient = coefficients[power];
        if (coefficient === 0) continue;
        const magnitude = String(Math.abs(coefficient));
        const term =
          power === 0
            ? magnitude
            : power === 1
              ? `${magnitude}*${variable}`
              : `${magnitude}*${variable}^${power}`;
        text +=
          text === ''
            ? coefficient < 0
              ? `-${term}`
              : term
            : coefficient < 0
              ? ` - ${term}`
              : ` + ${term}`;
      }
      // All coefficients are zero ((x+1)^5-(x+1)^5): the polynomial is 0, and the rule engine would
      // expand both powers term by term before it finds that out.
      return _parse(text === '' ? '0' : text);
    }

    return typed(name, {
      Node: _rationalize,
      'Node, boolean': (expr: MathNode, detailed: boolean) => _rationalize(expr, {}, detailed),
      'Node, Object': _rationalize,
      'Node, Object, boolean': _rationalize,
    }); // end of typed rationalize

    /**
     *  Function to simplify an expression using an optional scope and
     *  return it if the expression is a polynomial expression, i.e.
     *  an expression with one or more variables and the operators
     *  +, -, *, and ^, where the exponent can only be a positive integer.
     *
     * Syntax:
     *
     *     polynomial(expr,scope,extended, rules)
     *
     * @param  {Node | string} expr     The expression to simplify and check if is polynomial expression
     * @param  {object} scope           Optional scope for expression simplification
     * @param  {boolean} extended       Optional. Default is false. When true allows divide operator.
     * @param  {array}  rules           Optional. Default is no rule.
     *
     *
     * @return {Object}
     *            {Object} node:   node simplified expression
     *            {Array}  variables:  variable names
     */
    function polynomial(
      expr: MathNode | string,
      scope: Record<string, unknown>,
      extended?: boolean,
      rules?: unknown[]
    ): PolynomialResult {
      const variables: string[] = [];
      const node = simplify(expr, rules, scope, { exactFractions: false }) as MathNode; // Resolves any variables and functions with all defined parameters
      extended = !!extended;

      recPoly(node);
      const retFunc = {} as PolynomialResult;
      retFunc.expression = node;
      retFunc.variables = variables;
      return retFunc;

      // -------------------------------------------------------------------------------------------------------

      /**
       *  Function to simplify an expression using an optional scope and
       *  return it if the expression is a polynomial expression, i.e.
       *  an expression with one or more variables and the operators
       *  +, -, *, and ^, where the exponent can only be a positive integer.
       *
       * Syntax:
       *
       *     recPoly(node)
       *
       *
       * @param  {Node} node               The current sub tree expression in recursion
       *
       * @return                           nothing, throw an exception if error
       */
      function recPoly(node: MathNode): void {
        const tp = node.type; // node type
        if (tp === 'FunctionNode') {
          // No function call in polynomial expression
          throw new Error('There is an unsolved function call');
        } else if (tp === 'OperatorNode') {
          if ((node as OperatorNode).op === '^') {
            // TODO: handle negative exponents like in '1/x^(-2)'
            if (
              (node as OperatorNode).args[1].type !== 'ConstantNode' ||
              !isInteger(parseFloat(String(((node as OperatorNode).args[1] as ConstantNode).value)))
            ) {
              throw new Error('There is a non-integer exponent');
            } else {
              recPoly((node as OperatorNode).args[0]);
            }
          } else {
            const op = (node as OperatorNode).op;
            if (op !== '+' && op !== '-' && op !== '*' && op !== '^' && (!extended || op !== '/')) {
              throw new Error('Operator ' + op + ' invalid in polynomial expression');
            }
            for (let i = 0; i < (node as OperatorNode).args.length; i++) {
              recPoly((node as OperatorNode).args[i]);
            }
          } // type of operator
        } else if (tp === 'SymbolNode') {
          const name = (node as SymbolNode).name; // variable name
          const pos = variables.indexOf(name);
          if (pos === -1) {
            // new variable in expression
            variables.push(name);
          }
        } else if (tp === 'ParenthesisNode') {
          recPoly((node as ParenthesisNode).content);
        } else if (tp !== 'ConstantNode') {
          throw new Error('type ' + tp + ' is not allowed in polynomial expression');
        }
      } // end of recPoly
    } // end of polynomial

    // ---------------------------------------------------------------------------------------
    /**
     * Return a rule set to rationalize an polynomial expression in rationalize
     *
     * Syntax:
     *
     *     rulesRationalize()
     *
     * @return {array}        rule set to rationalize an polynomial expression
     */
    function rulesRationalize(): RuleSet {
      const oldRules = [
        simplifyCore, // sCore
        { l: 'n+n', r: '2*n' },
        { l: 'n+-n', r: '0' },
        simplifyConstant, // sConstant
        { l: 'n*(n1^-1)', r: 'n/n1' },
        { l: 'n*n1^-n2', r: 'n/n1^n2' },
        { l: 'n1^-1', r: '1/n1' },
        { l: 'n*(n1/n2)', r: '(n*n1)/n2' },
        { l: '1*n', r: 'n' },
      ];

      const rulesFirst = [
        { l: '(-n1)/(-n2)', r: 'n1/n2' }, // Unary division
        { l: '(-n1)*(-n2)', r: 'n1*n2' }, // Unary multiplication
        { l: 'n1--n2', r: 'n1+n2' }, // '--' elimination
        { l: 'n1-n2', r: 'n1+(-n2)' }, // Subtraction turn into add with unary minus
        { l: '(n1+n2)*n3', r: '(n1*n3 + n2*n3)' }, // Distributive 1
        { l: 'n1*(n2+n3)', r: '(n1*n2+n1*n3)' }, // Distributive 2
        { l: 'c1*n + c2*n', r: '(c1+c2)*n' }, // Joining constants
        { l: 'c1*n + n', r: '(c1+1)*n' }, // Joining constants
        { l: 'c1*n - c2*n', r: '(c1-c2)*n' }, // Joining constants
        { l: 'c1*n - n', r: '(c1-1)*n' }, // Joining constants
        { l: 'v/c', r: '(1/c)*v' }, // variable/constant (new!)
        { l: 'v/-c', r: '-(1/c)*v' }, // variable/constant (new!)
        { l: '-v*-c', r: 'c*v' }, // Inversion constant and variable 1
        { l: '-v*c', r: '-c*v' }, // Inversion constant and variable 2
        { l: 'v*-c', r: '-c*v' }, // Inversion constant and variable 3
        { l: 'v*c', r: 'c*v' }, // Inversion constant and variable 4
        { l: '-(-n1*n2)', r: '(n1*n2)' }, // Unary propagation
        { l: '-(n1*n2)', r: '(-n1*n2)' }, // Unary propagation
        { l: '-(-n1+n2)', r: '(n1-n2)' }, // Unary propagation
        { l: '-(n1+n2)', r: '(-n1-n2)' }, // Unary propagation
        { l: '(n1^n2)^n3', r: '(n1^(n2*n3))' }, // Power to Power
        { l: '-(-n1/n2)', r: '(n1/n2)' }, // Division and Unary
        { l: '-(n1/n2)', r: '(-n1/n2)' },
      ]; // Division and Unary

      const rulesDistrDiv = [
        { l: '(n1/n2 + n3/n4)', r: '((n1*n4 + n3*n2)/(n2*n4))' }, // Sum of fractions
        { l: '(n1/n2 + n3)', r: '((n1 + n3*n2)/n2)' }, // Sum fraction with number 1
        { l: '(n1 + n2/n3)', r: '((n1*n3 + n2)/n3)' },
      ]; // Sum fraction with number 1

      const rulesSucDiv = [
        { l: '(n1/(n2/n3))', r: '((n1*n3)/n2)' }, // Division simplification
        { l: '(n1/n2/n3)', r: '(n1/(n2*n3))' },
      ];

      const setRules = {} as RuleSet; // rules set in 4 steps.

      // All rules => infinite loop
      // setRules.allRules =oldRules.concat(rulesFirst,rulesDistrDiv,rulesSucDiv)

      setRules.firstRules = oldRules.concat(rulesFirst, rulesSucDiv); // First rule set
      setRules.distrDivRules = rulesDistrDiv; // Just distr. div. rules
      setRules.sucDivRules = rulesSucDiv; // Jus succ. div. rules
      setRules.firstRulesAgain = oldRules.concat(rulesFirst); // Last rules set without succ. div.

      // Division simplification

      // Second rule set.
      // There is no aggregate expression with parentesis, but the only variable can be scattered.
      setRules.finalRules = [
        simplifyCore, // simplify.rules[0]
        { l: 'n*-n', r: '-n^2' }, // Joining multiply with power 1
        { l: 'n*n', r: 'n^2' }, // Joining multiply with power 2
        simplifyConstant, // simplify.rules[14] old 3rd index in oldRules
        { l: 'n*-n^n1', r: '-n^(n1+1)' }, // Joining multiply with power 3
        { l: 'n*n^n1', r: 'n^(n1+1)' }, // Joining multiply with power 4
        { l: 'n^n1*-n^n2', r: '-n^(n1+n2)' }, // Joining multiply with power 5
        { l: 'n^n1*n^n2', r: 'n^(n1+n2)' }, // Joining multiply with power 6
        { l: 'n^n1*-n', r: '-n^(n1+1)' }, // Joining multiply with power 7
        { l: 'n^n1*n', r: 'n^(n1+1)' }, // Joining multiply with power 8
        { l: 'n^n1/-n', r: '-n^(n1-1)' }, // Joining multiply with power 8
        { l: 'n^n1/n', r: 'n^(n1-1)' }, // Joining division with power 1
        { l: 'n/-n^n1', r: '-n^(1-n1)' }, // Joining division with power 2
        { l: 'n/n^n1', r: 'n^(1-n1)' }, // Joining division with power 3
        { l: 'n^n1/-n^n2', r: 'n^(n1-n2)' }, // Joining division with power 4
        { l: 'n^n1/n^n2', r: 'n^(n1-n2)' }, // Joining division with power 5
        { l: 'n1+(-n2*n3)', r: 'n1-n2*n3' }, // Solving useless parenthesis 1
        { l: 'v*(-c)', r: '-c*v' }, // Solving useless unary 2
        { l: 'n1+-n2', r: 'n1-n2' }, // Solving +- together (new!)
        { l: 'v*c', r: 'c*v' }, // inversion constant with variable
        { l: '(n1^n2)^n3', r: '(n1^(n2*n3))' }, // Power to Power
      ];
      return setRules;
    } // End rulesRationalize

    // ---------------------------------------------------------------------------------------
    /**
     *  Expand recursively a tree node for handling with expressions with exponents
     *  (it's not for constants, symbols or functions with exponents)
     *  PS: The other parameters are internal for recursion
     *
     * Syntax:
     *
     *     expandPower(node)
     *
     * @param  {Node} node         Current expression node
     * @param  {node} parent       Parent current node inside the recursion
     * @param  {int} indParent     Parent number of chid inside the rercursion
     *
     * @return {node}        node expression with all powers expanded.
     */
    function expandPower(
      node: MathNode,
      parent?: MathNode & { content?: MathNode; args?: MathNode[] },
      indParent?: number | string
    ): MathNode {
      const tp = node.type;
      const internal = arguments.length > 1; // TRUE in internal calls

      if (tp === 'OperatorNode' && (node as OperatorNode).isBinary()) {
        let does = false;
        let val: number;
        if ((node as OperatorNode).op === '^') {
          // First operator: Parenthesis or UnaryMinus
          if (
            ((node as OperatorNode).args[0].type === 'ParenthesisNode' ||
              (node as OperatorNode).args[0].type === 'OperatorNode') &&
            (node as OperatorNode).args[1].type === 'ConstantNode'
          ) {
            // Second operator: Constant
            val = parseFloat(String(((node as OperatorNode).args[1] as ConstantNode).value));
            does = val >= 2 && isInteger(val);
          }
        }

        if (does) {
          // Exponent >= 2
          // Before:
          //            operator A --> Subtree
          // parent pow
          //            constant
          //
          if (val! > 2) {
            // Exponent > 2,
            // AFTER:  (exponent > 2)
            //             operator A --> Subtree
            // parent  *
            //                 deep clone (operator A --> Subtree
            //             pow
            //                 constant - 1
            //
            const nEsqTopo = (node as OperatorNode).args[0];
            const nDirTopo = new OperatorNode('^', 'pow', [
              (node as OperatorNode).args[0].cloneDeep(),
              new ConstantNode(val! - 1),
            ]);
            node = new OperatorNode('*', 'multiply', [nEsqTopo, nDirTopo]);
          } else {
            // Expo = 2 - no power
            // AFTER:  (exponent =  2)
            //             operator A --> Subtree
            // parent   oper
            //            deep clone (operator A --> Subtree)
            //
            node = new OperatorNode('*', 'multiply', [
              (node as OperatorNode).args[0],
              (node as OperatorNode).args[0].cloneDeep(),
            ]);
          }

          if (internal) {
            // Change parent references in internal recursive calls
            if (indParent === 'content') {
              parent!.content = node;
            } else {
              parent!.args![indParent as number] = node;
            }
          }
        } // does
      } // binary OperatorNode

      if (tp === 'ParenthesisNode') {
        // Recursion
        expandPower((node as ParenthesisNode).content, node, 'content');
      } else if (tp !== 'ConstantNode' && tp !== 'SymbolNode') {
        for (let i = 0; i < (node as MathNode & { args: MathNode[] }).args.length; i++) {
          expandPower((node as MathNode & { args: MathNode[] }).args[i], node, i);
        }
      }

      if (!internal) {
        // return the root node
        return node;
      }
      return node;
    } // End expandPower

    // ---------------------------------------------------------------------------------------
    /**
     * Auxilary function for rationalize
     * Convert near canonical polynomial in one variable in a canonical polynomial
     * with one term for each exponent in decreasing order
     *
     * Syntax:
     *
     *     polyToCanonical(node [, coefficients])
     *
     * @param  {Node | string} node       The near canonical polynomial expression to convert in a a canonical polynomial expression
     *
     *        The string or tree expression needs to be at below syntax, with free spaces:
     *         (  (^(-)? | [+-]? )cte (*)? var (^expo)?  | cte )+
     *       Where 'var' is one variable with any valid name
     *             'cte' are real numeric constants with any value. It can be omitted if equal than 1
     *             'expo' are integers greater than 0. It can be omitted if equal than 1.
     *
     * @param  {array}   coefficients             Optional returns coefficients sorted by increased exponent
     *
     *
     * @return {node}        new node tree with one variable polynomial or string error.
     */
    function polyToCanonical(node: MathNode, coefficients?: number[]): MathNode {
      if (coefficients === undefined) {
        coefficients = [];
      } // coefficients.

      coefficients[0] = 0; // index is the exponent
      const o: PolyState = { cte: 1, oper: '+', fire: '' };

      // fire: mark with * or ^ when finds * or ^ down tree, reset to "" with + and -.
      //       It is used to deduce the exponent: 1 for *, 0 for "".

      let maxExpo = 0; // maximum exponent
      let varname = ''; // variable name

      recurPol(node, null, o);
      maxExpo = coefficients.length - 1;
      let first = true;
      let no: MathNode | undefined;

      for (let i = maxExpo; i >= 0; i--) {
        if (coefficients[i] === 0) continue;
        let n1: MathNode = new ConstantNode(first ? coefficients[i] : Math.abs(coefficients[i]));
        const op = coefficients[i] < 0 ? '-' : '+';

        if (i > 0) {
          // Is not a constant without variable
          let n2: MathNode = new SymbolNode(varname);
          if (i > 1) {
            const n3 = new ConstantNode(i);
            n2 = new OperatorNode('^', 'pow', [n2, n3]);
          }
          if (coefficients[i] === -1 && first) {
            n1 = new OperatorNode('-', 'unaryMinus', [n2]);
          } else if (Math.abs(coefficients[i]) === 1) {
            n1 = n2;
          } else {
            if (first && coefficients[i] < 0) {
              n1 = new OperatorNode('-', 'unaryMinus', [new ConstantNode(-coefficients[i])]);
            }
            n1 = new OperatorNode('*', 'multiply', [n1, n2]);
          }
        }

        if (first) {
          no = n1;
        } else if (op === '+') {
          no = new OperatorNode('+', 'add', [no!, n1]);
        } else {
          no = new OperatorNode('-', 'subtract', [no!, n1]);
        }

        first = false;
      } // for

      if (first) {
        return new ConstantNode(0);
      } else {
        return no!;
      }

      /**
       * Recursive auxilary function inside polyToCanonical for
       * converting expression in canonical form
       *
       * Syntax:
       *
       *     recurPol(node, noPai, obj)
       *
       * @param  {Node} node        The current subpolynomial expression
       * @param  {Node | Null}  noPai   The current parent node
       * @param  {object}    o          Object with many internal flags
       *
       * @return {}                    No return. If error, throws an exception
       */
      function recurPol(node: MathNode, noPai: MathNode | null, o: PolyState): void {
        const tp = node.type;
        if (tp === 'FunctionNode') {
          // ***** FunctionName *****
          // No function call in polynomial expression
          throw new Error('There is an unsolved function call');
        } else if (tp === 'OperatorNode') {
          // ***** OperatorName *****
          const op = (node as OperatorNode).op;
          if (op !== '+' && op !== '-' && op !== '*' && op !== '^')
            throw new Error('Operator ' + op + ' invalid');

          if (noPai !== null) {
            // -(unary),^  : children of *,+,-
            if (
              ((node as OperatorNode).fn === 'unaryMinus' || (node as OperatorNode).fn === 'pow') &&
              (noPai as OperatorNode).fn !== 'add' &&
              (noPai as OperatorNode).fn !== 'subtract' &&
              (noPai as OperatorNode).fn !== 'multiply'
            ) {
              throw new Error('Invalid ' + (node as OperatorNode).op + ' placing');
            }

            // -,+,* : children of +,-
            if (
              ((node as OperatorNode).fn === 'subtract' ||
                (node as OperatorNode).fn === 'add' ||
                (node as OperatorNode).fn === 'multiply') &&
              (noPai as OperatorNode).fn !== 'add' &&
              (noPai as OperatorNode).fn !== 'subtract'
            ) {
              throw new Error('Invalid ' + (node as OperatorNode).op + ' placing');
            }

            // -,+ : first child
            if (
              ((node as OperatorNode).fn === 'subtract' ||
                (node as OperatorNode).fn === 'add' ||
                (node as OperatorNode).fn === 'unaryMinus') &&
              o.noFil !== 0
            ) {
              throw new Error('Invalid ' + (node as OperatorNode).op + ' placing');
            }
          } // Has parent

          // Firers: ^,*       Old:   ^,&,-(unary): firers
          if ((node as OperatorNode).op === '^' || (node as OperatorNode).op === '*') {
            o.fire = (node as OperatorNode).op;
          }

          for (let i = 0; i < (node as OperatorNode).args.length; i++) {
            // +,-: reset fire
            if ((node as OperatorNode).fn === 'unaryMinus') o.oper = '-';
            if ((node as OperatorNode).op === '+' || (node as OperatorNode).fn === 'subtract') {
              o.fire = '';
              o.cte = 1; // default if there is no constant
              o.oper = i === 0 ? '+' : (node as OperatorNode).op;
            }
            o.noFil = i; // number of son
            recurPol((node as OperatorNode).args[i], node, o);
          } // for in children
        } else if (tp === 'ParenthesisNode') {
          recurPol((node as ParenthesisNode).content, noPai, o);
        } else if (tp === 'SymbolNode') {
          // ***** SymbolName *****
          if ((node as SymbolNode).name !== varname && varname !== '') {
            throw new Error('There is more than one variable');
          }
          varname = (node as SymbolNode).name;
          if (noPai === null) {
            coefficients![1] = 1;
            return;
          }

          // ^: Symbol is First child
          if ((noPai as OperatorNode).op === '^' && o.noFil !== 0) {
            throw new Error('In power the variable should be the first parameter');
          }

          // *: Symbol is Second child
          if ((noPai as OperatorNode).op === '*' && o.noFil !== 1) {
            throw new Error('In multiply the variable should be the second parameter');
          }

          // Symbol: firers '',* => it means there is no exponent above, so it's 1 (cte * var)
          if (o.fire === '' || o.fire === '*') {
            if (maxExpo < 1) coefficients![1] = 0;
            coefficients![1] += o.cte * (o.oper === '+' ? 1 : -1);
            maxExpo = Math.max(1, maxExpo);
          }
        } else if (tp === 'ConstantNode') {
          const valor = parseFloat(String((node as ConstantNode).value));
          if (noPai === null) {
            coefficients![0] = valor;
            return;
          }
          if ((noPai as OperatorNode).op === '^') {
            // cte: second  child of power
            if (o.noFil !== 1) throw new Error('Constant cannot be powered');

            if (!isInteger(valor) || valor <= 0) {
              throw new Error('Non-integer exponent is not allowed');
            }

            for (let i = maxExpo + 1; i < valor; i++) coefficients![i] = 0;
            if (valor > maxExpo) coefficients![valor] = 0;
            coefficients![valor] += o.cte * (o.oper === '+' ? 1 : -1);
            maxExpo = Math.max(valor, maxExpo);
            return;
          }
          o.cte = valor;

          // Cte: firer '' => There is no exponent and no multiplication, so the exponent is 0.
          if (o.fire === '') {
            coefficients![0] += o.cte * (o.oper === '+' ? 1 : -1);
          }
        } else {
          throw new Error('Type ' + tp + ' is not allowed');
        }
      } // End of recurPol
    } // End of polyToCanonical
  };

export const createRationalize = /* #__PURE__ */ factory(
  name,
  dependencies,
  buildRationalize(true)
);

/** `rationalize` through the rule engine alone: no exact reader and no second read. */
export const createRuleEngineRationalize = /* #__PURE__ */ factory(
  name,
  dependencies,
  buildRationalize(false)
);
