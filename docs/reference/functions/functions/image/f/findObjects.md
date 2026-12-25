# findObjects

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/labeling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/labeling.ts)

**Surfaces:** functions export

**Usage**

```ts
findObjects(labels: NDImage, maxLabel: number = 0): ([number, number][] | null)[]
```

**See Also:** [`labeledComprehension`](../k-l/labeledComprehension.md) · [`ndLabel`](../n-q/ndLabel.md) · [`sumLabels`](../s-v/sumLabels.md) · [`valueIndices`](../s-v/valueIndices.md)
<!-- END GENERATED -->

Bounding boxes of a label array (SciPy `find_objects` parity).

## Details

- `findObjects(labels, maxLabel?)` returns one `[start, end]` pair per axis for each label `1..maxLabel` (or `1..max` when omitted) and `null` for missing labels.
- The labels array must hold integers; fractional keys throw.

## Examples

### Basic Examples

```ts
findObjects([
  [1, 0],
  [2, 0],
]); // => [[[0,1],[0,1]],[[1,2],[0,1]]]
```

## See Also

[`ndLabel`](../n-q/ndLabel.md) produces the label image, and [`imageMeasurements`](../i-2/imageMeasurements.md) reports per-region measurements.
