# l2EpsilonInsLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l2EpsilonInsLoss(eps = 1): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

Quadratic epsilon-insensitive distance loss as a `ScalarLossDescriptor` (`LossFunctions.L2EpsilonInsLoss(eps)`).

## Details

- `L(r) = max(0, |r| - eps)²` for `r = pred - obs` and `eps > 0`. Default `eps = 1`.
- The descriptor name is `'l2-epsilon-ins'`; the derivative is `0` inside the tube `|r| <= eps` and `2 * (|r| - eps) * sign(r)` outside.
- `eps` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
l2EpsilonInsLoss().name; // => 'l2-epsilon-ins'
l2EpsilonInsLoss().value(2.5, 0); // => 2.25
l2EpsilonInsLoss().value(0.5, 0); // => 0
```

### Properties and Relations

```ts
l2EpsilonInsLoss().deriv(2.5, 0); // => 3
l2EpsilonInsLoss().value(0.5, 0) === epsilonInsLoss(1).value(0.5, 0); // => true
```

## See Also

[`epsilonInsLoss`](../a-f/epsilonInsLoss.md) and [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) for the linear form.
