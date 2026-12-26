import { isConstantNode } from './simplify/guards.js';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  isExactPolynomialIdentity,
  isSyntacticPolynomialIdentity,
} from '../../typed/exact/polynomial-identity.js';
import type { MathNode } from './node-types.js';

// Type definitions for symbolicEqual

interface OperatorNodeConstructor {
  new (op: string, fn: string, args: MathNode[]): MathNode;
}

interface SimplifyOptions {
  context?: Record<string, unknown>;
  [key: string]: unknown;
}

interface SymbolicEqualDependencies {
  parse: (expr: string) => MathNode;
  simplify: (node: MathNode, scope: Map<string, unknown>, options: SimplifyOptions) => MathNode;
  typed: TypedFunction;
  OperatorNode: OperatorNodeConstructor;
}

const name = 'symbolicEqual';
const dependencies = ['parse', 'simplify', 'typed', 'OperatorNode'];

export const createSymbolicEqual = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ parse: _parse, simplify, typed, OperatorNode }: SymbolicEqualDependencies) => {
    /**
     * Attempts to determine if two expressions are symbolically equal, i.e.
     * one is the result of valid algebraic manipulations on the other.
     * Interpret a match as a candidate equality on the common domain.
     * Retain the original restrictions, such as `x != 0` for `x/x`. This
     * heuristic cannot establish that the domain is nonempty or that a
     * simplification respected every branch condition.
     * Identical polynomial syntax proves equality without expansion.
     * Two expressions are also equal when they are the same polynomial over their
     * variables and function calls, with exact rational coefficients (so
     * `(x+1)^2` equals `x^2+2*x+1`, and `sqrt(2)/3+1/3` equals `(sqrt(2)+1)/3`),
     * or when the difference of the two expressions simplifies down to 0.
     * The exact test runs only when no options are given. So there are two
     * important caveats:
     * 1. whether two expressions are symbolically equal depends on the
     *     manipulations allowed. Therefore, this function takes an optional
     *     third argument, which are the options that control the behavior
     *     as documented for the `simplify()` function.
     * 2. it is in general intractable to find the minimal simplification of
     *     an arbitrarily complicated expression. So while a `true` value
     *     of `symbolicEqual` ensures that the two expressions can be manipulated
     *     to match each other, a `false` value does not absolutely rule this out.
     *
     * Syntax:
     *
     *     math.symbolicEqual(expr1, expr2)
     *     math.symbolicEqual(expr1, expr2, options)
     *
     * Examples:
     *
     *     math.symbolicEqual('x*y', 'y*x') // Returns true
     *     math.symbolicEqual('x*y', 'y*x', {context: {multiply: {commutative: false}}}) // Returns false
     *     math.symbolicEqual('x/y', '(y*x^(-1))^(-1)') // Returns true
     *     math.symbolicEqual('abs(x)','x') // Returns false
     *     math.symbolicEqual('abs(x)','x', simplify.positiveContext) // Returns true
     *
     * See also:
     *
     *     simplify, evaluate
     *
     * @param {Node|string} e1  The first expression to compare
     * @param {Node|string} e2  The second expression to compare
     * @param {Object} [options] Optional option object, passed to simplify
     * @returns {boolean}
     *     Returns true if a valid manipulation making the expressions equal
     *     is found.
     */
    function _symbolicEqual(e1: MathNode, e2: MathNode, options: SimplifyOptions = {}): boolean {
      if (isSyntacticPolynomialIdentity(e1, e2)) return true;
      // With options, the caller picks the rules (a context can make a product non-commutative),
      // and an exact comparison with the default ring rules would override them.
      if (Object.keys(options).length === 0 && isExactPolynomialIdentity(e1, e2)) return true;
      const diff = new OperatorNode('-', 'subtract', [e1, e2]);
      // An empty scope with the DEFAULT rules (`simplify`'s `Node, Map, Object` form). An empty
      // rule ARRAY, which this once passed, applies no rule at all, so every pair compared false.
      const simplified = simplify(diff, new Map(), options);
      return isConstantNode(simplified) && !simplified.value;
    }

    return typed(name, {
      'string, string': (s1: string, s2: string) => _symbolicEqual(_parse(s1), _parse(s2)),
      'string, string, Object': (s1: string, s2: string, options: SimplifyOptions) =>
        _symbolicEqual(_parse(s1), _parse(s2), options),
      'Node, Node': _symbolicEqual,
      'Node, Node, Object': _symbolicEqual,
    });
  }
);
