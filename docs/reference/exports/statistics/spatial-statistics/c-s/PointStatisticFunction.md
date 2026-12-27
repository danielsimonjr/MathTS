# PointStatisticFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/point-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/point-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
PointStatisticFunction(points: readonly number[] | readonly (readonly number[])[], statistic: PointStatisticName, opts?: PointStatisticFunctionOptions): PointStatistic
```

**See Also:** [`PointDensityFunction`](PointDensityFunction.md)
<!-- END GENERATED -->

Summary statistic of a point pattern as a callable function of the distance.

## Details

- `statistic` is 'RipleyK', 'BesagL', 'NearestNeighborG', 'EmptySpaceF' or 'PairCorrelationG'; each accepts the options of its own function ('bounds', 'correction', 'gridSize', 'bandwidth' as applicable).
- The callable carries `statistic` (the name) and accepts one radius or an array of radii; a flat array is a 1-D pattern.

## Examples

### Basic Examples

```ts
const k = PointStatisticFunction(
  [
    [0, 0],
    [1, 1],
    [2, 0],
  ],
  'RipleyK',
  {
    bounds: [
      [0, 2],
      [0, 2],
    ],
    correction: 'none',
  }
);
k(0.5); // => 0
k(1.5); // => 2.6666666666666665
k.statistic; // => 'RipleyK'
const g = PointStatisticFunction([0, 1, 2, 3], 'NearestNeighborG');
g(0.5); // => 0
```

## See Also

[`ripleyK`](ripleyK.md) is the scalar Ripley K form; [`PointDensityFunction`](PointDensityFunction.md) is the intensity view.
