# longdouble

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
longdouble(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Build a `'float64'` `Tensor`, the widest floating-point alias available.

## Details

- `tensor.longdouble(value)` converts a scalar, `TypedArray`, nested array, or `Tensor` into a `Tensor` of dtype `'float64'`.
- JavaScript's widest native floating-point format is IEEE-754 binary64, which matches Windows and ARM64 NumPy where `np.longdouble === np.float64`. For arbitrary-precision decimal arithmetic use `BigNumber` from `@danielsimonjr/mathts-core`.
- The callable is also a descriptor: `dtype`, `bits`, `itemsize` and `kind` give `'float64'`, 64, 8 and `'f'`, while the descriptor `name` reports the alias `'longdouble'`.

## Examples

### Basic Examples

```ts
const t = tensor.longdouble([0.5, 1.5]);
t.dtype; // => 'float64'
Array.from(t.data); // => [0.5, 1.5]
tensor.longdouble.name; // => "longdouble"
```

## See Also

[`clongdouble`](../a-f/clongdouble.md) is the complex alias, and [`eps`](../a-f/eps.md) reports the binary64 spacing this dtype provides.
