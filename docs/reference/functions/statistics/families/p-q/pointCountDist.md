# pointCountDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/point-count.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/point-count.ts)

**Surfaces:** functions export

**Usage**

```ts
pointCountDist(process: SpatialPointProcess, region: SpatialRegion, options?: PointCountOptions): PointCountDistribution
```

<!-- END GENERATED -->

Distribution of the number of points of a point process in a region.

## Details

- The first argument is a point process; the region is a box `[[a, b], ...]` or a ball.
- The law is exact for a Poisson, inhomogeneous Poisson or binomial process.
- For a cluster or Gibbs process it is the frequency table of `samples` simulated patterns, with `exact` `false`.

## Examples

### Basic Examples

```ts
pointCountDist(PoissonPointProcess(3, 2), [
  [0, 1],
  [0, 2],
]).mean; // => 6
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`binomialDist`](../a-b/binomialDist.md), [`empiricalDist`](../e-f/empiricalDist.md), and [`compoundPoissonDist`](../c-d/compoundPoissonDist.md).
