# defineScalarOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-custom-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-custom-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
defineScalarOperator(definition: ScalarOperatorDefinition): ScalarOperatorHandle
```

**See Also:** [`isCustomScalarOperator`](isCustomScalarOperator.md) · [`listCustomScalarOperators`](listCustomScalarOperators.md) · [`removeScalarOperator`](removeScalarOperator.md)
<!-- END GENERATED -->

Register a custom operator for scalar trees and symbolic regression.

## Details

- Returns a handle `{ name, arity, differentiable, complexity }`; `name` is usable in a grammar or node.
- A name can be defined once per process; call `removeScalarOperator` to free it before re-defining.
- `evaluate` must be pure and return a number for real arguments; a `gradient` makes the operator differentiable.

## Examples

### Basic Examples

```ts
const softplus = defineScalarOperator({
  name: 'softplus_w3d',
  arity: 1,
  evaluate: (x) => Math.log1p(Math.exp(x)),
});
softplus.arity; // => 1
removeScalarOperator('softplus_w3d'); // => true
```

## See Also

[`removeScalarOperator`](removeScalarOperator.md), [`isCustomScalarOperator`](isCustomScalarOperator.md), and [`listCustomScalarOperators`](listCustomScalarOperators.md).
