# int32

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
int32(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 32-bit signed integer `Tensor`.

## Details

- `tensor.int32(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'int32'`. Values are stored in an `Int32Array`.
- Out-of-range values truncate toward zero and wrap into `[-2147483648, 2147483647]` (NumPy semantics).
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'int32'`, 32 bits, 4 bytes, and kind code `'i'`.

## Examples

### Basic Examples

```ts
const t = tensor.int32([1.9, -2.1, 3000000000]);
Array.from(t.data); // => [1, -2, -1294967296]
tensor.int32.itemsize; // => 4
```

## See Also

[`cast`](../a-f/cast.md) clamps instead of wrapping, and [`iinfo`](iinfo.md) reports the range.
