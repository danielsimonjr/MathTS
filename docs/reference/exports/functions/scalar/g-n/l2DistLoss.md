# l2DistLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l2DistLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Quadratic distance loss as a `ScalarLossDescriptor` (`LossFunctions.L2DistLoss()`).

## Details

- `L(r) = r²` for `r = pred - obs`.
- The descriptor is `{ name: 'l2', kind: 'distance', differentiable: true, value, deriv }`. `value(pred, obs)` evaluates `L`, `deriv(pred, obs)` evaluates `∂L/∂pred = 2 * r`; each multiplies by an optional `weight` (default `1`).
- This is the default distance loss of the fitter and the search ranker.
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'l2'` is equivalent.

## Examples

### Basic Examples

```ts
l2DistLoss().name; // => 'l2'
l2DistLoss().value(3, 1); // => 4
l2DistLoss().value(1, 1); // => 0
```

### Properties and Relations

```ts
l2DistLoss().deriv(3, 1); // => 4
l2DistLoss().kind; // => 'distance'
```

## See Also

[`l1DistLoss`](l1DistLoss.md) and [`huberLoss`](huberLoss.md), which interpolate quadratic and linear growth.
