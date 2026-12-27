# hasScalarBinaryOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
hasScalarBinaryOperator(name: string): name is ScalarBinaryOperatorName | CustomScalarOperatorName
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Type guard: report whether a name is a registered binary scalar operator.

## Details

- Returns `true` for a built-in binary operator or a custom operator of arity 2.
- Narrowing form of `getScalarBinaryOperator(name) !== undefined`.

## Examples

### Basic Examples

```ts
hasScalarBinaryOperator('pow_abs'); // => true
hasScalarBinaryOperator('unknown'); // => false
```

## See Also

[`getScalarBinaryOperator`](getScalarBinaryOperator.md), [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md), and [`hasScalarNaryOperator`](hasScalarNaryOperator.md).
