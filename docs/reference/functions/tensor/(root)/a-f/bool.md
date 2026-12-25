# bool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
bool(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Convert a value to a Boolean `Tensor`, or read the Boolean dtype descriptor.

## Details

- `tensor.bool(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'bool'`. Non-zero numbers convert to `true`, `0` to `false`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give the canonical name `'bool'`, 8 bits, 1 byte, and kind code `'b'`.
- Elements are stored as `0` (`false`) or `1` (`true`) in a `Uint8Array`, matching MATLAB logical values.

## Examples

### Basic Examples

```ts
const t = tensor.bool([true, false, 3]);
t.dtype; // => "bool"
Array.from(t.data); // => [1, 0, 1]
tensor.bool.itemsize; // => 1
tensor.bool.kind; // => "b"
```

## See Also

[`cast`](cast.md) controls rounding and clamping on conversion, and the integer constructors `int32` and `uint8` share the same call form.
