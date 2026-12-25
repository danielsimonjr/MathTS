# complex64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
complex64(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
complex64(re: number, im: number): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Build a single-precision complex `Tensor`.

## Details

- `tensor.complex64(value)` converts a `Tensor`, `TypedArray`, or nested array into a `Tensor` of dtype `'complex64'`; each real-imaginary pair is stored as two `float32` values in a `Float32Array`.
- `tensor.complex64(re, im)` with two numbers builds a rank-0 `Tensor` from the parts, rounded to `float32` precision.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'complex64'`, 64 bits, 8 bytes, and kind code `'c'`.

## Examples

### Basic Examples

```ts
const z = tensor.complex64(1, 0.2);
z.dtype; // => "complex64"
Array.from(z.rawData); // => [1, 0.20000000298023224]
tensor.complex64.bits; // => 64
```

## See Also

[`complex128`](complex128.md) keeps `float64` components, and [`eps`](eps.md) reports the `float32` spacing that limits the imaginary part.
