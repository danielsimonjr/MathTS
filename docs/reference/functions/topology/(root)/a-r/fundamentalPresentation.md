# fundamentalPresentation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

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

### Applications

Use [`abelianization`](../../../algebra/%28root%29/a-p/abelianization.md) to recover the first integral homology of a Klein bottle.
The free part has rank one and the other generator has order two. Compare the
torsion with a direct [`simplicialHomology`](../s-v/simplicialHomology.md) calculation.

```ts
const surface = squareSurface('klein');
const h = abelianization(fundamentalPresentation(surface));
h.freeRank; // => 1
h.torsion; // => [2n]
simplicialHomology(surface)[1].torsion; // => [2n]
```
