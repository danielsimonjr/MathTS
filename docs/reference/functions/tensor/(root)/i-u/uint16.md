# uint16

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
uint16(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 16-bit unsigned integer `Tensor`.

## Details

- `tensor.uint16(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'uint16'`. Values are stored in a `Uint16Array`.
- Out-of-range values truncate toward zero and wrap into `[0, 65535]` (NumPy semantics).
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'uint16'`, 16 bits, 2 bytes, and kind code `'u'`. `'float16'` reuses this array class at the bit level, but the dtypes stay distinct.

## Examples

### Basic Examples

```ts
const t = tensor.uint16([-1, 70000]);
Array.from(t.data); // => [65535, 4464]
tensor.uint16.bits; // => 16
```

## See Also

[`'int16'`](int16.md) is the signed counterpart and [`'float16'`](../a-f/float16.md) shares the 16-bit storage width.
