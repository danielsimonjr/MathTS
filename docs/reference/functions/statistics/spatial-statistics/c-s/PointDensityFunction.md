# PointDensityFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/point-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/point-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
PointDensityFunction(points: readonly number[] | readonly (readonly number[])[], opts?: PointDensityFunctionOptions): PointDensityEstimate
```

**See Also:** [`PointStatisticFunction`](PointStatisticFunction.md)
<!-- END GENERATED -->

Estimated intensity of a point pattern as a callable function of the position.

## Details

- `method` is 'smooth' (default, Gaussian kernel with `bandwidth`), 'histogram' (counts per bin volume with `bins`) or 'mean' (the constant intensity, `bounds` sets the window; 0 outside).
- The callable carries `method`, `pointCount` and `dimension`; a flat array is a 1-D pattern; it accepts one point or an array of points.

## Examples

### Basic Examples

```ts
const f = PointDensityFunction([0, 1, 2, 3], { method: 'mean' });
f(0); // => 1.3333333333333333
f(5); // => 0
f.method; // => 'mean'
const s = PointDensityFunction([0, 1, 2, 3], { method: 'smooth' });
s(1.5); // => 0.9674586724292215
PointDensityFunction([0, 1, 2, 3], { method: 'histogram', bins: 2 })(0.5); // => 1.3333333333333333
```

## See Also

[`pointDensity`](pointDensity.md) is the scalar form; [`PointStatisticFunction`](PointStatisticFunction.md) is the distance view of the same pattern.
