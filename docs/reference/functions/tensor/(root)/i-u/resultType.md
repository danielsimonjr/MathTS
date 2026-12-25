# resultType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
resultType(...inputs: ResultTypeInput[]): TensorDtype
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the promoted dtype of any number of mixed inputs.

## Details

- `tensor.resultType(...inputs)` applies the NumPy 2.5.5 promotion rules across all arguments and returns one canonical dtype.
- Inputs are dtype names or aliases, `Tensor` values (their dtype), `TypedArray`s (their inferred dtype), and JS scalars: a `number` is `'float64'`, a `bigint` is `'int64'`, a `boolean` is `bool`, and a `Complex` is `complex128`.
- Calling with no arguments throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.resultType(1, 2n); // => "float64"
tensor.resultType('float32', 1); // => "float64"
tensor.resultType(true); // => "bool"
const t = tensor.Tensor.fromArray([0], { dtype: 'float16' });
tensor.resultType(t, 'int32'); // => "float64"
```

## See Also

[`promoteTypes`](promoteTypes.md) handles exactly two dtype inputs, and [`commonType`](../a-f/commonType.md) forces a floating-point result.
