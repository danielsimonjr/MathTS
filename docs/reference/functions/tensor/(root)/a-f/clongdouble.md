# clongdouble

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
clongdouble(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
clongdouble(re: number, im: number): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Build a `complex128` `Tensor`, MATLAB's extended-complex alias.

## Details

- `tensor.clongdouble(value)` converts a `Tensor`, `TypedArray`, nested array, or real-imaginary pair list into a `Tensor` of dtype `'complex128'`.
- `tensor.clongdouble(re, im)` with two numbers builds a rank-0 `Tensor` from the real and imaginary parts.
- JavaScript has no wider floating-point format than IEEE-754 binary64, so `clongdouble` maps to `complex128` exactly as Windows and ARM64 NumPy do, and cannot lose or gain precision versus `complex128`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'complex128'`, 128 bits, 16 bytes, and kind code `'c'`.

## Examples

### Basic Examples

```ts
const z = tensor.clongdouble(3, -4);
z.dtype; // => "complex128"
z.shape; // => []
Array.from(z.rawData); // => [3, -4]
tensor.clongdouble.itemsize; // => 16
```

## See Also

[`complex128`](complex128.md) is the same dtype under its canonical name and [`longdouble`](../i-u/longdouble.md) the real companion alias.
