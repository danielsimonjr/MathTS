# findCurvePath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/fractals-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/fractals-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
findCurvePath(points: readonly (readonly number[])[], opts?: FindCurvePathOptions): number[][]
```

**See Also:** [`cantorMesh`](../c/cantorMesh.md) · [`hilbertCurve`](../g-h/hilbertCurve.md) · [`kochCurve`](../i-l/kochCurve.md)
<!-- END GENERATED -->

Ordered curve path(s) through an unordered point cloud (Mathematica `FindCurvePath` parity).

## Details

- Nearest-neighbor chaining with bidirectional growth and 2-opt uncrossing orders the cloud; disconnected branches split when an inter-point jump exceeds `maxJumpRatio` (default `3.5`) times the median nearest-neighbor spacing.
- Returns one 0-based index array into `points` per curve component.
- 2-D and 3-D clouds are supported.

## Examples

### Basic Examples

```ts
findCurvePath([
  [0, 0],
  [1, 0],
  [2, 0],
]); // => [[0, 1, 2]]
```

## See Also

[`reconstructionMesh`](../r-1/reconstructionMesh.md), [`gradientFittedMesh`](../g-h/gradientFittedMesh.md), and [`hilbertCurve`](../g-h/hilbertCurve.md).
