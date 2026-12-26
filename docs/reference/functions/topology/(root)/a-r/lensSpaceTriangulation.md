# lensSpaceTriangulation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/manifolds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/manifolds.ts)

**Surfaces:** package root

**Usage**

```ts
lensSpaceTriangulation(p: number, q?: number): PairedTriangulation
```

**See Also:** [`lensSpaceHomology`](lensSpaceHomology.md) · [`lensSpacesHomeomorphic`](lensSpacesHomeomorphic.md) · [`pairedTriangulation`](pairedTriangulation.md) · [`poincareSphere`](poincareSphere.md)
<!-- END GENERATED -->

Construct a paired triangulation of L(p,q).

## Details

Use nonnegative p up to 64 and a coprime q. For positive p the quotient of the join of two subdivided circles gives p tetrahedra with order-preserving face maps.

## Examples

### Basic Examples

```ts
const t = lensSpaceTriangulation(5, 2);
t.branched; // => true
t.edges.length; // => 5
```

### Properties and Relations

The integral boundary matrices recover the expected cyclic first homology.

```ts
const m = lensSpaceTriangulation(7, 2);
chainHomology(m.chains)[1].torsion; // => [7n]
```
