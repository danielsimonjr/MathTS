# int8

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
int8(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build an 8-bit signed integer `Tensor`.

## Details

- `tensor.int8(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'int8'`. Values are stored in a `'Int8Array'`.
- Out-of-range values truncate toward zero and wrap into the representable range `[-128, 127]` (NumPy semantics); use `cast` with `saturate: true` for clamping instead.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'int8'`, 8 bits, 1 byte, and kind code `'i'`.

## Examples

### Basic Examples

```ts
const t = tensor.int8([200, -5]);
Array.from(t.data); // => [-56, -5]
tensor.int8.itemsize; // => 1
tensor.int8.dtype; // => 'int8'
```

## See Also

[`iinfo`](iinfo.md) reports the range, [`cast`](../a-f/cast.md) rounds and clamps instead of wrapping, and [`'uint8'`](uint8.md) is the unsigned counterpart.
