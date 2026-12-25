# flintmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
flintmax(dtype?: TensorDtypeInput | Tensor): number
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Return the largest consecutive integer a floating-point dtype is exact for.

## Details

- `tensor.flintmax(dtype?)` returns `2^53 = 9007199254740992` for the default `'float64'` and `2^24 = 16777216` for `'float32'`, matching MATLAB `flintmax`; integers beyond the value lose consecutiveness in that dtype.
- `dtype` is a floating-point dtype name, alias, or descriptor, or a floating-point `Tensor`; a complex, integer, or boolean input throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.flintmax(); // => 9007199254740992
tensor.flintmax('float32'); // => 16777216
```

## See Also

[`realmax`](../i-u/realmax.md) bounds the magnitude, and [`eps`](eps.md) explains the spacing behind the loss of consecutiveness.
