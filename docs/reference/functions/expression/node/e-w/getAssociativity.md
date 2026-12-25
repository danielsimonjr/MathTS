# getAssociativity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
getAssociativity(_node: unknown, parenthesis: string | undefined): 'left' | 'right' | null
```

**See Also:** [`getOperator`](getOperator.md) · [`getPrecedence`](getPrecedence.md) · [`isAssociativeWith`](isAssociativeWith.md)
<!-- END GENERATED -->

The associativity of an operator node: left, right, or none.

## Details

- `getAssociativity(node, parenthesis?)` reads the `associativity` field of the node's entry in the operator precedence table. `+`, `-`, `*`, `/`, `mod`, the comparison operators and the bit shifts are left-associative; `^`, `.^`, unary `+`, unary `-`, `~` and `not` are right-associative.
- Parenthesized sub-expressions are unwrapped first, unless `parenthesis` is `'keep'`.
- The value is `null` when the table does not rank the node (for example a constant or a symbol) or when its entry carries no associativity (`AssignmentNode`, `RangeNode`, `ConditionalNode`).

## Examples

### Basic Examples

```ts
getAssociativity(parse('a + b')); // => 'left'
getAssociativity(parse('a ^ b')); // => 'right'
getAssociativity(parse('2')); // => null
```

## See Also

[`getPrecedence`](getPrecedence.md) gives the node's rank, [`getOperator`](getOperator.md) maps a function name to its symbol, and [`isAssociativeWith`](isAssociativeWith.md) tests whether two operators group in one flat run.
