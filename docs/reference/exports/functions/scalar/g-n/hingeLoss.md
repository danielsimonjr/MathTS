# hingeLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
hingeLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md) · [`l2DistLoss`](l2DistLoss.md)
<!-- END GENERATED -->

Hinge margin loss as a `ScalarLossDescriptor` (`LossFunctions.HingeLoss()`).

## Details

- `L(a) = max(0, 1 - a)` where `a = obs * pred` and `obs ∈ {-1, +1}`. Same `L` as [`l1HingeLoss`](l1HingeLoss.md); the descriptor name is `'hinge'`.
- The loss is `0` when the margin `a >= 1` and grows linearly below it; the derivative is `-obs` inside (`0 < a < 1`) and `0` for `a >= 1`.
- Margin losses validate their targets: `obs` must be exactly `-1` or `+1` (the aggregation code raises otherwise).
- The descriptor is `{ name: 'hinge', kind: 'margin', differentiable: true, value, deriv }`; `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'hinge'` is equivalent.

## Examples

### Basic Examples

```ts
hingeLoss().name; // => 'hinge'
hingeLoss().kind; // => 'margin'
hingeLoss().value(0.5, 1); // => 0.5
hingeLoss().value(2, 1); // => 0
```

### Properties and Relations

```ts
hingeLoss().deriv(0.5, 1); // => -1
hingeLoss().value(0.5, 1) === l1HingeLoss().value(0.5, 1); // => true
```

## See Also

[`l1HingeLoss`](l1HingeLoss.md), [`l2HingeLoss`](l2HingeLoss.md), [`smoothedL1HingeLoss`](../p-s/smoothedL1HingeLoss.md), and [`modifiedHuberLoss`](modifiedHuberLoss.md).
