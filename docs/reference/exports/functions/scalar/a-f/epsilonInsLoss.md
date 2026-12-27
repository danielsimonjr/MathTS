# epsilonInsLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
epsilonInsLoss(eps = 1): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](dwdMarginLoss.md) · [`expLoss`](expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md) · [`l2DistLoss`](../g-n/l2DistLoss.md)
<!-- END GENERATED -->

Linear epsilon-insensitive distance loss as a `ScalarLossDescriptor` (`LossFunctions.EpsilonInsLoss(eps)`).

## Details

- `L(r) = max(0, |r| - eps)` for `r = pred - obs` and `eps > 0`. Default `eps = 1`.
- The descriptor is `{ name: 'epsilon-ins', kind: 'distance', differentiable: true, value, deriv }`. The derivative is `0` inside the insensitive tube `|r| <= eps` and `sign(r)` outside.
- Parameterless aliases: [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) has the same constructor; the quadratic analogue is [`l2EpsilonInsLoss`](../g-n/l2EpsilonInsLoss.md).
- `eps` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
epsilonInsLoss().name; // => 'epsilon-ins'
epsilonInsLoss().value(2.5, 0); // => 1.5
epsilonInsLoss(0.5).value(2.5, 0); // => 2
epsilonInsLoss().value(0.5, 0); // => 0
```

### Properties and Relations

```ts
epsilonInsLoss().deriv(2.5, 0); // => 1
epsilonInsLoss().deriv(0.5, 0); // => 0
```

## See Also

[`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) and [`l2EpsilonInsLoss`](../g-n/l2EpsilonInsLoss.md), and [`huberLoss`](../g-n/huberLoss.md) as a smooth alternative for the fitter.
