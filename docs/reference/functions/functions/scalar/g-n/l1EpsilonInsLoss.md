# l1EpsilonInsLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
l1EpsilonInsLoss(eps = 1): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1HingeLoss`](l1HingeLoss.md) · [`l2DistLoss`](l2DistLoss.md)
<!-- END GENERATED -->

Linear epsilon-insensitive distance loss as a `ScalarLossDescriptor` (`LossFunctions.L1EpsilonInsLoss(eps)`).

## Details

- `L(r) = max(0, |r| - eps)` for `r = pred - obs` and `eps > 0`. Default `eps = 1`.
- Same `L` as [`epsilonInsLoss`](../a-f/epsilonInsLoss.md); the descriptor name is `'l1-epsilon-ins'`.
- The derivative is `0` inside the tube `|r| <= eps` and `sign(r)` outside.
- `eps` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
l1EpsilonInsLoss().name; // => 'l1-epsilon-ins'
l1EpsilonInsLoss(0.5).value(2.5, 0); // => 2
l1EpsilonInsLoss().value(0.5, 0); // => 0
```

### Properties and Relations

```ts
l1EpsilonInsLoss().deriv(2.5, 0); // => 1
```

## See Also

[`epsilonInsLoss`](../a-f/epsilonInsLoss.md) (alias with `name: 'epsilon-ins'`) and [`l2EpsilonInsLoss`](l2EpsilonInsLoss.md).
