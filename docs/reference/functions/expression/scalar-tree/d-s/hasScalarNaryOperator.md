# hasScalarNaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
hasScalarNaryOperator(name: string): name is ScalarNaryOperatorName | CustomScalarOperatorName
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Type guard: report whether a name is a registered scalar operator with three or more arguments.

## Details

- Returns `true` for a built-in n-ary operator or a custom operator of arity ≥ 3.
- `'max'` is `false` here because `max` is a binary fold.

## Examples

### Basic Examples

```ts
hasScalarNaryOperator('clamp'); // => true
hasScalarNaryOperator('max'); // => false
```

## See Also

[`getScalarNaryOperator`](getScalarNaryOperator.md), [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md), and [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md).
