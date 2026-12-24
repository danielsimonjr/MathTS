# piecewiseLinearDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/piecewise-linear.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/piecewise-linear.ts)

**Surfaces:** functions export

**Usage**

```ts
piecewiseLinearDist(x: ArrayLike<number>, Fx: ArrayLike<number>): Distribution
```

<!-- END GENERATED -->

Distribution whose distribution function is linear between the points `(x[i], Fx[i])`.

## Details

- `x` is strictly increasing with at least two points; `Fx` is not decreasing, from 0 to 1.
- The density is constant on each interval.

## Examples

### Basic Examples

```ts
piecewiseLinearDist([0, 1, 3], [0, 0.5, 1]).pdf(2); // => 0.25
piecewiseLinearDist([0, 1, 3], [0, 0.5, 1]).mean; // => 1.25
```

## See Also

[`empiricalDist`](../e-f/empiricalDist.md), [`histogramDist`](../h-j/histogramDist.md), [`trapezoidalDist`](../t-v/trapezoidalDist.md), and [`paretotails`](../p-q/paretotails.md).
