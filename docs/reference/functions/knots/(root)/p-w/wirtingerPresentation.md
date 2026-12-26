# wirtingerPresentation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/colourings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/colourings.ts)

**Surfaces:** package root

**Usage**

```ts
wirtingerPresentation(diagram: PlanarDiagram): WirtingerPresentation
```

**See Also:** [`foxColourings`](../a-m/foxColourings.md) · [`linkDeterminant`](../a-m/linkDeterminant.md) · [`quandleColourings`](quandleColourings.md)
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

### Applications

Recover the component count from the link group. Under [`abelianization`](../../../algebra/%28root%29/a-p/abelianization.md),
the crossing relations identify the meridians along each component. Compare
a trefoil with a Hopf link built by [`torusLink`](torusLink.md).

```ts
const trefoil = wirtingerPresentation(torusLink(2, 3));
const hopf = wirtingerPresentation(torusLink(2, 2));
abelianization(trefoil).freeRank; // => 1
abelianization(hopf).freeRank; // => 2
```
