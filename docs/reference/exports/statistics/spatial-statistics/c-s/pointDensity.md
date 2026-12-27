# pointDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/point-processes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pointDensity(points: readonly (readonly f64[])[], bounds?: SpatialBounds, opts?: { at?: undefined; bandwidth?: f64; }): f64
pointDensity(points: readonly (readonly f64[])[], bounds: SpatialBounds | undefined, opts: { at: readonly (readonly f64[])[]; bandwidth?: f64; }): f64[]
```

**See Also:** [`ripleyK`](ripleyK.md) · [`spatialRandomnessTest`](spatialRandomnessTest.md)
<!-- END GENERATED -->

Mean intensity of a spatial point pattern, or Gaussian kernel local intensities at query points.

## Details

- `pointDensity(points)` is `n / |W|` over the bounding box of the points; `bounds` fixes the window instead.
- `opts.at` lists query locations; with a `bandwidth` the result is the Gaussian kernel intensity estimate at each query location.

## Examples

### Basic Examples

```ts
pointDensity([
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
]); // => 1
pointDensity(
  [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  [
    [-1, 3],
    [-1, 3],
  ]
); // => 0.25
pointDensity(
  [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  undefined,
  {
    at: [
      [0, 0],
      [10, 10],
    ],
    bandwidth: 1,
  }
); // => [0.20514852616062085, 2.5525443879047016e-29]
```

## See Also

[`PointDensityFunction`](PointDensityFunction.md) wraps the same estimates in a callable; [`ripleyK`](ripleyK.md) measures the spacing at several radii.
