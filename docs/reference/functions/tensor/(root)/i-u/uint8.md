# uint8

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
uint8(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build an 8-bit unsigned integer `Tensor`.

## Details

- `tensor.uint8(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'uint8'`. Values are stored in a `Uint8Array`.
- Out-of-range values truncate toward zero and wrap into `[0, 255]` (NumPy semantics); use `cast` with `saturate: true` for clamping instead.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'uint8'`, 8 bits, 1 byte, and kind code `'u'`.

## Examples

### Basic Examples

```ts
const t = tensor.uint8([-1, 300]);
Array.from(t.data); // => [255, 44]
tensor.uint8.itemsize; // => 1
```

## See Also

[`'int8'`](int8.md) is the signed counterpart and [`iinfo`](iinfo.md) reports the `[0, 255]` range.
