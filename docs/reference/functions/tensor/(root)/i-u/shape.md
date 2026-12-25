# shape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
shape(x: unknown): number[]
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the dimensions list of an array-like value.

## Details

- `tensor.shape(x)` returns the shape of `x` as an array: a copy of `x.shape` for a `Tensor`, `[rows, cols]` for a `DenseMatrix`, `[length]` for a `TypedArray`, the per-axis lengths of a rectangular nested array, and `[]` for a scalar.
- A jagged nested array throws `TypeError`, naming the first axis with inconsistent nesting.

## Examples

### Basic Examples

```ts
tensor.shape([
  [1, 2],
  [3, 4],
]); // => [2, 2]
tensor.shape([1, 2, 3]); // => [3]
tensor.shape(2.5); // => []
const t = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
  [5, 6],
]);
tensor.shape(t); // => [3, 2]
```

## See Also

[`ndim`](ndim.md) returns only the number of axes, and [`tensorDimensions`](../../operations/t-z/tensorDimensions.md) is the Wolfram-name dimensions query.
