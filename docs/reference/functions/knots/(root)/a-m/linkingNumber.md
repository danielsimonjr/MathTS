# linkingNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
linkingNumber(diagram: PlanarDiagram, first?: number, second?: number): number
```

**See Also:** [`analyzeDiagram`](analyzeDiagram.md) · [`braidClosure`](braidClosure.md) · [`connectedSum`](connectedSum.md) · [`mirrorDiagram`](mirrorDiagram.md) · [`reduceBraidWord`](../p-w/reduceBraidWord.md) · [`torusLink`](../p-w/torusLink.md) · [`writhe`](../p-w/writhe.md)
<!-- END GENERATED -->

Compute the signed linking number of two oriented components.

## Details

Specify distinct zero-based component indices, defaulting to zero and one. The result is half the sum of signs at crossings between those components. The first occurrence of an incoming edge determines component order, followed by isolated circles.

## Examples

### Basic Examples

```ts
const hopf = {
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
};
linkingNumber(hopf); // => 1
```

### Properties and Relations

Reversing one component reverses the sign of the linking number.

```ts
const reversed = {
  crossings: [
    [-4, 3, 5, -6],
    [-3, 4, 6, -5],
  ],
};
linkingNumber(reversed, 0, 1); // => -1
```
