/** Review-only conversion of guarded natural-number equations to simplify callbacks. */
import { OperatorNode } from '@danielsimonjr/mathts-expression';
import { parseLeanExtraction, translateLeanDefinitions } from '../../dist/index.js';

const ops = new Map([
  ['HAdd.hAdd', ['+', 'add']],
  ['HMul.hMul', ['*', 'multiply']],
]);

/**
 * Compile a single conditional commutation identity. Keep the comparison guard
 * on the callback because a context flag cannot express a relation between
 * two values. Neither generated code nor any Lean text is executed.
 */
export function reviewNatRule(json, source) {
  // Check the same instance, types and scopes as the seeded property generator.
  const property = translateLeanDefinitions(json, source, 'tests');
  const { declarations } = parseLeanExtraction(json);
  if (declarations.length !== 1) throw new Error('Expected a single theorem');
  const [d] = declarations;
  let type = d.type;
  const ids = new Set();
  const conditions = [];
  while (type.tag === 'forall') {
    if (type.hypothesis) {
      if (type.domain.name !== 'LT.lt' || type.domain.args.slice(2).some((x) => x.tag !== 'var'))
        throw new Error('Expected a strict order on variables');
      conditions.push(type.domain.args.slice(2).map((x) => x.id));
    } else ids.add(type.id);
    type = type.body;
  }
  const [, left, right] = type.args;
  const op = ops.get(left.name);
  const [x, y] = left.args?.slice(4) ?? [];
  const [a, b] = right.args?.slice(4) ?? [];
  if (
    !op ||
    right.name !== left.name ||
    ids.size !== 2 ||
    [x, y, a, b].some((v) => v?.tag !== 'var' || !ids.has(v.id)) ||
    x.id === y.id ||
    a.id !== y.id ||
    b.id !== x.id
  )
    throw new Error('Expected binary Nat commutativity');
  // A strict guard orders the pair. Without it simplify could swap forever.
  if (conditions.length !== 1 || !conditions[0].includes(x.id) || !conditions[0].includes(y.id))
    throw new Error('Expected a strict order between the two operands');
  const [symbol, fn] = op;
  const less = conditions[0][0] === x.id;
  function rule(node) {
    if (!node.isOperatorNode || node.fn !== fn || node.op !== symbol || node.args.length !== 2)
      return node;
    const [u, v] = node.args;
    if (
      ![u, v].every(
        (c) =>
          c.isConstantNode &&
          Number.isSafeInteger(c.value) &&
          c.value >= 0 &&
          !Object.is(c.value, -0)
      )
    )
      return node;
    if (!(less ? u.value < v.value : v.value < u.value)) return node;
    if (!Number.isSafeInteger(fn === 'add' ? u.value + v.value : u.value * v.value)) return node;
    return new OperatorNode(symbol, fn, [v, u], node.implicit);
  }
  return { name: d.name, status: d.status, property: property.source, rule };
}
