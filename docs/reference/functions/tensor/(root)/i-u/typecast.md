# typecast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
typecast(x: Tensor | TensorTypedArray | number | bigint, targetDtype: TensorDtypeInput): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Reinterpret the raw bytes of a value as another dtype.

## Details

- `tensor.typecast(x, targetDtype)` copies the bytes of `x` — a `Tensor`, `TypedArray`, `number`, or `bigint` — into a new `Tensor` of `targetDtype` without changing the bit pattern (MATLAB `typecast`, NumPy `view`).
- The copy uses native little-endian byte order. A rank-1 result of the right element count is produced; a multi-axis input maps its last axis length to bytes, and falls back to a flat result when the last row does not divide evenly.
- A byte length that is not a multiple of the target `itemsize` throws `RangeError`.

## Examples

### Basic Examples

```ts
const t = tensor.typecast(new Float64Array([1, 2]), 'int32');
Array.from(t.rawData); // => [0, 1072693248, 0, 1073741824]
t.shape; // => [4]
```

## See Also

[`cast`](../a-f/cast.md) converts values instead of bits, and [`finfo`](../a-f/finfo.md) gives the itemsize behind the byte multiple rule.
