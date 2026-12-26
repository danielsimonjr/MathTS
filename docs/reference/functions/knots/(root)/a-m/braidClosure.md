# braidClosure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
braidClosure(strands: number, word: readonly number[]): PlanarDiagram
```

**See Also:** [`analyzeDiagram`](analyzeDiagram.md) · [`connectedSum`](connectedSum.md) · [`linkingNumber`](linkingNumber.md) · [`mirrorDiagram`](mirrorDiagram.md) · [`reduceBraidWord`](../p-w/reduceBraidWord.md) · [`torusLink`](../p-w/torusLink.md) · [`writhe`](../p-w/writhe.md)
<!-- END GENERATED -->

Join corresponding top and bottom positions of a downward braid.

## Details

Use signed one-based adjacent generators in order from top to bottom. A positive generator passes the left strand over the right. A negative one passes it under. Each unused strand becomes an isolated circle.

## Examples

### Basic Examples

```ts
braidClosure(2, [1]).crossings; // => [[-3, -4, 4, 3]]
braidClosure(3, [1]).circles; // => 1
```

### Properties and Relations

The empty word closes to the unlink.

```ts
braidClosure(3, []); // => { crossings: [], circles: 3 }
```
