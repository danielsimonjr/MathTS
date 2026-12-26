# lensSpaceHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/manifolds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/manifolds.ts)

**Surfaces:** package root

**Usage**

```ts
lensSpaceHomology(p: number, q?: number): AbelianInvariants[]
```

**See Also:** [`lensSpaceTriangulation`](lensSpaceTriangulation.md) · [`lensSpacesHomeomorphic`](lensSpacesHomeomorphic.md) · [`pairedTriangulation`](pairedTriangulation.md) · [`poincareSphere`](poincareSphere.md)
<!-- END GENERATED -->

Compute the integral homology groups of the lens space L(p,q).

## Details

The coprime parameters must be safe integers with p nonnegative. The result is indexed by degree from zero to three. A positive p gives first homology of order p.

## Examples

### Basic Examples

```ts
lensSpaceHomology(7, 2)[1].torsion; // => [7n]
```

### Properties and Relations

The case L(0,1) is the product of a two-sphere and a circle.

```ts
lensSpaceHomology(0).map((g) => g.freeRank); // => [1,1,1,1]
```
