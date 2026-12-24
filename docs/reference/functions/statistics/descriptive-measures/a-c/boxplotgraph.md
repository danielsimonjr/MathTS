# boxplotgraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
boxplotgraph(data: NumericSequence | NumericMatrix2D, opts?: BoxplotGraphOptions): BoxplotGraphResult
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md)
<!-- END GENERATED -->

Renders a box-and-whisker plot as a browser-safe SVG string, with the box summaries (`boxplotgraph` parity).

## Details

- Returns `{ svg, boxes }`; `boxes` holds the [`boxplot`](boxplot.md) summaries.
- The options extend the boxplot ones with `{ width, height, orientation, title, color }`: sizes are pixels (defaults 600 and 400, minimum 100), `orientation` is `'vertical'` or `'horizontal'`, and `color` defaults to `'#4c78a8'`.

## Examples

### Basic Examples

```ts
const g = boxplotgraph([1, 2, 3]);
g.boxes[0].median; // => 2
g.boxes.length; // => 1
g.svg.startsWith('<svg '); // => true
```

## See Also

[`boxplot`](boxplot.md) computes the boxes without rendering.
