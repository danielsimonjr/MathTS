# l2MarginLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l2MarginLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

L2 margin loss as a `ScalarLossDescriptor` (`LossFunctions.L2MarginLoss()`).

## Details

- `L(a) = (1 - a)²` where `a = obs * pred` and `obs ∈ {-1, +1}`; a wrong prediction with large `|pred|` costs quadratically, and a correct large margin keeps decreasing the loss.
- The descriptor is `{ name: 'l2-margin', kind: 'margin', differentiable: true, value, deriv }`; the derivative is `-2 * obs * (1 - a)` on the whole line.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'l2-margin'` is equivalent.

## Examples

### Basic Examples

```ts
l2MarginLoss().name; // => 'l2-margin'
l2MarginLoss().value(0.5, 1); // => 0.25
l2MarginLoss().value(1, 1); // => 0
l2MarginLoss().value(-1, 1); // => 4
```

### Properties and Relations

```ts
l2MarginLoss().deriv(0.5, 1); // => -1
l2MarginLoss().kind; // => 'margin'
```

## See Also

[`l2HingeLoss`](l2HingeLoss.md) for the clamped quadratic and [`logitMarginLoss`](logitMarginLoss.md).
