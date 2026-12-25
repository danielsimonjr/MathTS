# int16

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
int16(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 16-bit signed integer `Tensor`.

## Details

- `tensor.int16(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'int16'`. Values are stored in an `Int16Array`.
- Out-of-range values truncate toward zero and wrap into `[-32768, 32767]` (NumPy semantics).
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'int16'`, 16 bits, 2 bytes, and kind code `'i'`.

## Examples

### Basic Examples

```ts
const t = tensor.int16([40000, -2]);
Array.from(t.data); // => [-25536, -2]
tensor.int16.itemsize; // => 2
```

## See Also

[`iinfo`](iinfo.md) reports the range, and [`promoteTypes`](promoteTypes.md) widens `'int16'` when mixing with wider dtypes.
