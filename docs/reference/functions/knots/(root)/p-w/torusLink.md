# torusLink

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
torusLink(p: number, q: number): PlanarDiagram
```

**See Also:** [`analyzeDiagram`](../a-m/analyzeDiagram.md) · [`braidClosure`](../a-m/braidClosure.md) · [`connectedSum`](../a-m/connectedSum.md) · [`linkingNumber`](../a-m/linkingNumber.md) · [`mirrorDiagram`](../a-m/mirrorDiagram.md) · [`reduceBraidWord`](reduceBraidWord.md) · [`writhe`](writhe.md)
<!-- END GENERATED -->

Construct a torus link by closing a power of a braid.

## Details

The first parameter gives the positive strand count p. Raise the braid with generators 1 through p−1 in order to the second parameter q. A negative power uses the inverse braid.

## Examples

### Basic Examples

```ts
torusLink(2, 3).crossings.length; // => 3
torusLink(3, -2).crossings.length; // => 4
```

### Properties and Relations

The zero power closes to p separate circles.

```ts
torusLink(4, 0).circles; // => 4
```
