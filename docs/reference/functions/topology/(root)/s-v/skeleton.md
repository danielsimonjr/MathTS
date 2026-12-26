# skeleton

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/complex.ts)

**Surfaces:** package root

**Usage**

```ts
skeleton(complex: SimplicialComplex, k: number): SimplicialComplex
```

**See Also:** [`barycentricSubdivision`](../a-r/barycentricSubdivision.md) · [`boundaryFaces`](../a-r/boundaryFaces.md) · [`closedStar`](../a-r/closedStar.md) · [`facetsOf`](../a-r/facetsOf.md) · [`simplexCone`](simplexCone.md) · [`simplexLink`](simplexLink.md) · [`simplicialComplex`](simplicialComplex.md) · [`simplicialEulerCharacteristic`](simplicialEulerCharacteristic.md)
<!-- END GENERATED -->

Retain faces through the given dimension. Removing the interior of a triangle leaves a cycle.

## Details

The integer k may be as small as −1, which returns the empty complex. Values at or above the original dimension keep every face. Vertex labels and face order are preserved.

## Examples

### Basic Examples

```ts
skeleton(simplicialComplex([[1, 2, 3]]), 1).levels.length; // => 2
```
