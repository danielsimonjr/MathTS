# canCast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
canCast(fromDtype: TensorDtypeInput | Tensor, toDtype: TensorDtypeInput, casting?: CastingRule): boolean
```

**See Also:** [`allfinite`](allfinite.md) · [`anynan`](anynan.md) · [`bool`](bool.md) · [`cast`](cast.md) · [`clongdouble`](clongdouble.md) · [`commonType`](commonType.md) · [`complex128`](complex128.md) · [`complex64`](complex64.md)
<!-- END GENERATED -->

Test whether a dtype cast is allowed under a NumPy casting rule.

## Details

- `tensor.canCast(from, to, casting)` returns `true` when casting from `from` to `to` is permitted under `casting`. The rule is `'no'`, `'equiv'`, `'safe'`, `'same_kind'` or `'unsafe'`, and defaults to `'safe'`.
- `from` also accepts a `Tensor`, whose own dtype is used.
- Under `'safe'` a cast must preserve every value, so widening `float32` → `float64` is allowed while narrowing `float64` → `float32` is not; `'same_kind'` permits that narrowing.

## Examples

### Basic Examples

```ts
tensor.canCast('float32', 'float64'); // => true
tensor.canCast('float64', 'float32'); // => false
tensor.canCast('float64', 'float32', 'same_kind'); // => true
const t = tensor.Tensor.fromArray([1, 2], { dtype: 'int8' });
tensor.canCast(t, 'int32'); // => true
```

## See Also

[`cast`](cast.md) performs the conversion, and [`promoteTypes`](../i-u/promoteTypes.md) picks a common dtype for two inputs.
