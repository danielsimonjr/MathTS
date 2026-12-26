# lpDistLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
lpDistLoss(p = 2): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`huberLoss`](huberLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md)
<!-- END GENERATED -->

`L_p` power absolute distance loss as a `ScalarLossDescriptor` (`LossFunctions.LPDistLoss(p)`).

## Details

- `L(r) = |r|^p` for `r = pred - obs` and `p > 0`. Default `p = 2`.
- The descriptor is `{ name: 'lp', kind: 'distance', differentiable: true, param: p, value, deriv }`. `deriv(pred, obs)` returns `p * sign(r) * |r|^(p - 1)`.
- `p = 2` reproduces [`l2DistLoss`](l2DistLoss.md) and `p = 1` reproduces [`l1DistLoss`](l1DistLoss.md).
- `p` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
lpDistLoss(3).value(2, 0); // => 8
lpDistLoss(2).value(1, 0); // => 1
lpDistLoss(2).value(1, 0) === l2DistLoss().value(1, 0); // => true
```

### Properties and Relations

```ts
lpDistLoss(2).deriv(3, 1); // => 4
lpDistLoss(3).deriv(2, 0); // => 12
```

## See Also

[`l2DistLoss`](l2DistLoss.md) and [`l1DistLoss`](l1DistLoss.md), the two common `p` values, and [`quantileLoss`](../p-s/quantileLoss.md) for an asymmetric distance loss.
