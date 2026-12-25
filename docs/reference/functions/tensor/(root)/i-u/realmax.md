# realmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
realmax(dtype?: TensorDtypeInput | Tensor): number
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the largest finite value of a floating-point dtype.

## Details

- `tensor.realmax(dtype?)` returns the largest finite number the floating-point `dtype` can hold; without an argument it returns the `'float64'` bound `1.7976931348623157e+308`.
- `dtype` is a name, alias, or descriptor, or a floating-point `Tensor`; a complex dtype is rejected here, and an integer or boolean input throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.realmax(); // => 1.7976931348623157e+308
tensor.realmax('float16'); // => 65504
tensor.realmax('float32'); // => 3.4028234663852886e+38
```

## See Also

[`realmin`](realmin.md) returns the smallest normal value, [`finfo`](../a-f/finfo.md) reports all limits, and [`eps`](../a-f/eps.md) the spacing.
