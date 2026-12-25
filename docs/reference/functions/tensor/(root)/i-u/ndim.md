# ndim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
ndim(x: unknown): number
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the number of dimensions of an array-like value.

## Details

- `tensor.ndim(x)` returns the number of axes (rank) of `x`: the shape length of a `Tensor`, `2` for a `DenseMatrix`, `1` for a `TypedArray`, the nesting depth of a rectangular nested array, and `0` for a scalar.
- `tensor.ndim(x)` equals `tensor.shape(x).length` for every accepted input.

## Examples

### Basic Examples

```ts
tensor.ndim([
  [1, 2],
  [3, 4],
]); // => 2
tensor.ndim([1, 2, 3]); // => 1
tensor.ndim(2.5); // => 0
const t = tensor.Tensor.fromArray([[1, 2, 3]]);
tensor.ndim(t); // => 2
```

## See Also

[`shape`](shape.md) returns the full dimensions list, and [`tensorRank`](../../operations/t-z/tensorRank.md) is the Wolfram-name rank query.
