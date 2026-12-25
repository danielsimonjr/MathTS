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

Get the associativity of an operator node: left, right, or null.

## Details

- Reads the precedence table that `getPrecedence` uses. `'left'` for additive, multiplicative and relational operators, `'right'` for the unary prefix operators and power, `'left'` for postfix factorial and transpose; `null` for a node the table holds no associativity for (a function call such as `sqrt(2)`).
- A `ParenthesisNode` is unwrapped before the read unless `parenthesis` is `'keep'`.
- Returns `null` for a node type the table does not recognize; it throws only when a table entry carries an invalid `associativity` value.

## Examples

### Basic Examples

```ts
getAssociativity(parse('2 + 3')); // => 'left'
getAssociativity(parse('-5')); // => 'right'
getAssociativity(parse('2 ^ 3')); // => 'right'
getAssociativity(parse('5!')); // => 'left'
getAssociativity(parse('sqrt(2)')); // => null
```

## See Also

[`getPrecedence`](getPrecedence.md) reads the same table, [`isAssociativeWith`](isAssociativeWith.md) compares two operators, and [`getOperator`](getOperator.md) maps a function name to its symbol.
