# anynan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
anynan(x: Tensor | DenseMatrix | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): boolean
```

**See Also:** [`allfinite`](allfinite.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

True when any element of an array-like value is `NaN`.

## Details

- `tensor.anynan(x)` returns `true` when at least one element of `x` is `NaN`, and `false` otherwise.
- `x` is a `Tensor`, a `DenseMatrix`, a `TypedArray`, or a rectangular nested array. An empty value and any integer or boolean input return `false`.

## Examples

### Basic Examples

```ts
tensor.anynan([1, NaN, 3]); // => true
tensor.anynan([1, 2]); // => false
tensor.anynan(tensor.uint8([4, 5])); // => false
```

## See Also

[`allfinite`](allfinite.md) requires every element to be finite, and `isinf` detects `±Infinity`.
