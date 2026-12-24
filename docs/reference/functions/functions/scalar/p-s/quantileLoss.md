# quantileLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
quantileLoss(tau = 0.5): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Quantile (pinball) distance loss as a `ScalarLossDescriptor` (`LossFunctions.QuantileLoss(tau)`).

## Details

- `L(r) = r * ((pred > obs ? 1 : 0) - tau)` for `r = pred - obs` and `tau ∈ (0, 1)`. Default `tau = 0.5`.
- The loss is asymmetric: `tau < 0.5` penalizes under-prediction, `tau > 0.5` penalizes over-prediction, and `tau = 0.5` becomes `|r| / 2`, the [`l1DistLoss`](../g-n/l1DistLoss.md) value scaled by `0.5`.
- The descriptor is `{ name: 'quantile', kind: 'distance', differentiable: true, value, deriv }`; the derivative is `1 - tau` above the observation and `-tau` below, so it is piecewise constant.
- `tau` must be a finite number in the open interval `(0, 1)`; `0`, `1` or anything non-number throws.

## Examples

### Basic Examples

```ts
quantileLoss().name; // => 'quantile'
quantileLoss(0.25).value(2, 1); // => 0.75
quantileLoss(0.75).value(2, 1); // => 0.25
quantileLoss(0.6).value(1, 2); // => 0.6
```

### Properties & Relations

```ts
quantileLoss(0.75).deriv(2, 1); // => 0.25
quantileLoss(0.25).deriv(2, 1); // => 0.75
```

## See Also

[`l1DistLoss`](../g-n/../g-n/l1DistLoss.md), [`huberLoss`](../g-n/huberLoss.md), and [`lpDistLoss`](../g-n/lpDistLoss.md).
