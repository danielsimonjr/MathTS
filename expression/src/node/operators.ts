// list of identifiers of nodes in order of their precedence
// also contains information about left/right associativity
// and which other operator the operator is associative with
// Example:
// addition is associative with addition and subtraction, because:
// (a+b)+c=a+(b+c)
// (a+b)-c=a+(b-c)
//
// postfix operators are left associative, prefix operators
// are right associative
//
// It's also possible to set the following properties:
// latexParens: if set to false, this node doesn't need to be enclosed
//              in parentheses when using LaTeX
// latexLeftParens: if set to false, this !OperatorNode's!
//                  left argument doesn't need to be enclosed
//                  in parentheses
// latexRightParens: the same for the right argument
import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import { isConstantNode, isParenthesisNode, rule2Node } from '../guards/is.js';

/**
 * Metadata for a single operator/node identifier in the precedence table.
 * All fields are optional because different entries carry different subsets.
 */
export interface OperatorProperty {
  op?: string;
  associativity?: 'left' | 'right';
  associativeWith?: string[];
  latexParens?: boolean;
  latexLeftParens?: boolean;
  latexRightParens?: boolean;
}

/** One precedence group: a map from node identifier to its metadata. */
export type OperatorGroup = Record<string, OperatorProperty>;

/**
 * Structural node shape accessed by the precedence helpers below. Kept minimal
 * (only the members read at runtime) so every AST node class in this package —
 * OperatorNode, RangeNode, RelationalNode, AssignmentNode, etc. — is assignable
 * to it without depending on a single concrete node class.
 */
interface PrecedenceNode {
  getContent(): PrecedenceNode;
  getIdentifier(): string;
  args?: PrecedenceNode[];
  implicit?: boolean;
  content?: PrecedenceNode;
}

function leftOperator(op: string): OperatorProperty {
  return { op, associativity: 'left', associativeWith: [] };
}

export const properties: OperatorGroup[] = [
  {
    // assignment
    AssignmentNode: {},
    FunctionAssignmentNode: {},
  },
  {
    // conditional expression
    ConditionalNode: {
      latexLeftParens: false,
      latexRightParens: false,
      latexParens: false,
      // conditionals don't need parentheses in LaTeX because
      // they are 2 dimensional
    },
  },
  {
    // logical or
    'OperatorNode:or': leftOperator('or'),
  },
  {
    // logical xor
    'OperatorNode:xor': leftOperator('xor'),
  },
  {
    // logical and
    'OperatorNode:and': leftOperator('and'),
  },
  {
    // bitwise or
    'OperatorNode:bitOr': leftOperator('|'),
  },
  {
    // bitwise xor
    'OperatorNode:bitXor': leftOperator('^|'),
  },
  {
    // bitwise and
    'OperatorNode:bitAnd': leftOperator('&'),
  },
  {
    // relational operators
    'OperatorNode:equal': leftOperator('=='),
    'OperatorNode:unequal': leftOperator('!='),
    'OperatorNode:smaller': leftOperator('<'),
    'OperatorNode:larger': leftOperator('>'),
    'OperatorNode:smallerEq': leftOperator('<='),
    'OperatorNode:largerEq': leftOperator('>='),
    RelationalNode: {
      associativity: 'left',
      associativeWith: [],
    },
  },
  {
    // bitshift operators
    'OperatorNode:leftShift': leftOperator('<<'),
    'OperatorNode:rightArithShift': leftOperator('>>'),
    'OperatorNode:rightLogShift': leftOperator('>>>'),
  },
  {
    // unit conversion
    'OperatorNode:to': leftOperator('to'),
  },
  {
    // range
    RangeNode: {},
  },
  {
    // addition, subtraction
    'OperatorNode:add': {
      op: '+',
      associativity: 'left',
      associativeWith: ['OperatorNode:add', 'OperatorNode:subtract'],
    },
    'OperatorNode:subtract': leftOperator('-'),
  },
  {
    // multiply, divide, modulus
    'OperatorNode:multiply': {
      op: '*',
      associativity: 'left',
      associativeWith: [
        'OperatorNode:multiply',
        'OperatorNode:divide',
        'Operator:dotMultiply',
        'Operator:dotDivide',
      ],
    },
    'OperatorNode:divide': {
      op: '/',
      associativity: 'left',
      associativeWith: [],
      latexLeftParens: false,
      latexRightParens: false,
      latexParens: false,
      // fractions don't require parentheses because
      // they're 2 dimensional, so parens aren't needed
      // in LaTeX
    },
    'OperatorNode:dotMultiply': {
      op: '.*',
      associativity: 'left',
      associativeWith: [
        'OperatorNode:multiply',
        'OperatorNode:divide',
        'OperatorNode:dotMultiply',
        'OperatorNode:doDivide',
      ],
    },
    'OperatorNode:dotDivide': leftOperator('./'),
    'OperatorNode:mod': leftOperator('mod'),
  },
  {
    // Repeat multiplication for implicit multiplication
    'OperatorNode:multiply': {
      associativity: 'left',
      associativeWith: [
        'OperatorNode:multiply',
        'OperatorNode:divide',
        'Operator:dotMultiply',
        'Operator:dotDivide',
      ],
    },
  },
  {
    // unary prefix operators
    'OperatorNode:unaryPlus': {
      op: '+',
      associativity: 'right',
    },
    'OperatorNode:unaryMinus': {
      op: '-',
      associativity: 'right',
    },
    'OperatorNode:bitNot': {
      op: '~',
      associativity: 'right',
    },
    'OperatorNode:not': {
      op: 'not',
      associativity: 'right',
    },
  },
  {
    // exponentiation
    'OperatorNode:pow': {
      op: '^',
      associativity: 'right',
      associativeWith: [],
      latexRightParens: false,
      // the exponent doesn't need parentheses in
      // LaTeX because it's 2 dimensional
      // (it's on top)
    },
    'OperatorNode:dotPow': {
      op: '.^',
      associativity: 'right',
      associativeWith: [],
    },
  },
  {
    // nullish coalescing
    'OperatorNode:nullish': leftOperator('??'),
  },
  {
    // factorial
    'OperatorNode:factorial': {
      op: '!',
      associativity: 'left',
    },
  },
  {
    // matrix transpose
    'OperatorNode:ctranspose': {
      op: "'",
      associativity: 'left',
    },
  },
];

