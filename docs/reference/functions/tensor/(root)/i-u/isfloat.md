# isfloat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
isfloat(x: unknown): boolean
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Test whether a value is a floating-point array or scalar.

## Details

- `tensor.isfloat(x)` returns `true` for floating-point and complex `Tensor`s (`'float16'` through `complex128`), `Float32Array`, `Float64Array`, `DenseMatrix`, JS `number`, and `Complex` scalars — the MATLAB `isfloat` rule.
- Integer and boolean `Tensor`s, integer `TypedArray`s, `bigint`, `boolean`, and non-numeric values return `false`.

## Examples

### Basic Examples

```ts
tensor.isfloat(tensor.float32([1])); // => true
tensor.isfloat(tensor.int32([1])); // => false
tensor.isfloat(2.5); // => true
tensor.isfloat(2n); // => false
```

## See Also

[`isinteger`](isinteger.md) is the integer counterpart, and [`resultType`](resultType.md) maps a JS `number` to `'float64'` in promotion.
