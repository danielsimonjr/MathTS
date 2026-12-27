# removeScalarOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-custom-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-custom-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
removeScalarOperator(name: string): boolean
```

**See Also:** [`defineScalarOperator`](defineScalarOperator.md) · [`isCustomScalarOperator`](isCustomScalarOperator.md) · [`listCustomScalarOperators`](listCustomScalarOperators.md)
<!-- END GENERATED -->

Remove an operator registered with `defineScalarOperator`.

## Details

- Returns `true` when the name was a custom operator, `false` when it was not registered.
- Throws a `RangeError` when `name` is a built-in operator.

## Examples

### Basic Examples

```ts
defineScalarOperator({ name: 'twice_w3d', arity: 1, evaluate: (x) => 2 * x });
removeScalarOperator('twice_w3d'); // => true
removeScalarOperator('twice_w3d'); // => false
```

## See Also

[`defineScalarOperator`](defineScalarOperator.md), [`isCustomScalarOperator`](isCustomScalarOperator.md), and [`listCustomScalarOperators`](listCustomScalarOperators.md).
