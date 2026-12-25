# finfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
finfo(dtype: TensorDtypeInput | Tensor): FloatInfo
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Return the machine limits of a floating-point dtype.

## Details

- `tensor.finfo(dtype)` returns a `FloatInfo` for the floating-point or complex dtype: the real dtype `dtype`, the width `bits`, the spacing `eps` and `epsneg`, the bounds `max`/`min`, the normal and subnormal floors `smallestNormal`/`smallestSubnormal` (`tiny` aliases `smallestNormal`), and the exponent bounds `maxexp`/`minexp`.
- `dtype` is a floating-point or complex dtype name, alias, or descriptor (`'float16'`, `'single'`, `'complex64'`, ...), or a floating-point `Tensor`, whose dtype is used; `'complex64'` reports `float32` and `'complex128'` reports `float64` limits.
- An integer, boolean, or unrecognized dtype throws `TypeError`.

## Examples

### Basic Examples

```ts
const f = tensor.finfo('float32');
f.eps; // => 1.1920928955078125e-7
f.max; // => 3.4028234663852886e+38
tensor.finfo('complex128').bits; // => 64
```

## See Also

[`iinfo`](../i-u/iinfo.md) is the integer counterpart, and [`realmax`](../i-u/realmax.md) and [`realmin`](../i-u/realmin.md) read the same bounds one at a time.
