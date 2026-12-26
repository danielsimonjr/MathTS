# getScalarNaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
getScalarNaryOperator(name: string): ScalarNaryOperatorSpec | undefined
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Look up a registered scalar operator with three or more arguments by canonical name.

## Details

- Returns the n-ary operator spec (arity ≥ 3), or `undefined` when the name is unknown.
- `evaluate(...args)` runs the primal value over all arguments.

## Examples

### Basic Examples

```ts
getScalarNaryOperator('clamp')?.evaluate(5, 0, 3); // => 3
getScalarNaryOperator('max'); // => undefined
```

## See Also

[`getScalarOperator`](getScalarOperator.md), [`getScalarBinaryOperator`](getScalarBinaryOperator.md), and [`hasScalarNaryOperator`](hasScalarNaryOperator.md).
