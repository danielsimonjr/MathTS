# squareSurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
squareSurface(kind: 'torus' | 'klein'): SimplicialComplex
```

**See Also:** [`classifySurface`](../a-r/classifySurface.md) · [`fundamentalPresentation`](../a-r/fundamentalPresentation.md) · [`projectivePlaneComplex`](../a-r/projectivePlaneComplex.md)
<!-- END GENERATED -->

Triangulate a periodic square grid. Reverse one edge identification to obtain a Klein bottle.

## Examples

### Basic Examples

```ts
classifySurface(squareSurface('klein')).orientable; // => false
```
