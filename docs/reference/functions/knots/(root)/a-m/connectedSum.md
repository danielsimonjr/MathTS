# connectedSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
connectedSum(a: PlanarDiagram, b: PlanarDiagram): PlanarDiagram
```

**See Also:** [`analyzeDiagram`](analyzeDiagram.md) · [`braidClosure`](braidClosure.md) · [`linkingNumber`](linkingNumber.md) · [`mirrorDiagram`](mirrorDiagram.md) · [`reduceBraidWord`](../p-w/reduceBraidWord.md) · [`torusLink`](../p-w/torusLink.md) · [`writhe`](../p-w/writhe.md)
<!-- END GENERATED -->

Splice two oriented knots into one knot.

## Details

Each input must have exactly one component. The operation cuts one arc from each projection and reconnects the ends with matching orientations. Edge labels can change.

## Examples

### Basic Examples

```ts
const kink = { crossings: [[-1, -2, 2, 1]] };
connectedSum(kink, kink).crossings.length; // => 2
```

### Properties and Relations

Taking the sum with a crossing-free unknot leaves the other diagram unchanged.

```ts
const circle = { crossings: [], circles: 1 };
connectedSum(circle, circle).circles; // => 1
```
