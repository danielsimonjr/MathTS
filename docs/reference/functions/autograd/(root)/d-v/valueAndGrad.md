# valueAndGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
valueAndGrad(fn: ScalarFn, x: NumericInput): { value: number; grad: Float64Array; }
```

**See Also:** [`derivative`](derivative.md) · [`grad`](grad.md) · [`jacobian`](jacobian.md)
<!-- END GENERATED -->

Value and reverse-mode gradient of a scalar-valued function, in one tape pass.

## Details

- `f` must build its result from `TapedTensor` operations only, because only these record
  adjoints on the tape. It must return a length-1 (scalar) result: a longer result throws
  with a message that names the reduction it expected (`.sum()`/`.mean()`) and points to
  [`jacobian`](jacobian.md) for a vector result.
- The forward pass computes the value while the tape records; the backward pass is seeded
  with `1`, and the result is `{ value: number, grad: Float64Array }`. `grad` has the same
  size as `x`'s data.
- `x` may be a number, a number array, a `Float64Array` or a rank-N `Tensor`. The input is
  copied, so the caller's array never changes.
- [`grad`](grad.md) is the curried form of this function's gradient field; the tape holds
  both in one sweep, so prefer this function when the value is needed too.

## Examples

### Basic Examples

```ts
const { value, grad } = valueAndGrad((t) => t.square().sum(), [1, 2, 3]);
value; // => 14
Array.from(grad); // => [2, 4, 6]
```

### Properties & Relations

```ts
valueAndGrad((t) => t.pow(2).sum(), [1, 2, 3]).value; // => 14
```

## See Also

[`grad`](grad.md) is the curried gradient alone, [`derivative`](derivative.md) the
scalar-point case, and [`jacobian`](jacobian.md) the vector-output case.
