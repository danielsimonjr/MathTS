# hasScalarUnaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
hasScalarUnaryOperator(name: string): name is ScalarUnaryOperatorName | CustomScalarOperatorName
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md)
<!-- END GENERATED -->

Type guard: report whether a name is a registered unary scalar operator.

## Details

- Returns `true` for a built-in lowered unary operator or a custom operator of arity 1.
- Names are lowered, so `'ln'` is `false` (the canonical name is `'log'`).

## Examples

### Basic Examples

```ts
hasScalarUnaryOperator('erf'); // => true
hasScalarUnaryOperator('ln'); // => false
```

## See Also

[`getScalarUnaryOperator`](getScalarUnaryOperator.md), [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md), and [`hasScalarNaryOperator`](hasScalarNaryOperator.md).
