# eps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
eps(): number
eps(x: number | Complex | TensorDtypeInput): number
eps(x: Tensor): Tensor
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`canCast`](canCast.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md)
<!-- END GENERATED -->

Return the spacing of floating-point numbers (MATLAB `eps`).

## Details

- `tensor.eps()` with no argument returns the machine epsilon of IEEE-754 binary64, `2^-52 = 2.22e-16`.
- `tensor.eps(x)` for a `number` returns the positive spacing at the magnitude `|x|` (at or below `realmin` the spacing is `Number.MIN_VALUE`; `±Infinity` and `NaN` give `NaN`).
- `tensor.eps(z)` for a `Complex` scalar uses the modulus `hypot(z.re, z.im)`.
- `tensor.eps(t)` for a `Tensor` returns a new same-shape `Tensor` holding the per-element spacing: dtype `'float64'` for `float64` and `complex128` inputs, `'float32'` for `float32` and `complex64`, `'float16'` for `float16`.
- `tensor.eps(dtype)` with a dtype name, alias, or descriptor returns the machine epsilon of that dtype (`2^-10` for `float16`, `2^-23` for `float32`, `2^-52` for `float64`).
- A non-float `Tensor` (integer, boolean) throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.eps(); // => 2.220446049250313e-16
tensor.eps(1); // => 2.220446049250313e-16
tensor.eps('float32'); // => 1.1920928955078125e-7
const t = tensor.eps(tensor.Tensor.fromArray([1, 2]));
Array.from(t.data); // => [2.220446049250313e-16, 4.440892098500626e-16]
t.dtype; // => "float64"
```

## See Also

[`realmax`](../i-u/realmax.md) and [`realmin`](../i-u/realmin.md) bound the representable range, and [`finfo`](finfo.md) reports all limits of the dtype at once.
