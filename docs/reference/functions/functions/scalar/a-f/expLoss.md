# expLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
expLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](dwdMarginLoss.md) · [`epsilonInsLoss`](epsilonInsLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md) · [`l2DistLoss`](../g-n/l2DistLoss.md)
<!-- END GENERATED -->

Exponential margin loss as a `ScalarLossDescriptor` (`LossFunctions.ExpLoss()`).

## Details

- `L(a) = exp(-a)` where `a = obs * pred` and `obs ∈ {-1, +1}`; correct, confident predictions (large positive `a`) cost almost nothing, wrong predictions cost exponentially.
- The descriptor is `{ name: 'exp', kind: 'margin', differentiable: true, value, deriv }`; the derivative is `-exp(-a) * obs`.
- There is no parameter; unbounded growth is one reason AdaBoost uses it with reweighting rather than gradient descent.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).

## Examples

### Basic Examples

```ts
expLoss().name; // => 'exp'
expLoss().value(0.5, 1); // => 0.6065306597126334
expLoss().value(2, 1); // => 0.1353352832366127
expLoss().value(0, 1); // => 1
```

### Properties and Relations

```ts
expLoss().deriv(0.5, 1); // => -0.6065306597126334
expLoss().value(-2, 1); // => 7.38905609893065
```

## See Also

[`sigmoidLoss`](../p-s/sigmoidLoss.md) for the bounded counterpart and [`logitMarginLoss`](../g-n/logitMarginLoss.md).