const PRECEDENCE_BY_ID = new Map<string, number>();
const OPERATOR_BY_FN = new Map<string, string>();
for (let i = 0; i < properties.length; i++) {
  const group = properties[i];
  for (const id of Object.keys(group)) {
    if (!PRECEDENCE_BY_ID.has(id)) {
      PRECEDENCE_BY_ID.set(id, i);
    }
    if (id.startsWith('OperatorNode:')) {
      const fn = id.slice('OperatorNode:'.length);
      if (!OPERATOR_BY_FN.has(fn) && group[id].op !== undefined) {
        OPERATOR_BY_FN.set(fn, group[id].op);
      }
    }
  }
}

/**
 * Returns the first non-parenthesis internal node, but only
 * when the 'parenthesis' option is unset or auto.
 * @param _node
 * @param parenthesis
 */
function unwrapParen(_node: PrecedenceNode, parenthesis: string | undefined): PrecedenceNode {
  if (!parenthesis || parenthesis !== 'auto') return _node;
  let node = _node;
  while (isParenthesisNode(node)) {
    node = node.content;
  }
  return node;
}

/**
 * Get the precedence of a Node.
 * Higher number for higher precedence, starting with 0.
 * Returns null if the precedence is undefined.
 *
 * @param _node
 * @param parenthesis
 * @param implicit
 * @param parent - (for determining context for implicit multiplication)
 */
