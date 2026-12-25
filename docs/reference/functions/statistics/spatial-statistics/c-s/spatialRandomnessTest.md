# spatialRandomnessTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/point-processes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spatialRandomnessTest(points: readonly (readonly f64[])[], bounds: SpatialBounds, opts?: SpatialRandomnessTestOptions): SpatialRandomnessTestResult
```

**See Also:** [`pointDensity`](pointDensity.md) · [`ripleyK`](ripleyK.md)
<!-- END GENERATED -->

Tests a spatial point pattern for complete spatial randomness.

## Details

- `method` is 'clarkEvans' (default), the Clark-Evans nearest-neighbor test, or 'quadrat', the chi-squared dispersion test on a `gridSize` squares per axis (default 4, integer >= 2).
- `alpha` (default 0.05) sets the level; the window comes from `bounds` (points and bounds need at least 3 points).

## Examples

### Basic Examples

```ts
const r = spatialRandomnessTest(
  [
    [0.5, 0.5],
    [1.5, 1.5],
    [2.5, 0.2],
    [0.2, 2.5],
  ],
  [
    [0, 3],
    [0, 3],
  ]
);
r.statistic; // => 1.5809190005480165
r.pValue; // => 0.048873702264216834
const q = spatialRandomnessTest(
  [
    [0.5, 0.5],
    [1.5, 1.5],
    [2.5, 0.2],
    [0.2, 2.5],
  ],
  [
    [0, 3],
    [0, 3],
  ],
  { method: 'quadrat' }
);
q.statistic; // => 12
q.pValue; // => 0.6790290570904151
```

## See Also

{ripleyK@spatial-statistics} measures the spacing directly; {pointDensity@spatial-statistics} gives the intensity the tests scale by.
