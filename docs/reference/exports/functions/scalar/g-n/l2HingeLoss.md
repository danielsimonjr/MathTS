# l2HingeLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l2HingeLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

L2 hinge margin loss as a `ScalarLossDescriptor` (`LossFunctions.L2HingeLoss()`).

## Details

- `L(a) = max(0, 1 - a)²` where `a = obs * pred` and `obs ∈ {-1, +1}`; the squared form penalizes negative margins quadratically.
- The descriptor is `{ name: 'l2-hinge', kind: 'margin', differentiable: true, value, deriv }`; the derivative is `-2 * obs * (1 - a)` for `a < 1` and `0` for `a >= 1`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'l2-hinge'` is equivalent.

## Examples

### Basic Examples

```ts
l2HingeLoss().name; // => 'l2-hinge'
l2HingeLoss().value(0.5, 1); // => 0.25
l2HingeLoss().value(2, 1); // => 0
```

### Properties and Relations

```ts
l2HingeLoss().deriv(0.5, 1); // => -1
l2HingeLoss().value(0.5, 1) === hingeLoss().value(0.5, 1) * hingeLoss().value(0.5, 1); // => true
```

## See Also

[`hingeLoss`](hingeLoss.md) and [`l1HingeLoss`](l1HingeLoss.md) for the linear form, and [`modifiedHuberLoss`](modifiedHuberLoss.md).
