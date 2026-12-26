# RandomPointConfiguration

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/random-point.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/random-point.ts)

**Surfaces:** functions export

**Usage**

```ts
RandomPointConfiguration(process: PointProcessSpec, regionInput: RegionObject | Polyshape, options?: RandomPointOptions): PointConfigurationResult
```

**See Also:** [`RandomPoint`](RandomPoint.md)
<!-- END GENERATED -->

Spatial point process sample in a region (Mathematica `RandomPointConfiguration` parity).

## Details

- Supported processes: `'poisson'` (homogeneous, mean `intensity` per unit measure), `'binomial'` (exactly `count` i.i.d. uniform points), `'hardcore'` (Matérn Type II inhibition with minimum spacing `radius`), and `'thomas'` (Gaussian clusters clipped to the region).
- Every process draws from the seeded generator; `options.seed` (default `0`) makes the configuration reproducible.
- The result carries `process` (the kind), the list of points, and the region configuration.

## Examples

### Basic Examples

```ts
RandomPointConfiguration({ type: 'binomial', count: 5 }, Disk(), { seed: 1 }).points.length; // => 5
```

### Scope

```ts
RandomPointConfiguration({ type: 'binomial', count: 5 }, Disk(), { seed: 1 }).process; // => "binomial"
```

## See Also

[`RandomPoint`](RandomPoint.md), [`regionQ`](../r-2/regionQ.md), and [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md).
