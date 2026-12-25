# uint64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
uint64(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 64-bit unsigned integer `Tensor`.

## Details

- `tensor.uint64(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'uint64'`, backed by a `'BigUint64Array'`.
- Inputs and outputs carry `bigint` values, so the full `[0, 2^64 - 1]` range stays exact beyond the `2^53` limit of JS numbers.
- Out-of-range values truncate toward zero and wrap; the callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'uint64'`, 64 bits, 8 bytes, and kind code `'u'`.

## Examples

### Basic Examples

```ts
const t = tensor.uint64([18446744073709551615n, 0]);
Array.from(t.rawData); // => [18446744073709551615n, 0n]
tensor.uint64.itemsize; // => 8
```

## See Also

[`'int64'`](int64.md) is the signed counterpart and [`iinfo`](iinfo.md) returns `bigint` bounds.
