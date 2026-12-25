# cast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
cast(x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue, newType: TensorDtypeInput, options?: CastOptions): Tensor
cast(x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue, mode: 'like', prototype: Tensor | TensorTypedArray | Uint8ClampedArray | TensorScalarInput, options?: CastOptions): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Convert a value to a dtype, or to the type of a prototype.

## Details

- `tensor.cast(x, newType, options?)` converts `x` — a `Tensor`, `TypedArray`, nested array, or scalar — to the dtype `newType`.
- `tensor.cast(x, 'like', prototype, options?)` instead uses the dtype of `prototype` (`Tensor`, `TypedArray`, or scalar).
- With `{ saturate: true }`, integer destinations round floats to nearest (ties away from zero), map `NaN` to `0`, and clamp out-of-range values into range, matching MATLAB. Without the option, conversion truncates toward zero and wraps, matching NumPy.

## Examples

### Basic Examples

```ts
const a = tensor.cast([255.7, -1.2], 'uint8');
Array.from(a.data); // => [255, 255]
const b = tensor.cast([255.7, -1.2], 'uint8', { saturate: true });
Array.from(b.data); // => [255, 0]
const p = tensor.cast([1.5, 2.5], 'like', tensor.Tensor.fromArray([0], { dtype: 'int32' }));
p.dtype; // => "int32"
Array.from(p.data); // => [1, 2]
```

## See Also

[`canCast`](canCast.md) checks the cast before it runs, [`typecast`](../i-u/typecast.md) reinterprets bytes without conversion, and [`finfo`](finfo.md) reports the destination bounds.
