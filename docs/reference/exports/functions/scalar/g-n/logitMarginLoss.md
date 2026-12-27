# logitMarginLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
logitMarginLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Logistic margin loss as a `ScalarLossDescriptor` (`LossFunctions.LogitMarginLoss()`).

## Details

- `L(a) = ln(1 + exp(-a))` where `a = obs * pred` and `obs ∈ {-1, +1}`; the classic logistic-regression loss on the margin.
- The descriptor is `{ name: 'logit-margin', kind: 'margin', differentiable: true, value, deriv }`; the derivative is `-obs / (1 + exp(a))`, evaluated with a stable form so a large margin does not overflow `exp`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'logit-margin'` is equivalent.

## Examples

### Basic Examples

```ts
logitMarginLoss().name; // => 'logit-margin'
logitMarginLoss().value(0.5, 1); // => 0.4740769841801067
logitMarginLoss().value(2, 1); // => 0.1269280110429725
logitMarginLoss().value(0, 1); // => Math.LN2
```

### Properties and Relations

```ts
logitMarginLoss().deriv(0.5, 1); // => -0.37754066879814546
logitMarginLoss().kind; // => 'margin'
```

## See Also

[`logitDistLoss`](logitDistLoss.md) for the distance counterpart and [`sigmoidLoss`](../p-s/sigmoidLoss.md).
