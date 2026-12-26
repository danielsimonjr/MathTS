# boundaryFaces

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
boundaryFaces(face: Simplex): Simplex[]
```

**See Also:** [`barycentricSubdivision`](barycentricSubdivision.md) · [`closedStar`](closedStar.md) · [`facetsOf`](facetsOf.md) · [`simplexCone`](../s-v/simplexCone.md) · [`simplexLink`](../s-v/simplexLink.md) · [`simplicialComplex`](../s-v/simplicialComplex.md) · [`simplicialEulerCharacteristic`](../s-v/simplicialEulerCharacteristic.md) · [`simplicialJoin`](../s-v/simplicialJoin.md)
<!-- END GENERATED -->

Delete each vertex in turn. The position of a deletion determines its boundary sign.

## Details

The result contains one face per input vertex, in deletion order. Each face preserves the order of the remaining vertices. In the oriented boundary, deletion at zero-based index i has coefficient `(-1)^i`. Deleting the only vertex returns an empty face, which ordinary simplicial chains omit.

## Examples

### Basic Examples

```ts
boundaryFaces([1, 2, 3]); // => [[2, 3], [1, 3], [1, 2]]
boundaryFaces([4]); // => [[]]
```
