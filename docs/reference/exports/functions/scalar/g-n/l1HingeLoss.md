# l1HingeLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l1HingeLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l2DistLoss`](l2DistLoss.md)
<!-- END GENERATED -->

L1 hinge margin loss as a `ScalarLossDescriptor` (`LossFunctions.L1HingeLoss()`).

## Details

- `L(a) = max(0, 1 - a)` where `a = obs * pred` and `obs ∈ {-1, +1}`. Describes the same curve as [`hingeLoss`](hingeLoss.md); the descriptor name is `'l1-hinge'`.
- The derivative is `-obs` for `0 < a < 1` and `0` for `a >= 1`.
- The descriptor is `{ name: 'l1-hinge', kind: 'margin', differentiable: true, value, deriv }`; `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'l1-hinge'` is equivalent.

## Examples

### Basic Examples

```ts
l1HingeLoss().name; // => 'l1-hinge'
l1HingeLoss().value(0.5, 1); // => 0.5
l1HingeLoss().value(2, 1); // => 0
```

### Properties and Relations

```ts
l1HingeLoss().deriv(0.5, 1); // => -1
l1HingeLoss().value(0.5, 1) === hingeLoss().value(0.5, 1); // => true
```

## See Also

[`hingeLoss`](hingeLoss.md) (same `L`, name `'hinge'`) and [`l2HingeLoss`](l2HingeLoss.md) for the squared form.
