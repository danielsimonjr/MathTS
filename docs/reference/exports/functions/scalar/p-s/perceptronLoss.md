# perceptronLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
perceptronLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Perceptron margin loss as a `ScalarLossDescriptor` (`LossFunctions.PerceptronLoss()`).

## Details

- `L(a) = max(0, -a)` where `a = obs * pred` and `obs ∈ {-1, +1}`; the loss is `0` when the prediction agrees with the target, also with a small margin.
- The descriptor is `{ name: 'perceptron', kind: 'margin', differentiable: true, value, deriv }`; the derivative is `-obs` for `a < 0` and `0` for `a >= 0`.
- The function is marked `differentiable: true` (the piecewise subgradient keeps the fitter running), although the loss is flat off the decision boundary.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).

## Examples

### Basic Examples

```ts
perceptronLoss().name; // => 'perceptron'
perceptronLoss().value(0.5, 1); // => 0
perceptronLoss().value(-0.5, 1); // => 0.5
```

### Properties and Relations

```ts
perceptronLoss().deriv(-0.5, 1); // => -1
perceptronLoss().deriv(0.5, 1); // => 0
```

## See Also

[`hingeLoss`](../g-n/hingeLoss.md) for the margin-of-one version, and [`zeroOneLoss`](../t-z/zeroOneLoss.md).
