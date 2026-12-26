# paretotails

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/pareto-tails.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/pareto-tails.ts)

**Surfaces:** functions export

**Usage**

```ts
paretotails(x: ArrayLike<number>, lower: number, upper: number, options?: ParetoTailsOptions): ParetoTailsDistribution
```

<!-- END GENERATED -->

Distribution with generalized Pareto tails and an empirical center.

## Details

- `x` are the observations; `lower` in `[0, 1)` and `upper` in `(lower, 1]` are the tail probabilities.
- The boundaries are the quantiles of the center estimate; the excesses beyond each are fitted by maximum likelihood.
- `nsegments` is 2 with one Pareto tail and 3 with two; `boundary()` gives the boundary probabilities and quantiles.

## Examples

### Basic Examples

Fit both tails of a sample drawn at evenly spaced quantiles of the standard Cauchy distribution.

```ts
const data = Array.from({ length: 200 }, (_, i) => Math.tan(((i - 99.5) * Math.PI) / 200));
const fit = paretotails(data, 0.1, 0.9);
fit.nsegments; // => 3
fit.boundary().p; // => [0.1,0.9]
```

## See Also

[`generalizedParetoDist`](../g/generalizedParetoDist.md), [`piecewiseLinearDist`](../p-q/piecewiseLinearDist.md), [`empiricalDist`](../e-f/empiricalDist.md), and [`kernelDist`](../k-l/kernelDist.md).