export function getPrecedence(
  _node: unknown,
  parenthesis?: string,
  implicit?: string,
  parent?: unknown
): number | null {
  // The various AST node classes in this package don't share a single declared
  // base type, but all expose the structural members captured by PrecedenceNode.
  let node = _node as PrecedenceNode;
  if (!node || typeof node.getIdentifier !== 'function' || typeof node.getContent !== 'function') {
    throw new TypeError('getPrecedence: expected an expression Node');
  }
  const parentNode = parent as PrecedenceNode | undefined;
  if (parenthesis !== 'keep') {
    // ParenthesisNodes are only ignored when not in 'keep' mode
    node = node.getContent();
  }
  const identifier = node.getIdentifier();
  const basePrecedence = PRECEDENCE_BY_ID.get(identifier);
  let precedence: number | null = basePrecedence !== undefined ? basePrecedence : null;
  // Bump up precedence of implicit multiplication, except when preceded
  // by a "Rule 2" fraction ( [unaryOp]constant / constant )
  if (identifier === 'OperatorNode:multiply' && node.implicit && implicit !== 'show') {
    const leftArg = unwrapParen(node.args![0], parenthesis);
    if (
      !(
        isConstantNode(leftArg) &&
        parentNode &&
        parentNode.getIdentifier() === 'OperatorNode:divide' &&
        rule2Node(unwrapParen(parentNode.args![0], parenthesis))
      ) &&
      !(
        leftArg.getIdentifier() === 'OperatorNode:divide' &&
        rule2Node(unwrapParen(leftArg.args![0], parenthesis)) &&
        isConstantNode(unwrapParen(leftArg.args![1], parenthesis))
      )
    ) {
      // precedence is non-null here (multiply is always a registered operator);
      // `?? 0` preserves the original JS `null + 1 === 1` semantics for safety.
      precedence = (precedence ?? 0) + 1;
    }
  }
  return precedence;
}

/**
 * Get the associativity of an operator (left or right).
 * Returns a string containing 'left' or 'right' or null if
 * the associativity is not defined.
 *
 * @param _node
 * @param parenthesis
 * @throws Error
 */
export function getAssociativity(
  _node: unknown,
  parenthesis: string | undefined
): 'left' | 'right' | null {
  let node = _node as PrecedenceNode;
  if (parenthesis !== 'keep') {
    // ParenthesisNodes are only ignored when not in 'keep' mode
    node = node.getContent();
  }
  const identifier = node.getIdentifier();
  const baseIndex = PRECEDENCE_BY_ID.get(identifier);
  if (baseIndex === undefined) {
    // node isn't in the list
    return null;
  }
  const index =
    identifier === 'OperatorNode:multiply'
      ? getPrecedence(node, parenthesis, undefined, undefined)
      : baseIndex;
  if (index === null) {
    // node isn't in the list
    return null;
  }
  const property = properties[index][identifier];

  if (hasOwnProperty(property, 'associativity')) {
    if (property.associativity === 'left') {
      return 'left';
    }
    if (property.associativity === 'right') {
      return 'right';
    }
    // associativity is invalid
    throw Error(
      "'" + identifier + "' has the invalid associativity '" + property.associativity + "'."
    );
  }

  // associativity is undefined
  return null;
}

/**
 * Check if an operator is associative with another operator.
 * Returns either true or false or null if not defined.
 *
 * @param nodeA
 * @param nodeB
 * @param parenthesis
 */
export function isAssociativeWith(
  nodeA: unknown,
  nodeB: unknown,
  parenthesis: string | undefined
): boolean | null {
  const nA = nodeA as PrecedenceNode;
  const nB = nodeB as PrecedenceNode;
  // ParenthesisNodes are only ignored when not in 'keep' mode
  const a = parenthesis !== 'keep' ? nA.getContent() : nA;
  const b = parenthesis !== 'keep' ? nA.getContent() : nB;
  const identifierA = a.getIdentifier();
  const baseIndex = PRECEDENCE_BY_ID.get(identifierA);
  if (baseIndex === undefined) {
    // node isn't in the list
    return null;
  }
  const identifierB = b.getIdentifier();
  const index =
    identifierA === 'OperatorNode:multiply'
      ? getPrecedence(a, parenthesis, undefined, undefined)
      : baseIndex;
  if (index === null) {
    // node isn't in the list
    return null;
  }
  const property = properties[index][identifierA];

  if (hasOwnProperty(property, 'associativeWith') && property.associativeWith instanceof Array) {
    for (let i = 0; i < property.associativeWith.length; i++) {
      if (property.associativeWith[i] === identifierB) {
        return true;
      }
    }
    return false;
  }

  // associativeWith is not defined
  return null;
}

/**
 * Get the operator associated with a function name.
 * Returns a string with the operator symbol, or null if the
 * input is not the name of a function associated with an
 * operator.
 *
 * @param fn - The function name.
 * @returns Associated operator symbol, if any
 */
export function getOperator(fn: string): string | null {
  return OPERATOR_BY_FN.get(fn) ?? null;
}
