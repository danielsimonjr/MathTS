# periodicLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
periodicLoss(c = 1): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](../g-n/hingeLoss.md) · [`huberLoss`](../g-n/huberLoss.md) · [`l1DistLoss`](../g-n/l1DistLoss.md) · [`l1EpsilonInsLoss`](../g-n/l1EpsilonInsLoss.md) · [`l1HingeLoss`](../g-n/l1HingeLoss.md)
<!-- END GENERATED -->

Periodic circular distance loss as a `ScalarLossDescriptor` (`LossFunctions.PeriodicLoss(c)`).

## Details

- `L(r) = 1 - cos(2 * pi * (pred - obs) / c)` for a circumference `c > 0`; the implementation writes it as `2 * sin²(pi * r / c)`, which avoids subtracting nearly equal numbers for small residuals. Default `c = 1`.
- Use it to fit angles, clock readings or any other value that wraps around a period; a residual of one full period costs nothing.
- The descriptor is `{ name: 'periodic', kind: 'distance', differentiable: true, value, deriv }`; the derivative is `(2 * pi / c) * sin(2 * pi * r / c)`.
- `c` must be a finite number `> 0`; anything else throws.

## Examples

### Basic Examples

```ts
periodicLoss().name; // => 'periodic'
periodicLoss(1).value(0.25, 0); // => 0.9999999999999998
periodicLoss(1).value(1, 0); // => 0
```

### Properties and Relations

```ts
periodicLoss(2).value(0.5, 0); // => 1.0000000000000002
periodicLoss(1).value(-0.75, 0); // => 1.0000000000000002
```

### Applications

On a 24-hour clock, 23:00 and 01:00 are two hours apart.

```ts
const clock = periodicLoss(24);
clock.value(23, 1); // => 0.13397459621556135
clock.value(3, 1); // => 0.13397459621556135
```

## See Also

[`l2DistLoss`](../g-n/l2DistLoss.md) for a fit without wrap-around, and [`quantileLoss`](quantileLoss.md) for an asymmetric fit.
