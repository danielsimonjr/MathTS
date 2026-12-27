# listCustomScalarOperators

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-custom-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-custom-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
listCustomScalarOperators(): readonly string[]
```

**See Also:** [`defineScalarOperator`](defineScalarOperator.md) · [`isCustomScalarOperator`](isCustomScalarOperator.md) · [`removeScalarOperator`](removeScalarOperator.md)
<!-- END GENERATED -->

List the names registered with `defineScalarOperator`, in registration order.

## Details

- Returns an empty array in a fresh process; it grows as operators are registered and shrinks on removal.

## Examples

### Basic Examples

```ts
defineScalarOperator({ name: 'twice_w3d', arity: 1, evaluate: (x) => 2 * x });
listCustomScalarOperators(); // => ['twice_w3d']
removeScalarOperator('twice_w3d'); // => true
```

## See Also

[`defineScalarOperator`](defineScalarOperator.md), [`removeScalarOperator`](removeScalarOperator.md), and [`isCustomScalarOperator`](isCustomScalarOperator.md).
