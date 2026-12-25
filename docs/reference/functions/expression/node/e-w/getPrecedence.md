# getPrecedence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
getPrecedence(_node: unknown, parenthesis?: string, implicit?: string, parent?: unknown): number | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getOperator`](getOperator.md) · [`isAssociativeWith`](isAssociativeWith.md)
<!-- END GENERATED -->

The precedence rank of an expression node in the operator precedence table.

## Details

- `getPrecedence(node, parenthesis?, implicit?, parent?)` unwraps parentheses (unless `parenthesis` is `'keep'`), reads the node's identifier, and returns its 0-based rank in the precedence table; a higher number binds tighter. Assignment and function assignment rank 0, conditional expressions rank 1, `+` and `-` rank 12, `*`, `/`, `.*` and `./` rank 13, unary `+` and `-` rank 15, `^` and `.^` rank 16.
- Implicit multiplication ranks one above explicit multiplication — 14 instead of 13 — so `2 x` ranks like a tight product. The rank stays at 13 when `implicit` is `'show'`, and when the left operand is a rule‑2 fraction (`[unaryOp]constant / constant`), because `1/2x` keeps the fraction's own rank there.
- The value is `null` when the identifier is not in the table — a `ParenthesisNode` in `'keep'` mode, a constant, a symbol.
- A value that is not a node throws a `TypeError`.

## Examples

### Basic Examples

```ts
getPrecedence(parse('a + b')); // => 12
getPrecedence(parse('a * b')); // => 13
getPrecedence(parse('a ^ b')); // => 16
getPrecedence(parse('2 x')); // => 14
getPrecedence(parse('2 x'), undefined, 'show'); // => 13
getPrecedence(parse('(a + b)'), 'keep'); // => null
```

## See Also

[`getAssociativity`](getAssociativity.md) reads how the operator groups, [`isAssociativeWith`](isAssociativeWith.md) compares two nodes' operators, and [`getOperator`](getOperator.md) reads the symbol behind a function name.
