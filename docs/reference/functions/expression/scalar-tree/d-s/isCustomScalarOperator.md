# isCustomScalarOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-custom-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-custom-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
isCustomScalarOperator(name: string): name is CustomScalarOperatorName
```

**See Also:** [`defineScalarOperator`](defineScalarOperator.md) · [`listCustomScalarOperators`](listCustomScalarOperators.md) · [`removeScalarOperator`](removeScalarOperator.md)
<!-- END GENERATED -->

Report whether a name was registered with `defineScalarOperator`.

## Details

- Returns `true` only for a run-time custom operator; built-ins like `'sin'` are `false`.
- Takes the name from a `defineScalarOperator` handle's `name` field.

## Examples

### Basic Examples

```ts
defineScalarOperator({ name: 'twice_w3d', arity: 1, evaluate: (x) => 2 * x });
isCustomScalarOperator('twice_w3d'); // => true
removeScalarOperator('twice_w3d'); // => true
isCustomScalarOperator('sin'); // => false
```

## See Also

[`defineScalarOperator`](defineScalarOperator.md), [`removeScalarOperator`](removeScalarOperator.md), and [`listCustomScalarOperators`](listCustomScalarOperators.md).
