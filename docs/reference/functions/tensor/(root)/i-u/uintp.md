# uintp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
uintp(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a pointer-sized unsigned integer `Tensor` (64-bit `'uint64'` alias).

## Details

- `tensor.uintp(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` whose canonical dtype is `'uint64'`, matching 64-bit NumPy `np.uintp`. Values are stored in a `'BigUint64Array'`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'uint64'`, 64, 8 and `'u'`, while the descriptor `name` reports the alias `'uintp'`.

## Examples

### Basic Examples

```ts
const t = tensor.uintp([5, 9]);
t.dtype; // => 'uint64'
tensor.uintp.name; // => "uintp"
Array.from(t.rawData); // => [5n, 9n]
```

## See Also

[`'intp'`](intp.md) is the signed pointer alias, and [`'uint64'`](uint64.md) is the canonical constructor.
