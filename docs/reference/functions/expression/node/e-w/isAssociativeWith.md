# isAssociativeWith

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
isAssociativeWith(nodeA: unknown, nodeB: unknown, parenthesis: string | undefined): boolean | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getOperator`](getOperator.md) · [`getPrecedence`](getPrecedence.md)
<!-- END GENERATED -->

Whether one operator node is associative with another operator node.

## Details

- `isAssociativeWith(nodeA, nodeB, parenthesis?)` looks up the `associativeWith` list of the table entry that `nodeA` resolves to and reports whether it names the identifier of the second node. The value is `null` when the entry carries no list (`^`, the comparison operators), `true` when it does, and `false` when the list omits it.
- In the default mode both operands are unwrapped FROM THE FIRST NODE: the call then answers whether the first node's operator is associative with ITSELF, and the second node is not consulted. Pass `'keep'` to unwrap the two nodes independently and compare them as written. With `'keep'`, `(a + b)` against `(a - b)` is `true` — `add` lists `subtract` — and `(a + b)` against `(a ^ b)` is `false`.
- The value is also `null` when the first node is not in the table.

## Examples

### Basic Examples

```ts
const addNode = parse('a + b');
const powNode = parse('a ^ b');
isAssociativeWith(addNode, parse('a - b'), 'keep'); // => true
isAssociativeWith(addNode, powNode, 'keep'); // => false
isAssociativeWith(addNode, powNode); // => true
```

## See Also

[`getPrecedence`](getPrecedence.md) ranks the operators, [`getAssociativity`](getAssociativity.md) reads the direction each operator groups in, and [`getOperator`](getOperator.md) names the symbol behind a function name.
