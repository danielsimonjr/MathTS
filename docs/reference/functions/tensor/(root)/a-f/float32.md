# float32

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
float32(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Build a `float32` (single-precision) `Tensor`.

## Details

- `tensor.float32(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'float32'`, the IEEE-754 binary32 format stored in a `Float32Array`.
- Values round to `float32` precision; the spacing near `1.0` is `2^-23` (see `eps`).
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'float32'`, 32 bits, 4 bytes, and kind code `'f'`.

## Examples

### Basic Examples

```ts
const t = tensor.float32(0.1);
Array.from(t.data); // => [0.10000000149011612]
tensor.float32.itemsize; // => 4
```

## See Also

[`float64`](float64.md) avoids the single-precision spacing and `single` is the MATLAB name for this same dtype.
