# zeroOneLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
zeroOneLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Zero-one margin loss as a `ScalarLossDescriptor` (`LossFunctions.ZeroOneLoss()`).

## Details

- `L(a) = 0` for `a > 0`, `1` otherwise, where `a = obs * pred` and `obs ∈ {-1, +1}`; the loss counts misclassifications and ignores how far off the prediction is.
- The descriptor is `{ name: 'zero-one', kind: 'margin', differentiable: false }` — the only built-in loss flagged `differentiable: false`, so the gradient machinery skips it; the derivative is `0` on the whole line.
- Margin losses validate their targets: `obs` must be exactly `-1` or `+1`.
- `value(pred, obs, weight?)` multiplies by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'zero-one'` is equivalent.

## Examples

### Basic Examples

```ts
zeroOneLoss().name; // => 'zero-one'
zeroOneLoss().differentiable; // => false
zeroOneLoss().value(0.5, 1); // => 0
zeroOneLoss().value(-0.5, 1); // => 1
```

### Properties and Relations

```ts
zeroOneLoss().value(2, 1); // => 0
zeroOneLoss().value(-2, 1); // => 1
zeroOneLoss().deriv(0.5, 1); // => 0
```

## See Also

[`perceptronLoss`](../p-s/perceptronLoss.md) for the linear penalty that the gradient machinery can use.
