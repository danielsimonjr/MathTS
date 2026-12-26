# linkSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
linkSignature(diagram: PlanarDiagram): number
```

**See Also:** [`goeritzMatrix`](goeritzMatrix.md) · [`seifertCircles`](../p-w/seifertCircles.md) · [`seifertGenusBound`](../p-w/seifertGenusBound.md)
<!-- END GENERATED -->

Compute the ordinary signature of an oriented link.

## Details

Exact symmetric elimination gives the signature of the reduced Goeritz matrix. Subtracting the Gordon–Litherland correction fixes the convention in which the right-handed trefoil has signature −2.

## Examples

### Basic Examples

```ts
linkSignature({
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
}); // => -1
```

### Properties and Relations

The correction cancels the matrix contribution from a kink.

```ts
linkSignature({ crossings: [[-1, -2, 2, 1]] }); // => 0
```
