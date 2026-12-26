# classifySurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
classifySurface(complex: SimplicialComplex): SurfaceType
```

**See Also:** [`fundamentalPresentation`](fundamentalPresentation.md) · [`projectivePlaneComplex`](projectivePlaneComplex.md) · [`squareSurface`](../s-v/squareSurface.md)
<!-- END GENERATED -->

Check local incidence and orientation consistency. Genus counts handles for orientable surfaces and crosscaps otherwise.

## Examples

### Basic Examples

```ts
classifySurface(squareSurface('torus')).genus; // => 1
```
