# getOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
getOperator(fn: string): string | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getPrecedence`](getPrecedence.md) · [`isAssociativeWith`](isAssociativeWith.md)
<!-- END GENERATED -->

The operator symbol that a function name binds to.

## Details

- `getOperator(fn)` looks up `OperatorNode:<fn>` in the precedence table the `properties` export holds, and returns the entry's `op` field.
- The value is `null` when no table entry carries that name.

## Examples

### Basic Examples

```ts
getOperator('add'); // => '+'
getOperator('pow'); // => '^'
getOperator('mod'); // => 'mod'
getOperator('sin'); // => null
```

## See Also

[`getPrecedence`](getPrecedence.md) ranks the operator that `op` renders, and [`getAssociativity`](getAssociativity.md) reads its associativity.
