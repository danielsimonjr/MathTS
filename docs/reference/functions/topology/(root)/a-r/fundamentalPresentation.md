# fundamentalPresentation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
fundamentalPresentation(complex: SimplicialComplex): GroupPresentation
```

**See Also:** [`classifySurface`](classifySurface.md) · [`projectivePlaneComplex`](projectivePlaneComplex.md) · [`squareSurface`](../s-v/squareSurface.md)
<!-- END GENERATED -->

Collapse a spanning tree and read oriented triangle relations. Short relations can eliminate generators.

## Details

The input must be connected. Each oriented edge outside the spanning tree initially contributes a generator. A negative generator index denotes an inverse. Different triangulations can yield different presentations of the same group.

## Examples

### Basic Examples

```ts
fundamentalPresentation(sphereComplex(1)).generators; // => 1
```
