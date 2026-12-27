# shortestCurveDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-offsets/shortest-curve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-offsets/shortest-curve.ts)

**Surfaces:** functions export

**Usage**

```ts
shortestCurveDistance(region: RegionInput, p: readonly number[], q: readonly number[]): number
```

<!-- END GENERATED -->

Shortest path length inside a region between two points (Mathematica `ShortestCurveDistance` parity).

## Details

- For convex regions the straight segment is admissible, so the value equals the plain distance.
- Non-convex regions route the path around holes and concavities; 1-D regions constrain the path to the curve.
- Both region families are accepted.

## Examples

### Basic Examples

```ts
shortestCurveDistance(Disk([0, 0], 1), [1, 0], [-1, 0]); // => 2
```

## See Also

[`regionErosion`](../r-1/regionErosion.md), [`regionDistanceFunction`](../r-1/regionDistanceFunction.md), and [`surfaceArea`](surfaceArea.md).
