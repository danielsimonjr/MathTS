# double

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
double(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Convert a value to a `float64` `Tensor`, MATLAB's default numeric class.

## Details

- `tensor.double(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'float64'`.
- `double` is an alias of the `float64` dtype: the descriptor fields `dtype`, `name`, `bits`, `itemsize` and `kind` report the canonical `float64` values, while the callable keeps the display name `'double'`.

## Examples

### Basic Examples

```ts
const t = tensor.double([
  [1, 2],
  [3, 4],
]);
t.dtype; // => "float64"
t.shape; // => [2, 2]
tensor.double.itemsize; // => 8
tensor.double.name; // => "double"
```

## See Also

[`float64`](float64.md) is the canonical constructor, `single` maps to `float32`, and [`eps`](eps.md) reports the double-precision spacing.
