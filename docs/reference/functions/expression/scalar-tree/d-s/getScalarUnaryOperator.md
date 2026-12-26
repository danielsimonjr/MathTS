# getScalarUnaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
getScalarUnaryOperator(name: string): ScalarUnaryOperatorSpec | undefined
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Look up a registered unary scalar operator by lowered canonical name.

## Details

- Returns the unary operator spec (arity 1), or `undefined` when the name is unknown or not unary.
- Names are lowered: `'ln'` is not a name here; the natural logarithm is `'log'`.

## Examples

### Basic Examples

```ts
getScalarUnaryOperator('square')?.evaluate(3); // => 9
getScalarUnaryOperator('pow_abs'); // => undefined
```

## See Also

[`getScalarOperator`](getScalarOperator.md), [`getScalarBinaryOperator`](getScalarBinaryOperator.md), and [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md).
