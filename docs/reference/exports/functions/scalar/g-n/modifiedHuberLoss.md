# modifiedHuberLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
modifiedHuberLoss(): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Modified Huber margin loss as a `ScalarLossDescriptor` (`LossFunctions.ModifiedHuberLoss()`).

## Details

- `L(a) = max(0, 1 - a)²` for `a >= -1`, `-4 * a` otherwise, where `a = obs * pred` and `obs ∈ {-1, +1}`; the linear branch caps the quadratic growth for badly misclassified points.
- The descriptor is `{ name: 'modified-huber', kind: 'margin', differentiable: true, value, deriv }`; the derivatives on the two branches are `-2 * obs * (1 - a)` and `-4 * obs`.
- `value(pred, obs, weight?)` and `deriv(pred, obs, weight?)` multiply by an optional `weight` (default `1`).
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the plain string `'modified-huber'` is equivalent.

## Examples

### Basic Examples

```ts
modifiedHuberLoss().name; // => 'modified-huber'
modifiedHuberLoss().value(0.5, 1); // => 0.25
modifiedHuberLoss().value(-0.5, 1); // => 2.25
modifiedHuberLoss().value(-2, 1); // => 8
```

### Properties and Relations

```ts
modifiedHuberLoss().deriv(0.5, 1); // => -1
modifiedHuberLoss().deriv(-2, 1); // => -4
```

## See Also

[`huberLoss`](huberLoss.md) for the distance analogue and [`l2HingeLoss`](l2HingeLoss.md) for the quadratic branch alone.
