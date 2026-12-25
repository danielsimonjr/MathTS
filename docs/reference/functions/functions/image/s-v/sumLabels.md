# sumLabels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/labeling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/labeling.ts)

**Surfaces:** functions export

**Usage**

```ts
sumLabels(input: NDImage, labels?: NDImage | null, index?: number | null): number
sumLabels(input: NDImage, labels: NDImage, index: readonly number[]): number[]
sumLabels(input: NDImage, labels: NDImage | null = null, index: number | readonly number[] | null = null): number | number[]
```

**See Also:** [`findObjects`](../f/findObjects.md) · [`labeledComprehension`](../k-l/labeledComprehension.md) · [`ndLabel`](../n-q/ndLabel.md) · [`valueIndices`](valueIndices.md)
<!-- END GENERATED -->

Sums pixels by label (Mathcad `sumlabels`).

## Details

- `sumLabels(input, labels?, index?)` without a label array sums the whole input; with labels it sums where `labels > 0`; with an index (number or array) it returns one sum per requested label.
- The label array broadcasts over the input shape; absent indices contribute the default.

## Examples

### Basic Examples

The whole-image sum.

```ts
sumLabels([
  [1, 2],
  [3, 4],
]); // => 10
```

A single label.

```ts
sumLabels(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 2],
    [1, 2],
  ],
  [1]
); // => [4]
```

## See Also

[`labeledComprehension`](../k-l/labeledComprehension.md) applies any reduction per label, and [`labeledSum`](../k-l/labeledSum.md) is the statistics surface.
