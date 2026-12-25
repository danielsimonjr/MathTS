# int64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
int64(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a 64-bit signed integer `Tensor`.

## Details

- `tensor.int64(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'int64'`, backed by a `'BigInt64Array'`.
- Inputs and outputs carry `bigint` values, so the full `[-2^63, 2^63 - 1]` range stays exact beyond the `2^53` limit of JS numbers.
- Out-of-range values truncate toward zero and wrap; the callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'int64'`, 64 bits, 8 bytes, and kind code `'i'`.

## Examples

### Basic Examples

```ts
const t = tensor.int64([9007199254740993n, -2]);
Array.from(t.rawData); // => [9007199254740993n, -2n]
tensor.int64.itemsize; // => 8
```

## See Also

[`'uint64'`](uint64.md) is the unsigned counterpart, and [`iinfo`](iinfo.md) returns `bigint` bounds for 64-bit dtypes.
