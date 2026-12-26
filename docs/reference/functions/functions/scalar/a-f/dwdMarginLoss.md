# dwdMarginLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
dwdMarginLoss(q = 1): ScalarLossDescriptor
```

**See Also:** [`epsilonInsLoss`](epsilonInsLoss.md) · [`expLoss`](expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md) · [`l2DistLoss`](../g-n/l2DistLoss.md)
<!-- END GENERATED -->

Distance-weighted discrimination (DWD) margin loss as a `ScalarLossDescriptor` (`LossFunctions.DWDMarginLoss(q)`).

## Details

- `L(a) = 1 - a` for `a <= q / (q + 1)`, `(q / ((q + 1) * a))^q / (q + 1)` otherwise, where `a = obs * pred` and `obs ∈ {-1, +1}`. Default `q = 1`.
- Unlike the hinge losses, the loss keeps decreasing for large positive margins, so the fitter does not stop rewarding a wider separation.
- The descriptor is `{ name: 'dwd-margin', kind: 'margin', differentiable: true, value, deriv }`; `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- `q` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
dwdMarginLoss().name; // => 'dwd-margin'
dwdMarginLoss().value(0.25, 1); // => 0.75
dwdMarginLoss().value(0.5, 1); // => 0.5
dwdMarginLoss().value(2, 1); // => 0.125
```

### Properties and Relations

```ts
dwdMarginLoss().deriv(1.2, 1); // => -0.17361111111111113
dwdMarginLoss().kind; // => 'margin'
```

## See Also

[`hingeLoss`](../g-n/hingeLoss.md) for the flat-off-margin form and [`l2MarginLoss`](../g-n/l2MarginLoss.md).
