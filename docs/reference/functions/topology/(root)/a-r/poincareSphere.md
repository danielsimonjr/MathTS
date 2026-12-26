# poincareSphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/manifolds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/manifolds.ts)

**Surfaces:** package root

**Usage**

```ts
poincareSphere(): PairedTriangulation
```

**See Also:** [`lensSpaceHomology`](lensSpaceHomology.md) · [`lensSpaceTriangulation`](lensSpaceTriangulation.md) · [`lensSpacesHomeomorphic`](lensSpacesHomeomorphic.md) · [`pairedTriangulation`](pairedTriangulation.md)
<!-- END GENERATED -->

Construct a five-tetrahedron triangulation of the Poincaré homology sphere.

## Details

This closed orientable manifold has one vertex. The pairing uses Regina 7.4 isomorphism signature fvPQcdecedekrsnrs.

## Examples

### Basic Examples

```ts
poincareSphere().chains.map((d) => d.columns); // => [1, 6, 10, 5]
```

### Properties and Relations

The integral homology groups agree with those of the three-sphere.

```ts
const h = chainHomology(poincareSphere().chains);
h.map((g) => g.freeRank); // => [1, 0, 0, 1]
h[1].torsion; // => []
```
