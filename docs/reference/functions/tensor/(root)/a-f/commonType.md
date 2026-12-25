# commonType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
commonType(...inputs: ReadonlyArray<Tensor | TensorDtypeInput | TensorTypedArray>): TensorDtype
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Return the common floating-point or complex dtype of several inputs.

## Details

- `tensor.commonType(...inputs)` maps every integer dtype to `'float64'` and then applies the promotion rules across all arguments, returning one common `float`/`complex` dtype.
- Inputs are `Tensor` values, dtype names or aliases (`'float32'`, `'single'`, …), and `TypedArray`s. With no arguments the result is `'float16'`.
- A `bool` input throws `TypeError`, and the result is never an integer dtype.

## Examples

### Basic Examples

```ts
tensor.commonType('int8', 'float32'); // => "float64"
tensor.commonType('float32', 'complex64'); // => "complex64"
tensor.commonType(); // => "float16"
```

## See Also

[`promoteTypes`](../i-u/promoteTypes.md) keeps integer dtypes, and [`resultType`](../i-u/resultType.md) handles JS scalars as well as dtypes.
