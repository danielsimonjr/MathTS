# classifySurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
classifySurface(complex: SimplicialComplex): SurfaceType
```

**See Also:** [`fundamentalPresentation`](fundamentalPresentation.md) · [`projectivePlaneComplex`](projectivePlaneComplex.md) · [`squareSurface`](../s-v/squareSurface.md)
<!-- END GENERATED -->

Check local incidence and orientation consistency. Genus counts handles for orientable surfaces and crosscaps otherwise.

## Details

The input must triangulate one connected surface. Each edge meets one or two triangles and every vertex link must be connected. Summing the boundary components and the Euler characteristic gives 2 minus twice the genus for an orientable surface, or 2 minus the genus for a nonorientable one.

## Examples

### Basic Examples

```ts
classifySurface(squareSurface('torus')).genus; // => 1
```
