# promoteTypes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
promoteTypes(a: TensorDtypeInput, b: TensorDtypeInput): TensorDtype
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the common dtype NumPy promotion picks for two inputs.

## Details

- `tensor.promoteTypes(a, b)` returns the smallest canonical dtype that both `a` and `b` can be safely cast to, implementing NumPy 2.5.5 `numpy.promote_types`.
- Each argument is a dtype name, alias, or descriptor. Unsigned and signed types promote symmetrically: mixing `'uint8'` with `'int8'` widens to `'int16'`, and a signed/unsigned pair wider than unsigned can escape to a floating-point dtype (`'uint64'` with `'int64'` gives `'float64'`).
- Complex dtypes dominate their real partners at the same width, so `'float32'` with `'complex64'` gives `'complex64'`.

## Examples

### Basic Examples

```ts
tensor.promoteTypes('int8', 'uint8'); // => "int16"
tensor.promoteTypes('float32', 'complex64'); // => "complex64"
tensor.promoteTypes('uint64', 'int64'); // => "float64"
tensor.promoteTypes('single', 'double'); // => "float64"
```

## See Also

[`resultType`](resultType.md) promotes any number of inputs including JS scalars, [`commonType`](../a-f/commonType.md) maps integers to `'float64'` first, and [`canCast`](../a-f/canCast.md) checks one cast.
