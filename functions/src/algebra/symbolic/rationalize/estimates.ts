import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  OperatorNode,
  ParenthesisNode,
} from '../node-types.js';

/**
 * The rule engine distributes a product of sums term by term, and its cost grows with the term
 * count of the expansion: (1+x)^3 takes 0.3 s, (1+x)^4 takes 2.7 s, and the fourth power of a
 * trinomial does not finish. A one-variable expression whose estimated expansion is larger than
 * this count is read with exact polynomial arithmetic instead. The count is the measured knee: every
 * expression at or below it keeps the rule engine path and its text.
 */
export const DIRECT_READ_TERM_LIMIT = 8;

/**
 * Upper estimate of the number of terms in the expansion of a polynomial expression: a sum adds
 * the counts of its terms, a product multiplies the counts of its factors, a power of a sum with
 * a non-negative integer exponent raises the count of the base to that exponent, and any other node
 * counts as one term.
 */
export function estimateExpandedTerms(node: MathNode): number {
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
export function formalDegree(node: MathNode, variable: string): number | null {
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
