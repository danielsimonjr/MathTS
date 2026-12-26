# linkDeterminant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/colourings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/colourings.ts)

**Surfaces:** package root

**Usage**

```ts
linkDeterminant(diagram: PlanarDiagram): bigint
```

**See Also:** [`foxColourings`](foxColourings.md) · [`quandleColourings`](../p-w/quandleColourings.md) · [`wirtingerPresentation`](../p-w/wirtingerPresentation.md)
<!-- END GENERATED -->

Compute an absolute integer determinant from the Fox colouring relations.

## Details

The computation uses fraction-free elimination on an integer cofactor. It accepts up to 128 crossings and assigns one to the empty diagram.

## Examples

### Basic Examples

```ts
linkDeterminant({
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
}); // => 2n
```

### Properties and Relations

The determinant vanishes on a split link.

```ts
linkDeterminant({ crossings: [], circles: 2 }); // => 0n
```
