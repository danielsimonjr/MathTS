# wirtingerPresentation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://www.npmjs.com/package/@danielsimonjr/mathts-knots)

**Source:** [`knots/src/colourings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/colourings.ts)

**Surfaces:** package root

**Usage**

```ts
wirtingerPresentation(diagram: PlanarDiagram): WirtingerPresentation
```

**See Also:** [`foxColourings`](../a-q/foxColourings.md) · [`linkDeterminant`](../a-q/linkDeterminant.md) · [`quandleColourings`](../a-q/quandleColourings.md)
<!-- END GENERATED -->

Construct a presentation of the link complement group.

## Details

Each meridian generator belongs to an arc between undercrossings. The relators express conjugation by the overpassing meridian. Letters use one-based generator indices with a negative sign for inverses.

## Examples

### Basic Examples

```ts
const hopf = {
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
};
wirtingerPresentation(hopf).generators; // => 2
wirtingerPresentation(hopf).relators[0]; // => [1, 2, -1, -2]
```

### Properties and Relations

Each isolated circle contributes a free generator.

```ts
wirtingerPresentation({ crossings: [], circles: 2 }); // => { generators: 2, relators: [] }
```
