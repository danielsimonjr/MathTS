# seifertCircles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
seifertCircles(diagram: PlanarDiagram): number[][]
```

**See Also:** [`goeritzMatrix`](../a-m/goeritzMatrix.md) · [`linkSignature`](../a-m/linkSignature.md) · [`seifertGenusBound`](seifertGenusBound.md)
<!-- END GENERATED -->

Trace circles after smoothing every crossing along the orientation.

## Details

Each incoming overpass continues along the outgoing underpass and conversely. Each returned list contains unsigned edge labels in traversal order. Isolated circles appear as empty lists.

## Examples

### Basic Examples

```ts
seifertCircles({ crossings: [[-1, -2, 2, 1]] }); // => [[1], [2]]
```

### Properties and Relations

Adding a disjoint circle increases the number of cycles by one.

```ts
seifertCircles({ crossings: [[-1, -2, 2, 1]], circles: 1 }).length; // => 3
```
