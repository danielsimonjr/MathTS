# uint32

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
uint32(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 32-bit unsigned integer `Tensor`.

## Details

- `tensor.uint32(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'uint32'`. Values are stored in a `Uint32Array`.
- Out-of-range values truncate toward zero and wrap into `[0, 4294967295]` (NumPy semantics).
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'uint32'`, 32 bits, 4 bytes, and kind code `'u'`.

## Examples

### Basic Examples

```ts
const t = tensor.uint32([-1, 5]);
Array.from(t.data); // => [4294967295, 5]
tensor.uint32.itemsize; // => 4
```

## See Also

[`'int32'`](int32.md) is the signed counterpart and [`iinfo`](iinfo.md) reports the `[0, 4294967295]` range.
