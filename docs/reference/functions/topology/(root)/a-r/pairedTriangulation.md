# pairedTriangulation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/manifolds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/manifolds.ts)

**Surfaces:** package root

**Usage**

```ts
pairedTriangulation(pairs: readonly FacePairing[]): PairedTriangulation
```

**See Also:** [`lensSpaceHomology`](lensSpaceHomology.md) · [`lensSpaceTriangulation`](lensSpaceTriangulation.md) · [`lensSpacesHomeomorphic`](lensSpacesHomeomorphic.md) · [`poincareSphere`](poincareSphere.md)
<!-- END GENERATED -->

Glue tetrahedra in pairs along faces and validate the resulting closed three-manifold.

## Details

The tuple [a,i,b,p] maps the face of tetrahedron a opposite i to the face of tetrahedron b opposite p[i] by permutation p. List each pair once. The algorithm checks closed face incidence, edge reversals, connectivity and spherical vertex links for up to 64 tetrahedra.

## Examples

### Basic Examples

```ts
const pairs = [
  [0, 0, 0, [1, 0, 2, 3]],
  [0, 2, 0, [0, 1, 3, 2]],
];
const m = pairedTriangulation(pairs);
m.edges[0]; // => [0, 1, 1, 1, 1, 2]
m.vertexLinks.length; // => 2
```

### Properties and Relations

Pairing faces of one tetrahedron gives a three-sphere in this example.

```ts
const pairs = [
  [0, 0, 0, [1, 0, 2, 3]],
  [0, 2, 0, [0, 1, 3, 2]],
];
const m = pairedTriangulation(pairs);
chainHomology(m.chains).map((g) => g.freeRank); // => [1, 0, 0, 1]
```
