/**
 * The text of a typed-function `TypeError` as mathjs 15.3.0 writes it, for the
 * symbolic functions (#1790).
 *
 * typed-function lists the expected and the actual types of an argument in the
 * order in which the types were registered. mathjs registers the node types in
 * alphabetical order, between `undefined` and `Map`; the native registry has
 * another order, so the same error names the same types in another sequence.
 */

/** The types of the mathjs 15.3.0 typed universe, in registration order. */
const MATHJS_TYPE_ORDER: readonly string[] = [
  'number',
  'Complex',
  'BigNumber',
  'bigint',
  'Fraction',
  'Unit',
  'identifier',
  'string',
  'Chain',
  'Array',
  'Matrix',
  'DenseMatrix',
  'SparseMatrix',
  'Range',
  'Index',
  'boolean',
  'ResultSet',
  'Help',
  'function',
  'Date',
  'RegExp',
  'null',
  'undefined',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionNode',
  'FunctionAssignmentNode',
  'IndexNode',
  'Node',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
  'Map',
  'Object',
];

const TYPE_RANK = new Map(MATHJS_TYPE_ORDER.map((name, index) => [name, index]));

/** Sort a list of type names into the mathjs order; a list with an unknown name is kept. */
function inMathjsOrder(list: string, separator: string): string {
  const names = list.split(separator);
  if (!names.every((name) => TYPE_RANK.has(name))) return list;
  return names
    .map((name, index) => ({ name, index }))
    .sort(
      (a, b) =>
        (TYPE_RANK.get(a.name) as number) - (TYPE_RANK.get(b.name) as number) || a.index - b.index
    )
    .map((entry) => entry.name)
    .join(separator);
}

/**
 * mathjs converts a boolean to a string, so a string parameter also lists
 * `boolean`. The native registry has no such conversion. The missing second
 * argument of `derivative` is the one place where the symbolic functions report
 * that list.
 */
const DERIVATIVE_TOO_FEW =
  'Too few arguments in function derivative (expected: string or SymbolNode, index: 1)';

/**
 * Rewrite the message of a typed-function `TypeError` of a symbolic function to
 * the message of mathjs 15.3.0.
 *
 * @param message - The native message.
 * @returns The mathjs message, or `message` itself when it has no type list.
 */
export function mathjsTypedErrorMessage(message: string): string {
  if (message === DERIVATIVE_TOO_FEW) {
    return 'Too few arguments in function derivative (expected: string or SymbolNode or boolean, index: 1)';
  }
  return message
    .replace(/\(expected: ([^,)]+)/, (_all, list: string) => {
      return `(expected: ${inMathjsOrder(list, ' or ')}`;
    })
    .replace(/, actual: ([^,)]+)/, (_all, list: string) => {
      return `, actual: ${inMathjsOrder(list, ' | ')}`;
    });
}
