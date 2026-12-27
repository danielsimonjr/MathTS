# getScalarOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
getScalarOperator(name: string): ScalarOperatorSpec | undefined
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperatorByBridgeFn`](getScalarOperatorByBridgeFn.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

Look up any registered scalar operator (built-in or custom) by canonical name.

## Details

- Returns the operator spec, or `undefined` when the name is unknown.
- Covers binary, unary, and n-ary operators from one registry.

## Examples

### Basic Examples

```ts
getScalarOperator('inv')?.arity; // => 1
getScalarOperator('pow_abs')?.arity; // => 2
getScalarOperator('fma')?.arity; // => 3
getScalarOperator('unknown'); // => undefined
```

## See Also

[`getScalarBinaryOperator`](getScalarBinaryOperator.md), [`getScalarUnaryOperator`](getScalarUnaryOperator.md), and [`getScalarNaryOperator`](getScalarNaryOperator.md).
