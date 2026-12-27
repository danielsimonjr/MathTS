# logCoshLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
logCoshLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Log-cosh distance loss as a `ScalarLossDescriptor` (`LossFunctions.LogCoshLoss()`).

## Details

- `L(r) = ln(cosh(r))` for `r = pred - obs`; the derivative is `tanh(r)`, so the loss interpolates between quadratic `r² / 2` growth near zero and linear `|r|` growth for large `|r|` without a transition point.
- The evaluation is numerically stable: it uses `log1p(2 * sinh(r / 2)²)` near zero and `|r| + log1p(exp(-2 * |r|)) - ln(2)` for `|r| > 1`, so large residuals report a finite value instead of overflowing `cosh`.
- The descriptor is `{ name: 'log-cosh', kind: 'distance', differentiable: true, value, deriv }`; `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'log-cosh'` is equivalent.

## Examples

### Basic Examples

```ts
logCoshLoss().name; // => 'log-cosh'
logCoshLoss().value(1, 0); // => 0.43378083048302724
logCoshLoss().value(0, 0); // => 0
```

### Properties and Relations

```ts
logCoshLoss().deriv(1, 0); // => 0.7615941559557649
logCoshLoss().deriv(1, 0) === Math.tanh(1); // => true
```

## See Also

[`l2DistLoss`](l2DistLoss.md), [`l1DistLoss`](l1DistLoss.md), and [`logitDistLoss`](logitDistLoss.md).
