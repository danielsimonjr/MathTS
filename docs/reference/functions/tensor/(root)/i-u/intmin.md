# intmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
intmin(dtype?: TensorDtypeInput | Tensor): number | bigint
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the smallest representable integer for a dtype.

## Details

- `tensor.intmin(dtype?)` returns the smallest value of the integer `dtype` (a name, alias, or descriptor); without an argument it returns the `'int32'` bound `-2147483648`.
- 64-bit dtypes return `bigint` values (`'int64'` gives `-2^63`), and a floating-point or boolean dtype throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.intmin(); // => -2147483648
tensor.intmin('uint16'); // => 0
tensor.intmin('int64'); // => -9223372036854775808n
```

## See Also

[`intmax`](intmax.md) returns the largest value, and [`iinfo`](iinfo.md) returns both bounds with the width.
