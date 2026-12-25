# complex128

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
complex128(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
complex128(re: number, im: number): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Build a double-precision complex `Tensor`.

## Details

- `tensor.complex128(value)` converts a `Tensor`, `TypedArray`, or nested array into a `Tensor` of dtype `'complex128'`. Complex elements interleave as real, imaginary pairs in a `Float64Array`.
- `tensor.complex128(re, im)` with two numbers builds a rank-0 `Tensor` from the parts.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'complex128'`, 128 bits, 16 bytes, and kind code `'c'`.

## Examples

### Basic Examples

```ts
const z = tensor.complex128([
  [1, 2],
  [3, 4],
]);
z.dtype; // => "complex128"
z.shape; // => [2, 2]
Array.from(z.rawData); // => [1, 0, 2, 0, 3, 0, 4, 0]
tensor.complex128.itemsize; // => 16
```

## See Also

[`complex64`](complex64.md) stores the pairs as `float32`, [`clongdouble`](clongdouble.md) is the MATLAB alias, and [`conjugate`](../../operations/a-s/conjugate.md) negates the imaginary parts.
