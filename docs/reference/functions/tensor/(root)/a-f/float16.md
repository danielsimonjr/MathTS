# float16

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
float16(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Build a `float16` (half-precision) `Tensor`.

## Details

- `tensor.float16(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'float16'`, the IEEE-754 binary16 format.
- Elements round to nearest even and store in 2 bytes; values outside `[-65504, 65504]` overflow to `±Infinity`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'float16'`, 16 bits, 2 bytes, and kind code `'f'`.

## Examples

### Basic Examples

```ts
const t = tensor.float16([1.1, 2.6, 70000]);
Array.from(t.data); // => [1.099609375, 2.599609375, Infinity]
tensor.float16.itemsize; // => 2
```

## See Also

[`float32`](float32.md) avoids the half-precision spacing, [`eps`](eps.md) reports the `float16` spacing of `2^-10`, and [`realmax`](../i-u/realmax.md) returns the finite limit `65504`.
