# analyzeDiagram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
analyzeDiagram(diagram: PlanarDiagram): DiagramAnalysis
```

**See Also:** [`braidClosure`](braidClosure.md) · [`connectedSum`](connectedSum.md) · [`linkingNumber`](linkingNumber.md) · [`mirrorDiagram`](mirrorDiagram.md) · [`reduceBraidWord`](../p-w/reduceBraidWord.md) · [`torusLink`](../p-w/torusLink.md) · [`writhe`](../p-w/writhe.md)
<!-- END GENERATED -->

Validate an oriented planar diagram and trace its components and faces.

## Details

Read each crossing clockwise, starting at the incoming overpass. Negative edge labels enter and positive labels leave. Each label occurs once with either sign. Faces are counted separately on each connected projection. Isolated circles are listed after the components with crossings.

## Examples

### Basic Examples

```ts
const d = analyzeDiagram({ crossings: [[-1, -2, 2, 1]], circles: 1 });
d.signs; // => [1]
d.components; // => [[1, 2], []]
d.faces; // => [3, 2]
```

### Properties and Relations

A two-crossing Hopf projection has four faces on the sphere.

```ts
analyzeDiagram({
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
}).faces; // => [4]
```
