# quandleColourings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/colourings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/colourings.ts)

**Surfaces:** package root

**Usage**

```ts
quandleColourings(diagram: PlanarDiagram, table: readonly (readonly number[])[]): bigint
```

**See Also:** [`foxColourings`](../a-m/foxColourings.md) · [`linkDeterminant`](../a-m/linkDeterminant.md) · [`wirtingerPresentation`](wirtingerPresentation.md)
<!-- END GENERATED -->

Count colourings of an oriented diagram by a finite quandle.

## Details

The zero-based table gives the action of the column colour on the row colour. At a positive crossing the over-arc acts on the incoming under-arc. Reverse the operation for a negative crossing. The search checks the quandle axioms before propagating constraints.

## Examples

### Basic Examples

```ts
const dihedral = [
  [0, 2, 1],
  [2, 1, 0],
  [1, 0, 2],
];
const hopf = {
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
};
quandleColourings(hopf, dihedral); // => 3n
```

### Properties and Relations

With the trivial operation every component takes an independent constant colour.

```ts
const trivial = [
  [0, 0],
  [1, 1],
];
quandleColourings({ crossings: [], circles: 2 }, trivial); // => 4n
```
