# logitDistLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
logitDistLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Distance-based logistic loss as a `ScalarLossDescriptor` (`LossFunctions.LogitDistLoss()`).

## Details

- `L(r) = -ln(4 * exp(r) / (1 + exp(r))²) = 2 * ln(cosh(r / 2))` for `r = pred - obs`.
- The descriptor is `{ name: 'logit-dist', kind: 'distance', differentiable: true, value, deriv }`; the derivative is `tanh(r / 2)`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'logit-dist'` is equivalent.

## Examples

### Basic Examples

```ts
logitDistLoss().name; // => 'logit-dist'
logitDistLoss().value(1, 0); // => 0.24022901391655505
logitDistLoss().value(0, 0); // => 0
```

### Properties and Relations

```ts
logitDistLoss().deriv(1, 0); // => 0.46211715726000974
```

## See Also

[`logCoshLoss`](logCoshLoss.md) (same shape, twice the value) and [`logitMarginLoss`](logitMarginLoss.md) for the classification counterpart.
