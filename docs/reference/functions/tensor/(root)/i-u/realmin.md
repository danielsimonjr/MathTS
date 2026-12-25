# realmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
realmin(dtype?: TensorDtypeInput | Tensor): number
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Return the smallest positive normal value of a floating-point dtype.

## Details

- `tensor.realmin(dtype?)` returns the smallest positive normal number the floating-point `dtype` can hold; without an argument it returns the `'float64'` value `2.2250738585072014e-308`.
- `dtype` is a name, alias, or descriptor, or a floating-point `Tensor`; a complex, integer, or boolean input throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.realmin(); // => 2.2250738585072014e-308
tensor.realmin('float16'); // => 0.00006103515625
```

## See Also

[`realmax`](realmax.md) returns the finite ceiling, and [`finfo`](../a-f/finfo.md) also reports the subnormal floor.
