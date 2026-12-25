# float64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
float64(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Build a `float64` (double-precision) `Tensor`.

## Details

- `tensor.float64(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'float64'`, the default dtype of `Tensor` storage.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'float64'`, 64 bits, 8 bytes, and kind code `'f'`.

## Examples

### Basic Examples

```ts
const t = tensor.float64([1, 2, 3]);
t.dtype; // => "float64"
Array.from(t.data); // => [1, 2, 3]
tensor.float64.itemsize; // => 8
```

## See Also

[`float32`](float32.md) and [`float16`](float16.md) trade precision for width, [`double`](double.md) is the MATLAB alias, and [`cast`](cast.md) generalizes the conversion to any dtype.
