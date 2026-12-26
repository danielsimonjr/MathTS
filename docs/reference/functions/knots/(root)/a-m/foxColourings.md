# foxColourings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/colourings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/colourings.ts)

**Surfaces:** package root

**Usage**

```ts
foxColourings(diagram: PlanarDiagram, p: number): bigint
```

**See Also:** [`linkDeterminant`](linkDeterminant.md) · [`quandleColourings`](../p-w/quandleColourings.md) · [`wirtingerPresentation`](../p-w/wirtingerPresentation.md)
<!-- END GENERATED -->

Count all Fox colourings with a prime number of colours.

## Details

At each crossing the two under-arc values sum to twice the over-arc value modulo p. Elimination gives the dimension of the solution space. Constant colourings count toward the total. The prime must be at most 65,521.

## Examples

### Basic Examples

```ts
const hopf = {
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
};
foxColourings(hopf, 2); // => 4n
foxColourings(hopf, 3); // => 3n
```

### Properties and Relations

Each isolated circle admits every colour independently.

```ts
foxColourings({ crossings: [], circles: 3 }, 5); // => 125n
```
