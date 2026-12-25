# allfinite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
allfinite(x: Tensor | DenseMatrix | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): boolean
```

**See Also:** [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

True when every element of an array-like value is finite.

## Details

- `tensor.allfinite(x)` returns `true` only when every element of `x` is a finite number; any `NaN` or `±Infinity` element returns `false`.
- `x` is a `Tensor`, a `DenseMatrix`, a `TypedArray`, or a rectangular nested array. An empty value returns `true`, and integer and boolean inputs always return `true` (they carry no non-finite values).
- A plain scalar is not an array-like input and throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.allfinite([1, 2, 3]); // => true
tensor.allfinite([1, NaN, 3]); // => false
const t = tensor.Tensor.fromArray([Infinity, 0]);
tensor.allfinite(t); // => false
tensor.allfinite(tensor.int32([2, 3])); // => true
```

## See Also

[`anynan`](anynan.md) reports a single `NaN`, while `isinf` reports `±Infinity` only.
