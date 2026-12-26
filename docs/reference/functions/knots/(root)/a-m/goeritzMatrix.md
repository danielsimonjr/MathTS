# goeritzMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
goeritzMatrix(diagram: PlanarDiagram): GoeritzForm
```

**See Also:** [`linkSignature`](linkSignature.md) · [`seifertCircles`](../p-w/seifertCircles.md) · [`seifertGenusBound`](../p-w/seifertGenusBound.md)
<!-- END GENERATED -->

Compute the reduced Goeritz matrix and signature correction.

## Details

Use the signed Laplacian of the white regions in a checkerboard colouring. Remove one initial region from each connected projection. The correction sums contributions whose signs agree with the oriented crossing signs.

## Examples

### Basic Examples

```ts
const hopf = {
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
};
goeritzMatrix(hopf).matrix; // => [[2n]]
goeritzMatrix(hopf).correction; // => 2
```

### Properties and Relations

Crossing-free circles contribute no matrix rows.

```ts
goeritzMatrix({ crossings: [], circles: 2 }).matrix; // => []
```

### Applications

For the figure-eight knot, the reduced Goeritz matrix presents the first
homology of the double branched cover. Compute the cokernel with [`integerModuleMap`](../../../algebra/%28root%29/a-p/integerModuleMap.md)
and compare its order with [`linkDeterminant`](linkDeterminant.md).

```ts
const knot = primeKnot('4_1');
const h = integerModuleMap(goeritzMatrix(knot).matrix).cokernel;
h.freeRank; // => 0
h.torsion; // => [5n]
linkDeterminant(knot); // => 5n
```
