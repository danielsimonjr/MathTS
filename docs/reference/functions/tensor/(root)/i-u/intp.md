# intp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
intp(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a pointer-sized signed integer `Tensor` (64-bit `'int64'` alias).

## Details

- `tensor.intp(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` whose canonical dtype is `'int64'`, matching 64-bit NumPy `np.intp`. Values are stored in a `'BigInt64Array'`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'int64'`, 64, 8 and `'i'`, while the descriptor `name` reports the alias `'intp'`.

## Examples

### Basic Examples

```ts
const t = tensor.intp([7, -3]);
t.dtype; // => 'int64'
tensor.intp.name; // => "intp"
Array.from(t.rawData); // => [7n, -3n]
```

## See Also

[`'uintp'`](uintp.md) is the unsigned pointer alias, and [`'int64'`](int64.md) is the canonical constructor.
