# sigmoidLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
sigmoidLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Sigmoid margin loss as a `ScalarLossDescriptor` (`LossFunctions.SigmoidLoss()`).

## Details

- `L(a) = 2 / (1 + exp(2 * a)) = 1 - tanh(a)` where `a = obs * pred` and `obs ∈ {-1, +1}`; the loss stays in `(0, 2)`, so a very wrong prediction still costs at most about `2`, not linearly or exponentially more.
- The descriptor is `{ name: 'sigmoid', kind: 'margin', differentiable: true, value, deriv }`. The derivative w.r.t. `pred` is computed with the numerically stable form `-4 * exp(-2 * |a|) / (1 + exp(-2 * |a|))²` times `obs`, avoiding overflows for large `|a|`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'sigmoid'` is equivalent.

## Examples

### Basic Examples

```ts
sigmoidLoss().name; // => 'sigmoid'
sigmoidLoss().value(0.5, 1); // => 0.5378828427399902
sigmoidLoss().value(2, 1); // => 0.03597241992418312
sigmoidLoss().value(0, 1); // => 1
```

### Properties and Relations

```ts
sigmoidLoss().deriv(0.5, 1); // => -0.7864477329659275
sigmoidLoss().value(0.5, 1) === 2 / (1 + Math.exp(1)); // => true
```

## See Also

[`expLoss`](../a-f/expLoss.md) for the unbounded counterpart and [`logitMarginLoss`](../g-n/logitMarginLoss.md).
