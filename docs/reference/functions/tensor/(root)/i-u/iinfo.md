# iinfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
iinfo(dtype: TensorDtypeInput | Tensor): IntInfo
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the machine limits of an integer dtype.

## Details

- `tensor.iinfo(dtype)` returns an `IntInfo` descriptor with the canonical `dtype`, the width `bits`, the bounds `min` and `max`, and the kind code `kind` (`'i'` for signed, `'u'` for unsigned).
- `dtype` is an integer dtype name, alias, or descriptor (`'int8'`, `'uint8'`, `'intp'`, ...), or an integer `Tensor`, whose own dtype is used.
- 64-bit dtypes return `min` and `max` as `bigint` values; 8-, 16-, and 32-bit dtypes return `number` values.
- A floating-point, boolean, or unrecognized dtype throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.iinfo('uint8').max; // => 255
tensor.iinfo('int16').min; // => -32768
tensor.iinfo('int64').max; // => 9223372036854775807n
tensor.iinfo(tensor.uint8([0])).bits; // => 8
tensor.iinfo('uint8').kind; // => 'u'
```

## See Also

[`intmax`](intmax.md) and [`intmin`](intmin.md) read only the bounds, and [`finfo`](../a-f/finfo.md) does the same for floating-point dtypes.
