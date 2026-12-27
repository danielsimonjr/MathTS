# meshQuality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-quality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-quality.ts)

**Surfaces:** functions export

**Usage**

```ts
meshQuality(mesh: FEMesh, elemIDs?: readonly number[] | PDEMeshQualityMeasure, measure: PDEMeshQualityMeasure = 'shape'): number[]
```

**See Also:** [`meshToPet`](meshToPet.md)
<!-- END GENERATED -->

Element quality of a mesh, from `0` (flat or inverted) to `1` (equilateral).

## Details

- `meshQuality(mesh, elemIDs?, measure?)` returns quality values per element; `'shape'` (default) is `4√3 A / Σh²` for triangles and `72√3 V / (Σh²)^(3/2)` for tetrahedra, `'aspect-ratio'` the smallest height over the longest edge scaled to `1` at equilateral.
- `elemIDs` restricts the report to a subset of elements.
- On the mesh of a `2 × 1` rectangle the scores run between `0` and `1` regardless of the element order option.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g, { GeometricOrder: 'linear' });
meshQuality(mesh).every((q) => q > 0 && q <= 1); // => true
```

## See Also

[`refinemesh`](../p-r/refinemesh.md) changes the element set, and [`jigglemesh`](../g-l/jigglemesh.md) improves the scores.
