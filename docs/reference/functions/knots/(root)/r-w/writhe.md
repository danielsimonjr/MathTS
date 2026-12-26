# writhe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://www.npmjs.com/package/@danielsimonjr/mathts-knots)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
writhe(diagram: PlanarDiagram): number
```

**See Also:** [`analyzeDiagram`](../a-q/analyzeDiagram.md) · [`braidClosure`](../a-q/braidClosure.md) · [`connectedSum`](../a-q/connectedSum.md) · [`linkingNumber`](../a-q/linkingNumber.md) · [`mirrorDiagram`](../a-q/mirrorDiagram.md) · [`reduceBraidWord`](reduceBraidWord.md) · [`torusLink`](torusLink.md)
<!-- END GENERATED -->

Sum all crossing signs of an oriented diagram.

## Details

In clockwise order from the incoming overpass, the second entry is negative for a positive crossing. The sum includes self-crossings and crossings between components.

## Examples

### Basic Examples

```ts
writhe({ crossings: [[-1, -2, 2, 1]] }); // => 1
writhe({ crossings: [[-2, 2, 1, -1]] }); // => -1
```

### Properties and Relations

Isolated circles contribute zero to the writhe.

```ts
writhe({ crossings: [], circles: 4 }); // => 0
```
