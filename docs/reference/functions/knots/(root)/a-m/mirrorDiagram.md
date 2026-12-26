# mirrorDiagram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
mirrorDiagram(diagram: PlanarDiagram): PlanarDiagram
```

**See Also:** [`analyzeDiagram`](analyzeDiagram.md) · [`braidClosure`](braidClosure.md) · [`connectedSum`](connectedSum.md) · [`linkingNumber`](linkingNumber.md) · [`reduceBraidWord`](../p-w/reduceBraidWord.md) · [`torusLink`](../p-w/torusLink.md) · [`writhe`](../p-w/writhe.md)
<!-- END GENERATED -->

Exchange overpasses and underpasses while keeping arc orientations.

## Details

The output starts each crossing at its new incoming overpass. Mirroring reverses each crossing sign and leaves the isolated circle count unchanged.

## Examples

### Basic Examples

```ts
mirrorDiagram({ crossings: [[-1, -2, 2, 1]] }).crossings; // => [[-2, 2, 1, -1]]
```

### Properties and Relations

Mirroring twice recovers the original ordered tuples.

```ts
const d = { crossings: [[-1, -2, 2, 1]] };
mirrorDiagram(mirrorDiagram(d)).crossings; // => [[-1, -2, 2, 1]]
```
