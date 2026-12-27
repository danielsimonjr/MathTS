# geometricTransformation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricTransformation(target: DiscreteMeshRegionObject, transform: GeometricTransformInput): DiscreteMeshRegionObject
geometricTransformation(target: PlanarPolygonRegionObject, transform: GeometricTransformInput): PlanarPolygonRegionObject
geometricTransformation(target: SolidPolyhedronRegionObject, transform: GeometricTransformInput): SolidPolyhedronRegionObject
geometricTransformation(target: GeometricRegionSpec, transform: GeometricTransformInput): TransformedRegionObject | DiscreteMeshRegionObject | PlanarPolygonRegionObject | SolidPolyhedronRegionObject
geometricTransformation(target: readonly number[], transform: GeometricTransformInput): number[]
geometricTransformation(target: readonly (readonly number[])[], transform: GeometricTransformInput): number[][]
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](geometricAssertion.md) · [`geometricSolveValues`](geometricSolveValues.md) · [`geometricStep`](geometricStep.md) · [`geometricTest`](geometricTest.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Apply a geometric transformation to points or regions (Mathematica `GeometricTransformation` parity).

## Details

- Targets: a point, a list of points (returned as a list of transformed points), or a region specification (returned with `kind = 'transformed'` carrying the source region and the matrix).
- Transform inputs: a `LinearFractionalTransformObject`, a linear matrix, `{ matrix, translation }`, `{ forward, inverse }`, or a plain function.
- The region path reuses the exact transformed-region machinery, so measures scale by `|det A|`.

## Examples

### Basic Examples

```ts
const g = geometricTransformation(
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [2, 0],
    [0, 2],
  ]
);
g[0]; // => [0, 0]
g[2]; // => [0, 2]
```

### Scope

```ts
const r = geometricTransformation(rectangle([0, 0], [1, 1]), [
  [2, 0],
  [0, 2],
]);
r.kind; // => "transformed"
r.measure(); // => 4
```

## See Also

[`TransformedRegion`](../t-y/TransformedRegion.md), [`linearFractionalTransform`](../i-l/linearFractionalTransform.md), and [`transformationFunction`](../t-y/transformationFunction.md).
