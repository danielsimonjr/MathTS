# smoothedL1HingeLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
smoothedL1HingeLoss(gamma = 1): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Smoothed L1 hinge margin loss as a `ScalarLossDescriptor` (`LossFunctions.SmoothedL1HingeLoss(gamma)`).

## Details

- `L(a) = (0.5 / gamma) * (1 - a)²` for `a >= 1 - gamma`, `1 - 0.5 * gamma - a` otherwise, where `a = obs * pred` and `obs ∈ {-1, +1}`. Default `gamma = 1`.
- `gamma` controls the smoothing window: a larger `gamma` widens the quadratic plateau around the hinge corner.
- The descriptor is `{ name: 'smoothed-l1-hinge', kind: 'margin', differentiable: true, value, deriv }`; `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- `gamma` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
smoothedL1HingeLoss().name; // => 'smoothed-l1-hinge'
smoothedL1HingeLoss().value(0.5, 1); // => 0.125
smoothedL1HingeLoss().value(-0.5, 1); // => 1
smoothedL1HingeLoss().value(1, 1); // => 0
```

### Properties and Relations

```ts
smoothedL1HingeLoss().deriv(0.5, 1); // => -0.5
smoothedL1HingeLoss(0.5).value(0.5, 1); // => 0.25
```

## See Also

[`hingeLoss`](../g-n/hingeLoss.md) and [`huberLoss`](../g-n/huberLoss.md), both unsmoothed cousins.
