# projectivePlaneComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
projectivePlaneComplex(): SimplicialComplex
```

**See Also:** [`classifySurface`](classifySurface.md) · [`fundamentalPresentation`](fundamentalPresentation.md) · [`squareSurface`](../s-v/squareSurface.md)
<!-- END GENERATED -->

Construct a six-vertex triangulation of the real projective plane.

## Examples

### Basic Examples

```ts
projectivePlaneComplex().levels.map((level) => level.length); // => [6,15,10]
```
