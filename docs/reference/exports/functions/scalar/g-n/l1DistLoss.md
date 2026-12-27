# l1DistLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l1DistLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md) · [`l2DistLoss`](l2DistLoss.md)
<!-- END GENERATED -->

Absolute distance loss as a `ScalarLossDescriptor` (`LossFunctions.L1DistLoss()`).

## Details

- `L(r) = |r|` for `r = pred - obs`.
- The descriptor is `{ name: 'l1', kind: 'distance', differentiable: true, value, deriv }`. The derivative is `-1` for `r < 0` and `1` for `r >= 0`; `deriv` never returns `NaN` at `r = 0`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'l1'` is equivalent.

## Examples

### Basic Examples

```ts
l1DistLoss().name; // => 'l1'
l1DistLoss().value(3, 1); // => 2
l1DistLoss().value(1, 3); // => 2
l1DistLoss().value(1, 1); // => 0
```

### Properties and Relations

```ts
l1DistLoss().deriv(2, 0); // => 1
l1DistLoss().deriv(-2, 0); // => -1
```

## See Also

[`l2DistLoss`](l2DistLoss.md), [`epsilonInsLoss`](../a-f/epsilonInsLoss.md), and [`huberLoss`](huberLoss.md).
