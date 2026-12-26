# getScalarBinaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
getScalarBinaryOperator(name: string): ScalarBinaryOperatorSpec | undefined
```

**See Also:** [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Look up a registered binary scalar operator by canonical name.

## Details

- Returns the binary operator spec (arity 2), or `undefined` when the name is unknown or not binary.
- `evaluate(left, right)` runs the primal value; `gradientLeft`/`gradientRight` give the partial derivatives.

## Examples

### Basic Examples

```ts
getScalarBinaryOperator('pow_abs')?.evaluate(-2, 3); // => 8
getScalarBinaryOperator('sin'); // => undefined
```

## See Also

[`getScalarOperator`](getScalarOperator.md), [`getScalarUnaryOperator`](getScalarUnaryOperator.md), and [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md).
